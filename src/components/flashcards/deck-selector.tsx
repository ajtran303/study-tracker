"use client";

import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface Course {
  id: string;
  code: string;
  title: string;
  color: string;
}

interface Topic {
  id: string;
  title: string;
  chapter: number;
}

interface DeckSelectorProps {
  onSelectionChange: (params: { courseId?: string; topicIds: string[] }) => void;
}

export function DeckSelector({ onSelectionChange }: DeckSelectorProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedTopicIds, setSelectedTopicIds] = useState<Set<string>>(new Set());
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingTopics, setLoadingTopics] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/v1/courses");
      const json = await res.json();
      setCourses(json.data ?? []);
      setLoadingCourses(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (!selectedCourseId) {
      setTopics([]);
      setSelectedTopicIds(new Set());
      return;
    }
    async function loadTopics() {
      setLoadingTopics(true);
      const res = await fetch(`/api/v1/courses/${selectedCourseId}/topics`);
      const json = await res.json();
      setTopics(json.data ?? []);
      setSelectedTopicIds(new Set());
      setLoadingTopics(false);
    }
    loadTopics();
  }, [selectedCourseId]);

  useEffect(() => {
    onSelectionChange({
      courseId: selectedCourseId || undefined,
      topicIds: Array.from(selectedTopicIds),
    });
  }, [selectedCourseId, selectedTopicIds, onSelectionChange]);

  function toggleTopic(id: string) {
    setSelectedTopicIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  if (loadingCourses) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Course selector */}
      <select
        value={selectedCourseId}
        onChange={(e) => setSelectedCourseId(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      >
        <option value="">Select a course...</option>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code} - {c.title}
          </option>
        ))}
      </select>

      {/* Topic multi-select */}
      {selectedCourseId && (
        loadingTopics ? (
          <Skeleton className="h-10 w-full rounded-md" />
        ) : topics.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedTopicIds(new Set())}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedTopicIds.size === 0
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              All Topics
            </button>
            {topics.map((t) => {
              const selected = selectedTopicIds.has(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => toggleTopic(t.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Ch. {t.chapter}: {t.title}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No topics in this course.</p>
        )
      )}
    </div>
  );
}
