import { NextRequest } from "next/server";
import { successResponse, errorResponse, getAuthUser } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return errorResponse("UNAUTHORIZED", "Authentication required", 401);

  const startParam = req.nextUrl.searchParams.get("start");
  const endParam = req.nextUrl.searchParams.get("end");

  const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
  if (startParam && !ISO_DATE.test(startParam)) {
    return errorResponse("VALIDATION_ERROR", "start must be YYYY-MM-DD", 422);
  }
  if (endParam && !ISO_DATE.test(endParam)) {
    return errorResponse("VALIDATION_ERROR", "end must be YYYY-MM-DD", 422);
  }

  const start = startParam ? new Date(startParam) : new Date(0);
  const end = endParam ? new Date(endParam + "T23:59:59.999Z") : new Date("2099-12-31");

  if (start > end) {
    return errorResponse("VALIDATION_ERROR", "start must be before end", 422);
  }

  const courses = await prisma.course.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: {
      topics: true,
      assignments: true,
      exams: true,
    },
  });

  type CalendarEvent = {
    id: string;
    type: "topic" | "assignment" | "exam";
    title: string;
    date: Date;
    courseName: string;
    courseColor: string;
    courseCode: string;
  };

  const events: CalendarEvent[] = [];

  for (const course of courses) {
    for (const t of course.topics) {
      if (t.assignedDate && t.assignedDate >= start && t.assignedDate <= end) {
        events.push({
          id: t.id,
          type: "topic",
          title: t.title,
          date: t.assignedDate,
          courseName: course.title,
          courseColor: course.color,
          courseCode: course.code,
        });
      }
    }
    for (const a of course.assignments) {
      if (a.dueDate && a.dueDate >= start && a.dueDate <= end) {
        events.push({
          id: a.id,
          type: "assignment",
          title: a.title,
          date: a.dueDate,
          courseName: course.title,
          courseColor: course.color,
          courseCode: course.code,
        });
      }
    }
    for (const e of course.exams) {
      if (e.dueDate && e.dueDate >= start && e.dueDate <= end) {
        events.push({
          id: e.id,
          type: "exam",
          title: e.title,
          date: e.dueDate,
          courseName: course.title,
          courseColor: course.color,
          courseCode: course.code,
        });
      }
    }
  }

  events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return successResponse(events);
}
