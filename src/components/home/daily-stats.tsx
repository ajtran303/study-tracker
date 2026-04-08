"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingUp, Flame } from "lucide-react";

interface DailyStatsProps {
  todayMinutes: number;
  weekAverage: number;
  streak: number;
}

export function DailyStats({ todayMinutes, weekAverage, streak }: DailyStatsProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5 text-[var(--muted-foreground)] mb-1">
            <Clock className="h-3.5 w-3.5" />
            <span className="text-xs">Today</span>
          </div>
          <p className="text-lg font-bold">{todayMinutes}<span className="text-xs font-normal text-[var(--muted-foreground)]"> min</span></p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5 text-[var(--muted-foreground)] mb-1">
            <TrendingUp className="h-3.5 w-3.5" />
            <span className="text-xs">7-day avg</span>
          </div>
          <p className="text-lg font-bold">{weekAverage}<span className="text-xs font-normal text-[var(--muted-foreground)]"> min/d</span></p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5 text-[var(--muted-foreground)] mb-1">
            <Flame className="h-3.5 w-3.5" />
            <span className="text-xs">Streak</span>
          </div>
          <p className="text-lg font-bold">{streak}<span className="text-xs font-normal text-[var(--muted-foreground)]"> days</span></p>
        </CardContent>
      </Card>
    </div>
  );
}
