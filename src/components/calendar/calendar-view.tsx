"use client";

import { useCallback, useEffect, useState } from "react";
import { WeekView } from "./week-view";
import { MonthView } from "./month-view";
import type { CalendarEvent } from "./event-item";

function getMonday(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = date.getDay();
  // Adjust to Sunday-based week start for consistency
  const diff = date.getDate() - day;
  return new Date(date.setDate(diff));
}

function getMonthStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function formatYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function CalendarView() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Week view state
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));

  // Month view state
  const [currentMonth, setCurrentMonth] = useState(() =>
    getMonthStart(new Date())
  );

  // Fetch events for both views (use a wide range covering the month)
  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      // Calculate range that covers both the current week and month
      const monthStart = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        1
      );
      const monthEnd = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        0
      );

      // Expand to cover the week view too
      const rangeStart = weekStart < monthStart ? weekStart : monthStart;
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const rangeEnd = weekEnd > monthEnd ? weekEnd : monthEnd;

      const params = new URLSearchParams({
        start: formatYMD(rangeStart),
        end: formatYMD(rangeEnd),
      });

      const res = await fetch(`/api/v1/calendar?${params}`);
      if (!res.ok) throw new Error("Failed to fetch calendar");
      const json = await res.json();
      setEvents(json.data ?? []);
    } catch {
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [weekStart, currentMonth]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  function handlePrevWeek() {
    setWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d;
    });
  }

  function handleNextWeek() {
    setWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  }

  function handlePrevMonth() {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }

  function handleNextMonth() {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }

  return (
    <>
      {/* Mobile: week view */}
      <div className="md:hidden">
        <WeekView
          events={events}
          weekStart={weekStart}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          isLoading={isLoading}
        />
      </div>

      {/* Desktop: month view */}
      <div className="hidden md:block">
        <MonthView
          events={events}
          currentMonth={currentMonth}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          isLoading={isLoading}
        />
      </div>
    </>
  );
}
