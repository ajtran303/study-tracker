import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { UpdateCourseSchema } from "@/lib/schemas/course";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const course = await prisma.course.findFirst({
    where: { id, userId: user.id },
    include: {
      topics: true,
      assignments: true,
      exams: { include: { examTopics: true } },
    },
  });

  if (!course) return errorResponse("NOT_FOUND", "Course not found", 404);

  return successResponse(course);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.course.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Course not found", 404);

  const body = await req.json();
  const parsed = UpdateCourseSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const course = await prisma.course.update({
    where: { id },
    data: parsed.data,
  });

  return successResponse(course);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.course.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Course not found", 404);

  await prisma.course.delete({ where: { id } });

  return successResponse({ id });
}
