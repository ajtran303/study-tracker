import { describe, it, expect, beforeEach } from "vitest";
import { computeSrs, type SrsInput } from "@/lib/srs";
import { FlashcardUploadSchema } from "@/lib/schemas/flashcard";

// ---------------------------------------------------------------------------
// In-memory store simulating flashcard lifecycle through SRS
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
  examId: string;
  topicId: string;
}

interface MockExam {
  id: string;
  status: "UPCOMING" | "COMPLETED";
  examTopics: MockExamTopic[];
}

function createStore() {
  const flashcards: MockFlashcard[] = [];
  const exams: MockExam[] = [];
  let idCounter = 0;
  const nextId = () => `id-${++idCounter}`;

  return {
    flashcards,
    exams,
    nextId,

    addExam(topicIds: string[]): MockExam {
      const examId = nextId();
      const exam: MockExam = {
        id: examId,
        status: "UPCOMING",
        examTopics: topicIds.map((tid) => ({ examId, topicId: tid })),
      };
      exams.push(exam);
      return exam;
    },

    uploadCards(topicId: string, cards: Array<{ front: string; back: string }>, replace = false) {
      // Validate via schema
      FlashcardUploadSchema.parse({ topicId, cards, replace });

      if (replace) {
        const removed = flashcards.filter((f) => f.topicId === topicId);
        for (const r of removed) {
          const idx = flashcards.indexOf(r);
          flashcards.splice(idx, 1);
        }
      }

      const newCards: MockFlashcard[] = cards.map((c) => ({
        id: nextId(),
        topicId,
        front: c.front,
        back: c.back,
        nextReviewAt: null,
        reviewInterval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lastReviewedAt: null,
      }));
      flashcards.push(...newCards);
      return newCards;
    },

    getDueCards(): MockFlashcard[] {
      const now = new Date();
      return flashcards.filter((card) => {
        const isDue = card.nextReviewAt === null || card.nextReviewAt <= now;
        if (!isDue) return false;

        // Card must be linked to at least one UPCOMING exam via its topic
        const hasUpcomingExam = exams.some(
          (e) =>
            e.status === "UPCOMING" &&
            e.examTopics.some((et) => et.topicId === card.topicId)
        );
        return hasUpcomingExam;
      });
    },

    reviewCard(cardId: string, quality: number): MockFlashcard {
      const card = flashcards.find((f) => f.id === cardId);
      if (!card) throw new Error("Card not found");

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
    },

    completeExam(examId: string) {
      const exam = exams.find((e) => e.id === examId);
      if (!exam) throw new Error("Exam not found");
      exam.status = "COMPLETED";
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Integration: Flashcard SRS Lifecycle", () => {
  let store: ReturnType<typeof createStore>;
  const topicA = "topic-a";
  const topicB = "topic-b";

  beforeEach(() => {
    store = createStore();
  });

  it("newly uploaded cards (nextReviewAt=null) are immediately due", () => {
    store.addExam([topicA]);
    const cards = store.uploadCards(topicA, [
      { front: "Q1", back: "A1" },
      { front: "Q2", back: "A2" },
      { front: "Q3", back: "A3" },
    ]);

    expect(cards.every((c) => c.nextReviewAt === null)).toBe(true);
    expect(cards.every((c) => c.easeFactor === 2.5)).toBe(true);
    expect(cards.every((c) => c.repetitions === 0)).toBe(true);

    const due = store.getDueCards();
    expect(due).toHaveLength(3);
  });

  it("after reviewing all due cards with quality=5, none are due until nextReviewAt", () => {
    store.addExam([topicA]);
    store.uploadCards(topicA, [
      { front: "Q1", back: "A1" },
      { front: "Q2", back: "A2" },
    ]);

    const dueCards = store.getDueCards();
    expect(dueCards).toHaveLength(2);

    for (const card of dueCards) {
      store.reviewCard(card.id, 5);
    }

    // After reviewing with quality=5, all cards should have future nextReviewAt
    const dueAfter = store.getDueCards();
    expect(dueAfter).toHaveLength(0);

    // Verify the SRS values are correct for first review with q=5
    for (const card of store.flashcards) {
      expect(card.repetitions).toBe(1);
      expect(card.reviewInterval).toBe(1); // first successful review = 1 day
      expect(card.nextReviewAt).not.toBeNull();
      expect(card.nextReviewAt!.getTime()).toBeGreaterThan(Date.now());
    }
  });

  it("a card linked to two exams via two ExamTopics: completing one exam keeps card due via other", () => {
    const exam1 = store.addExam([topicA]);
    const exam2 = store.addExam([topicA]);

    store.uploadCards(topicA, [{ front: "Q1", back: "A1" }]);

    expect(store.getDueCards()).toHaveLength(1);

    // Complete first exam
    store.completeExam(exam1.id);

    // Card still due because exam2 is UPCOMING
    expect(store.getDueCards()).toHaveLength(1);
  });

  it("completing both exams removes card from review entirely", () => {
    const exam1 = store.addExam([topicA]);
    const exam2 = store.addExam([topicA]);

    store.uploadCards(topicA, [{ front: "Q1", back: "A1" }]);
    expect(store.getDueCards()).toHaveLength(1);

    store.completeExam(exam1.id);
    expect(store.getDueCards()).toHaveLength(1);

    store.completeExam(exam2.id);
    expect(store.getDueCards()).toHaveLength(0);
  });

  it("replace=true upload removes old cards, only new ones appear", () => {
    store.addExam([topicA]);

    const oldCards = store.uploadCards(topicA, [
      { front: "Old Q1", back: "Old A1" },
      { front: "Old Q2", back: "Old A2" },
    ]);

    expect(store.flashcards).toHaveLength(2);

    // Replace with new cards
    store.uploadCards(
      topicA,
      [{ front: "New Q1", back: "New A1" }],
      true // replace = true
    );

    expect(store.flashcards).toHaveLength(1);
    expect(store.flashcards[0].front).toBe("New Q1");

    // Old card IDs should not exist
    for (const old of oldCards) {
      expect(store.flashcards.find((f) => f.id === old.id)).toBeUndefined();
    }

    const due = store.getDueCards();
    expect(due).toHaveLength(1);
    expect(due[0].front).toBe("New Q1");
  });

  it("tracks a card through 10 reviews with varying quality, verifying SM-2 numerics at each step", () => {
    const qualities = [5, 4, 5, 3, 2, 5, 5, 4, 5, 5];

    let interval = 0;
    let ef = 2.5;
    let reps = 0;

    // Expected values computed by hand-tracing SM-2 algorithm:
    // q=5: reps=0 -> interval=1, ef=2.5+0.1=2.6, reps=1
    // q=4: reps=1 -> interval=6, ef=2.6+0.0=2.6, reps=2
    // q=5: reps=2 -> interval=round(6*2.6)=16, ef=2.6+0.1=2.7, reps=3
    // q=3: reps=3 -> interval=round(16*2.7)=43, ef=2.7+(-0.14)=2.56, reps=4
    // q=2: q<3 -> interval=1, ef=2.56+(-0.32)=2.24->clamped 2.24, reps=0
    //   Actually: ef = 2.56 + (0.1 - 3*(0.08+3*0.02)) = 2.56 + (0.1-0.42) = 2.56-0.32 = 2.24
    //   But min EF is 1.3, so 2.24 stays.
    // q=5: reps=0 -> interval=1, ef=2.24+0.1=2.34, reps=1
    // q=5: reps=1 -> interval=6, ef=2.34+0.1=2.44, reps=2
    // q=4: reps=2 -> interval=round(6*2.44)=15, ef=2.44+0.0=2.44, reps=3
    // q=5: reps=3 -> interval=round(15*2.44)=37, ef=2.44+0.1=2.54, reps=4
    // q=5: reps=4 -> interval=round(37*2.54)=94, ef=2.54+0.1=2.64, reps=5

    const expected = [
      { interval: 1, ef: 2.6, reps: 1 },
      { interval: 6, ef: 2.6, reps: 2 },
      { interval: 16, ef: 2.7, reps: 3 },
      { interval: 43, ef: 2.56, reps: 4 },
      { interval: 1, ef: 2.24, reps: 0 },
      { interval: 1, ef: 2.34, reps: 1 },
      { interval: 6, ef: 2.44, reps: 2 },
      { interval: 15, ef: 2.44, reps: 3 },
      { interval: 37, ef: 2.54, reps: 4 },
      { interval: 94, ef: 2.64, reps: 5 },
    ];

    for (let i = 0; i < qualities.length; i++) {
      const result = computeSrs({
        quality: qualities[i],
        currentInterval: interval,
        currentEaseFactor: ef,
        currentRepetitions: reps,
      });

      expect(result.nextInterval).toBe(expected[i].interval);
      expect(result.nextEaseFactor).toBeCloseTo(expected[i].ef, 10);
      expect(result.nextRepetitions).toBe(expected[i].reps);

      // nextReviewAt should be set and in the future
      expect(result.nextReviewAt).toBeInstanceOf(Date);
      expect(result.nextReviewAt.getUTCHours()).toBe(12); // toNoonUTC
      expect(result.nextReviewAt.getUTCMinutes()).toBe(0);

      interval = result.nextInterval;
      ef = result.nextEaseFactor;
      reps = result.nextRepetitions;
    }
  });
});
