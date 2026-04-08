import { z } from "zod";

export const CreateCourseSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  instructor: z.string().optional().nullable(),
  term: z.string().optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const UpdateCourseSchema = z.object({
  code: z.string().min(1).optional(),
  title: z.string().min(1).optional(),
  instructor: z.string().optional().nullable(),
  term: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "ARCHIVED"]).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});
