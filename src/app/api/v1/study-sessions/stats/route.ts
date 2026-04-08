import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const aggregation = await prisma.studySession.aggregate({
    where: { userId: user.id },
    _sum: { durationMinutes: true },
    _count: { id: true },
  });

  const totalMinutes = aggregation._sum.durationMinutes ?? 0;
  const sessionCount = aggregation._count.id;

  const groups = await prisma.studySession.groupBy({
    by: ["courseId"],
    where: { userId: user.id },
    _sum: { durationMinutes: true },
  });

  const courseIds = groups
    .map((g: { courseId: string | null }) => g.courseId)
    .filter((id: string | null): id is string => id !== null);

  const courses = courseIds.length
    ? await prisma.course.findMany({
        where: { id: { in: courseIds }, userId: user.id },
        select: { id: true, title: true, color: true },
      })
    : [];

  const courseMap = new Map(courses.map((c: { id: string; title: string; color: string | null }) => [c.id, c]));

  const byCourse = groups.map((g: { courseId: string | null; _sum: { durationMinutes: number | null } }) => {
    if (g.courseId === null) {
      return {
        courseId: null,
        name: "Unassigned",
        color: "#9ca3af",
        totalMinutes: g._sum.durationMinutes ?? 0,
      };
    }
    const course = courseMap.get(g.courseId);
    return {
      courseId: g.courseId,
      name: course?.title ?? "Unknown",
      color: course?.color ?? "#9ca3af",
      totalMinutes: g._sum.durationMinutes ?? 0,
    };
  });

  return successResponse({ totalMinutes, sessionCount, byCourse });
}
