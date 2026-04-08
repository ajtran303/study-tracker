"use client";

import { useStudyTimer } from "@/contexts/study-timer-context";
import { useEffect, useState } from "react";

export function TimerDisplay() {
  const { formatElapsed, isRunning } = useStudyTimer();
  const [display, setDisplay] = useState("00:00:00");

  useEffect(() => {
    if (!isRunning) {
      setDisplay("00:00:00");
      return;
    }
    // Update immediately on mount
    setDisplay(formatElapsed());
    const interval = setInterval(() => {
      setDisplay(formatElapsed());
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, formatElapsed]);

  return (
    <div className="text-center">
      <span className="font-mono text-6xl font-bold tracking-tight">
        {display}
      </span>
    </div>
  );
}
