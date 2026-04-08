import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  studySession: { findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

function makeRequest(url: string) {
  return new NextRequest(new URL(url, "http://localhost:3000"));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-04-07T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/v1/analytics", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/analytics"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns study time by course with name and color", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findMany.mockResolvedValue([
      { courseId: "c1", durationMinutes: 60, startedAt: new Date("2026-04-05"), course: { id: "c1", title: "Intro CS", color: "#ff0000" } },
      { courseId: "c1", durationMinutes: 30, startedAt: new Date("2026-04-06"), course: { id: "c1", title: "Intro CS", color: "#ff0000" } },
      { courseId: "c2", durationMinutes: 45, startedAt: new Date("2026-04-06"), course: { id: "c2", title: "Physics", color: "#00ff00" } },
    ]);

    const res = await GET(makeRequest("/api/v1/analytics"));
    const body = await res.json();
    const byCourse = body.data.byCourse;

    expect(byCourse).toContainEqual({ courseId: "c1", courseName: "Intro CS", courseColor: "#ff0000", totalMinutes: 90 });
    expect(byCourse).toContainEqual({ courseId: "c2", courseName: "Physics", courseColor: "#00ff00", totalMinutes: 45 });
  });

  it("returns study time by day of week (Mon-Sun)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    // Mon Apr 6 2026 and Tue Apr 7 2026
    mockPrisma.studySession.findMany.mockResolvedValue([
      { courseId: "c1", durationMinutes: 60, startedAt: new Date("2026-04-06T10:00:00Z"), course: { id: "c1", title: "CS", color: "#f00" } },
      { courseId: "c1", durationMinutes: 30, startedAt: new Date("2026-04-07T10:00:00Z"), course: { id: "c1", title: "CS", color: "#f00" } },
    ]);

    const res = await GET(makeRequest("/api/v1/analytics"));
    const body = await res.json();
    const byDay = body.data.byDayOfWeek;

    // Array of 7 elements, index 0 = Mon, index 1 = Tue
    expect(byDay).toHaveLength(7);
    expect(byDay[0].minutes).toBeGreaterThan(0); // Monday
    expect(byDay[1].minutes).toBeGreaterThan(0); // Tuesday
  });

  it("returns heat map data (minutes per day for last 90 days, zero-filled)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findMany.mockResolvedValue([
      { courseId: "c1", durationMinutes: 45, startedAt: new Date("2026-04-05T10:00:00Z"), course: { id: "c1", title: "CS", color: "#f00" } },
    ]);

    const res = await GET(makeRequest("/api/v1/analytics"));
    const body = await res.json();
    const heatMap = body.data.heatMap;

    expect(heatMap).toHaveLength(90);
    // Check zero-filled
    const apr5 = heatMap.find((d: any) => d.date === "2026-04-05");
    expect(apr5.minutes).toBe(45);
    // Random empty day should be 0
    const apr1 = heatMap.find((d: any) => d.date === "2026-04-01");
    expect(apr1.minutes).toBe(0);
  });

  it("returns empty/zero data for new user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/analytics"));
    const body = await res.json();

    expect(body.data.byCourse).toEqual([]);
    expect(body.data.byDayOfWeek).toHaveLength(7);
    expect(body.data.byDayOfWeek.every((d: any) => d.minutes === 0)).toBe(true);
    expect(body.data.heatMap).toHaveLength(90);
    expect(body.data.heatMap.every((d: any) => d.minutes === 0)).toBe(true);
  });

  it("includes sessions without courseId as 'Unassigned'", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findMany.mockResolvedValue([
      { courseId: null, durationMinutes: 30, startedAt: new Date("2026-04-05T10:00:00Z"), course: null },
    ]);

    const res = await GET(makeRequest("/api/v1/analytics"));
    const body = await res.json();
    const byCourse = body.data.byCourse;

    expect(byCourse).toContainEqual(
      expect.objectContaining({ courseId: null, courseName: "Unassigned", totalMinutes: 30 })
    );
  });
});
