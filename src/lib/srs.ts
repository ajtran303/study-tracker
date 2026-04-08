import { toNoonUTC } from "./utils";

export interface SrsInput {
  quality: number; // 0-5
  currentInterval: number;
  currentEaseFactor: number;
  currentRepetitions: number;
}

export interface SrsOutput {
  nextInterval: number;
  nextEaseFactor: number;
  nextRepetitions: number;
  nextReviewAt: Date;
}

export function computeSrs(input: SrsInput): SrsOutput {
  const { quality, currentInterval, currentEaseFactor, currentRepetitions } = input;

  let nextInterval: number;
  let nextRepetitions: number;

  if (quality < 3) {
    nextInterval = 1;
    nextRepetitions = 0;
  } else {
    if (currentRepetitions === 0) {
      nextInterval = 1;
    } else if (currentRepetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(currentInterval * currentEaseFactor);
    }
    nextRepetitions = currentRepetitions + 1;
  }

  // EF adjustment: ef + (0.1 - (5-q) * (0.08 + (5-q) * 0.02))
  const qDiff = 5 - quality;
  const efDelta = 0.1 - qDiff * (0.08 + qDiff * 0.02);
  let nextEaseFactor = currentEaseFactor + efDelta;
  if (nextEaseFactor < 1.3) nextEaseFactor = 1.3;

  const now = new Date();
  const nextDate = new Date(now);
  nextDate.setUTCDate(nextDate.getUTCDate() + nextInterval);
  const nextReviewAt = toNoonUTC(nextDate);

  return { nextInterval, nextEaseFactor, nextRepetitions, nextReviewAt };
}
