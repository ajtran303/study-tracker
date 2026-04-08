import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { CreateAssignmentSchema } from "@/lib/schemas/assignment";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const { id: courseId } = await params;

  const course = await prisma.course.findFirst({
    where: { id: courseId, userId: user.id },
  });
  if (!course) return errorResponse("NOT_FOUND", "Course not found", 404);

  const assignments = await prisma.assignment.findMany({
    where: { courseId },
    orderBy: { sortOrder: "asc" },
  });

  return successResponse(assignments);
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
  const parsed = CreateAssignmentSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const assignment = await prisma.assignment.create({
    data: { ...parsed.data, courseId },
  });

  return successResponse(assignment, 201);
}
