import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: { findMany: vi.fn() },
  flashcard: { count: vi.fn() },
  studySession: { findMany: vi.fn(), aggregate: vi.fn() },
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

function setupEmptyMocks() {
  mockPrisma.course.findMany.mockResolvedValue([]);
  mockPrisma.flashcard.count.mockResolvedValue(0);
  mockPrisma.studySession.findMany.mockResolvedValue([]);
  mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });
}

describe("GET /api/v1/daily", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/daily"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns upcoming deadlines within next 7 days", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "PENDING", type: "HOMEWORK" },
        ],
        exams: [
          { id: "e1", title: "Quiz", dueDate: new Date("2026-04-12"), status: "UPCOMING", type: "QUIZ" },
        ],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.deadlines).toHaveLength(2);
    expect(body.data.deadlines[0].title).toBe("HW1");
    expect(body.data.deadlines[1].title).toBe("Quiz");
  });

  it("excludes items more than 7 days out", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "PENDING", type: "HOMEWORK" },
          { id: "a2", title: "HW2", dueDate: new Date("2026-04-20"), status: "PENDING", type: "HOMEWORK" },
        ],
        exams: [],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.deadlines).toHaveLength(1);
    expect(body.data.deadlines[0].title).toBe("HW1");
  });

  it("returns topics with status=STARTED", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [
          { id: "t1", title: "Arrays", status: "STARTED", chapter: "1", sortOrder: 0 },
          { id: "t2", title: "Linked Lists", status: "NOT_STARTED", chapter: "2", sortOrder: 1 },
          { id: "t3", title: "Trees", status: "DONE", chapter: "3", sortOrder: 2 },
        ],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.inProgressTopics).toHaveLength(1);
    expect(body.data.inProgressTopics[0].title).toBe("Arrays");
    expect(body.data.inProgressTopics[0].courseName).toBe("Intro CS");
  });

  it("next topic uses sortOrder not alphabetical chapter — chapter '2' before '10' when imported first", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [
          // Imported in this order: "2", "2.1", "2.2", "10"
          // Alphabetical string sort would give: "10", "2", "2.1", "2.2"
          // sortOrder preserves import order
          { id: "t1", title: "Chapter 2", status: "NOT_STARTED", chapter: "2", sortOrder: 0 },
          { id: "t2", title: "Chapter 2.1", status: "NOT_STARTED", chapter: "2.1", sortOrder: 1 },
          { id: "t3", title: "Chapter 2.2", status: "NOT_STARTED", chapter: "2.2", sortOrder: 2 },
          { id: "t4", title: "Chapter 10", status: "NOT_STARTED", chapter: "10", sortOrder: 3 },
        ],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    // First NOT_STARTED topic by sortOrder is "2", not "10" (which would come first alphabetically)
    expect(body.data.nextTopics[0].chapter).toBe("2");
    expect(body.data.nextTopics[0].title).toBe("Chapter 2");
  });

  it("returns SRS due count for exam-scoped flashcards", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(5);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: null } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.srsDueCount).toBe(5);
  });

  it("returns today's study minutes", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);
    mockPrisma.studySession.findMany.mockResolvedValue([]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: 45 } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.stats.todayMinutes).toBe(45);
  });

  it("returns 7-day average study minutes", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);

    // Sessions over 7 days, each 60 min = 420 total / 7 = 60 average
    mockPrisma.studySession.findMany.mockResolvedValue([
      { startedAt: new Date("2026-04-01"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-02"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-03"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-04"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-05"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-06"), durationMinutes: 60 },
      { startedAt: new Date("2026-04-07"), durationMinutes: 60 },
    ]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: 60 } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.stats.weekAverage).toBe(60);
  });

  it("calculates streak as consecutive days with study sessions", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        title: "Intro CS",
        color: "#ff0000",
        code: "CS101",
        assignments: [],
        exams: [],
        topics: [],
      },
    ]);
    mockPrisma.flashcard.count.mockResolvedValue(0);

    // Consecutive days: Apr 7, 6, 5 = streak of 3
    mockPrisma.studySession.findMany.mockResolvedValue([
      { startedAt: new Date("2026-04-07T10:00:00Z"), durationMinutes: 30 },
      { startedAt: new Date("2026-04-06T10:00:00Z"), durationMinutes: 30 },
      { startedAt: new Date("2026-04-05T10:00:00Z"), durationMinutes: 30 },
      { startedAt: new Date("2026-04-03T10:00:00Z"), durationMinutes: 30 }, // gap on Apr 4
    ]);
    mockPrisma.studySession.aggregate.mockResolvedValue({ _sum: { durationMinutes: 30 } });

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.stats.streak).toBe(3);
  });

  it("streak is 0 for new user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    setupEmptyMocks();

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data.stats.streak).toBe(0);
  });

  it("returns all zeros for empty data", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    setupEmptyMocks();

    const res = await GET(makeRequest("/api/v1/daily"));
    const body = await res.json();
    expect(body.data).toMatchObject({
      deadlines: [],
      inProgressTopics: [],
      srsDueCount: 0,
      stats: {
        todayMinutes: 0,
        weekAverage: 0,
        streak: 0,
      },
    });
  });
});
