import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const now = new Date();

  const cards = await prisma.flashcard.findMany({
    where: {
      topic: {
        course: {
          userId: user.id,
          status: "ACTIVE",
        },
        examTopics: {
          some: {
            exam: {
              status: "UPCOMING",
            },
          },
        },
      },
      OR: [{ nextReviewAt: null }, { nextReviewAt: { lte: now } }],
    },
    orderBy: {
      nextReviewAt: { sort: "asc", nulls: "first" },
    },
  });

  return successResponse(cards);
}
