import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { FlashcardReviewSchema } from "@/lib/schemas/flashcard";
import { computeSrs } from "@/lib/srs";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const body = await req.json();
  const parsed = FlashcardReviewSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.message, 422);
  }

  const { id } = await params;
  const { quality } = parsed.data;

  // Find card and verify ownership
  const card = await prisma.flashcard.findFirst({
    where: {
      id,
      topic: { course: { userId: user.id } },
    },
    include: { topic: { select: { course: { select: { userId: true } } } } },
  });

  if (!card) {
    return errorResponse("NOT_FOUND", "Flashcard not found", 404);
  }

  // Compute new SRS values
  const srs = computeSrs({
    quality,
    currentInterval: card.reviewInterval,
    currentEaseFactor: card.easeFactor,
    currentRepetitions: card.repetitions,
  });

  // Update card
  const updated = await prisma.flashcard.update({
    where: { id },
    data: {
      reviewInterval: srs.nextInterval,
      easeFactor: srs.nextEaseFactor,
      repetitions: srs.nextRepetitions,
      nextReviewAt: srs.nextReviewAt,
      lastReviewedAt: new Date(),
    },
  });

  return successResponse(updated);
}
