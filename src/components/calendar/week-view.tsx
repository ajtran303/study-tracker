"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EventItem, type CalendarEvent } from "./event-item";

interface WeekViewProps {
  events: CalendarEvent[];
  weekStart: Date;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  isLoading: boolean;
}

function formatWeekRange(start: Date): string {
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${start.toLocaleDateString("en-US", opts)} - ${end.toLocaleDateString("en-US", opts)}`;
}

function formatDayHeader(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function getWeekDays(start: Date): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-12 w-full" />
        </div>
      ))}
    </div>
  );
}

export function WeekView({
  events,
  weekStart,
  onPrevWeek,
  onNextWeek,
  isLoading,
}: WeekViewProps) {
  const days = getWeekDays(weekStart);
  const today = new Date();

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          onClick={onPrevWeek}
          className="h-11 w-11"
          aria-label="Previous week"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-sm font-semibold">
          {formatWeekRange(weekStart)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={onNextWeek}
          className="h-11 w-11"
          aria-label="Next week"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {isLoading ? (
        <LoadingSkeleton />
      ) : (
        <div className="space-y-4">
          {days.map((day) => {
            const dayEvents = events.filter((e) =>
              isSameDay(new Date(e.date), day)
            );
            const isToday = isSameDay(day, today);

            return (
              <div key={day.toISOString()}>
                <h3
                  className={`mb-1.5 text-xs font-semibold uppercase tracking-wide ${
                    isToday
                      ? "text-[var(--primary)]"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  {formatDayHeader(day)}
                  {isToday && (
                    <span className="ml-1.5 rounded-full bg-[var(--primary)] px-1.5 py-0.5 text-[10px] font-medium normal-case text-[var(--primary-foreground)]">
                      Today
                    </span>
                  )}
                </h3>
                {dayEvents.length === 0 ? (
                  <p className="py-1 text-xs text-[var(--muted-foreground)]">
                    No events
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {dayEvents.map((event) => (
                      <EventItem
                        key={`${event.type}-${event.id}`}
                        event={event}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
