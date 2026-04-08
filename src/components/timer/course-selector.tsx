"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface CourseOption {
  id: string;
  name: string;
  color: string;
  code?: string;
}

const NO_COURSE = "__none__";

interface CourseSelectorProps {
  value: string | null;
  onChange: (course: CourseOption | null) => void;
  disabled?: boolean;
  id?: string;
}

export function useCourses() {
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/courses");
      const json = await res.json();
      const data = json.data ?? [];
      setCourses(
        data.map((c: { id: string; title: string; color: string; code?: string }) => ({
          id: c.id,
          name: c.title,
          color: c.color,
          code: c.code,
        }))
      );
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return { courses, loading, refetch: fetchCourses };
}

export function CourseSelector({
  value,
  onChange,
  disabled,
  id,
  courses,
}: CourseSelectorProps & { courses: CourseOption[] }) {
  return (
    <Select
      value={value ?? NO_COURSE}
      onValueChange={(val) => {
        if (val === NO_COURSE) {
          onChange(null);
        } else {
          const course = courses.find((c) => c.id === val);
          onChange(course ?? null);
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger id={id} className="mt-1">
        <SelectValue placeholder="Select a course" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_COURSE}>General (no course)</SelectItem>
        {courses.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: c.color }}
              />
              {c.code ? `${c.code} - ${c.name}` : c.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
