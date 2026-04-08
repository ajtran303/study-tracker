import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  studySession: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
  course: {
    findFirst: vi.fn(),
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

describe("GET /api/v1/study-sessions", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/study-sessions"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns study sessions for the user ordered by startedAt desc", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const sessions = [
      { id: "s2", startedAt: "2026-04-07T10:00:00Z", course: null },
      { id: "s1", startedAt: "2026-04-06T10:00:00Z", course: { name: "CS101", color: "#fff" } },
    ];
    mockPrisma.studySession.findMany.mockResolvedValue(sessions);

    const res = await GET(makeRequest("/api/v1/study-sessions"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(sessions);
    expect(mockPrisma.studySession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        orderBy: { startedAt: "desc" },
        include: { course: { select: { title: true, color: true } } },
      })
    );
  });

  it("includes course name and color", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const sessions = [
      { id: "s1", startedAt: "2026-04-06T10:00:00Z", course: { name: "Intro CS", color: "#6366f1" } },
    ];
    mockPrisma.studySession.findMany.mockResolvedValue(sessions);

    const res = await GET(makeRequest("/api/v1/study-sessions"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data[0].course).toEqual({ name: "Intro CS", color: "#6366f1" });
  });

  it("filters by ?courseId", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/study-sessions?courseId=c1"));
    expect(res.status).toBe(200);
    expect(mockPrisma.studySession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", courseId: "c1" },
      })
    );
  });
});

describe("POST /api/v1/study-sessions", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({ startedAt: "2026-04-07T10:00:00Z" }),
      })
    );
    expect(res.status).toBe(401);
  });

  it("creates a study session with all fields and returns 201", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue({ id: "c1", userId: "user-1" });
    const created = {
      id: "s1",
      userId: "user-1",
      courseId: "c1",
      startedAt: "2026-04-07T10:00:00Z",
      endedAt: "2026-04-07T11:00:00Z",
      durationMinutes: 60,
      notes: "Studied arrays",
    };
    mockPrisma.studySession.create.mockResolvedValue(created);

    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({
          startedAt: "2026-04-07T10:00:00Z",
          endedAt: "2026-04-07T11:00:00Z",
          durationMinutes: 60,
          courseId: "c1",
          notes: "Studied arrays",
        }),
      })
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data).toEqual(created);
  });

  it("creates with minimal fields (startedAt only)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const created = { id: "s1", userId: "user-1", startedAt: "2026-04-07T10:00:00Z" };
    mockPrisma.studySession.create.mockResolvedValue(created);

    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({ startedAt: "2026-04-07T10:00:00Z" }),
      })
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data).toEqual(created);
  });

  it("auto-computes durationMinutes from startedAt and endedAt if not provided", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.create.mockResolvedValue({ id: "s1" });

    await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({
          startedAt: "2026-04-07T10:00:00Z",
          endedAt: "2026-04-07T11:30:00Z",
        }),
      })
    );

    expect(mockPrisma.studySession.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          durationMinutes: 90,
        }),
      })
    );
  });

  it("returns 422 when startedAt is missing", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);

    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({ notes: "no start" }),
      })
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 422 when durationMinutes > 1440", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);

    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({
          startedAt: "2026-04-07T10:00:00Z",
          durationMinutes: 1441,
        }),
      })
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 when courseId doesn't exist or belong to user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findFirst.mockResolvedValue(null);

    const res = await POST(
      makeRequest("/api/v1/study-sessions", {
        method: "POST",
        body: JSON.stringify({
          startedAt: "2026-04-07T10:00:00Z",
          courseId: "nonexistent",
        }),
      })
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });
});
