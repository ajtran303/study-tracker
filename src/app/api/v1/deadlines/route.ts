import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const hideDone = req.nextUrl.searchParams.get("hideDone") === "true";

  const courses = await prisma.course.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: {
      assignments: true,
      exams: true,
    },
  });

  type DeadlineItem = {
    id: string;
    kind: "assignment" | "exam";
    title: string;
    dueDate: Date | null;
    done: boolean;
    courseName: string;
    courseColor: string;
    courseCode: string;
    type: string;
  };

  const items: DeadlineItem[] = [];

  for (const course of courses) {
    for (const a of course.assignments) {
      const done = a.status === "DONE";
      if (hideDone && done) continue;
      items.push({
        id: a.id,
        kind: "assignment",
        title: a.title,
        dueDate: a.dueDate,
        done,
        courseName: course.title,
        courseColor: course.color,
        courseCode: course.code,
        type: a.type,
      });
    }
    for (const e of course.exams) {
      const done = e.status === "COMPLETED";
      if (hideDone && done) continue;
      items.push({
        id: e.id,
        kind: "exam",
        title: e.title,
        dueDate: e.dueDate,
        done,
        courseName: course.title,
        courseColor: course.color,
        courseCode: course.code,
        type: e.type,
      });
    }
  }

  items.sort((a, b) => {
    if (a.dueDate === null && b.dueDate === null) return 0;
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  return successResponse(items);
}
