"use client";

import { useEffect, useState, useCallback } from "react";

interface StudySession {
  id: string;
  startedAt: string;
  durationMinutes: number | null;
  notes: string | null;
  course: { name: string; color: string } | null;
}

function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${minutes}m`;
}

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

interface RecentSessionsProps {
  refreshKey: number;
}

export function RecentSessions({ refreshKey }: RecentSessionsProps) {
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/study-sessions");
      const json = await res.json();
      const data = json.data ?? [];
      // Take last 10
      setSessions(Array.isArray(data) ? data.slice(0, 10) : []);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions, refreshKey]);

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-lg border p-3 animate-pulse"
          >
            <div className="h-2.5 w-2.5 rounded-full bg-muted" />
            <div className="flex-1 space-y-1">
              <div className="h-4 w-24 rounded bg-muted" />
              <div className="h-3 w-32 rounded bg-muted" />
            </div>
            <div className="h-4 w-10 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No study sessions yet. Start your first one above!
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {sessions.map((s) => (
        <div
          key={s.id}
          className="flex items-center gap-3 rounded-lg border p-3 text-sm"
        >
          {s.course ? (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.course.color }}
            />
          ) : (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-medium truncate">
                {s.course?.name ?? "General"}
              </span>
              <span className="text-xs text-muted-foreground shrink-0">
                {relativeTime(s.startedAt)}
              </span>
            </div>
            {s.notes && (
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {s.notes}
              </p>
            )}
          </div>
          <span className="text-xs font-mono shrink-0 text-muted-foreground">
            {s.durationMinutes ? formatDuration(s.durationMinutes) : "--"}
          </span>
        </div>
      ))}
    </div>
  );
}
