import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { UpdateAssignmentSchema } from "@/lib/schemas/assignment";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.assignment.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Assignment not found", 404);

  const body = await req.json();
  const parsed = UpdateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const assignment = await prisma.assignment.update({
    where: { id },
    data: parsed.data,
  });

  return successResponse(assignment);
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id } = await params;

  const existing = await prisma.assignment.findFirst({
    where: { id, course: { userId: user.id } },
  });
  if (!existing) return errorResponse("NOT_FOUND", "Assignment not found", 404);

  await prisma.assignment.delete({ where: { id } });

  return successResponse({ id });
}
