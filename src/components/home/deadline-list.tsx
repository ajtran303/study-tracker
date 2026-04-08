"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { daysLeft } from "@/lib/utils";

interface DeadlineItem {
  id: string;
  kind: "assignment" | "exam";
  title: string;
  dueDate: string | null;
  courseName: string;
  courseColor: string;
  type: string;
}

interface DeadlineListProps {
  deadlines: DeadlineItem[];
}

function daysLeftVariant(days: number | null): "destructive" | "warning" | "secondary" {
  if (days === null) return "secondary";
  if (days <= 2) return "destructive";
  if (days <= 5) return "warning";
  return "secondary";
}

function daysLeftLabel(days: number | null): string {
  if (days === null) return "";
  if (days <= 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function DeadlineList({ deadlines }: DeadlineListProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>Due This Week</CardTitle>
          <Link href="/deadlines" className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
            View All
          </Link>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {deadlines.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">No deadlines this week</p>
        ) : (
          <div className="space-y-3">
            {deadlines.map((item) => {
              const days = daysLeft(item.dueDate);
              return (
                <div key={`${item.kind}-${item.id}`} className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className="inline-block h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.courseColor }}
                      />
                      <span className="text-xs text-[var(--muted-foreground)] truncate">
                        {item.courseName}
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate">{item.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {item.type}
                    </Badge>
                    {days !== null && (
                      <Badge variant={daysLeftVariant(days)} className="text-[10px] px-1.5 py-0">
                        {daysLeftLabel(days)}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
