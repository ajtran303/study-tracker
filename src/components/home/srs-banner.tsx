"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrainCircuit } from "lucide-react";

interface SrsBannerProps {
  srsDueCount: number;
}

export function SrsBanner({ srsDueCount }: SrsBannerProps) {
  if (srsDueCount === 0) return null;

  return (
    <Card className="border-[var(--primary)] bg-[var(--primary)]/5">
      <CardContent className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrainCircuit className="h-5 w-5 text-[var(--primary)] shrink-0" />
          <p className="text-sm font-medium">
            <span className="font-bold">{srsDueCount}</span> flashcard{srsDueCount !== 1 ? "s" : ""} due for review
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/flashcards">Review Now</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
