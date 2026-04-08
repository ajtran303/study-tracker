import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const now = new Date();
  const ninetyDaysAgo = new Date(now);
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 89);
  ninetyDaysAgo.setHours(0, 0, 0, 0);

  const sessions = await prisma.studySession.findMany({
    where: { userId: user.id },
    include: { course: { select: { id: true, title: true, color: true } } },
  });

  // byCourse
  const courseMap = new Map<string | null, { courseName: string; courseColor: string; totalMinutes: number }>();
  for (const s of sessions) {
    const key = s.courseId;
    const existing = courseMap.get(key);
    const mins = s.durationMinutes || 0;
    if (existing) {
      existing.totalMinutes += mins;
    } else {
      courseMap.set(key, {
        courseName: s.course?.title || "Unassigned",
        courseColor: s.course?.color || "#888888",
        totalMinutes: mins,
      });
    }
  }
  const byCourse = Array.from(courseMap.entries()).map(([courseId, data]) => ({
    courseId,
    ...data,
  }));

  // byDayOfWeek (0=Mon, 6=Sun)
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayTotals = [0, 0, 0, 0, 0, 0, 0];
  const dayWeekCounts = [0, 0, 0, 0, 0, 0, 0];

  // Track which weeks each day of week appears in
  const dayWeekSets: Set<string>[] = Array.from({ length: 7 }, () => new Set());

  for (const s of sessions) {
    const d = new Date(s.startedAt);
    const jsDay = d.getUTCDay(); // 0=Sun
    const monBasedDay = (jsDay + 6) % 7; // 0=Mon
    const mins = s.durationMinutes || 0;
    dayTotals[monBasedDay] += mins;

    // Week identifier
    const weekStart = new Date(d);
    weekStart.setUTCDate(weekStart.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const weekKey = weekStart.toISOString().slice(0, 10);
    dayWeekSets[monBasedDay].add(weekKey);
  }

  const byDayOfWeek = dayNames.map((name, i) => ({
    day: name,
    minutes: dayWeekSets[i].size > 0 ? Math.round(dayTotals[i] / dayWeekSets[i].size) : 0,
  }));

  // heatMap: last 90 days, zero-filled
  const heatMap: { date: string; minutes: number }[] = [];
  const sessionsByDate = new Map<string, number>();
  for (const s of sessions) {
    const d = new Date(s.startedAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    sessionsByDate.set(key, (sessionsByDate.get(key) || 0) + (s.durationMinutes || 0));
  }

  for (let i = 89; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    heatMap.push({ date: key, minutes: sessionsByDate.get(key) || 0 });
  }

  // Summary stats
  const todayStart = new Date(now);
  todayStart.setUTCHours(0, 0, 0, 0);
  const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(todayStart.getTime() - 29 * 24 * 60 * 60 * 1000);

  let todayMinutes = 0;
  let weekMinutes = 0;
  let monthMinutes = 0;
  for (const s of sessions) {
    const t = new Date(s.startedAt);
    const mins = s.durationMinutes || 0;
    if (t >= todayStart) todayMinutes += mins;
    if (t >= weekStart) weekMinutes += mins;
    if (t >= monthStart) monthMinutes += mins;
  }

  return successResponse({ byCourse, byDayOfWeek, heatMap, stats: { todayMinutes, weekMinutes, monthMinutes } });
}
