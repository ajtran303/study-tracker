"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface TimerState {
  startedAt: number | null;
  courseId: string | null;
  courseName: string | null;
  courseColor: string | null;
  notes: string;
}

interface StudyTimerContextType {
  timer: TimerState;
  isRunning: boolean;
  startTimer: (course?: { id: string; name: string; color: string }) => void;
  stopTimer: () => Promise<void>;
  updateNotes: (notes: string) => void;
  formatElapsed: () => string;
}

const StudyTimerContext = createContext<StudyTimerContextType | null>(null);

const STORAGE_KEY = "study-timer";

export function StudyTimerProvider({ children }: { children: React.ReactNode }) {
  const [timer, setTimer] = useState<TimerState>({
    startedAt: null,
    courseId: null,
    courseName: null,
    courseColor: null,
    notes: "",
  });

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setTimer(JSON.parse(stored));
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
  }, [timer]);

  const isRunning = timer.startedAt !== null;

  const startTimer = useCallback((course?: { id: string; name: string; color: string }) => {
    setTimer({
      startedAt: Date.now(),
      courseId: course?.id ?? null,
      courseName: course?.name ?? null,
      courseColor: course?.color ?? null,
      notes: "",
    });
  }, []);

  const stopTimer = useCallback(async () => {
    if (!timer.startedAt) return;
    const durationMinutes = Math.round((Date.now() - timer.startedAt) / 60000);
    try {
      await fetch("/api/v1/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startedAt: new Date(timer.startedAt).toISOString(),
          endedAt: new Date().toISOString(),
          durationMinutes: Math.max(1, durationMinutes),
          courseId: timer.courseId,
          notes: timer.notes || null,
        }),
      });
    } catch {}
    setTimer({ startedAt: null, courseId: null, courseName: null, courseColor: null, notes: "" });
  }, [timer]);

  const updateNotes = useCallback((notes: string) => {
    setTimer((prev) => ({ ...prev, notes }));
  }, []);

  const formatElapsed = useCallback(() => {
    if (!timer.startedAt) return "00:00:00";
    const elapsed = Math.floor((Date.now() - timer.startedAt) / 1000);
    const h = Math.floor(elapsed / 3600);
    const m = Math.floor((elapsed % 3600) / 60);
    const s = elapsed % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [timer.startedAt]);

  return (
    <StudyTimerContext.Provider value={{ timer, isRunning, startTimer, stopTimer, updateNotes, formatElapsed }}>
      {children}
    </StudyTimerContext.Provider>
  );
}

export function useStudyTimer() {
  const ctx = useContext(StudyTimerContext);
  if (!ctx) throw new Error("useStudyTimer must be used within StudyTimerProvider");
  return ctx;
}
