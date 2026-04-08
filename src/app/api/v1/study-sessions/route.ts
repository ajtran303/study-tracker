import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { CreateStudySessionSchema } from "@/lib/schemas/study-session";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const courseId = req.nextUrl.searchParams.get("courseId");
  const where: Record<string, unknown> = { userId: user.id };
  if (courseId) where.courseId = courseId;

  const sessions = await prisma.studySession.findMany({
    where,
    orderBy: { startedAt: "desc" },
    include: { course: { select: { title: true, color: true } } },
  });

  return successResponse(sessions);
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const body = await req.json();
  const parsed = CreateStudySessionSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const { startedAt, endedAt, durationMinutes, courseId, notes } = parsed.data;

  if (courseId) {
    const course = await prisma.course.findFirst({
      where: { id: courseId, userId: user.id },
    });
    if (!course) {
      return errorResponse("NOT_FOUND", "Course not found", 404);
    }
  }

  let computedDuration = durationMinutes;
  if (endedAt && !durationMinutes) {
    computedDuration = Math.round(
      (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000
    );
  }

  const session = await prisma.studySession.create({
    data: {
      userId: user.id,
      startedAt,
      endedAt: endedAt ?? undefined,
      durationMinutes: computedDuration ?? undefined,
      courseId: courseId ?? undefined,
      notes: notes ?? undefined,
    },
  });

  return successResponse(session, 201);
}
