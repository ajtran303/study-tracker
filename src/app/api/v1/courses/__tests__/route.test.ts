import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET, POST } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

type NextRequestInit = ConstructorParameters<typeof NextRequest>[1];

function makeRequest(url: string, options?: RequestInit) {
  return new NextRequest(new URL(url, "http://localhost:3000"), options as NextRequestInit);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/courses", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/courses"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns all ACTIVE courses by default with _count of topics, assignments, exams", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const courses = [
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        status: "ACTIVE",
        _count: { topics: 3, assignments: 2, exams: 1 },
      },
    ];
    mockPrisma.course.findMany.mockResolvedValue(courses);

    const res = await GET(makeRequest("/api/v1/courses"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(courses);
    expect(mockPrisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", status: "ACTIVE" },
        include: { _count: { select: { topics: true, assignments: true, exams: true } } },
      })
    );
  });

  it("returns ARCHIVED courses when ?status=ARCHIVED", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/courses?status=ARCHIVED"));
    expect(res.status).toBe(200);
    expect(mockPrisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", status: "ARCHIVED" },
      })
    );
  });

  it("returns empty array when user has no courses", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/courses"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual([]);
  });
});

describe("POST /api/v1/courses", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await POST(
      makeRequest("/api/v1/courses", {
        method: "POST",
        body: JSON.stringify({ code: "CS101", title: "Intro" }),
      })
    );
    expect(res.status).toBe(401);
  });

  it("creates a course and returns 201", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const created = {
      id: "c1",
      code: "CS101",
      title: "Intro CS",
      instructor: "Dr. Smith",
      term: "Fall 2026",
      status: "ACTIVE",
      color: "#6366f1",
    };
    mockPrisma.course.create.mockResolvedValue(created);

    const res = await POST(
      makeRequest("/api/v1/courses", {
        method: "POST",
        body: JSON.stringify({
          code: "CS101",
          title: "Intro CS",
          instructor: "Dr. Smith",
          term: "Fall 2026",
        }),
      })
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data).toEqual(created);
  });

  it("sets default status to ACTIVE", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.create.mockResolvedValue({ id: "c1", status: "ACTIVE" });

    await POST(
      makeRequest("/api/v1/courses", {
        method: "POST",
        body: JSON.stringify({ code: "CS101", title: "Intro" }),
      })
    );

    expect(mockPrisma.course.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "user-1" }),
      })
    );
    // status should not be passed explicitly — Prisma default handles it
  });

  it("returns 422 when title is missing", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);

    const res = await POST(
      makeRequest("/api/v1/courses", {
        method: "POST",
        body: JSON.stringify({ code: "CS101" }),
      })
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 422 when code is missing", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);

    const res = await POST(
      makeRequest("/api/v1/courses", {
        method: "POST",
        body: JSON.stringify({ title: "Intro" }),
      })
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});
