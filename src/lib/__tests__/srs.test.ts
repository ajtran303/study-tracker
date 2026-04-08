import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { computeSrs, SrsInput, SrsOutput } from "@/lib/srs";

const BASE_INPUT: SrsInput = {
  quality: 4,
  currentInterval: 1,
  currentEaseFactor: 2.5,
  currentRepetitions: 0,
};

function srs(overrides: Partial<SrsInput> = {}): SrsOutput {
  return computeSrs({ ...BASE_INPUT, ...overrides });
}

describe("computeSrs", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-07T10:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ── Interval progression (quality >= 3) ──────────────────────────

  describe("interval progression (quality >= 3)", () => {
    it("first successful review (repetitions=0) → interval=1, repetitions=1", () => {
      const result = srs({ quality: 3, currentRepetitions: 0 });
      expect(result.nextInterval).toBe(1);
      expect(result.nextRepetitions).toBe(1);
    });

    it("second successful review (repetitions=1) → interval=6, repetitions=2", () => {
      const result = srs({ quality: 4, currentRepetitions: 1 });
      expect(result.nextInterval).toBe(6);
      expect(result.nextRepetitions).toBe(2);
    });

    it("third+ successful review → interval = round(currentInterval * currentEaseFactor), repetitions+1", () => {
      const result = srs({
        quality: 4,
        currentRepetitions: 2,
        currentInterval: 6,
        currentEaseFactor: 2.5,
      });
      expect(result.nextInterval).toBe(Math.round(6 * 2.5)); // 15
      expect(result.nextRepetitions).toBe(3);
    });

    it("uses CURRENT easeFactor for multiplication, not the adjusted one", () => {
      // quality=3 decreases EF by 0.14, so adjusted EF = 2.36
      // but interval should use currentEaseFactor=2.5
      const result = srs({
        quality: 3,
        currentRepetitions: 2,
        currentInterval: 10,
        currentEaseFactor: 2.5,
      });
      expect(result.nextInterval).toBe(Math.round(10 * 2.5)); // 25, not round(10*2.36)=24
      expect(result.nextEaseFactor).toBeCloseTo(2.36, 10);
    });
  });

  // ── Interval reset (quality < 3) ─────────────────────────────────

  describe("interval reset (quality < 3)", () => {
    it.each([0, 1, 2])("quality=%i resets interval to 1 and repetitions to 0", (q) => {
      const result = srs({
        quality: q,
        currentRepetitions: 5,
        currentInterval: 30,
        currentEaseFactor: 2.5,
      });
      expect(result.nextInterval).toBe(1);
      expect(result.nextRepetitions).toBe(0);
    });

    it("does NOT reset easeFactor on failure", () => {
      const result = srs({
        quality: 2,
        currentRepetitions: 5,
        currentInterval: 30,
        currentEaseFactor: 2.5,
      });
      // EF delta for q=2: 0.1 - 3*(0.08 + 3*0.02) = 0.1 - 0.42 = -0.32
      expect(result.nextEaseFactor).toBeCloseTo(2.5 - 0.32, 10);
    });
  });

  // ── EaseFactor formula ────────────────────────────────────────────

  describe("easeFactor formula: ef + (0.1 - (5-q)*(0.08 + (5-q)*0.02))", () => {
    const expectedDeltas: Record<number, number> = {
      5: 0.1,
      4: 0.0,
      3: -0.14,
      2: -0.32,
      1: -0.54,
      0: -0.8,
    };

    it.each([0, 1, 2, 3, 4, 5])("quality=%i applies correct delta", (q) => {
      const ef = 2.5;
      const result = srs({ quality: q, currentEaseFactor: ef });
      const expected = ef + expectedDeltas[q];
      // Floor at 1.3
      expect(result.nextEaseFactor).toBeCloseTo(Math.max(expected, 1.3), 10);
    });
  });

  // ── EF floor at 1.3 ──────────────────────────────────────────────

  describe("easeFactor floor at 1.3", () => {
    it("clamps when calculated would drop below 1.3", () => {
      // EF=1.4, quality=0 => delta=-0.8 => 0.6 => clamped to 1.3
      const result = srs({ quality: 0, currentEaseFactor: 1.4 });
      expect(result.nextEaseFactor).toBe(1.3);
    });

    it("stays at 1.3 after repeated failures", () => {
      const result = srs({ quality: 0, currentEaseFactor: 1.3 });
      expect(result.nextEaseFactor).toBe(1.3);
    });

    it("recovers above 1.3 with quality=5", () => {
      // EF=1.3, quality=5 => delta=+0.1 => 1.4
      const result = srs({ quality: 5, currentEaseFactor: 1.3 });
      expect(result.nextEaseFactor).toBeCloseTo(1.4, 10);
    });
  });

  // ── nextReviewAt ──────────────────────────────────────────────────

  describe("nextReviewAt", () => {
    it("is set to noon UTC (hours=12, min=0, sec=0, ms=0)", () => {
      const result = srs({ quality: 4, currentRepetitions: 0 });
      expect(result.nextReviewAt.getUTCHours()).toBe(12);
      expect(result.nextReviewAt.getUTCMinutes()).toBe(0);
      expect(result.nextReviewAt.getUTCSeconds()).toBe(0);
      expect(result.nextReviewAt.getUTCMilliseconds()).toBe(0);
    });

    it("is exactly `interval` days in the future", () => {
      // System time: 2026-04-07T10:00:00Z, interval=1 → 2026-04-08T12:00:00Z
      const result = srs({ quality: 4, currentRepetitions: 0 });
      expect(result.nextInterval).toBe(1);
      expect(result.nextReviewAt.toISOString()).toBe("2026-04-08T12:00:00.000Z");
    });

    it("works for longer intervals", () => {
      const result = srs({
        quality: 4,
        currentRepetitions: 1,
      });
      expect(result.nextInterval).toBe(6);
      expect(result.nextReviewAt.toISOString()).toBe("2026-04-13T12:00:00.000Z");
    });
  });

  // ── Full lifecycle simulation ─────────────────────────────────────

  describe("full lifecycle simulation", () => {
    it("perfect quality=5 progression: 1 → 6 → 15 → 38 → ...", () => {
      let interval = 0;
      let ef = 2.5;
      let reps = 0;

      // Review 1
      let result = computeSrs({
        quality: 5,
        currentInterval: interval,
        currentEaseFactor: ef,
        currentRepetitions: reps,
      });
      expect(result.nextInterval).toBe(1);
      expect(result.nextRepetitions).toBe(1);
      interval = result.nextInterval;
      ef = result.nextEaseFactor;
      reps = result.nextRepetitions;

      // Review 2
      result = computeSrs({
        quality: 5,
        currentInterval: interval,
        currentEaseFactor: ef,
        currentRepetitions: reps,
      });
      expect(result.nextInterval).toBe(6);
      expect(result.nextRepetitions).toBe(2);
      interval = result.nextInterval;
      ef = result.nextEaseFactor;
      reps = result.nextRepetitions;

      // Review 3: round(6 * 2.7) = round(16.2) = 16
      // After review 1: ef = 2.5 + 0.1 = 2.6; after review 2: ef = 2.6 + 0.1 = 2.7
      expect(ef).toBeCloseTo(2.7, 10);
      result = computeSrs({
        quality: 5,
        currentInterval: interval,
        currentEaseFactor: ef,
        currentRepetitions: reps,
      });
      expect(result.nextInterval).toBe(Math.round(6 * 2.7)); // 16
      interval = result.nextInterval;
      ef = result.nextEaseFactor; // 2.8
      reps = result.nextRepetitions;

      // Review 4: round(16 * 2.8) = round(44.8) = 45
      result = computeSrs({
        quality: 5,
        currentInterval: interval,
        currentEaseFactor: ef,
        currentRepetitions: reps,
      });
      expect(result.nextInterval).toBe(Math.round(16 * 2.8)); // 45
    });

    it("failure mid-sequence resets interval and repetitions, then rebuilds", () => {
      // Build up
      let result = computeSrs({
        quality: 5,
        currentInterval: 0,
        currentEaseFactor: 2.5,
        currentRepetitions: 0,
      });
      expect(result.nextInterval).toBe(1);
      const ef1 = result.nextEaseFactor; // 2.6

      result = computeSrs({
        quality: 5,
        currentInterval: 1,
        currentEaseFactor: ef1,
        currentRepetitions: 1,
      });
      expect(result.nextInterval).toBe(6);
      const ef2 = result.nextEaseFactor; // 2.7

      // Fail
      result = computeSrs({
        quality: 1,
        currentInterval: 6,
        currentEaseFactor: ef2,
        currentRepetitions: 2,
      });
      expect(result.nextInterval).toBe(1);
      expect(result.nextRepetitions).toBe(0);
      // EF delta for q=1: -0.54 => 2.7 - 0.54 = 2.16
      expect(result.nextEaseFactor).toBeCloseTo(2.16, 10);

      // Rebuild after failure
      const ef3 = result.nextEaseFactor;
      result = computeSrs({
        quality: 4,
        currentInterval: 1,
        currentEaseFactor: ef3,
        currentRepetitions: 0,
      });
      expect(result.nextInterval).toBe(1);
      expect(result.nextRepetitions).toBe(1);
    });

    it("repeated failures keep interval=1, ef at floor 1.3", () => {
      let ef = 2.5;
      let interval = 10;
      let reps = 5;

      // Keep failing until EF floors
      for (let i = 0; i < 10; i++) {
        const result = computeSrs({
          quality: 0,
          currentInterval: interval,
          currentEaseFactor: ef,
          currentRepetitions: reps,
        });
        expect(result.nextInterval).toBe(1);
        expect(result.nextRepetitions).toBe(0);
        expect(result.nextEaseFactor).toBeGreaterThanOrEqual(1.3);
        ef = result.nextEaseFactor;
        interval = result.nextInterval;
        reps = result.nextRepetitions;
      }
      expect(ef).toBe(1.3);
    });
  });
});
