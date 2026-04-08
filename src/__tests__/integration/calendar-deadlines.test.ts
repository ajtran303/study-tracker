import { describe, it, expect, beforeEach } from "vitest";
import { SyllabusImportSchema } from "@/lib/schemas/import";
import { toNoonUTC } from "@/lib/utils";

// ---------------------------------------------------------------------------
// In-memory store simulating calendar + deadlines consistency
// ---------------------------------------------------------------------------

interface MockAssignment {
  id: string;
  courseId: string;
  title: string;
  type: string;
  dueDate: Date | null;
  status: "PENDING" | "DONE";
}

interface MockExam {
  id: string;
  courseId: string;
  title: string;
  type: string;
  dueDate: Date | null;
  status: "UPCOMING" | "COMPLETED";
}

interface MockCourse {
  id: string;
  userId: string;
  code: string;
  title: string;
  status: "ACTIVE" | "ARCHIVED";
  assignments: MockAssignment[];
  exams: MockExam[];
}

interface CalendarEvent {
  title: string;
  date: Date | null;
  type: "assignment" | "exam";
  courseId: string;
  courseCode: string;
}

interface DeadlineItem {
  title: string;
  dueDate: Date | null;
  type: "assignment" | "exam";
  courseId: string;
  status: string;
}

function createStore() {
  const courses: MockCourse[] = [];
  let idCounter = 0;
  const nextId = () => `id-${++idCounter}`;

  return {
    courses,

    // Simulate POST /api/v1/import
    importSyllabus(userId: string, rawBody: unknown): MockCourse {
      const parsed = SyllabusImportSchema.parse(rawBody);
      const courseId = nextId();

      const assignments: MockAssignment[] = parsed.assignments.map((a) => ({
        id: nextId(),
        courseId,
        title: a.title,
        type: a.type,
        dueDate: a.dueDate ? toNoonUTC(new Date(a.dueDate)) : null,
        status: "PENDING",
      }));

      const exams: MockExam[] = parsed.exams.map((e) => ({
        id: nextId(),
        courseId,
        title: e.title,
        type: e.type,
        dueDate: e.dueDate ? toNoonUTC(new Date(e.dueDate)) : null,
        status: "UPCOMING",
      }));

      const course: MockCourse = {
        id: courseId,
        userId,
        code: parsed.code,
        title: parsed.title,
        status: "ACTIVE",
        assignments,
        exams,
      };

      courses.push(course);
      return course;
    },

    // Simulate GET /api/v1/calendar - returns all events from ACTIVE courses
    getCalendarEvents(userId: string): CalendarEvent[] {
      const events: CalendarEvent[] = [];
      for (const course of courses.filter((c) => c.userId === userId && c.status === "ACTIVE")) {
        for (const a of course.assignments) {
          events.push({
            title: a.title,
            date: a.dueDate,
            type: "assignment",
            courseId: course.id,
            courseCode: course.code,
          });
        }
        for (const e of course.exams) {
          events.push({
            title: e.title,
            date: e.dueDate,
            type: "exam",
            courseId: course.id,
            courseCode: course.code,
          });
        }
      }
      return events;
    },

    // Simulate GET /api/v1/deadlines - returns pending items from ACTIVE courses
    getDeadlines(userId: string, options: { hideDone?: boolean } = {}): DeadlineItem[] {
      const items: DeadlineItem[] = [];
      for (const course of courses.filter((c) => c.userId === userId && c.status === "ACTIVE")) {
        for (const a of course.assignments) {
          if (options.hideDone && a.status === "DONE") continue;
          items.push({
            title: a.title,
            dueDate: a.dueDate,
            type: "assignment",
            courseId: course.id,
            status: a.status,
          });
        }
        for (const e of course.exams) {
          if (options.hideDone && e.status === "COMPLETED") continue;
          items.push({
            title: e.title,
            dueDate: e.dueDate,
            type: "exam",
            courseId: course.id,
            status: e.status,
          });
        }
      }
      return items;
    },

    // Simulate PATCH /api/v1/courses/:id
    archiveCourse(courseId: string) {
      const course = courses.find((c) => c.id === courseId);
      if (!course) throw new Error("Course not found");
      course.status = "ARCHIVED";
    },

    // Simulate PATCH /api/v1/assignments/:id
    markAssignmentDone(assignmentId: string) {
      for (const course of courses) {
        const a = course.assignments.find((a) => a.id === assignmentId);
        if (a) {
          a.status = "DONE";
          return a;
        }
      }
      throw new Error("Assignment not found");
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Integration: Calendar and Deadlines consistency", () => {
  let store: ReturnType<typeof createStore>;
  const userId = "user-1";

  const syllabus = {
    code: "MATH 2001",
    title: "Calculus I",
    topics: [
      { title: "Limits", chapter: "1" },
      { title: "Derivatives", chapter: "2" },
    ],
    assignments: [
      { title: "Homework 1", type: "homework", dueDate: "2026-09-10" },
      { title: "Lab Report", type: "lab", dueDate: "2026-09-17" },
    ],
    exams: [
      { title: "Quiz 1", type: "quiz", topicChapters: ["1"], dueDate: "2026-09-20" },
      { title: "Midterm", type: "midterm", topicChapters: ["1", "2"], dueDate: "2026-10-15" },
    ],
  };

  beforeEach(() => {
    store = createStore();
  });

  it("imported assignments appear in both calendar and deadlines", () => {
    store.importSyllabus(userId, syllabus);

    const calendar = store.getCalendarEvents(userId);
    const deadlines = store.getDeadlines(userId);

    const calAssignments = calendar.filter((e) => e.type === "assignment");
    const dlAssignments = deadlines.filter((d) => d.type === "assignment");

    expect(calAssignments).toHaveLength(2);
    expect(dlAssignments).toHaveLength(2);

    // Both should reference the same titles
    const calTitles = calAssignments.map((e) => e.title).sort();
    const dlTitles = dlAssignments.map((d) => d.title).sort();
    expect(calTitles).toEqual(["Homework 1", "Lab Report"]);
    expect(dlTitles).toEqual(calTitles);

    // Dates should be at noon UTC (via toNoonUTC)
    for (const e of calAssignments) {
      expect(e.date).not.toBeNull();
      expect(e.date!.getUTCHours()).toBe(12);
      expect(e.date!.getUTCMinutes()).toBe(0);
    }
  });

  it("imported exams appear in both calendar and deadlines", () => {
    store.importSyllabus(userId, syllabus);

    const calendar = store.getCalendarEvents(userId);
    const deadlines = store.getDeadlines(userId);

    const calExams = calendar.filter((e) => e.type === "exam");
    const dlExams = deadlines.filter((d) => d.type === "exam");

    expect(calExams).toHaveLength(2);
    expect(dlExams).toHaveLength(2);

    const calTitles = calExams.map((e) => e.title).sort();
    const dlTitles = dlExams.map((d) => d.title).sort();
    expect(calTitles).toEqual(["Midterm", "Quiz 1"]);
    expect(dlTitles).toEqual(calTitles);

    // Verify dueDate consistency between calendar and deadlines
    for (const calEvent of calExams) {
      const matchingDl = dlExams.find((d) => d.title === calEvent.title)!;
      expect(calEvent.date!.getTime()).toBe(matchingDl.dueDate!.getTime());
    }
  });

  it("archiving a course removes events from calendar and deadlines", () => {
    const course = store.importSyllabus(userId, syllabus);

    expect(store.getCalendarEvents(userId)).toHaveLength(4); // 2 assignments + 2 exams
    expect(store.getDeadlines(userId)).toHaveLength(4);

    store.archiveCourse(course.id);

    expect(store.getCalendarEvents(userId)).toHaveLength(0);
    expect(store.getDeadlines(userId)).toHaveLength(0);
  });

  it("marking assignment DONE hides from deadlines with hideDone=true but keeps in calendar", () => {
    const course = store.importSyllabus(userId, syllabus);
    const hw1 = course.assignments.find((a) => a.title === "Homework 1")!;

    // Before marking done
    expect(store.getDeadlines(userId, { hideDone: true })).toHaveLength(4);
    expect(store.getCalendarEvents(userId)).toHaveLength(4);

    // Mark assignment done
    store.markAssignmentDone(hw1.id);

    // Deadlines with hideDone=true should exclude the completed assignment
    const deadlinesHidden = store.getDeadlines(userId, { hideDone: true });
    expect(deadlinesHidden).toHaveLength(3);
    expect(deadlinesHidden.find((d) => d.title === "Homework 1")).toBeUndefined();

    // Deadlines without hideDone should still include it
    const deadlinesAll = store.getDeadlines(userId);
    expect(deadlinesAll).toHaveLength(4);
    const doneItem = deadlinesAll.find((d) => d.title === "Homework 1")!;
    expect(doneItem.status).toBe("DONE");

    // Calendar always shows all events regardless of status
    const calendar = store.getCalendarEvents(userId);
    expect(calendar).toHaveLength(4);
    expect(calendar.find((e) => e.title === "Homework 1")).toBeDefined();
  });
});
