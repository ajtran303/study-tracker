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
    include: {
      topic: {
        select: {
          title: true,
          course: { select: { code: true } },
        },
      },
    },
    orderBy: {
      nextReviewAt: { sort: "asc", nulls: "first" },
    },
  });

  // Shuffle cards so review order is randomized each session
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return successResponse(shuffled);
}
