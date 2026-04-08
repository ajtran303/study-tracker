"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CourseSelector, type CourseOption } from "./course-selector";
import { toast } from "sonner";

interface ManualEntryProps {
  courses: CourseOption[];
  onSessionLogged: () => void;
}

export function ManualEntry({ courses, onSessionLogged }: ManualEntryProps) {
  const [courseId, setCourseId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const mins = parseInt(duration, 10);
    if (!mins || mins < 1 || mins > 1440) {
      setError("Enter a valid duration (1-1440 minutes)");
      return;
    }
    setError(null);
    setSubmitting(true);

    const body: Record<string, unknown> = {
      startedAt: new Date(date + "T12:00:00").toISOString(),
      durationMinutes: mins,
    };
    if (courseId) body.courseId = courseId;
    if (notes.trim()) body.notes = notes.trim();

    try {
      const res = await fetch("/api/v1/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success("Study session logged");
        setDuration("");
        setNotes("");
        setCourseId(null);
        onSessionLogged();
      } else {
        toast.error("Failed to log session");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="manual-date">Date</Label>
        <Input
          id="manual-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1"
        />
      </div>

      <div>
        <Label htmlFor="manual-duration">Duration (minutes)</Label>
        <Input
          id="manual-duration"
          type="number"
          min={1}
          max={1440}
          placeholder="e.g. 45"
          value={duration}
          onChange={(e) => {
            setDuration(e.target.value);
            setError(null);
          }}
          className="mt-1"
          aria-invalid={!!error}
        />
        {error && (
          <p className="text-xs text-destructive mt-1">{error}</p>
        )}
      </div>

      <div>
        <Label htmlFor="manual-course">Course (optional)</Label>
        <CourseSelector
          id="manual-course"
          value={courseId}
          onChange={(c) => setCourseId(c?.id ?? null)}
          courses={courses}
        />
      </div>

      <div>
        <Label htmlFor="manual-notes">Notes (optional)</Label>
        <Textarea
          id="manual-notes"
          placeholder="What did you study?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-1"
          rows={3}
        />
      </div>

      <Button
        type="submit"
        variant="secondary"
        className="w-full min-h-[44px]"
        disabled={submitting}
      >
        {submitting ? "Logging..." : "Log Session"}
      </Button>
    </form>
  );
}
