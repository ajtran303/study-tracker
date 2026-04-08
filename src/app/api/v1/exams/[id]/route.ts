import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { UpdateExamSchema } from "@/lib/schemas/exam";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const exam = await prisma.exam.findFirst({
    where: { id, course: { userId: user.id } },
    include: {
      examTopics: { include: { topic: true } },
    },
  });

  if (!exam) return errorResponse("NOT_FOUND", "Exam not found", 404);

  return successResponse(exam);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.exam.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Exam not found", 404);

  const body = await req.json();
  const parsed = UpdateExamSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const exam = await prisma.exam.update({
    where: { id },
    data: parsed.data,
  });

  return successResponse(exam);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.exam.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Exam not found", 404);

  await prisma.exam.delete({ where: { id } });

  return successResponse({ id });
}
