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

type AssignmentStatus = "PENDING" | "DONE";
type AssignmentType = "LAB" | "PROJECT" | "DISCUSSION" | "HOMEWORK";

interface Assignment {
  id: string;
  title: string;
  type: AssignmentType;
  dueDate: string | null;
  status: AssignmentStatus;
}

interface AssignmentListProps {
  assignments: Assignment[];
  onAssignmentsChange: (assignments: Assignment[]) => void;
}

const TYPE_COLORS: Record<AssignmentType, string> = {
  LAB: "bg-blue-600/20 text-blue-400",
  PROJECT: "bg-purple-600/20 text-purple-400",
  DISCUSSION: "bg-orange-600/20 text-orange-400",
  HOMEWORK: "bg-zinc-600/20 text-zinc-400",
};

export function AssignmentList({
  assignments,
  onAssignmentsChange,
}: AssignmentListProps) {
  const [editItem, setEditItem] = useState<Assignment | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editType, setEditType] = useState<AssignmentType>("HOMEWORK");
  const [editDate, setEditDate] = useState("");
  const [saving, setSaving] = useState(false);

  const sorted = [...assignments].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  async function toggleStatus(assignment: Assignment) {
    const newStatus: AssignmentStatus =
      assignment.status === "PENDING" ? "DONE" : "PENDING";

    // Optimistic update
    const updated = assignments.map((a) =>
      a.id === assignment.id ? { ...a, status: newStatus } : a
    );
    onAssignmentsChange(updated);

    try {
      const res = await fetch(`/api/v1/assignments/${assignment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        onAssignmentsChange(assignments);
      }
    } catch {
      onAssignmentsChange(assignments);
    }
  }

  function openEdit(assignment: Assignment) {
    setEditItem(assignment);
    setEditTitle(assignment.title);
    setEditType(assignment.type);
    setEditDate(
      assignment.dueDate
        ? new Date(assignment.dueDate).toISOString().split("T")[0]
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
      const res = await fetch(`/api/v1/assignments/${editItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = await res.json();
        const updated = assignments.map((a) =>
          a.id === editItem.id ? json.data : a
        );
        onAssignmentsChange(updated);
        setEditItem(null);
      }
    } finally {
      setSaving(false);
    }
  }

  if (sorted.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No assignments
      </p>
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {sorted.map((assignment) => {
          const days = daysLeft(assignment.dueDate);
          const isDone = assignment.status === "DONE";
          return (
            <div
              key={assignment.id}
              className="flex items-center gap-3 py-3 px-1"
            >
              <button
                type="button"
                onClick={() => toggleStatus(assignment)}
                className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={`Toggle ${assignment.title} status`}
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
                <div className="flex items-center gap-2">
                  <p
                    className={`text-sm font-medium leading-tight ${
                      isDone ? "line-through text-muted-foreground" : ""
                    }`}
                  >
                    {assignment.title}
                  </p>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      TYPE_COLORS[assignment.type]
                    }`}
                  >
                    {assignment.type}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  {assignment.dueDate && (
                    <span>
                      Due{" "}
                      {formatDate(assignment.dueDate, {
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
                          ? "Due today"
                          : `${days}d left`}
                    </span>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-9 w-9"
                onClick={() => openEdit(assignment)}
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
            <DialogTitle>Edit Assignment</DialogTitle>
            <DialogDescription>
              Update assignment details below.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="assign-title">Title</Label>
              <Input
                id="assign-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="assign-type">Type</Label>
              <Select
                value={editType}
                onValueChange={(v) => setEditType(v as AssignmentType)}
              >
                <SelectTrigger id="assign-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HOMEWORK">Homework</SelectItem>
                  <SelectItem value="LAB">Lab</SelectItem>
                  <SelectItem value="PROJECT">Project</SelectItem>
                  <SelectItem value="DISCUSSION">Discussion</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="assign-date">Due Date</Label>
              <Input
                id="assign-date"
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
