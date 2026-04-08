import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { CreateCourseSchema } from "@/lib/schemas/course";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const status = req.nextUrl.searchParams.get("status") === "ARCHIVED" ? "ARCHIVED" : "ACTIVE";

  const courses = await prisma.course.findMany({
    where: { userId: user.id, status },
    include: { _count: { select: { topics: true, assignments: true, exams: true } } },
    orderBy: { sortOrder: "asc" },
  });

  return successResponse(courses);
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const body = await req.json();
  const parsed = CreateCourseSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 422);
  }

  const course = await prisma.course.create({
    data: { ...parsed.data, userId: user.id },
  });

  return successResponse(course, 201);
}
