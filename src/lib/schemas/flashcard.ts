import { z } from "zod";

export const FlashcardUploadSchema = z.object({
  topicId: z.string().min(1),
  cards: z.array(z.object({
    front: z.string().min(1),
    back: z.string().min(1),
  })).min(1),
  replace: z.boolean().optional().default(false),
});

export const FlashcardReviewSchema = z.object({
  quality: z.number().int().min(0).max(5),
});

export type FlashcardUpload = z.infer<typeof FlashcardUploadSchema>;
export type FlashcardReview = z.infer<typeof FlashcardReviewSchema>;
