"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Timer } from "lucide-react";
import { useStudyTimer } from "@/contexts/study-timer-context";
import { cn } from "@/lib/utils";

export function FloatingTimer() {
  const { isRunning, formatElapsed, timer } = useStudyTimer();
  const [display, setDisplay] = useState("00:00:00");

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => setDisplay(formatElapsed()), 1000);
    return () => clearInterval(interval);
  }, [isRunning, formatElapsed]);

  if (!isRunning) return null;

  return (
    <Link href="/timer"
      className={cn(
        "fixed z-40 flex items-center gap-2 rounded-full px-4 py-2 shadow-lg transition-all",
        "bg-primary text-primary-foreground",
        "bottom-[calc(4.5rem+env(safe-area-inset-bottom)+0.5rem)] right-4",
        "md:bottom-4 md:right-4"
      )}
      style={timer.courseColor ? { backgroundColor: timer.courseColor } : undefined}>
      <Timer className="h-4 w-4" />
      <span className="font-mono text-sm font-medium">{display}</span>
      {timer.courseName && (
        <span className="max-w-[100px] truncate text-xs opacity-80">{timer.courseName}</span>
      )}
    </Link>
  );
}
