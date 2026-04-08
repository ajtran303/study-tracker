"use client";

import { useState, useCallback } from "react";
import { useStudyTimer } from "@/contexts/study-timer-context";
import { TimerDisplay } from "@/components/timer/timer-display";
import {
  CourseSelector,
  useCourses,
  type CourseOption,
} from "@/components/timer/course-selector";
import { ManualEntry } from "@/components/timer/manual-entry";
import { RecentSessions } from "@/components/timer/recent-sessions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ChevronDown } from "lucide-react";

export default function TimerPage() {
  const {
    timer,
    isRunning,
    startTimer,
    stopTimer,
    updateNotes,
  } = useStudyTimer();

  const { courses, loading: coursesLoading } = useCourses();
  const [selectedCourse, setSelectedCourse] = useState<CourseOption | null>(
    null
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleStart = useCallback(() => {
    if (selectedCourse) {
      startTimer({
        id: selectedCourse.id,
        name: selectedCourse.name,
        color: selectedCourse.color,
      });
    } else {
      startTimer();
    }
  }, [selectedCourse, startTimer]);

  const handleStop = useCallback(async () => {
    await stopTimer();
    setRefreshKey((k) => k + 1);
  }, [stopTimer]);

  const handleManualLogged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="mx-auto max-w-lg px-4 py-6 space-y-8">
      {/* Timer Section */}
      <div className="space-y-6">
        {!isRunning ? (
          /* ---- IDLE STATE ---- */
          <div className="space-y-6">
            <div className="text-center py-8">
              <h1 className="text-2xl font-semibold tracking-tight">
                Ready to study?
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Pick a course and start the timer
              </p>
            </div>

            <div>
              <Label htmlFor="timer-course">Course (optional)</Label>
              <CourseSelector
                id="timer-course"
                value={selectedCourse?.id ?? null}
                onChange={setSelectedCourse}
                courses={courses}
                disabled={coursesLoading}
              />
            </div>

            <Button
              onClick={handleStart}
              size="lg"
              className="w-full min-h-[56px] text-lg font-semibold"
            >
              Start Studying
            </Button>

            {/* Manual entry collapsible */}
            <div>
              <button
                type="button"
                className="flex w-full items-center justify-between text-sm text-muted-foreground hover:text-foreground transition-colors py-2 cursor-pointer"
                onClick={() => setManualOpen((v) => !v)}
              >
                <span>Or log manually</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    manualOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {manualOpen && (
                <div className="pt-2">
                  <ManualEntry
                    courses={courses}
                    onSessionLogged={handleManualLogged}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ---- RUNNING STATE ---- */
          <div className="space-y-6">
            <div className="py-8">
              <TimerDisplay />

              {/* Course label */}
              <div className="flex items-center justify-center gap-2 mt-4">
                {timer.courseColor && (
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: timer.courseColor }}
                  />
                )}
                <span className="text-sm text-muted-foreground">
                  {timer.courseName ?? "General"}
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor="timer-notes">What are you working on?</Label>
              <Textarea
                id="timer-notes"
                placeholder="Notes about this session..."
                value={timer.notes}
                onChange={(e) => updateNotes(e.target.value)}
                className="mt-1"
                rows={4}
              />
            </div>

            <Button
              onClick={handleStop}
              variant="destructive"
              size="lg"
              className="w-full min-h-[56px] text-lg font-semibold"
            >
              Stop & Save
            </Button>
          </div>
        )}
      </div>

      <Separator />

      {/* Recent Sessions - always visible */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3">
          Recent Sessions
        </h2>
        <RecentSessions refreshKey={refreshKey} />
      </div>
    </div>
  );
}
