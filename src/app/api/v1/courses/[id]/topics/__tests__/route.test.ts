import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: {
    findFirst: vi.fn(),
  },
  topic: {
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

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/courses/[id]/topics", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/courses/c1/topics"), makeParams("c1"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns topics for the course sorted by chapter", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    const topics = [
      { id: "t1", title: "Arrays", chapter: "1" },
      { id: "t2", title: "Linked Lists", chapter: "2" },
    ];
    mockPrisma.topic.findMany.mockResolvedValue(topics);

    const res = await GET(makeRequest("/api/v1/courses/c1/topics"), makeParams("c1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(topics);
    expect(mockPrisma.topic.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { courseId: "c1" },
        orderBy: { sortOrder: "asc" },
      })
    );
  });
});

describe("POST /api/v1/courses/[id]/topics", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await POST(
      makeRequest("/api/v1/courses/c1/topics", {
        method: "POST",
        body: JSON.stringify({ title: "Arrays", chapter: "1" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(401);
  });

  it("creates a topic and returns 201", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    const created = { id: "t1", title: "Arrays", chapter: "1", courseId: "c1", status: "NOT_STARTED" };
    mockPrisma.topic.create.mockResolvedValue(created);

    const res = await POST(
      makeRequest("/api/v1/courses/c1/topics", {
        method: "POST",
        body: JSON.stringify({ title: "Arrays", chapter: "1" }),
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data).toEqual(created);
    expect(mockPrisma.topic.create).toHaveBeenCalledWith({
      data: { title: "Arrays", chapter: "1", courseId: "c1" },
    });
  });

  it("returns 422 for missing title or chapter", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });

    const res = await POST(
      makeRequest("/api/v1/courses/c1/topics", {
        method: "POST",
        body: JSON.stringify({ title: "Arrays" }), // missing chapter
      }),
      makeParams("c1")
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});
