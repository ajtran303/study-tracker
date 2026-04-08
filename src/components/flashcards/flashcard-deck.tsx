"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CardFlip } from "./card-flip";
import { RatingButtons } from "./rating-buttons";
import { SessionSummary } from "./session-summary";
import { DeckSelector } from "./deck-selector";

// ---- Types ----

interface FlashcardData {
  id: string;
  front: string;
  back: string;
  topicId: string;
  nextReviewAt: string | null;
  topic?: { title: string; course: { code: string } };
}

interface SessionStats {
  total: number;
  forgot: number;
  hard: number;
  good: number;
  easy: number;
}

// ---- Helpers ----

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Review Mode ----

function ReviewMode() {
  const [cards, setCards] = useState<FlashcardData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [rated, setRated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [stats, setStats] = useState<SessionStats>({ total: 0, forgot: 0, hard: 0, good: 0, easy: 0 });
  const [submitting, setSubmitting] = useState(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    async function loadDue() {
      setLoading(true);
      try {
        const res = await fetch("/api/v1/flashcards/review");
        const json = await res.json();
        const data: FlashcardData[] = json.data ?? [];
        setCards(data);
        setStats({ total: data.length, forgot: 0, hard: 0, good: 0, easy: 0 });
        setCurrentIndex(0);
        setFlipped(false);
        setRated(false);
        setSessionComplete(false);
      } finally {
        setLoading(false);
      }
    }
    loadDue();
  }, []);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const handleRate = useCallback(async (quality: number) => {
    if (rated || submitting) return;
    setRated(true);
    setSubmitting(true);

    const card = cards[currentIndex];

    // Update stats
    setStats((prev) => {
      const next = { ...prev };
      if (quality === 1) next.forgot++;
      else if (quality === 3) next.hard++;
      else if (quality === 4) next.good++;
      else if (quality === 5) next.easy++;
      return next;
    });

    // POST review
    try {
      await fetch(`/api/v1/flashcards/${card.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
    } catch {
      // Continue even if request fails
    }

    setSubmitting(false);

    // Auto-advance after short delay
    advanceTimerRef.current = setTimeout(() => {
      if (currentIndex < cards.length - 1) {
        setCurrentIndex((i) => i + 1);
        setFlipped(false);
        setRated(false);
      } else {
        setSessionComplete(true);
      }
    }, 400);
  }, [rated, submitting, cards, currentIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (sessionComplete || loading || !cards.length) return;

      if (e.key === " " || e.key === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      }

      if (flipped && !rated) {
        const keyMap: Record<string, number> = { "1": 1, "2": 3, "3": 4, "4": 5 };
        if (keyMap[e.key] !== undefined) {
          handleRate(keyMap[e.key]);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sessionComplete, loading, cards.length, flipped, rated, handleRate]);

  function handleDone() {
    // Reset to reload due cards
    setCards([]);
    setLoading(true);
    setSessionComplete(false);
    setCurrentIndex(0);
    setFlipped(false);
    setRated(false);
    setStats({ total: 0, forgot: 0, hard: 0, good: 0, easy: 0 });
    // Re-fetch
    fetch("/api/v1/flashcards/review")
      .then((res) => res.json())
      .then((json) => {
        const data: FlashcardData[] = json.data ?? [];
        setCards(data);
        setStats({ total: data.length, forgot: 0, hard: 0, good: 0, easy: 0 });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-3 w-32 rounded" />
        <Skeleton className="min-h-[300px] w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-md" />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
          <svg
            className="h-7 w-7 text-green-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-lg font-medium">All caught up!</p>
        <p className="mt-1 text-sm text-muted-foreground">No flashcards due for review.</p>
      </div>
    );
  }

  if (sessionComplete) {
    return <SessionSummary stats={stats} onDone={handleDone} />;
  }

  const card = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Card {currentIndex + 1} of {cards.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Course / topic label */}
      {card.topic && (
        <p className="text-xs text-muted-foreground text-center">
          {card.topic.course.code} &middot; {card.topic.title}
        </p>
      )}

      {/* Card */}
      <CardFlip
        front={card.front}
        back={card.back}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
      />

      {/* Rating buttons — show after flip */}
      {flipped && !rated && (
        <RatingButtons onRate={handleRate} disabled={submitting} />
      )}

      {/* Rated indicator */}
      {flipped && rated && (
        <p className="text-center text-xs text-muted-foreground">Advancing...</p>
      )}

      {/* Keyboard hint (desktop) */}
      <p className="hidden sm:block text-center text-xs text-muted-foreground">
        Space = Flip &middot; 1 = Forgot &middot; 2 = Hard &middot; 3 = Good &middot; 4 = Easy
      </p>
    </div>
  );
}

// ---- Browse Mode ----

function BrowseMode() {
  const [cards, setCards] = useState<FlashcardData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selection, setSelection] = useState<{ courseId?: string; topicIds: string[] }>({ topicIds: [] });

  const handleSelectionChange = useCallback((params: { courseId?: string; topicIds: string[] }) => {
    setSelection(params);
  }, []);

  useEffect(() => {
    if (!selection.courseId) {
      setCards([]);
      return;
    }

    async function loadCards() {
      setLoading(true);
      try {
        // If specific topics selected, fetch for each; otherwise fetch by course
        if (selection.topicIds.length > 0) {
          const allCards: FlashcardData[] = [];
          for (const topicId of selection.topicIds) {
            const res = await fetch(`/api/v1/flashcards?topicId=${topicId}`);
            const json = await res.json();
            allCards.push(...(json.data ?? []));
          }
          setCards(allCards);
        } else {
          const res = await fetch(`/api/v1/flashcards?courseId=${selection.courseId}`);
          const json = await res.json();
          setCards(json.data ?? []);
        }
        setCurrentIndex(0);
        setFlipped(false);
      } finally {
        setLoading(false);
      }
    }
    loadCards();
  }, [selection]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!cards.length) return;

      if (e.key === " " || e.key === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        setCurrentIndex((i) => Math.min(i + 1, cards.length - 1));
        setFlipped(false);
      } else if (e.key === "ArrowLeft") {
        setCurrentIndex((i) => Math.max(i - 1, 0));
        setFlipped(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cards.length]);

  function handleShuffle() {
    setCards((prev) => shuffle(prev));
    setCurrentIndex(0);
    setFlipped(false);
  }

  return (
    <div className="space-y-4">
      <DeckSelector onSelectionChange={handleSelectionChange} />

      {loading ? (
        <Skeleton className="min-h-[300px] w-full rounded-xl" />
      ) : cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {selection.courseId ? "No flashcards found for this selection." : "Select a course to browse flashcards."}
          </p>
        </div>
      ) : (
        <>
          {/* Shuffle */}
          {cards.length > 1 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={handleShuffle}>
                Shuffle
              </Button>
            </div>
          )}

          {/* Card */}
          <CardFlip
            front={cards[currentIndex].front}
            back={cards[currentIndex].back}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />

          {/* Navigation */}
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="sm"
              className="min-h-[48px] px-4"
              disabled={currentIndex === 0}
              onClick={() => {
                setCurrentIndex((i) => i - 1);
                setFlipped(false);
              }}
            >
              &larr; Prev
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums min-w-[60px] text-center">
              {currentIndex + 1} of {cards.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="min-h-[48px] px-4"
              disabled={currentIndex === cards.length - 1}
              onClick={() => {
                setCurrentIndex((i) => i + 1);
                setFlipped(false);
              }}
            >
              Next &rarr;
            </Button>
          </div>

          {/* Keyboard hint (desktop) */}
          <p className="hidden sm:block text-center text-xs text-muted-foreground">
            Space = Flip &middot; &larr; / &rarr; = Navigate
          </p>
        </>
      )}
    </div>
  );
}

// ---- Main Export ----

interface FlashcardDeckProps {
  mode: "review" | "browse";
}

export function FlashcardDeck({ mode }: FlashcardDeckProps) {
  if (mode === "review") return <ReviewMode />;
  return <BrowseMode />;
}
