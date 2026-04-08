import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { UpdateTopicSchema } from "@/lib/schemas/topic";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const topic = await prisma.topic.findFirst({
    where: { id, course: { userId: user.id } },
    include: {
      flashcards: true,
      examTopics: { include: { exam: true } },
    },
  });

  if (!topic) return errorResponse("NOT_FOUND", "Topic not found", 404);

  return successResponse(topic);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.topic.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Topic not found", 404);

  const body = await req.json();
  const parsed = UpdateTopicSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const topic = await prisma.topic.update({
    where: { id },
    data: parsed.data,
  });

  return successResponse(topic);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.topic.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Topic not found", 404);

  await prisma.topic.delete({ where: { id } });

  return successResponse({ id });
}
