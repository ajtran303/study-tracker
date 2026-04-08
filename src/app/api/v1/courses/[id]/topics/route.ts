import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { CreateTopicSchema } from "@/lib/schemas/topic";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id: courseId } = await params;

  const course = await prisma.course.findFirst({
    where: { id: courseId, userId: user.id },
  });
  if (!course) return errorResponse("NOT_FOUND", "Course not found", 404);

  const topics = await prisma.topic.findMany({
    where: { courseId },
    orderBy: { sortOrder: "asc" },
  });

  return successResponse(topics);
}

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id: courseId } = await params;

  const course = await prisma.course.findFirst({
    where: { id: courseId, userId: user.id },
  });
  if (!course) return errorResponse("NOT_FOUND", "Course not found", 404);

  const body = await req.json();
  const parsed = CreateTopicSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const topic = await prisma.topic.create({
    data: { ...parsed.data, courseId },
  });

  return successResponse(topic, 201);
}
