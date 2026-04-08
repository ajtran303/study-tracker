import { z } from "zod";

export const CreateStudySessionSchema = z.object({
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional().nullable(),
  durationMinutes: z.number().int().min(1).max(1440).optional().nullable(),
  courseId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const UpdateStudySessionSchema = z.object({
  endedAt: z.string().datetime().optional().nullable(),
  durationMinutes: z.number().int().min(1).max(1440).optional().nullable(),
  notes: z.string().optional().nullable(),
});
