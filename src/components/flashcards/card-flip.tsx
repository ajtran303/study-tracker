"use client";

import { cn } from "@/lib/utils";

interface CardFlipProps {
  front: string;
  back: string;
  flipped: boolean;
  onFlip: () => void;
  topicName?: string;
}

export function CardFlip({ front, back, flipped, onFlip, topicName }: CardFlipProps) {
  return (
    <div
      className="card-flip w-full cursor-pointer"
      onClick={onFlip}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onFlip();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={flipped ? "Showing answer. Tap to show question." : "Showing question. Tap to show answer."}
    >
      <div className={cn("card-flip-inner min-h-[300px] w-full", flipped && "flipped")}>
        {/* Front */}
        <div className="card-flip-front flex flex-col items-center justify-center rounded-xl border border-border bg-card p-6 text-card-foreground shadow">
          {topicName && (
            <span className="absolute top-3 left-3 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground truncate max-w-[calc(100%-1.5rem)]">
              {topicName}
            </span>
          )}
          <div className="flex flex-1 flex-col items-center justify-center">
            <p className="text-xl font-semibold text-center leading-relaxed">{front}</p>
            <p className="mt-4 text-xs text-muted-foreground">Tap to reveal</p>
          </div>
        </div>
        {/* Back */}
        <div className="card-flip-back flex flex-col items-center justify-center rounded-xl border border-border bg-card p-6 text-card-foreground shadow">
          {topicName && (
            <span className="absolute top-3 left-3 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground truncate max-w-[calc(100%-1.5rem)]">
              {topicName}
            </span>
          )}
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto">
            <p className="text-center text-sm leading-relaxed">{back}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
