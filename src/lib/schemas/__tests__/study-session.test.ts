import { describe, it, expect } from "vitest";
import {
  CreateStudySessionSchema,
  UpdateStudySessionSchema,
} from "@/lib/schemas/study-session";

describe("CreateStudySessionSchema", () => {
  it("accepts valid payload with all fields", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      endedAt: "2026-04-07T11:00:00.000Z",
      durationMinutes: 60,
      courseId: "course-1",
      notes: "Studied chapter 3",
    });
    expect(result.success).toBe(true);
  });

  it("accepts minimal payload (only startedAt)", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing startedAt", () => {
    const result = CreateStudySessionSchema.safeParse({
      durationMinutes: 60,
    });
    expect(result.success).toBe(false);
  });

  it("rejects non-datetime startedAt", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "not-a-date",
    });
    expect(result.success).toBe(false);
  });

  it("rejects durationMinutes > 1440", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      durationMinutes: 1441,
    });
    expect(result.success).toBe(false);
  });

  it("rejects durationMinutes < 1", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      durationMinutes: 0,
    });
    expect(result.success).toBe(false);
  });

  it("accepts optional courseId", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      courseId: "course-1",
    });
    expect(result.success).toBe(true);
  });

  it("accepts optional endedAt", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      endedAt: "2026-04-07T11:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("accepts optional notes", () => {
    const result = CreateStudySessionSchema.safeParse({
      startedAt: "2026-04-07T10:00:00.000Z",
      notes: "Some notes",
    });
    expect(result.success).toBe(true);
  });
});

describe("UpdateStudySessionSchema", () => {
  it("accepts partial updates", () => {
    const result = UpdateStudySessionSchema.safeParse({
      notes: "Updated notes",
    });
    expect(result.success).toBe(true);
  });

  it("accepts null endedAt", () => {
    const result = UpdateStudySessionSchema.safeParse({
      endedAt: null,
    });
    expect(result.success).toBe(true);
  });

  it("accepts null durationMinutes", () => {
    const result = UpdateStudySessionSchema.safeParse({
      durationMinutes: null,
    });
    expect(result.success).toBe(true);
  });
});
