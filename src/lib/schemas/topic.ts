import { z } from "zod";

export const CreateTopicSchema = z.object({
  title: z.string().min(1),
  chapter: z.number().int().positive(),
  assignedDate: z.string().datetime().optional().nullable(),
});

export const UpdateTopicSchema = z.object({
  title: z.string().min(1).optional(),
  chapter: z.number().int().positive().optional(),
  assignedDate: z.string().datetime().optional().nullable(),
  status: z.enum(["NOT_STARTED", "STARTED", "DONE"]).optional(),
});
