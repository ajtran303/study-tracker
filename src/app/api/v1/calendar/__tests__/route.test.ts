import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: { findMany: vi.fn() },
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
});

describe("GET /api/v1/calendar", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns events within ?start= and ?end= date range", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        topics: [
          { id: "t1", title: "Arrays", assignedDate: new Date("2026-04-10") },
        ],
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-15") },
        ],
        exams: [
          { id: "e1", title: "Midterm", dueDate: new Date("2026-04-20") },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    const body = await res.json();
    expect(body.data).toHaveLength(3);
  });

  it("returns 422 when start is after end", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const res = await GET(makeRequest("/api/v1/calendar?start=2026-05-01&end=2026-04-01"));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("includes topic events (assignedDate), assignment events (dueDate), exam events (dueDate)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        topics: [
          { id: "t1", title: "Arrays", assignedDate: new Date("2026-04-10") },
        ],
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-15") },
        ],
        exams: [
          { id: "e1", title: "Midterm", dueDate: new Date("2026-04-20") },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    const body = await res.json();
    const types = body.data.map((e: any) => e.type);
    expect(types).toContain("topic");
    expect(types).toContain("assignment");
    expect(types).toContain("exam");
  });

  it("each event has type, title, date, courseName, courseColor", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        topics: [],
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-15") },
        ],
        exams: [],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    const body = await res.json();
    const event = body.data[0];
    expect(event).toMatchObject({
      type: "assignment",
      title: "HW1",
      date: new Date("2026-04-15").toISOString(),
      courseName: "Intro CS",
      courseColor: "#ff0000",
      courseCode: "CS101",
      id: "a1",
    });
  });

  it("only includes ACTIVE courses", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    expect(res.status).toBe(200);
    expect(mockPrisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: "user-1", status: "ACTIVE" }),
      })
    );
  });

  it("returns empty array when no events in range", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        topics: [],
        assignments: [],
        exams: [],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    const body = await res.json();
    expect(body.data).toEqual([]);
  });

  it("sorts by date ascending", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        topics: [
          { id: "t1", title: "Topic Late", assignedDate: new Date("2026-04-25") },
        ],
        assignments: [
          { id: "a1", title: "HW Early", dueDate: new Date("2026-04-05") },
        ],
        exams: [
          { id: "e1", title: "Exam Mid", dueDate: new Date("2026-04-15") },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/calendar?start=2026-04-01&end=2026-04-30"));
    const body = await res.json();
    expect(body.data[0].title).toBe("HW Early");
    expect(body.data[1].title).toBe("Exam Mid");
    expect(body.data[2].title).toBe("Topic Late");
  });
});
