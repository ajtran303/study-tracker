import { z } from "zod";

const dateOrDatetime = z.string().refine(
  (v) => /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/.test(v),
  { message: "Invalid date or datetime string" },
);

export const TopicImportSchema = z.object({
  title: z.string().min(1),
  chapter: z.number().int().positive(),
  assignedDate: dateOrDatetime.optional().nullable(),
});

export const AssignmentImportSchema = z.object({
  title: z.string().min(1),
  type: z.string().transform(v => v.toUpperCase()).pipe(z.enum(["LAB", "PROJECT", "DISCUSSION", "HOMEWORK"])),
  dueDate: dateOrDatetime.optional().nullable(),
});

export const ExamImportSchema = z.object({
  title: z.string().min(1),
  type: z.string().transform(v => v.toUpperCase()).pipe(z.enum(["QUIZ", "MIDTERM", "FINAL"])),
  topicChapters: z.array(z.number().int().positive()).optional().default([]),
  dueDate: dateOrDatetime.optional().nullable(),
});

export const SyllabusImportSchema = z.object({
  code: z.string().min(1),
  title: z.string().min(1),
  instructor: z.string().optional().nullable(),
  term: z.string().optional().nullable(),
  topics: z.array(TopicImportSchema).optional().default([]),
  assignments: z.array(AssignmentImportSchema).optional().default([]),
  exams: z.array(ExamImportSchema).optional().default([]),
}).superRefine((data, ctx) => {
  // Check for duplicate chapter numbers
  const chapters = data.topics.map(t => t.chapter);
  const dupes = chapters.filter((c, i) => chapters.indexOf(c) !== i);
  if (dupes.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Duplicate chapter numbers: ${[...new Set(dupes)].join(", ")}`,
      path: ["topics"],
    });
  }
  // Check that exam topicChapters reference existing chapters
  for (let i = 0; i < data.exams.length; i++) {
    for (const ch of data.exams[i].topicChapters) {
      if (!chapters.includes(ch)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Exam "${data.exams[i].title}" references chapter ${ch} which is not in topics`,
          path: ["exams", i, "topicChapters"],
        });
      }
    }
  }
});

export type SyllabusImport = z.infer<typeof SyllabusImportSchema>;
