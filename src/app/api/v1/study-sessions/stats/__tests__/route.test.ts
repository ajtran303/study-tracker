import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  studySession: {
    aggregate: vi.fn(),
    groupBy: vi.fn(),
  },
  course: {
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

type NextRequestInit = ConstructorParameters<typeof NextRequest>[1];

function makeRequest(url: string, options?: RequestInit) {
  return new NextRequest(new URL(url, "http://localhost:3000"), options as NextRequestInit);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/study-sessions/stats", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/study-sessions/stats"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns totalMinutes and sessionCount", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.aggregate.mockResolvedValue({
      _sum: { durationMinutes: 150 },
      _count: { id: 3 },
    });
    mockPrisma.studySession.groupBy.mockResolvedValue([]);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/study-sessions/stats"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.totalMinutes).toBe(150);
    expect(body.data.sessionCount).toBe(3);
  });

  it("returns byCourse with name, color, totalMinutes", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.aggregate.mockResolvedValue({
      _sum: { durationMinutes: 150 },
      _count: { id: 3 },
    });
    mockPrisma.studySession.groupBy.mockResolvedValue([
      { courseId: "c1", _sum: { durationMinutes: 90 } },
      { courseId: "c2", _sum: { durationMinutes: 60 } },
    ]);
    mockPrisma.course.findMany.mockResolvedValue([
      { id: "c1", title: "Intro CS", color: "#6366f1" },
      { id: "c2", title: "Math 201", color: "#f59e0b" },
    ]);

    const res = await GET(makeRequest("/api/v1/study-sessions/stats"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.byCourse).toEqual([
      { courseId: "c1", name: "Intro CS", color: "#6366f1", totalMinutes: 90 },
      { courseId: "c2", name: "Math 201", color: "#f59e0b", totalMinutes: 60 },
    ]);
  });

  it("includes 'Unassigned' for sessions without courseId", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.aggregate.mockResolvedValue({
      _sum: { durationMinutes: 120 },
      _count: { id: 2 },
    });
    mockPrisma.studySession.groupBy.mockResolvedValue([
      { courseId: null, _sum: { durationMinutes: 50 } },
      { courseId: "c1", _sum: { durationMinutes: 70 } },
    ]);
    mockPrisma.course.findMany.mockResolvedValue([
      { id: "c1", title: "Intro CS", color: "#6366f1" },
    ]);

    const res = await GET(makeRequest("/api/v1/study-sessions/stats"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.byCourse).toEqual(
      expect.arrayContaining([
        { courseId: null, name: "Unassigned", color: "#9ca3af", totalMinutes: 50 },
      ])
    );
  });

  it("returns empty data for new user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.aggregate.mockResolvedValue({
      _sum: { durationMinutes: null },
      _count: { id: 0 },
    });
    mockPrisma.studySession.groupBy.mockResolvedValue([]);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/study-sessions/stats"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.totalMinutes).toBe(0);
    expect(body.data.sessionCount).toBe(0);
    expect(body.data.byCourse).toEqual([]);
  });
});
