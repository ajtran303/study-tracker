"use client";

import { Badge } from "@/components/ui/badge";
import { daysLeft, formatDate } from "@/lib/utils";

export interface DeadlineItemData {
  id: string;
  kind: "assignment" | "exam";
  title: string;
  dueDate: string | null;
  done: boolean;
  courseName: string;
  courseColor: string;
  courseCode: string;
  type: string;
}

interface DeadlineItemProps {
  item: DeadlineItemData;
  onToggleDone: (item: DeadlineItemData, done: boolean) => void;
  isToggling?: boolean;
}

function daysLeftVariant(
  days: number | null
): "destructive" | "warning" | "secondary" {
  if (days === null) return "secondary";
  if (days < 0) return "destructive";
  if (days <= 2) return "destructive";
  if (days <= 5) return "warning";
  return "secondary";
}

function daysLeftLabel(days: number | null): string {
  if (days === null) return "No date";
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function DeadlineItem({
  item,
  onToggleDone,
  isToggling,
}: DeadlineItemProps) {
  const days = daysLeft(item.dueDate);
  const isOverdue = days !== null && days < 0;

  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
        isOverdue && !item.done
          ? "border-[var(--destructive-foreground)]/30 bg-[var(--destructive)]/10"
          : "border-border bg-card"
      } ${item.done ? "opacity-60" : ""}`}
    >
      <button
        type="button"
        disabled={isToggling}
        onClick={() => onToggleDone(item, !item.done)}
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border transition-colors hover:border-[var(--primary)] disabled:opacity-50"
        aria-label={item.done ? "Mark as not done" : "Mark as done"}
      >
        {item.done && (
          <svg
            className="h-3 w-3 text-[var(--primary)]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: item.courseColor }}
          />
          <span className="truncate text-xs text-[var(--muted-foreground)]">
            {item.courseCode}
          </span>
        </div>
        <p
          className={`text-sm font-medium ${item.done ? "line-through" : ""}`}
        >
          {item.title}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {item.type}
          </Badge>
          {item.dueDate && (
            <span className="text-[11px] text-[var(--muted-foreground)]">
              {formatDate(item.dueDate, {
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
          <Badge
            variant={daysLeftVariant(days)}
            className="px-1.5 py-0 text-[10px]"
          >
            {daysLeftLabel(days)}
          </Badge>
        </div>
      </div>
    </div>
  );
}
