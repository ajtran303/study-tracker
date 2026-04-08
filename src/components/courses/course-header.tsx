"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import { EditCourseDialog } from "./edit-course-dialog";
import { DeleteCourseDialog } from "./delete-course-dialog";

interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string | null;
  term: string | null;
  color: string;
  status: string;
}

interface CourseHeaderProps {
  course: Course;
  onUpdate: (updated: Course) => void;
}

export function CourseHeader({ course, onUpdate }: CourseHeaderProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  async function handleArchiveToggle() {
    setArchiving(true);
    try {
      const newStatus = course.status === "ARCHIVED" ? "ACTIVE" : "ARCHIVED";
      const res = await fetch(`/api/v1/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        const json = await res.json();
        onUpdate(json.data);
      }
    } finally {
      setArchiving(false);
    }
  }

  async function handleDelete() {
    const res = await fetch(`/api/v1/courses/${course.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.push("/courses");
    }
  }

  return (
    <div>
      <Link
        href="/courses"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Courses
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: course.color }}
            />
            <h1 className="text-xl font-bold leading-tight">
              {course.code} &mdash; {course.title}
            </h1>
          </div>
          {course.instructor && (
            <p className="mt-1 text-sm text-muted-foreground">
              {course.instructor}
            </p>
          )}
          {course.term && (
            <Badge variant="secondary" className="mt-1.5">
              {course.term}
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleArchiveToggle}
          disabled={archiving}
        >
          {course.status === "ARCHIVED" ? (
            <>
              <ArchiveRestore className="mr-1.5 h-4 w-4" />
              Unarchive
            </>
          ) : (
            <>
              <Archive className="mr-1.5 h-4 w-4" />
              Archive
            </>
          )}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="mr-1.5 h-4 w-4" />
          Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="mr-1.5 h-4 w-4" />
          Delete
        </Button>
      </div>

      <EditCourseDialog
        course={course}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={onUpdate}
      />
      <DeleteCourseDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        courseTitle={`${course.code} - ${course.title}`}
      />
    </div>
  );
}
