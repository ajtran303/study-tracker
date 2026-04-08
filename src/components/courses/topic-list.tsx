"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";
import { Pencil } from "lucide-react";

type TopicStatus = "NOT_STARTED" | "STARTED" | "DONE";

interface Topic {
  id: string;
  title: string;
  chapter: number;
  assignedDate: string | null;
  status: TopicStatus;
}

interface TopicListProps {
  topics: Topic[];
  onTopicsChange: (topics: Topic[]) => void;
}

const STATUS_ORDER: TopicStatus[] = ["NOT_STARTED", "STARTED", "DONE"];

const STATUS_STYLES: Record<TopicStatus, { variant: "secondary" | "warning" | "default"; label: string }> = {
  NOT_STARTED: { variant: "secondary", label: "Not Started" },
  STARTED: { variant: "warning", label: "Started" },
  DONE: { variant: "default", label: "Done" },
};

export function TopicList({ topics, onTopicsChange }: TopicListProps) {
  const [editTopic, setEditTopic] = useState<Topic | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editChapter, setEditChapter] = useState("");
  const [editDate, setEditDate] = useState("");
  const [saving, setSaving] = useState(false);

  const sorted = [...topics].sort((a, b) => a.chapter - b.chapter);

  async function cycleStatus(topic: Topic) {
    const currentIdx = STATUS_ORDER.indexOf(topic.status);
    const nextStatus = STATUS_ORDER[(currentIdx + 1) % STATUS_ORDER.length];

    // Optimistic update
    const updated = topics.map((t) =>
      t.id === topic.id ? { ...t, status: nextStatus } : t
    );
    onTopicsChange(updated);

    try {
      const res = await fetch(`/api/v1/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        // Revert on error
        onTopicsChange(topics);
      }
    } catch {
      onTopicsChange(topics);
    }
  }

  function openEdit(topic: Topic) {
    setEditTopic(topic);
    setEditTitle(topic.title);
    setEditChapter(String(topic.chapter));
    setEditDate(
      topic.assignedDate
        ? new Date(topic.assignedDate).toISOString().split("T")[0]
        : ""
    );
  }

  async function handleEditSave() {
    if (!editTopic) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title: editTitle,
        chapter: parseInt(editChapter, 10),
      };
      if (editDate) {
        body.assignedDate = new Date(editDate + "T12:00:00Z").toISOString();
      } else {
        body.assignedDate = null;
      }
      const res = await fetch(`/api/v1/topics/${editTopic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = await res.json();
        const updated = topics.map((t) =>
          t.id === editTopic.id ? json.data : t
        );
        onTopicsChange(updated);
        setEditTopic(null);
      }
    } finally {
      setSaving(false);
    }
  }

  if (sorted.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No topics yet
      </p>
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {sorted.map((topic) => {
          const style = STATUS_STYLES[topic.status];
          return (
            <div
              key={topic.id}
              className="flex items-center gap-3 py-3 px-1"
            >
              <button
                type="button"
                onClick={() => cycleStatus(topic)}
                className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={`Change status of chapter ${topic.chapter}`}
              >
                <Badge
                  variant={style.variant}
                  className="cursor-pointer select-none text-xs"
                >
                  {style.label}
                </Badge>
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-tight">
                  Ch. {topic.chapter}: {topic.title}
                </p>
                {topic.assignedDate && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(topic.assignedDate, {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-9 w-9"
                onClick={() => openEdit(topic)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog
        open={editTopic !== null}
        onOpenChange={(open) => !open && setEditTopic(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Topic</DialogTitle>
            <DialogDescription>Update topic details below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="topic-chapter">Chapter</Label>
              <Input
                id="topic-chapter"
                type="number"
                min={1}
                value={editChapter}
                onChange={(e) => setEditChapter(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="topic-title">Title</Label>
              <Input
                id="topic-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="topic-date">Assigned Date</Label>
              <Input
                id="topic-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditTopic(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={saving || !editTitle || !editChapter}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
