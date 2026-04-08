"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InProgressTopic {
  id: string;
  title: string;
  chapter: number;
  courseName: string;
  courseColor: string;
  courseId?: string;
}

interface InProgressProps {
  topics: InProgressTopic[];
}

export function InProgress({ topics }: InProgressProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Currently Studying</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {topics.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">No topics in progress</p>
        ) : (
          <div className="space-y-3">
            {topics.map((topic) => (
              <Link
                key={topic.id}
                href={topic.courseId ? `/courses/${topic.courseId}` : "#"}
                className="block rounded-[var(--radius)] p-2 -mx-2 hover:bg-[var(--accent)] transition-colors"
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span
                    className="inline-block h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: topic.courseColor }}
                  />
                  <span className="text-xs text-[var(--muted-foreground)] truncate">
                    {topic.courseName}
                  </span>
                </div>
                <p className="text-sm font-medium">
                  Ch. {topic.chapter}: {topic.title}
                </p>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
