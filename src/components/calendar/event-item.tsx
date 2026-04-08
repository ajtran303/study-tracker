"use client";

import { BookOpen, ClipboardList, AlertTriangle } from "lucide-react";

export interface CalendarEvent {
  id: string;
  type: "topic" | "assignment" | "exam";
  title: string;
  date: string;
  courseName: string;
  courseColor: string;
  courseCode: string;
}

interface EventItemProps {
  event: CalendarEvent;
}

const typeIcons = {
  topic: BookOpen,
  assignment: ClipboardList,
  exam: AlertTriangle,
} as const;

export function EventItem({ event }: EventItemProps) {
  const Icon = typeIcons[event.type];

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2">
      <span
        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: event.courseColor }}
      />
      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{event.title}</p>
        <p className="text-xs text-[var(--muted-foreground)]">
          {event.courseCode}
        </p>
      </div>
    </div>
  );
}
