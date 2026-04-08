"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DeadlineList,
} from "@/components/deadlines/deadline-list";
import type { DeadlineItemData } from "@/components/deadlines/deadline-item";

export default function DeadlinesPage() {
  const [deadlines, setDeadlines] = useState<DeadlineItemData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hideDone, setHideDone] = useState(true);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  const fetchDeadlines = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (hideDone) params.set("hideDone", "true");
      const res = await fetch(`/api/v1/deadlines?${params}`);
      if (!res.ok) throw new Error("Failed to fetch deadlines");
      const json = await res.json();
      setDeadlines(json.data ?? []);
    } catch {
      setDeadlines([]);
    } finally {
      setIsLoading(false);
    }
  }, [hideDone]);

  useEffect(() => {
    fetchDeadlines();
  }, [fetchDeadlines]);

  async function handleToggleDone(item: DeadlineItemData, done: boolean) {
    const key = `${item.kind}-${item.id}`;
    setTogglingIds((prev) => new Set(prev).add(key));

    try {
      const endpoint =
        item.kind === "assignment"
          ? `/api/v1/assignments/${item.id}`
          : `/api/v1/exams/${item.id}`;

      const status =
        item.kind === "assignment"
          ? done
            ? "DONE"
            : "PENDING"
          : done
            ? "COMPLETED"
            : "UPCOMING";

      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) throw new Error("Failed to update");

      // Optimistically update the local state
      setDeadlines((prev) =>
        hideDone && done
          ? prev.filter(
              (d) => !(d.id === item.id && d.kind === item.kind)
            )
          : prev.map((d) =>
              d.id === item.id && d.kind === item.kind
                ? { ...d, done }
                : d
            )
      );
    } catch {
      // Revert on failure — refetch
      fetchDeadlines();
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">Deadlines</h1>
        <Button
          variant={hideDone ? "default" : "outline"}
          size="sm"
          onClick={() => setHideDone((v) => !v)}
        >
          {hideDone ? "Showing active" : "Showing all"}
        </Button>
      </div>

      <DeadlineList
        deadlines={deadlines}
        onToggleDone={handleToggleDone}
        togglingIds={togglingIds}
        isLoading={isLoading}
      />
    </div>
  );
}
