"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

interface CourseCardProps {
  course: {
    id: string;
    code: string;
    title: string;
    instructor: string | null;
    term: string | null;
    color: string;
    status: string;
    _count: {
      topics: number;
      assignments: number;
      exams: number;
    };
    topicsDone?: number;
    assignmentsDone?: number;
    nextExamDate?: string | null;
  };
}

export function CourseCard({ course }: CourseCardProps) {
  const isArchived = course.status === "ARCHIVED";

  return (
    <Link href={`/courses/${course.id}`}>
      <Card
        className={`overflow-hidden transition-colors hover:bg-accent/50 ${
          isArchived ? "opacity-50" : ""
        }`}
      >
        <div className="flex">
          <div
            className="w-1 shrink-0"
            style={{ backgroundColor: course.color }}
          />
          <CardContent className="flex-1 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold leading-tight">
                  {course.code} &mdash; {course.title}
                </p>
                {course.instructor && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {course.instructor}
                  </p>
                )}
                {course.term && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {course.term}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {course.topicsDone ?? 0}/{course._count.topics} topics
              </span>
              <span>
                {course.assignmentsDone ?? 0}/{course._count.assignments}{" "}
                assignments
              </span>
              {course.nextExamDate && (
                <span>
                  Next exam:{" "}
                  {formatDate(course.nextExamDate, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              )}
            </div>
          </CardContent>
        </div>
      </Card>
    </Link>
  );
}
