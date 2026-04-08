import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { FlashcardUploadSchema } from "@/lib/schemas/flashcard";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const body = await req.json();
  const parsed = FlashcardUploadSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.message, 422);
  }

  const { topicId, cards, replace } = parsed.data;

  // Verify topic belongs to user's course
  const topic = await prisma.topic.findFirst({
    where: { id: topicId, course: { userId: user.id } },
  });
  if (!topic) {
    return errorResponse("NOT_FOUND", "Topic not found", 404);
  }

  // Delete existing cards if replace=true
  if (replace) {
    await prisma.flashcard.deleteMany({ where: { topicId } });
  }

  // Create flashcards with default SM-2 values
  const result = await prisma.flashcard.createMany({
    data: cards.map((c) => ({
      topicId,
      front: c.front,
      back: c.back,
      nextReviewAt: null,
      reviewInterval: 0,
      easeFactor: 2.5,
      repetitions: 0,
    })),
  });

  return successResponse({ count: result.count });
}
