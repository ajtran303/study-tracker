import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  exam: {
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET, PATCH, DELETE } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

type NextRequestInit = ConstructorParameters<typeof NextRequest>[1];

function makeRequest(url: string, options?: RequestInit) {
  return new NextRequest(new URL(url, "http://localhost:3000"), options as NextRequestInit);
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/exams/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/exams/e1"), makeParams("e1"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns exam with linked topics via ExamTopic", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const exam = {
      id: "e1",
      title: "Midterm",
      type: "MIDTERM",
      status: "UPCOMING",
      examTopics: [
        { id: "et1", topic: { id: "t1", title: "Arrays" } },
        { id: "et2", topic: { id: "t2", title: "Linked Lists" } },
      ],
    };
    mockPrisma.exam.findFirst.mockResolvedValue(exam);

    const res = await GET(makeRequest("/api/v1/exams/e1"), makeParams("e1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(exam);
    expect(mockPrisma.exam.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "e1", course: { userId: "user-1" } },
        include: {
          examTopics: { include: { topic: true } },
        },
      })
    );
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue(null);

    const res = await GET(makeRequest("/api/v1/exams/e999"), makeParams("e999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("PATCH /api/v1/exams/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await PATCH(
      makeRequest("/api/v1/exams/e1", {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      }),
      makeParams("e1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue(null);

    const res = await PATCH(
      makeRequest("/api/v1/exams/e999", {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      }),
      makeParams("e999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("marks as COMPLETED", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue({ id: "e1", status: "UPCOMING" });
    mockPrisma.exam.update.mockResolvedValue({ id: "e1", status: "COMPLETED" });

    const res = await PATCH(
      makeRequest("/api/v1/exams/e1", {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      }),
      makeParams("e1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("COMPLETED");
  });

  it("marks back as UPCOMING", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue({ id: "e1", status: "COMPLETED" });
    mockPrisma.exam.update.mockResolvedValue({ id: "e1", status: "UPCOMING" });

    const res = await PATCH(
      makeRequest("/api/v1/exams/e1", {
        method: "PATCH",
        body: JSON.stringify({ status: "UPCOMING" }),
      }),
      makeParams("e1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("UPCOMING");
  });

  it("updates title, dueDate", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue({ id: "e1", status: "UPCOMING" });
    const updated = { id: "e1", title: "Final Exam", dueDate: "2026-05-20T00:00:00.000Z" };
    mockPrisma.exam.update.mockResolvedValue(updated);

    const res = await PATCH(
      makeRequest("/api/v1/exams/e1", {
        method: "PATCH",
        body: JSON.stringify({ title: "Final Exam", dueDate: "2026-05-20T00:00:00.000Z" }),
      }),
      makeParams("e1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.exam.update).toHaveBeenCalledWith({
      where: { id: "e1" },
      data: { title: "Final Exam", dueDate: "2026-05-20T00:00:00.000Z" },
    });
  });
});

describe("DELETE /api/v1/exams/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await DELETE(makeRequest("/api/v1/exams/e1", { method: "DELETE" }), makeParams("e1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue(null);

    const res = await DELETE(makeRequest("/api/v1/exams/e999", { method: "DELETE" }), makeParams("e999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("deletes the exam", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.exam.findFirst.mockResolvedValue({ id: "e1" });
    mockPrisma.exam.delete.mockResolvedValue({ id: "e1" });

    const res = await DELETE(makeRequest("/api/v1/exams/e1", { method: "DELETE" }), makeParams("e1"));
    expect(res.status).toBe(200);
    expect(mockPrisma.exam.delete).toHaveBeenCalledWith({ where: { id: "e1" } });
  });
});
