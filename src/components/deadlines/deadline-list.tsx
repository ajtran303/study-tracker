"use client";

import { DeadlineItem, type DeadlineItemData } from "./deadline-item";
import { Skeleton } from "@/components/ui/skeleton";

interface DeadlineListProps {
  deadlines: DeadlineItemData[];
  onToggleDone: (item: DeadlineItemData, done: boolean) => void;
  togglingIds: Set<string>;
  isLoading: boolean;
}

interface GroupedDeadlines {
  label: string;
  items: DeadlineItemData[];
}

function groupByTimeframe(deadlines: DeadlineItemData[]): GroupedDeadlines[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const endOfWeek = new Date(today);
  endOfWeek.setDate(today.getDate() + (7 - today.getDay()));

  const endOfNextWeek = new Date(endOfWeek);
  endOfNextWeek.setDate(endOfWeek.getDate() + 7);

  const groups: Record<string, DeadlineItemData[]> = {
    Overdue: [],
    "This Week": [],
    "Next Week": [],
    Later: [],
  };

  for (const item of deadlines) {
    if (!item.dueDate) {
      groups["Later"].push(item);
      continue;
    }
    const due = new Date(item.dueDate);
    if (due < today && !item.done) {
      groups["Overdue"].push(item);
    } else if (due < endOfWeek) {
      groups["This Week"].push(item);
    } else if (due < endOfNextWeek) {
      groups["Next Week"].push(item);
    } else {
      groups["Later"].push(item);
    }
  }

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2].map((g) => (
        <div key={g} className="space-y-2">
          <Skeleton className="h-5 w-24" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DeadlineList({
  deadlines,
  onToggleDone,
  togglingIds,
  isLoading,
}: DeadlineListProps) {
  if (isLoading) {
    return <LoadingSkeleton />;
  }

  if (deadlines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-sm text-[var(--muted-foreground)]">
          No upcoming deadlines
        </p>
      </div>
    );
  }

  const groups = groupByTimeframe(deadlines);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <h2
            className={`mb-2 text-sm font-semibold ${
              group.label === "Overdue"
                ? "text-[var(--destructive-foreground)]"
                : "text-[var(--muted-foreground)]"
            }`}
          >
            {group.label}
            <span className="ml-1.5 text-xs font-normal">
              ({group.items.length})
            </span>
          </h2>
          <div className="space-y-2">
            {group.items.map((item) => (
              <DeadlineItem
                key={`${item.kind}-${item.id}`}
                item={item}
                onToggleDone={onToggleDone}
                isToggling={togglingIds.has(`${item.kind}-${item.id}`)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
