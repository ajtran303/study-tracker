"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { formatDate, daysLeft } from "@/lib/utils";
import { Pencil, Check, Circle } from "lucide-react";

type ExamStatus = "UPCOMING" | "COMPLETED";
type ExamType = "QUIZ" | "MIDTERM" | "FINAL";

interface ExamTopic {
  id: string;
  topicId: string;
  topic?: {
    id: string;
    chapter: number;
    title: string;
  };
}

interface Exam {
  id: string;
  title: string;
  type: ExamType;
  dueDate: string | null;
  status: ExamStatus;
  examTopics: ExamTopic[];
}

interface ExamListProps {
  exams: Exam[];
  onExamsChange: (exams: Exam[]) => void;
}

const TYPE_COLORS: Record<ExamType, string> = {
  QUIZ: "bg-teal-600/20 text-teal-400",
  MIDTERM: "bg-amber-600/20 text-amber-400",
  FINAL: "bg-red-600/20 text-red-400",
};

export function ExamList({ exams, onExamsChange }: ExamListProps) {
  const [editItem, setEditItem] = useState<Exam | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState<ExamType>("QUIZ");
  const [editDate, setEditDate] = useState("");
  const [saving, setSaving] = useState(false);

  const sorted = [...exams].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  async function toggleStatus(exam: Exam) {
    const newStatus: ExamStatus =
      exam.status === "UPCOMING" ? "COMPLETED" : "UPCOMING";

    // Optimistic update
    const updated = exams.map((e) =>
      e.id === exam.id ? { ...e, status: newStatus } : e
    );
    onExamsChange(updated);

    try {
      const res = await fetch(`/api/v1/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        onExamsChange(exams);
      }
    } catch {
      onExamsChange(exams);
    }
  }

  function openEdit(exam: Exam) {
    setEditItem(exam);
    setEditTitle(exam.title);
    setEditType(exam.type);
    setEditDate(
      exam.dueDate
        ? new Date(exam.dueDate).toISOString().split("T")[0]
        : ""
    );
  }

  async function handleEditSave() {
    if (!editItem) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title: editTitle,
        type: editType,
      };
      if (editDate) {
        body.dueDate = new Date(editDate + "T12:00:00Z").toISOString();
      } else {
        body.dueDate = null;
      }
      const res = await fetch(`/api/v1/exams/${editItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = await res.json();
        // Preserve examTopics from the original since PATCH may not return them
        const updated = exams.map((e) =>
          e.id === editItem.id
            ? { ...json.data, examTopics: editItem.examTopics }
            : e
        );
        onExamsChange(updated);
        setEditItem(null);
      }
    } finally {
      setSaving(false);
    }
  }

  if (sorted.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No exams
      </p>
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {sorted.map((exam) => {
          const days = daysLeft(exam.dueDate);
          const isDone = exam.status === "COMPLETED";
          const chapters = exam.examTopics
            .map((et) => et.topic?.chapter)
            .filter((c): c is number => c !== undefined)
            .sort((a, b) => a - b);

          return (
            <div
              key={exam.id}
              className="flex items-center gap-3 py-3 px-1"
            >
              <button
                type="button"
                onClick={() => toggleStatus(exam)}
                className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={`Toggle ${exam.title} status`}
              >
                {isDone ? (
                  <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </div>
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p
                    className={`text-sm font-medium leading-tight ${
                      isDone ? "line-through text-muted-foreground" : ""
                    }`}
                  >
                    {exam.title}
                  </p>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      TYPE_COLORS[exam.type]
                    }`}
                  >
                    {exam.type}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  {exam.dueDate && (
                    <span>
                      {formatDate(exam.dueDate, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  )}
                  {days !== null && !isDone && (
                    <span
                      className={
                        days < 0
                          ? "text-destructive font-medium"
                          : days <= 3
                            ? "text-yellow-500 font-medium"
                            : ""
                      }
                    >
                      {days < 0
                        ? `${Math.abs(days)}d overdue`
                        : days === 0
                          ? "Today"
                          : `${days}d left`}
                    </span>
                  )}
                </div>
                {chapters.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {chapters.map((ch) => (
                      <Badge
                        key={ch}
                        variant="outline"
                        className="text-[10px] px-1.5 py-0"
                      >
                        Ch. {ch}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-9 w-9"
                onClick={() => openEdit(exam)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog
        open={editItem !== null}
        onOpenChange={(open) => !open && setEditItem(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Exam</DialogTitle>
            <DialogDescription>Update exam details below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="exam-title">Title</Label>
              <Input
                id="exam-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="exam-type">Type</Label>
              <Select
                value={editType}
                onValueChange={(v) => setEditType(v as ExamType)}
              >
                <SelectTrigger id="exam-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="QUIZ">Quiz</SelectItem>
                  <SelectItem value="MIDTERM">Midterm</SelectItem>
                  <SelectItem value="FINAL">Final</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="exam-date">Date</Label>
              <Input
                id="exam-date"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditItem(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button onClick={handleEditSave} disabled={saving || !editTitle}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
