import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { UpdateStudySessionSchema } from "@/lib/schemas/study-session";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const { id } = await params;
  const session = await prisma.studySession.findFirst({
    where: { id, userId: user.id },
  });
  if (!session) return errorResponse("NOT_FOUND", "Study session not found", 404);

  const body = await req.json();
  const parsed = UpdateStudySessionSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const data: Record<string, unknown> = { ...parsed.data };

  // Auto-compute durationMinutes if endedAt is updated but durationMinutes is not in body
  if (parsed.data.endedAt && !("durationMinutes" in body && body.durationMinutes != null)) {
    data.durationMinutes = Math.round(
      (new Date(parsed.data.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60000
    );
  }

  const updated = await prisma.studySession.update({
    where: { id },
    data,
  });

  return successResponse(updated);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const { id } = await params;
  const session = await prisma.studySession.findFirst({
    where: { id, userId: user.id },
  });
  if (!session) return errorResponse("NOT_FOUND", "Study session not found", 404);

  await prisma.studySession.delete({ where: { id } });

  return successResponse({ id });
}
