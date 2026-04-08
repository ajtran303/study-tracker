import { describe, it, expect, beforeEach } from "vitest";
import { CreateStudySessionSchema } from "@/lib/schemas/study-session";

// ---------------------------------------------------------------------------
// In-memory store simulating study session creation and stats queries
// ---------------------------------------------------------------------------

interface MockStudySession {
  id: string;
  userId: string;
  courseId: string | null;
  startedAt: Date;
  endedAt: Date | null;
  durationMinutes: number | null;
  notes: string | null;
}

function createStore() {
  const sessions: MockStudySession[] = [];
  let idCounter = 0;
  const nextId = () => `session-${++idCounter}`;

  return {
    sessions,

    // Simulate POST /api/v1/study-sessions
    createSession(userId: string, rawBody: unknown) {
      const parsed = CreateStudySessionSchema.parse(rawBody);
      const session: MockStudySession = {
        id: nextId(),
        userId,
        courseId: parsed.courseId ?? null,
        startedAt: new Date(parsed.startedAt),
        endedAt: parsed.endedAt ? new Date(parsed.endedAt) : null,
        durationMinutes: parsed.durationMinutes ?? null,
        notes: parsed.notes ?? null,
      };
      sessions.push(session);
      return session;
    },

    // Simulate daily overview: total minutes studied today
    getDailyMinutes(userId: string, date: Date) {
      const dayStart = new Date(date);
      dayStart.setUTCHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

      return sessions
        .filter(
          (s) =>
            s.userId === userId &&
            s.startedAt >= dayStart &&
            s.startedAt < dayEnd
        )
        .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);
    },

    // Simulate 7-day average
    getWeeklyAverage(userId: string, endDate: Date) {
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);
      const start = new Date(end);
      start.setUTCDate(start.getUTCDate() - 6);
      start.setUTCHours(0, 0, 0, 0);

      const totalMinutes = sessions
        .filter(
          (s) =>
            s.userId === userId &&
            s.startedAt >= start &&
            s.startedAt <= end
        )
        .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);

      return Math.round((totalMinutes / 7) * 10) / 10;
    },

    // Simulate streak: consecutive days with at least one session
    getStreak(userId: string, asOf: Date) {
      const userSessions = sessions.filter((s) => s.userId === userId);
      if (userSessions.length === 0) return 0;

      // Get unique study days
      const studyDays = new Set<string>();
      for (const s of userSessions) {
        const d = new Date(s.startedAt);
        studyDays.add(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`);
      }

      // Count backwards from asOf
      let streak = 0;
      const cursor = new Date(asOf);
      cursor.setUTCHours(0, 0, 0, 0);

      while (true) {
        const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`;
        if (studyDays.has(key)) {
          streak++;
          cursor.setUTCDate(cursor.getUTCDate() - 1);
        } else {
          break;
        }
      }

      return streak;
    },

    // Simulate analytics heat map: per-day minutes over a date range
    getHeatMap(userId: string, startDate: Date, endDate: Date) {
      const map: Record<string, number> = {};
      const cursor = new Date(startDate);
      cursor.setUTCHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);

      while (cursor <= end) {
        const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`;
        const dayStart = new Date(cursor);
        const dayEnd = new Date(cursor);
        dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

        map[key] = sessions
          .filter(
            (s) =>
              s.userId === userId &&
              s.startedAt >= dayStart &&
              s.startedAt < dayEnd
          )
          .reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);

        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      return map;
    },

    // Simulate analytics by-course: total minutes per course
    getByCourse(userId: string) {
      const map: Record<string, number> = {};
      for (const s of sessions.filter((s) => s.userId === userId)) {
        const key = s.courseId ?? "uncategorized";
        map[key] = (map[key] ?? 0) + (s.durationMinutes ?? 0);
      }
      return map;
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Integration: Study Sessions -> Daily -> Analytics", () => {
  let store: ReturnType<typeof createStore>;
  const userId = "user-1";

  beforeEach(() => {
    store = createStore();
  });

  it("creating study sessions updates today's minutes in daily overview", () => {
    const today = new Date("2026-04-07T10:00:00Z");

    store.createSession(userId, {
      startedAt: "2026-04-07T10:00:00Z",
      endedAt: "2026-04-07T10:30:00Z",
      durationMinutes: 30,
    });

    store.createSession(userId, {
      startedAt: "2026-04-07T14:00:00Z",
      endedAt: "2026-04-07T15:00:00Z",
      durationMinutes: 60,
    });

    expect(store.getDailyMinutes(userId, today)).toBe(90);
  });

  it("sessions over multiple days produces correct 7-day average", () => {
    // Create sessions over 7 days: Mon=60, Tue=0, Wed=90, Thu=30, Fri=45, Sat=0, Sun=120
    const days = [
      { date: "2026-04-01T10:00:00Z", minutes: 60 },
      { date: "2026-04-03T10:00:00Z", minutes: 90 },
      { date: "2026-04-04T10:00:00Z", minutes: 30 },
      { date: "2026-04-05T10:00:00Z", minutes: 45 },
      { date: "2026-04-07T10:00:00Z", minutes: 120 },
    ];

    for (const d of days) {
      store.createSession(userId, {
        startedAt: d.date,
        durationMinutes: d.minutes,
      });
    }

    // Total: 60 + 90 + 30 + 45 + 120 = 345, average = 345/7 ~= 49.3
    const avg = store.getWeeklyAverage(userId, new Date("2026-04-07T23:59:59Z"));
    expect(avg).toBeCloseTo(49.3, 0);
  });

  it("streak counts consecutive days and breaks on gaps", () => {
    // Study on Apr 5, 6, 7 (consecutive)
    store.createSession(userId, { startedAt: "2026-04-05T10:00:00Z", durationMinutes: 30 });
    store.createSession(userId, { startedAt: "2026-04-06T10:00:00Z", durationMinutes: 30 });
    store.createSession(userId, { startedAt: "2026-04-07T10:00:00Z", durationMinutes: 30 });

    expect(store.getStreak(userId, new Date("2026-04-07T23:00:00Z"))).toBe(3);

    // Add a session on Apr 3 (gap on Apr 4 breaks the streak)
    store.createSession(userId, { startedAt: "2026-04-03T10:00:00Z", durationMinutes: 30 });

    // Streak from Apr 7 backwards should still be 3 (gap on Apr 4)
    expect(store.getStreak(userId, new Date("2026-04-07T23:00:00Z"))).toBe(3);
  });

  it("analytics heat map reflects sessions with correct per-day minutes", () => {
    store.createSession(userId, { startedAt: "2026-04-05T08:00:00Z", durationMinutes: 45 });
    store.createSession(userId, { startedAt: "2026-04-05T14:00:00Z", durationMinutes: 30 });
    store.createSession(userId, { startedAt: "2026-04-06T10:00:00Z", durationMinutes: 60 });
    store.createSession(userId, { startedAt: "2026-04-07T10:00:00Z", durationMinutes: 20 });

    const heatMap = store.getHeatMap(
      userId,
      new Date("2026-04-05T00:00:00Z"),
      new Date("2026-04-07T23:59:59Z")
    );

    expect(heatMap["2026-04-05"]).toBe(75); // 45 + 30
    expect(heatMap["2026-04-06"]).toBe(60);
    expect(heatMap["2026-04-07"]).toBe(20);
  });

  it("analytics by-course sums correctly", () => {
    store.createSession(userId, {
      startedAt: "2026-04-07T10:00:00Z",
      durationMinutes: 45,
      courseId: "course-a",
    });
    store.createSession(userId, {
      startedAt: "2026-04-07T12:00:00Z",
      durationMinutes: 30,
      courseId: "course-a",
    });
    store.createSession(userId, {
      startedAt: "2026-04-07T14:00:00Z",
      durationMinutes: 60,
      courseId: "course-b",
    });
    store.createSession(userId, {
      startedAt: "2026-04-07T16:00:00Z",
      durationMinutes: 15,
    });

    const byCourse = store.getByCourse(userId);
    expect(byCourse["course-a"]).toBe(75);
    expect(byCourse["course-b"]).toBe(60);
    expect(byCourse["uncategorized"]).toBe(15);
  });
});
