import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { SyllabusImportSchema } from "@/lib/schemas/import";
import { toNoonUTC } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Not authenticated", 401);

  const body = await req.json();
  const parsed = SyllabusImportSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "VALIDATION_ERROR",
      parsed.error.issues.map((i) => i.message).join(", "),
      422
    );
  }

  const data = parsed.data;

  const result = await prisma.$transaction(async (tx: any) => {
    // 1. Create course
    const course = await tx.course.create({
      data: {
        userId: user.id,
        code: data.code,
        title: data.title,
        instructor: data.instructor || null,
        term: data.term || null,
      },
    });

    // 2. Create topics
    const topicData = data.topics.map((t, i) => ({
      courseId: course.id,
      title: t.title,
      chapter: t.chapter,
      assignedDate: t.assignedDate ? toNoonUTC(new Date(t.assignedDate)) : null,
      sortOrder: i,
    }));

    if (topicData.length > 0) {
      await tx.topic.createMany({ data: topicData });
    }

    // 3. Create assignments
    const assignmentData = data.assignments.map((a, i) => ({
      courseId: course.id,
      title: a.title,
      type: a.type as any,
      dueDate: a.dueDate ? toNoonUTC(new Date(a.dueDate)) : null,
      sortOrder: i,
    }));

    if (assignmentData.length > 0) {
      await tx.assignment.createMany({ data: assignmentData });
    }

    // 4. Create exams and ExamTopic links
    const createdTopics =
      topicData.length > 0
        ? await tx.topic.findMany({
            where: { courseId: course.id },
            select: { id: true, chapter: true },
          })
        : [];

    const chapterToTopicId = new Map(
      createdTopics.map((t: any) => [t.chapter, t.id])
    );

    for (let i = 0; i < data.exams.length; i++) {
      const e = data.exams[i];
      const exam = await tx.exam.create({
        data: {
          courseId: course.id,
          title: e.title,
          type: e.type as any,
          dueDate: e.dueDate ? toNoonUTC(new Date(e.dueDate)) : null,
          sortOrder: i,
        },
      });

      if (e.topicChapters.length > 0) {
        const examTopicData = e.topicChapters
          .map((ch) => chapterToTopicId.get(ch))
          .filter((id): id is string => id !== undefined)
          .map((topicId) => ({ examId: exam.id, topicId }));

        if (examTopicData.length > 0) {
          await tx.examTopic.createMany({ data: examTopicData });
        }
      }
    }

    return {
      ...course,
      topicCount: topicData.length,
      assignmentCount: assignmentData.length,
      examCount: data.exams.length,
    };
  });

  return successResponse(result, 201);
}
