"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TopicItem {
  id: string;
  title: string;
  chapter: number;
  courseName: string;
  courseColor: string;
  courseId: string;
  courseCode: string;
}

interface InProgressProps {
  inProgress: TopicItem[];
  nextUp: TopicItem[];
}

function TopicRow({ topic, dimmed }: { topic: TopicItem; dimmed?: boolean }) {
  return (
    <Link
      href={`/courses/${topic.courseId}`}
      className="block rounded-[var(--radius)] p-2 -mx-2 hover:bg-[var(--accent)] transition-colors"
    >
      <div className="flex items-center gap-1.5 mb-0.5">
        <span
          className="inline-block h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: topic.courseColor }}
        />
        <span className="text-xs text-[var(--muted-foreground)] truncate">
          {topic.courseCode}
        </span>
      </div>
      <p className={`text-sm font-medium ${dimmed ? "text-[var(--muted-foreground)]" : ""}`}>
        Ch. {topic.chapter}: {topic.title}
      </p>
    </Link>
  );
}

export function InProgress({ inProgress, nextUp }: InProgressProps) {
  // Filter out nextUp topics that are already in inProgress (same courseId)
  const inProgressCourseIds = new Set(inProgress.map((t) => t.courseId));
  const filteredNextUp = nextUp.filter((t) => !inProgressCourseIds.has(t.courseId));

  // Also show "next" for courses that DO have an in-progress topic
  const nextUpForInProgressCourses = nextUp.filter((t) => inProgressCourseIds.has(t.courseId));

  const hasAnything = inProgress.length > 0 || filteredNextUp.length > 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Study Queue</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {!hasAnything ? (
          <p className="text-sm text-[var(--muted-foreground)]">No topics to study</p>
        ) : (
          <div className="space-y-4">
            {/* In Progress */}
            {inProgress.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide mb-2">
                  In Progress
                </p>
                <div className="space-y-1">
                  {inProgress.map((topic) => (
                    <TopicRow key={topic.id} topic={topic} />
                  ))}
                </div>
                {/* Show the next topic for courses already in progress */}
                {nextUpForInProgressCourses.length > 0 && (
                  <div className="mt-2 space-y-1 border-t pt-2">
                    <p className="text-xs text-[var(--muted-foreground)] mb-1">Up next in these courses:</p>
                    {nextUpForInProgressCourses.map((topic) => (
                      <TopicRow key={topic.id} topic={topic} dimmed />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Courses with nothing started yet — show their first topic */}
            {filteredNextUp.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide mb-2">
                  Up Next
                </p>
                <div className="space-y-1">
                  {filteredNextUp.map((topic) => (
                    <TopicRow key={topic.id} topic={topic} dimmed />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
