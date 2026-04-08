import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Fetch active courses with assignments, exams, and topics
  const courses = await prisma.course.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: {
      assignments: true,
      exams: true,
      topics: true,
    },
  });

  // Deadlines within 7 days, not done
  type DeadlineItem = {
    id: string;
    kind: "assignment" | "exam";
    title: string;
    dueDate: Date | null;
    courseName: string;
    courseColor: string;
    type: string;
  };

  const deadlines: DeadlineItem[] = [];
  for (const course of courses) {
    for (const a of course.assignments) {
      if (a.status === "DONE") continue;
      if (!a.dueDate || a.dueDate > in7Days || a.dueDate < now) continue;
      deadlines.push({
        id: a.id,
        kind: "assignment",
        title: a.title,
        dueDate: a.dueDate,
        courseName: course.title,
        courseColor: course.color,
        type: a.type,
      });
    }
    for (const e of course.exams) {
      if (e.status === "COMPLETED") continue;
      if (!e.dueDate || e.dueDate > in7Days || e.dueDate < now) continue;
      deadlines.push({
        id: e.id,
        kind: "exam",
        title: e.title,
        dueDate: e.dueDate,
        courseName: course.title,
        courseColor: course.color,
        type: e.type,
      });
    }
  }
  deadlines.sort((a, b) => {
    if (!a.dueDate || !b.dueDate) return 0;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  // In-progress topics + next topic per course
  type TopicItem = { id: string; title: string; courseName: string; courseColor: string; courseId: string; chapter: string; courseCode: string };
  const inProgressTopics: TopicItem[] = [];
  const nextTopics: TopicItem[] = [];

  for (const course of courses) {
    const sorted = [...course.topics].sort((a, b) => a.sortOrder - b.sortOrder);
    for (const t of sorted) {
      if (t.status === "STARTED") {
        inProgressTopics.push({
          id: t.id,
          title: t.title,
          courseName: course.title,
          courseColor: course.color,
          courseId: course.id,
          chapter: t.chapter,
          courseCode: course.code,
        });
      }
    }
    // First NOT_STARTED topic for this course (lowest chapter)
    const next = sorted.find((t) => t.status === "NOT_STARTED");
    if (next) {
      nextTopics.push({
        id: next.id,
        title: next.title,
        courseName: course.title,
        courseColor: course.color,
        courseId: course.id,
        chapter: next.chapter,
        courseCode: course.code,
      });
    }
  }

  // SRS due count: flashcards where (nextReviewAt IS NULL OR <= now) AND topic has UPCOMING exam link AND ACTIVE course
  const srsDueCount = await prisma.flashcard.count({
    where: {
      OR: [{ nextReviewAt: null }, { nextReviewAt: { lte: now } }],
      topic: {
        examTopics: { some: { exam: { status: "UPCOMING" } } },
        course: { userId: user.id, status: "ACTIVE" },
      },
    },
  });

  // Today's study minutes
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const todayAgg = await prisma.studySession.aggregate({
    where: {
      userId: user.id,
      startedAt: { gte: todayStart, lt: todayEnd },
    },
    _sum: { durationMinutes: true },
  });
  const todayMinutes = todayAgg._sum.durationMinutes || 0;

  // 7-day sessions for average and streak
  const sevenDaysAgo = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sessions = await prisma.studySession.findMany({
    where: {
      userId: user.id,
      startedAt: { gte: sevenDaysAgo },
    },
    select: { startedAt: true, durationMinutes: true },
    orderBy: { startedAt: "desc" },
  });

  // Week average
  const totalWeekMinutes = sessions.reduce((sum: number, s: { durationMinutes: number | null }) => sum + (s.durationMinutes || 0), 0);
  const weekAverage = Math.round(totalWeekMinutes / 7);

  // Streak: consecutive days backwards from today
  const studyDaySet = new Set<string>();
  for (const s of sessions) {
    const d = new Date(s.startedAt);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    studyDaySet.add(key);
  }

  let streak = 0;
  const checkDate = new Date(now);
  for (let i = 0; i < 365; i++) {
    const key = `${checkDate.getUTCFullYear()}-${String(checkDate.getUTCMonth() + 1).padStart(2, "0")}-${String(checkDate.getUTCDate()).padStart(2, "0")}`;
    if (studyDaySet.has(key)) {
      streak++;
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
    } else {
      break;
    }
  }

  return successResponse({
    deadlines,
    inProgressTopics,
    nextTopics,
    srsDueCount,
    stats: {
      todayMinutes,
      weekAverage,
      streak,
    },
  });
}
