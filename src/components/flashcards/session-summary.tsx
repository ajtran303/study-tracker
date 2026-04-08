"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SessionStats {
  total: number;
  forgot: number;
  hard: number;
  good: number;
  easy: number;
}

interface SessionSummaryProps {
  stats: SessionStats;
  onDone: () => void;
}

export function SessionSummary({ stats, onDone }: SessionSummaryProps) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
          <svg
            className="h-6 w-6 text-green-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <CardTitle className="text-lg">Session Complete!</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center text-sm text-muted-foreground">
          You reviewed <span className="font-semibold text-foreground">{stats.total}</span> card{stats.total !== 1 ? "s" : ""}
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-red-500">Forgot</span>
            <span className="font-semibold">{stats.forgot}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-yellow-500">Hard</span>
            <span className="font-semibold">{stats.hard}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-blue-500">Good</span>
            <span className="font-semibold">{stats.good}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-green-500">Easy</span>
            <span className="font-semibold">{stats.easy}</span>
          </div>
        </div>

        <Button onClick={onDone} className="w-full min-h-[48px]">
          Done
        </Button>
      </CardContent>
    </Card>
  );
}
