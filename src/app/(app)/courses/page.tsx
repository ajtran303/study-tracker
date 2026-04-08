"use client";

import { useEffect, useState, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CourseCard } from "@/components/courses/course-card";
import { ArchivedToggle } from "@/components/courses/archived-toggle";
import { Info } from "lucide-react";
import Link from "next/link";

interface CourseFromAPI {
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
}

function CourseCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card shadow overflow-hidden">
      <div className="flex">
        <div className="w-1 shrink-0 bg-muted" />
        <div className="flex-1 p-4 space-y-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <div className="flex gap-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseFromAPI[]>([]);
  const [archivedCourses, setArchivedCourses] = useState<CourseFromAPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [archiveLoading, setArchiveLoading] = useState(false);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const res = await fetch("/api/v1/courses");
        if (res.ok) {
          const json = await res.json();
          setCourses(json.data);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchCourses();
  }, []);

  const handleToggleArchived = useCallback(async () => {
    if (showArchived) {
      setShowArchived(false);
      return;
    }
    setArchiveLoading(true);
    try {
      const res = await fetch("/api/v1/courses?status=ARCHIVED");
      if (res.ok) {
        const json = await res.json();
        setArchivedCourses(json.data);
      }
    } finally {
      setArchiveLoading(false);
      setShowArchived(true);
    }
  }, [showArchived]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Courses</h1>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CourseCardSkeleton key={i} />
          ))}
        </div>
      ) : courses.length === 0 && !showArchived ? (
        <div className="py-12 text-center">
          <p className="text-muted-foreground">No courses yet.</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              Import a syllabus via the API to add a course.{" "}
              <Link href="/docs" className="text-primary hover:underline">
                Learn more
              </Link>
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>

          {showArchived && archivedCourses.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-medium text-muted-foreground mb-3">
                Archived
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {archivedCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          )}

          {showArchived && archivedCourses.length === 0 && (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              No archived courses.
            </p>
          )}

          <div className="mt-6 flex flex-col items-center gap-4">
            <ArchivedToggle
              showArchived={showArchived}
              onToggle={handleToggleArchived}
              loading={archiveLoading}
            />
            <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>
                Import a syllabus via the API to add a course.{" "}
                <Link href="/docs" className="text-primary hover:underline">
                  Learn more
                </Link>
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
