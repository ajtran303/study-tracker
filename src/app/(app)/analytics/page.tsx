"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeByCourse } from "@/components/analytics/time-by-course";
import { TimeByDay } from "@/components/analytics/time-by-day";
import { StudyHeatMap } from "@/components/analytics/study-heatmap";

interface AnalyticsData {
  byCourse: Array<{
    courseId: string | null;
    courseName: string;
    courseColor: string;
    totalMinutes: number;
  }>;
  byDayOfWeek: Array<{ day: string; minutes: number }>;
  heatMap: Array<{ date: string; minutes: number }>;
  stats: { todayMinutes: number; weekMinutes: number; monthMinutes: number };
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await fetch("/api/v1/analytics");
        if (!res.ok) throw new Error("Failed to load analytics");
        const json = await res.json();
        setData(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, []);

  const isEmpty =
    data &&
    data.byCourse.length === 0 &&
    data.heatMap.every((d) => d.minutes === 0);

  return (
    <div className="space-y-4 pb-8">
      <h1 className="text-2xl font-bold">Analytics</h1>

      {error && (
        <p className="text-sm text-destructive text-center py-8">{error}</p>
      )}

      {!error && isEmpty && (
        <p className="text-sm text-[var(--muted-foreground)] text-center py-12">
          Start tracking study sessions to see analytics
        </p>
      )}

      {/* Study Time by Course */}
      <Card>
        <CardHeader>
          <CardTitle>Study Time by Course</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center gap-3">
              <Skeleton className="h-[220px] w-[220px] rounded-full" />
              <div className="flex gap-4">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ) : data ? (
            <TimeByCourse data={data.byCourse} />
          ) : null}
        </CardContent>
      </Card>

      {/* Study Time by Day of Week */}
      <Card>
        <CardHeader>
          <CardTitle>Average by Day of Week</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : data ? (
            <TimeByDay data={data.byDayOfWeek} />
          ) : null}
        </CardContent>
      </Card>

      {/* Study Heat Map */}
      <Card>
        <CardHeader>
          <CardTitle>Activity (Last 90 Days)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
              <Skeleton className="h-[120px] w-full" />
            </>
          ) : data ? (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border bg-card p-2">
                  <p className="text-xs text-muted-foreground mb-0.5">Today</p>
                  <p className="text-base font-bold">{data.stats.todayMinutes}<span className="text-xs font-normal text-muted-foreground"> min</span></p>
                </div>
                <div className="rounded-lg border bg-card p-2">
                  <p className="text-xs text-muted-foreground mb-0.5">7 Days</p>
                  <p className="text-base font-bold">{data.stats.weekMinutes}<span className="text-xs font-normal text-muted-foreground"> min</span></p>
                </div>
                <div className="rounded-lg border bg-card p-2">
                  <p className="text-xs text-muted-foreground mb-0.5">30 Days</p>
                  <p className="text-base font-bold">{data.stats.monthMinutes}<span className="text-xs font-normal text-muted-foreground"> min</span></p>
                </div>
              </div>
              <StudyHeatMap data={data.heatMap} />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
