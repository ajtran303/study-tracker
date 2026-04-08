import { describe, it, expect } from "vitest";
import { SyllabusImportSchema } from "@/lib/schemas/import";

describe("SyllabusImportSchema", () => {
  // ── Valid payloads ──────────────────────────────────────────────

  it("accepts minimal payload (code + title only)", () => {
    const result = SyllabusImportSchema.safeParse({ code: "CS101", title: "Intro to CS" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.topics).toEqual([]);
      expect(result.data.assignments).toEqual([]);
      expect(result.data.exams).toEqual([]);
    }
  });

  it("accepts full payload with topics, assignments, exams", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro to CS",
      instructor: "Dr. Smith",
      term: "Spring 2026",
      topics: [
        { title: "Variables", chapter: "1", assignedDate: "2026-03-16" },
        { title: "Functions", chapter: "2" },
      ],
      assignments: [
        { title: "Lab 1", type: "lab", dueDate: "2026-04-01" },
      ],
      exams: [
        { title: "Midterm", type: "midterm", topicChapters: ["1", "2"], dueDate: "2026-05-01" },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("accepts topics with chapter numbers and assignedDate", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "Ch1", chapter: "3", assignedDate: "2026-03-16" }],
    });
    expect(result.success).toBe(true);
  });

  it("normalizes assignment type lowercase to uppercase", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      assignments: [{ title: "Lab 1", type: "lab" }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.assignments[0].type).toBe("LAB");
    }
  });

  it("accepts exams with type and topicChapters", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A", chapter: "1" }, { title: "B", chapter: "2" }],
      exams: [{ title: "Quiz 1", type: "quiz", topicChapters: ["1", "2"] }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.exams[0].type).toBe("QUIZ");
    }
  });

  it("accepts sub-chapter labels like '2.1' and '2.2' with exam linking", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [
        { title: "Chapter 2 Part 1", chapter: "2.1" },
        { title: "Chapter 2 Part 2", chapter: "2.2" },
        { title: "Chapter 3", chapter: "3" },
      ],
      exams: [{ title: "Quiz 1", type: "quiz", topicChapters: ["2.1", "2.2"] }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.topics).toHaveLength(3);
      expect(result.data.exams[0].topicChapters).toEqual(["2.1", "2.2"]);
    }
  });

  it("rejects duplicate sub-chapter labels", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [
        { title: "Part A", chapter: "2.1" },
        { title: "Part B", chapter: "2.1" },
      ],
    });
    expect(result.success).toBe(false);
  });

  // ── Required fields ─────────────────────────────────────────────

  it("rejects missing code", () => {
    const result = SyllabusImportSchema.safeParse({ title: "Intro" });
    expect(result.success).toBe(false);
  });

  it("rejects missing title", () => {
    const result = SyllabusImportSchema.safeParse({ code: "CS101" });
    expect(result.success).toBe(false);
  });

  it("rejects empty code", () => {
    const result = SyllabusImportSchema.safeParse({ code: "", title: "Intro" });
    expect(result.success).toBe(false);
  });

  it("rejects empty title", () => {
    const result = SyllabusImportSchema.safeParse({ code: "CS101", title: "" });
    expect(result.success).toBe(false);
  });

  // ── Topic validation ────────────────────────────────────────────

  it("rejects topic without title", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ chapter: "1" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects topic without chapter", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty string chapter", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A", chapter: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects duplicate chapter numbers", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [
        { title: "A", chapter: "1" },
        { title: "B", chapter: "1" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("accepts topic without assignedDate", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A", chapter: "1" }],
    });
    expect(result.success).toBe(true);
  });

  // ── Assignment validation ───────────────────────────────────────

  it("rejects assignment without title", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      assignments: [{ type: "LAB" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid assignment type", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      assignments: [{ title: "Essay 1", type: "essay" }],
    });
    expect(result.success).toBe(false);
  });

  it("accepts assignment without dueDate", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      assignments: [{ title: "Lab 1", type: "lab" }],
    });
    expect(result.success).toBe(true);
  });

  // ── Exam validation ─────────────────────────────────────────────

  it("rejects exam without title", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      exams: [{ type: "QUIZ" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid exam type", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      exams: [{ title: "Pop Quiz", type: "pop_quiz" }],
    });
    expect(result.success).toBe(false);
  });

  it("accepts exam without topicChapters", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      exams: [{ title: "Final", type: "final" }],
    });
    expect(result.success).toBe(true);
  });

  it("accepts exam without dueDate", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      exams: [{ title: "Final", type: "final" }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty string topicChapters value", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A", chapter: "1" }],
      exams: [{ title: "Q1", type: "quiz", topicChapters: [""] }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects topicChapters referencing chapter not in topics", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [{ title: "A", chapter: "1" }],
      exams: [{ title: "Q1", type: "quiz", topicChapters: ["1", "99"] }],
    });
    expect(result.success).toBe(false);
  });

  // ── Edge cases ──────────────────────────────────────────────────

  it("accepts empty arrays for topics/assignments/exams", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      topics: [],
      assignments: [],
      exams: [],
    });
    expect(result.success).toBe(true);
  });

  it("defaults missing keys to empty arrays", () => {
    const result = SyllabusImportSchema.safeParse({ code: "CS101", title: "Intro" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.topics).toEqual([]);
      expect(result.data.assignments).toEqual([]);
      expect(result.data.exams).toEqual([]);
    }
  });

  it("rejects non-object input", () => {
    expect(SyllabusImportSchema.safeParse("hello").success).toBe(false);
    expect(SyllabusImportSchema.safeParse(42).success).toBe(false);
    expect(SyllabusImportSchema.safeParse(null).success).toBe(false);
  });

  it("strips unknown fields", () => {
    const result = SyllabusImportSchema.safeParse({
      code: "CS101",
      title: "Intro",
      unknownField: "should be stripped",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect("unknownField" in result.data).toBe(false);
    }
  });
});
