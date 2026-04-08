"use client";

import { Button } from "@/components/ui/button";

const RATINGS = [
  { label: "Forgot", quality: 1, className: "border-red-500 text-red-500 hover:bg-red-500/10" },
  { label: "Hard", quality: 3, className: "border-yellow-500 text-yellow-500 hover:bg-yellow-500/10" },
  { label: "Good", quality: 4, className: "border-blue-500 text-blue-500 hover:bg-blue-500/10" },
  { label: "Easy", quality: 5, className: "border-green-500 text-green-500 hover:bg-green-500/10" },
] as const;

interface RatingButtonsProps {
  onRate: (quality: number) => void;
  disabled?: boolean;
}

export function RatingButtons({ onRate, disabled }: RatingButtonsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
      {RATINGS.map((r) => (
        <Button
          key={r.label}
          variant="outline"
          className={`min-h-[48px] text-sm font-medium ${r.className}`}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onRate(r.quality);
          }}
        >
          {r.label}
          <span className="ml-1 text-xs opacity-60 hidden sm:inline">({
            r.quality === 1 ? "1" : r.quality === 3 ? "2" : r.quality === 4 ? "3" : "4"
          })</span>
        </Button>
      ))}
    </div>
  );
}

export { RATINGS };
