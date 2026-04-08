import { z } from "zod";

export const CreateExamSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["QUIZ", "MIDTERM", "FINAL"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const UpdateExamSchema = z.object({
  title: z.string().min(1).optional(),
  type: z.enum(["QUIZ", "MIDTERM", "FINAL"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  status: z.enum(["UPCOMING", "COMPLETED"]).optional(),
});
