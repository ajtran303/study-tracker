import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: {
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

describe("GET /api/v1/courses/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/courses/c1"), makeParams("c1"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 404 when course not found or belongs to another user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue(null);

    const res = await GET(makeRequest("/api/v1/courses/c999"), makeParams("c999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("returns the course with topics, assignments, exams", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const course = {
      id: "c1",
      code: "CS101",
      title: "Intro CS",
      topics: [{ id: "t1", title: "Arrays" }],
      assignments: [{ id: "a1", title: "HW1" }],
      exams: [{ id: "e1", title: "Midterm", examTopics: [] }],
    };
    mockPrisma.course.findFirst.mockResolvedValue(course);

    const res = await GET(makeRequest("/api/v1/courses/c1"), makeParams("c1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(course);
    expect(mockPrisma.course.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "c1", userId: "user-1" },
        include: {
          topics: true,
          assignments: true,
          exams: { include: { examTopics: true } },
        },
      })
    );
  });
});

describe("PATCH /api/v1/courses/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await PATCH(
      makeRequest("/api/v1/courses/c1", {
        method: "PATCH",
        body: JSON.stringify({ title: "New Title" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when course not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue(null);

    const res = await PATCH(
      makeRequest("/api/v1/courses/c999", {
        method: "PATCH",
        body: JSON.stringify({ title: "New" }),
      }),
      makeParams("c999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("archives a course (status ARCHIVED)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    mockPrisma.course.update.mockResolvedValue({ id: "c1", status: "ARCHIVED" });

    const res = await PATCH(
      makeRequest("/api/v1/courses/c1", {
        method: "PATCH",
        body: JSON.stringify({ status: "ARCHIVED" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("ARCHIVED");
  });

  it("unarchives a course (status ACTIVE)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1", status: "ARCHIVED" });
    mockPrisma.course.update.mockResolvedValue({ id: "c1", status: "ACTIVE" });

    const res = await PATCH(
      makeRequest("/api/v1/courses/c1", {
        method: "PATCH",
        body: JSON.stringify({ status: "ACTIVE" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("ACTIVE");
  });

  it("updates title, instructor, term", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    const updated = { id: "c1", title: "New Title", instructor: "Dr. X", term: "Spring 2026" };
    mockPrisma.course.update.mockResolvedValue(updated);

    const res = await PATCH(
      makeRequest("/api/v1/courses/c1", {
        method: "PATCH",
        body: JSON.stringify({ title: "New Title", instructor: "Dr. X", term: "Spring 2026" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.course.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { title: "New Title", instructor: "Dr. X", term: "Spring 2026" },
    });
  });

  it("returns 422 for invalid color", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });

    const res = await PATCH(
      makeRequest("/api/v1/courses/c1", {
        method: "PATCH",
        body: JSON.stringify({ color: "not-a-color" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("DELETE /api/v1/courses/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await DELETE(makeRequest("/api/v1/courses/c1", { method: "DELETE" }), makeParams("c1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue(null);

    const res = await DELETE(makeRequest("/api/v1/courses/c999", { method: "DELETE" }), makeParams("c999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("deletes the course and returns 200", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    mockPrisma.course.delete.mockResolvedValue({ id: "c1" });

    const res = await DELETE(makeRequest("/api/v1/courses/c1", { method: "DELETE" }), makeParams("c1"));
    expect(res.status).toBe(200);
    expect(mockPrisma.course.delete).toHaveBeenCalledWith({ where: { id: "c1" } });
  });
});
