import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  $transaction: vi.fn(),
  course: { create: vi.fn() },
  topic: { createMany: vi.fn(), findMany: vi.fn() },
  assignment: { createMany: vi.fn() },
  exam: { create: vi.fn() },
  examTopic: { createMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { POST } from "../route";
import { NextRequest } from "next/server";

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/v1/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validPayload = {
  code: "CS101",
  title: "Intro to CS",
  instructor: "Dr. Smith",
  term: "Fall 2026",
  topics: [
    { title: "Intro", chapter: "1", assignedDate: "2026-01-15T00:00:00.000Z" },
    { title: "Variables", chapter: "2", assignedDate: "2026-01-22T00:00:00.000Z" },
  ],
  assignments: [
    { title: "HW1", type: "homework", dueDate: "2026-02-01T00:00:00.000Z" },
    { title: "Lab1", type: "lab", dueDate: "2026-02-05T00:00:00.000Z" },
  ],
  exams: [
    {
      title: "Midterm",
      type: "midterm",
      topicChapters: ["1", "2"],
      dueDate: "2026-03-01T00:00:00.000Z",
    },
  ],
};

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

describe("POST /api/v1/import", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.$transaction.mockImplementation(async (fn: any) => fn(mockPrisma));
    mockPrisma.course.create.mockResolvedValue({
      id: "course-1",
      userId: fakeUser.id,
      code: "CS101",
      title: "Intro to CS",
      instructor: "Dr. Smith",
      term: "Fall 2026",
      status: "ACTIVE",
    });
    mockPrisma.topic.createMany.mockResolvedValue({ count: 2 });
    mockPrisma.topic.findMany.mockResolvedValue([
      { id: "topic-1", chapter: "1" },
      { id: "topic-2", chapter: "2" },
    ]);
    mockPrisma.assignment.createMany.mockResolvedValue({ count: 2 });
    mockPrisma.exam.create.mockResolvedValue({ id: "exam-1" });
    mockPrisma.examTopic.createMany.mockResolvedValue({ count: 2 });
  });

  describe("authentication", () => {
    it("returns 401 when unauthenticated", async () => {
      mockGetAuthUser.mockResolvedValue(null);
      const res = await POST(makeRequest(validPayload));
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error.code).toBe("UNAUTHORIZED");
    });
  });

  describe("validation", () => {
    it("returns 422 for empty body", async () => {
      const res = await POST(makeRequest({}));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 422 when code is missing", async () => {
      const res = await POST(makeRequest({ title: "Intro to CS" }));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 422 when title is missing", async () => {
      const res = await POST(makeRequest({ code: "CS101" }));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.error.code).toBe("VALIDATION_ERROR");
    });

    it("returns 422 when topics have duplicate chapter labels", async () => {
      const payload = {
        ...validPayload,
        topics: [
          { title: "Intro", chapter: "1" },
          { title: "Also Intro", chapter: "1" },
        ],
        exams: [],
      };
      const res = await POST(makeRequest(payload));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.error.message).toContain("Duplicate chapter");
    });

    it("returns 422 when exam topicChapters references nonexistent chapter", async () => {
      const payload = {
        ...validPayload,
        topics: [{ title: "Intro", chapter: "1" }],
        exams: [
          { title: "Midterm", type: "midterm", topicChapters: ["1", "99"] },
        ],
      };
      const res = await POST(makeRequest(payload));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.error.message).toContain("chapter 99");
    });
  });

  describe("happy path", () => {
    it("creates course with metadata and returns 201 with course and counts", async () => {
      const res = await POST(makeRequest(validPayload));
      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data).toMatchObject({
        id: "course-1",
        code: "CS101",
        title: "Intro to CS",
        topicCount: 2,
        assignmentCount: 2,
        examCount: 1,
      });

      expect(mockPrisma.course.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: fakeUser.id,
          code: "CS101",
          title: "Intro to CS",
          instructor: "Dr. Smith",
          term: "Fall 2026",
        }),
      });
    });

    it("creates topics with chapter numbers and assignedDate stored as noon UTC", async () => {
      await POST(makeRequest(validPayload));

      expect(mockPrisma.topic.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({
            courseId: "course-1",
            title: "Intro",
            chapter: "1",
            assignedDate: new Date("2026-01-15T12:00:00.000Z"),
            sortOrder: 0,
          }),
          expect.objectContaining({
            courseId: "course-1",
            title: "Variables",
            chapter: "2",
            assignedDate: new Date("2026-01-22T12:00:00.000Z"),
            sortOrder: 1,
          }),
        ]),
      });
    });

    it("creates assignments with correct type enum", async () => {
      await POST(makeRequest(validPayload));

      expect(mockPrisma.assignment.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          expect.objectContaining({
            courseId: "course-1",
            title: "HW1",
            type: "HOMEWORK",
            sortOrder: 0,
          }),
          expect.objectContaining({
            courseId: "course-1",
            title: "Lab1",
            type: "LAB",
            sortOrder: 1,
          }),
        ]),
      });
    });

    it("creates exams and resolves topicChapters to ExamTopic join records", async () => {
      await POST(makeRequest(validPayload));

      expect(mockPrisma.exam.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          courseId: "course-1",
          title: "Midterm",
          type: "MIDTERM",
          sortOrder: 0,
        }),
      });

      expect(mockPrisma.examTopic.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          { examId: "exam-1", topicId: "topic-1" },
          { examId: "exam-1", topicId: "topic-2" },
        ]),
      });
    });

    it("sets default statuses: topic=NOT_STARTED, assignment=PENDING, exam=UPCOMING, course=ACTIVE", async () => {
      // Default statuses are handled by Prisma schema defaults.
      // Verify we don't override them by checking we don't pass status fields.
      await POST(makeRequest(validPayload));

      const courseCreateCall = mockPrisma.course.create.mock.calls[0][0];
      expect(courseCreateCall.data).not.toHaveProperty("status");

      const topicCreateCall = mockPrisma.topic.createMany.mock.calls[0][0];
      for (const t of topicCreateCall.data) {
        expect(t).not.toHaveProperty("status");
      }

      const assignmentCreateCall = mockPrisma.assignment.createMany.mock.calls[0][0];
      for (const a of assignmentCreateCall.data) {
        expect(a).not.toHaveProperty("status");
      }

      const examCreateCall = mockPrisma.exam.create.mock.calls[0][0];
      expect(examCreateCall.data).not.toHaveProperty("status");
    });

    it("wraps everything in a $transaction", async () => {
      await POST(makeRequest(validPayload));

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.$transaction).toHaveBeenCalledWith(expect.any(Function));
    });
  });

  describe("edge cases", () => {
    it("creates course with empty topics/assignments/exams arrays", async () => {
      const payload = { code: "CS101", title: "Intro to CS" };
      mockPrisma.topic.findMany.mockResolvedValue([]);

      const res = await POST(makeRequest(payload));
      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data).toMatchObject({
        topicCount: 0,
        assignmentCount: 0,
        examCount: 0,
      });

      expect(mockPrisma.topic.createMany).not.toHaveBeenCalled();
      expect(mockPrisma.assignment.createMany).not.toHaveBeenCalled();
      expect(mockPrisma.exam.create).not.toHaveBeenCalled();
    });

    it("handles exams without topicChapters", async () => {
      const payload = {
        code: "CS101",
        title: "Intro to CS",
        topics: [{ title: "Intro", chapter: "1" }],
        exams: [{ title: "Final", type: "final" }],
      };
      mockPrisma.topic.findMany.mockResolvedValue([
        { id: "topic-1", chapter: "1" },
      ]);

      const res = await POST(makeRequest(payload));
      expect(res.status).toBe(201);
      expect(mockPrisma.examTopic.createMany).not.toHaveBeenCalled();
    });

    it("handles topics without assignedDate", async () => {
      const payload = {
        code: "CS101",
        title: "Intro to CS",
        topics: [{ title: "Intro", chapter: "1" }],
      };
      mockPrisma.topic.findMany.mockResolvedValue([
        { id: "topic-1", chapter: "1" },
      ]);

      const res = await POST(makeRequest(payload));
      expect(res.status).toBe(201);

      expect(mockPrisma.topic.createMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            title: "Intro",
            chapter: "1",
            assignedDate: null,
          }),
        ],
      });
    });
  });
});
