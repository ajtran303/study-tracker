"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { DailyStats } from "@/components/home/daily-stats";
import { SrsBanner } from "@/components/home/srs-banner";
import { DeadlineList } from "@/components/home/deadline-list";
import { InProgress } from "@/components/home/in-progress";

interface DailyData {
  deadlines: Array<{
    id: string;
    kind: "assignment" | "exam";
    title: string;
    dueDate: string | null;
    courseName: string;
    courseColor: string;
    type: string;
  }>;
  inProgressTopics: Array<{
    id: string;
    title: string;
    chapter: number;
    courseName: string;
    courseColor: string;
    courseId: string;
    courseCode: string;
  }>;
  nextTopics: Array<{
    id: string;
    title: string;
    chapter: number;
    courseName: string;
    courseColor: string;
    courseId: string;
    courseCode: string;
  }>;
  srsDueCount: number;
  stats: {
    todayMinutes: number;
    weekAverage: number;
    streak: number;
  };
}

function HomeSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Stats row skeleton */}
      <div className="grid grid-cols-2 gap-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-[72px] w-full" />
        ))}
      </div>
      {/* SRS banner skeleton */}
      <Skeleton className="h-14 w-full" />
      {/* Deadlines skeleton */}
      <Skeleton className="h-40 w-full" />
      {/* In progress skeleton */}
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

function EmptyWelcome() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <h2 className="text-lg font-semibold mb-2">Welcome!</h2>
      <p className="text-sm text-[var(--muted-foreground)] mb-4">
        Import a syllabus to get started tracking your courses, deadlines, and study sessions.
      </p>
      <Link
        href="/courses"
        className="text-sm font-medium text-[var(--primary)] hover:underline"
      >
        Go to Courses
      </Link>
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDaily() {
      try {
        const res = await fetch("/api/v1/daily");
        if (!res.ok) {
          throw new Error("Failed to load daily overview");
        }
        const json = await res.json();
        setData(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    }
    fetchDaily();
  }, []);

  if (loading) {
    return <HomeSkeleton />;
  }

  if (error) {
    return (
      <div className="p-4">
        <p className="text-sm text-[var(--destructive)]">{error}</p>
      </div>
    );
  }

  if (!data) {
    return <EmptyWelcome />;
  }

  const isBrandNew =
    data.deadlines.length === 0 &&
    data.inProgressTopics.length === 0 &&
    data.nextTopics.length === 0 &&
    data.srsDueCount === 0 &&
    data.stats.todayMinutes === 0 &&
    data.stats.weekAverage === 0;

  if (isBrandNew) {
    return <EmptyWelcome />;
  }

  return (
    <div className="space-y-4 p-4 max-w-2xl mx-auto">
      <DailyStats
        todayMinutes={data.stats.todayMinutes}
        weekAverage={data.stats.weekAverage}
      />

      <SrsBanner srsDueCount={data.srsDueCount} />

      <DeadlineList deadlines={data.deadlines} />

      <InProgress inProgress={data.inProgressTopics} nextUp={data.nextTopics} />
    </div>
  );
}
