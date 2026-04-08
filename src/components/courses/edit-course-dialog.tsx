"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string | null;
  term: string | null;
  color: string;
  status: string;
}

interface EditCourseDialogProps {
  course: Course;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: Course) => void;
}

export function EditCourseDialog({
  course,
  open,
  onOpenChange,
  onSaved,
}: EditCourseDialogProps) {
  const [code, setCode] = useState(course.code);
  const [title, setTitle] = useState(course.title);
  const [instructor, setInstructor] = useState(course.instructor ?? "");
  const [term, setTerm] = useState(course.term ?? "");
  const [color, setColor] = useState(course.color);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          instructor: instructor || null,
          term: term || null,
          color,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onSaved(json.data);
        onOpenChange(false);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>Update course details below.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="edit-code">Code</Label>
            <Input
              id="edit-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-instructor">Instructor</Label>
            <Input
              id="edit-instructor"
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-term">Term</Label>
            <Input
              id="edit-term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="edit-color">Color</Label>
            <div className="flex items-center gap-2">
              <input
                id="edit-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-10 cursor-pointer rounded border border-input bg-transparent p-0.5"
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="flex-1"
                placeholder="#6366f1"
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !code || !title}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
