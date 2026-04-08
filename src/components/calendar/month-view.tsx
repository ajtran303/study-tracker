"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EventItem, type CalendarEvent } from "./event-item";

interface MonthViewProps {
  events: CalendarEvent[];
  currentMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  isLoading: boolean;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getMonthGrid(month: Date): (Date | null)[][] {
  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDay = new Date(year, m, 1);
  const lastDay = new Date(year, m + 1, 0);
  const startDow = firstDay.getDay();

  const weeks: (Date | null)[][] = [];
  let week: (Date | null)[] = [];

  // Leading nulls
  for (let i = 0; i < startDow; i++) {
    week.push(null);
  }

  for (let d = 1; d <= lastDay.getDate(); d++) {
    week.push(new Date(year, m, d));
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }

  // Trailing nulls
  if (week.length > 0) {
    while (week.length < 7) {
      week.push(null);
    }
    weeks.push(week);
  }

  return weeks;
}

function formatMonthTitle(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function LoadingSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((r) => (
        <div key={r} className="grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((c) => (
            <Skeleton key={c} className="h-16 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function MonthView({
  events,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  isLoading,
}: MonthViewProps) {
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const weeks = getMonthGrid(currentMonth);
  const today = new Date();

  const selectedEvents = selectedDay
    ? events.filter((e) => isSameDay(new Date(e.date), selectedDay))
    : [];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          onClick={onPrevMonth}
          className="h-11 w-11"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-sm font-semibold">
          {formatMonthTitle(currentMonth)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={onNextMonth}
          className="h-11 w-11"
          aria-label="Next month"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {isLoading ? (
        <LoadingSkeleton />
      ) : (
        <>
          {/* Day-of-week headers */}
          <div className="mb-1 grid grid-cols-7 gap-1">
            {DAY_NAMES.map((name) => (
              <div
                key={name}
                className="text-center text-xs font-medium text-[var(--muted-foreground)]"
              >
                {name}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-7 gap-1">
            {weeks.flat().map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-16" />;
              }

              const dayEvents = events.filter((e) =>
                isSameDay(new Date(e.date), day)
              );
              const isToday = isSameDay(day, today);
              const isSelected = selectedDay
                ? isSameDay(day, selectedDay)
                : false;

              // Collect unique course colors for dots
              const dotColors = [
                ...new Set(dayEvents.map((e) => e.courseColor)),
              ].slice(0, 4);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() =>
                    setSelectedDay(isSelected ? null : day)
                  }
                  className={`flex h-16 flex-col items-center rounded-md border p-1 text-xs transition-colors ${
                    isSelected
                      ? "border-[var(--primary)] bg-[var(--accent)]"
                      : "border-transparent hover:bg-[var(--accent)]"
                  } ${isToday ? "font-bold text-[var(--primary)]" : ""}`}
                >
                  <span>{day.getDate()}</span>
                  {dotColors.length > 0 && (
                    <div className="mt-auto flex gap-0.5">
                      {dotColors.map((color) => (
                        <span
                          key={color}
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected day detail */}
          {selectedDay && (
            <div className="mt-4 rounded-lg border border-border p-3">
              <h3 className="mb-2 text-sm font-semibold">
                {selectedDay.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}
              </h3>
              {selectedEvents.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">
                  No events
                </p>
              ) : (
                <div className="space-y-1.5">
                  {selectedEvents.map((event) => (
                    <EventItem
                      key={`${event.type}-${event.id}`}
                      event={event}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
