import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const { searchParams } = new URL(req.url);
  const topicId = searchParams.get("topicId");
  const courseId = searchParams.get("courseId");

  const where: any = {
    topic: { course: { userId: user.id } },
  };

  if (topicId) {
    where.topicId = topicId;
  } else if (courseId) {
    where.topic.courseId = courseId;
  }

  const cards = await prisma.flashcard.findMany({
    where,
    orderBy: { createdAt: "asc" },
  });

  return successResponse(cards);
}
