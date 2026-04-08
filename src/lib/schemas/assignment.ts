import { z } from "zod";

export const CreateAssignmentSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["LAB", "PROJECT", "DISCUSSION", "HOMEWORK"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
});

export const UpdateAssignmentSchema = z.object({
  title: z.string().min(1).optional(),
  type: z.enum(["LAB", "PROJECT", "DISCUSSION", "HOMEWORK"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  status: z.enum(["PENDING", "DONE"]).optional(),
});
