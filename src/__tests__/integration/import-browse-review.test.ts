import { describe, it, expect, vi, beforeEach } from "vitest";
import { SyllabusImportSchema } from "@/lib/schemas/import";
import { FlashcardUploadSchema, FlashcardReviewSchema } from "@/lib/schemas/flashcard";
import { UpdateCourseSchema } from "@/lib/schemas/course";
import { computeSrs } from "@/lib/srs";
import { toNoonUTC } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Shared in-memory store that simulates a database across multiple operations
// ---------------------------------------------------------------------------
interface MockFlashcard {
  id: string;
  topicId: string;
  front: string;
  back: string;
  nextReviewAt: Date | null;
  reviewInterval: number;
  easeFactor: number;
  repetitions: number;
  lastReviewedAt: Date | null;
}

interface MockExamTopic {
  id: string;
  examId: string;
  topicId: string;
}

interface MockExam {
  id: string;
  courseId: string;
  title: string;
  type: string;
  dueDate: Date | null;
  status: "UPCOMING" | "COMPLETED";
  examTopics: MockExamTopic[];
}

interface MockAssignment {
  id: string;
  courseId: string;
  title: string;
  type: string;
  dueDate: Date | null;
  status: "PENDING" | "DONE";
}

interface MockTopic {
  id: string;
  courseId: string;
  title: string;
  chapter: string;
}

interface MockCourse {
  id: string;
  userId: string;
  code: string;
  title: string;
  status: "ACTIVE" | "ARCHIVED";
  topics: MockTopic[];
  assignments: MockAssignment[];
  exams: MockExam[];
  flashcards: MockFlashcard[];
}

function createStore() {
  const courses: MockCourse[] = [];
  let idCounter = 0;
  const nextId = () => `id-${++idCounter}`;

  return {
    courses,
    nextId,

    // Simulate POST /api/v1/import
    importSyllabus(userId: string, rawBody: unknown) {
      const parsed = SyllabusImportSchema.parse(rawBody);

      const courseId = nextId();
      const topics: MockTopic[] = parsed.topics.map((t) => ({
        id: nextId(),
        courseId,
        title: t.title,
        chapter: t.chapter,
      }));

      const assignments: MockAssignment[] = parsed.assignments.map((a) => ({
        id: nextId(),
        courseId,
        title: a.title,
        type: a.type,
        dueDate: a.dueDate ? toNoonUTC(new Date(a.dueDate)) : null,
        status: "PENDING",
      }));

      const exams: MockExam[] = parsed.exams.map((e) => {
        const examId = nextId();
        const examTopics: MockExamTopic[] = e.topicChapters
          .map((ch) => topics.find((t) => t.chapter === ch))
          .filter((t): t is MockTopic => t !== undefined)
          .map((t) => ({ id: nextId(), examId, topicId: t.id }));

        return {
          id: examId,
          courseId,
          title: e.title,
          type: e.type,
          dueDate: e.dueDate ? toNoonUTC(new Date(e.dueDate)) : null,
          status: "UPCOMING" as const,
          examTopics,
        };
      });

      const course: MockCourse = {
        id: courseId,
        userId,
        code: parsed.code,
        title: parsed.title,
        status: "ACTIVE",
        topics,
        assignments,
        exams,
        flashcards: [],
      };

      courses.push(course);
      return course;
    },

    // Simulate GET /api/v1/courses (returns courses with counts)
    getCourses(userId: string, status: "ACTIVE" | "ARCHIVED" = "ACTIVE") {
      return courses
        .filter((c) => c.userId === userId && c.status === status)
        .map((c) => ({
          ...c,
          _count: {
            topics: c.topics.length,
            assignments: c.assignments.length,
            exams: c.exams.length,
          },
        }));
    },

    // Simulate POST /api/v1/flashcards/upload
    uploadFlashcards(userId: string, rawBody: unknown) {
      const parsed = FlashcardUploadSchema.parse(rawBody);
      const course = courses.find(
        (c) => c.userId === userId && c.topics.some((t) => t.id === parsed.topicId)
      );
      if (!course) throw new Error("Topic not found");

      if (parsed.replace) {
        course.flashcards = course.flashcards.filter(
          (f) => f.topicId !== parsed.topicId
        );
      }

      const newCards: MockFlashcard[] = parsed.cards.map((c) => ({
        id: nextId(),
        topicId: parsed.topicId,
        front: c.front,
        back: c.back,
        nextReviewAt: null,
        reviewInterval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lastReviewedAt: null,
      }));

      course.flashcards.push(...newCards);
      return newCards;
    },

    // Simulate GET /api/v1/flashcards/review - returns due cards
    // A card is due if: nextReviewAt is null OR nextReviewAt <= now
    // AND the card is linked (via topic -> examTopic) to at least one UPCOMING exam
    getDueCards(userId: string) {
      const now = new Date();
      const dueCards: MockFlashcard[] = [];

      for (const course of courses.filter((c) => c.userId === userId && c.status === "ACTIVE")) {
        for (const card of course.flashcards) {
          const isDue =
            card.nextReviewAt === null || card.nextReviewAt <= now;
          if (!isDue) continue;

          // Check if card's topic is linked to at least one UPCOMING exam
          const hasUpcomingExam = course.exams.some(
            (e) =>
              e.status === "UPCOMING" &&
              e.examTopics.some((et) => et.topicId === card.topicId)
          );

          if (hasUpcomingExam) {
            dueCards.push(card);
          }
        }
      }

      return dueCards;
    },

    // Simulate POST /api/v1/flashcards/:id/review
    reviewCard(cardId: string, quality: number) {
      FlashcardReviewSchema.parse({ quality });

      for (const course of courses) {
        const card = course.flashcards.find((f) => f.id === cardId);
        if (card) {
          const result = computeSrs({
            quality,
            currentInterval: card.reviewInterval,
            currentEaseFactor: card.easeFactor,
            currentRepetitions: card.repetitions,
          });
          card.reviewInterval = result.nextInterval;
          card.easeFactor = result.nextEaseFactor;
          card.repetitions = result.nextRepetitions;
          card.nextReviewAt = result.nextReviewAt;
          card.lastReviewedAt = new Date();
          return card;
        }
      }
      throw new Error("Card not found");
    },

    // Simulate PATCH /api/v1/exams/:id  (mark exam status)
    updateExamStatus(examId: string, status: "UPCOMING" | "COMPLETED") {
      for (const course of courses) {
        const exam = course.exams.find((e) => e.id === examId);
        if (exam) {
          exam.status = status;
          return exam;
        }
      }
      throw new Error("Exam not found");
    },

    // Simulate PATCH /api/v1/courses/:id  (archive)
    updateCourseStatus(courseId: string, status: "ACTIVE" | "ARCHIVED") {
      UpdateCourseSchema.parse({ status });
      const course = courses.find((c) => c.id === courseId);
      if (!course) throw new Error("Course not found");
      course.status = status;
      return course;
    },

    // Simulate GET /api/v1/deadlines
    getDeadlines(userId: string) {
      const items: Array<{ title: string; dueDate: Date | null; type: string; courseId: string }> = [];
      for (const course of courses.filter((c) => c.userId === userId && c.status === "ACTIVE")) {
        for (const a of course.assignments) {
          items.push({ title: a.title, dueDate: a.dueDate, type: "assignment", courseId: course.id });
        }
        for (const e of course.exams) {
          items.push({ title: e.title, dueDate: e.dueDate, type: "exam", courseId: course.id });
        }
      }
      return items;
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Integration: Import -> Browse -> Review Cycle", () => {
  let store: ReturnType<typeof createStore>;
  const userId = "user-1";

  const syllabus = {
    code: "CIST 1001",
    title: "Intro to Computing",
    instructor: "Dr. Smith",
    term: "Fall 2026",
    topics: [
      { title: "Binary Numbers", chapter: "1" },
      { title: "Logic Gates", chapter: "2" },
      { title: "Memory", chapter: "3" },
    ],
    assignments: [
      { title: "Lab 1", type: "lab", dueDate: "2026-09-15" },
      { title: "Project 1", type: "project", dueDate: "2026-10-01" },
    ],
    exams: [
      { title: "Midterm", type: "midterm", topicChapters: ["1", "2"], dueDate: "2026-10-15" },
      { title: "Final", type: "final", topicChapters: ["1", "2", "3"], dueDate: "2026-12-10" },
    ],
  };

  beforeEach(() => {
    store = createStore();
  });

  it("imports a syllabus, then GET /api/v1/courses returns it with correct counts", () => {
    store.importSyllabus(userId, syllabus);

    const courses = store.getCourses(userId);
    expect(courses).toHaveLength(1);
    expect(courses[0].code).toBe("CIST 1001");
    expect(courses[0].title).toBe("Intro to Computing");
    expect(courses[0]._count.topics).toBe(3);
    expect(courses[0]._count.assignments).toBe(2);
    expect(courses[0]._count.exams).toBe(2);
  });

  it("imports with exams referencing topics, then ExamTopic links exist", () => {
    const course = store.importSyllabus(userId, syllabus);

    const midterm = course.exams.find((e) => e.title === "Midterm")!;
    expect(midterm.examTopics).toHaveLength(2);

    const linkedChapters = midterm.examTopics.map((et) => {
      const topic = course.topics.find((t) => t.id === et.topicId)!;
      return topic.chapter;
    });
    expect(linkedChapters.sort()).toEqual(["1", "2"]);

    const final = course.exams.find((e) => e.title === "Final")!;
    expect(final.examTopics).toHaveLength(3);
  });

  it("uploads flashcards for an imported topic, then cards appear in review for UPCOMING exam", () => {
    const course = store.importSyllabus(userId, syllabus);
    const topic1 = course.topics.find((t) => t.chapter === "1")!;

    store.uploadFlashcards(userId, {
      topicId: topic1.id,
      cards: [
        { front: "What is binary?", back: "Base-2 number system" },
        { front: "What is a bit?", back: "Binary digit, 0 or 1" },
      ],
    });

    const dueCards = store.getDueCards(userId);
    expect(dueCards).toHaveLength(2);
    expect(dueCards.every((c) => c.topicId === topic1.id)).toBe(true);
    expect(dueCards.every((c) => c.nextReviewAt === null)).toBe(true);
  });

  it("reviews a card with quality=5, then card has future nextReviewAt and is no longer due", () => {
    const course = store.importSyllabus(userId, syllabus);
    const topic1 = course.topics.find((t) => t.chapter === "1")!;

    store.uploadFlashcards(userId, {
      topicId: topic1.id,
      cards: [{ front: "What is binary?", back: "Base-2 number system" }],
    });

    const [card] = store.getDueCards(userId);
    const reviewed = store.reviewCard(card.id, 5);

    expect(reviewed.nextReviewAt).not.toBeNull();
    expect(reviewed.nextReviewAt!.getTime()).toBeGreaterThan(Date.now());
    expect(reviewed.reviewInterval).toBe(1); // first review: interval = 1
    expect(reviewed.repetitions).toBe(1);
    expect(reviewed.easeFactor).toBeCloseTo(2.6, 1); // EF goes up with q=5

    // Card should no longer be due (nextReviewAt is in the future)
    const dueNow = store.getDueCards(userId);
    expect(dueNow).toHaveLength(0);
  });

  it("reviews a card with quality=1, then card resets and appears due again tomorrow", () => {
    const course = store.importSyllabus(userId, syllabus);
    const topic1 = course.topics.find((t) => t.chapter === "1")!;

    store.uploadFlashcards(userId, {
      topicId: topic1.id,
      cards: [{ front: "What is binary?", back: "Base-2 number system" }],
    });

    const [card] = store.getDueCards(userId);

    // First review with quality=5 to get some state
    store.reviewCard(card.id, 5);
    // Then review with quality=1 to trigger reset
    const reviewed = store.reviewCard(card.id, 1);

    expect(reviewed.repetitions).toBe(0); // reset
    expect(reviewed.reviewInterval).toBe(1); // back to 1 day
    expect(reviewed.nextReviewAt).not.toBeNull();

    // nextReviewAt should be approximately 1 day from now
    const diffMs = reviewed.nextReviewAt!.getTime() - Date.now();
    const diffHours = diffMs / (1000 * 60 * 60);
    expect(diffHours).toBeGreaterThan(0);
    expect(diffHours).toBeLessThan(36); // within ~1.5 days
  });

  it("marks exam COMPLETED, then its cards no longer appear in review", () => {
    const course = store.importSyllabus(userId, syllabus);
    const topic1 = course.topics.find((t) => t.chapter === "1")!;

    store.uploadFlashcards(userId, {
      topicId: topic1.id,
      cards: [{ front: "What is binary?", back: "Base-2 number system" }],
    });

    // Topic 1 is linked to both Midterm and Final
    expect(store.getDueCards(userId)).toHaveLength(1);

    // Complete the midterm - card still due because Final is UPCOMING
    const midterm = course.exams.find((e) => e.title === "Midterm")!;
    store.updateExamStatus(midterm.id, "COMPLETED");
    expect(store.getDueCards(userId)).toHaveLength(1);

    // Complete the final too - now no UPCOMING exams reference topic 1
    const final = course.exams.find((e) => e.title === "Final")!;
    store.updateExamStatus(final.id, "COMPLETED");
    expect(store.getDueCards(userId)).toHaveLength(0);
  });

  it("sub-chapter topics like '2.1' and '2.2' are linked to exams independently", () => {
    const subChapterSyllabus = {
      code: "CIST 1001",
      title: "Intro to Computing",
      term: "Fall 2026",
      topics: [
        { title: "Binary Numbers", chapter: "2" },
        { title: "Binary Part 1: Counting", chapter: "2.1" },
        { title: "Binary Part 2: Arithmetic", chapter: "2.2" },
        { title: "Logic Gates", chapter: "3" },
      ],
      assignments: [],
      exams: [
        { title: "Quiz 1", type: "quiz", topicChapters: ["2.1", "2.2"] },
        { title: "Midterm", type: "midterm", topicChapters: ["2", "2.1", "2.2", "3"] },
      ],
    };

    const course = store.importSyllabus(userId, subChapterSyllabus);

    const quiz = course.exams.find((e) => e.title === "Quiz 1")!;
    expect(quiz.examTopics).toHaveLength(2);
    const quizLinkedChapters = quiz.examTopics.map((et) => {
      return course.topics.find((t) => t.id === et.topicId)!.chapter;
    });
    expect(quizLinkedChapters.sort()).toEqual(["2.1", "2.2"]);

    const midterm = course.exams.find((e) => e.title === "Midterm")!;
    expect(midterm.examTopics).toHaveLength(4);

    // "2" and "2.1" are distinct — no cross-linking
    const quiz21Topic = course.topics.find((t) => t.chapter === "2.1")!;
    const quiz2Topic = course.topics.find((t) => t.chapter === "2")!;
    expect(quiz21Topic.id).not.toBe(quiz2Topic.id);
  });

  it("archives a course, then its deadlines disappear from GET /api/v1/deadlines", () => {
    const course = store.importSyllabus(userId, syllabus);

    const deadlinesBefore = store.getDeadlines(userId);
    expect(deadlinesBefore).toHaveLength(4); // 2 assignments + 2 exams

    store.updateCourseStatus(course.id, "ARCHIVED");

    const deadlinesAfter = store.getDeadlines(userId);
    expect(deadlinesAfter).toHaveLength(0);
  });
});
