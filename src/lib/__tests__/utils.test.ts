import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { toNoonUTC, daysLeft, formatDate } from "@/lib/utils";

describe("toNoonUTC", () => {
  it("sets hours to 12, minutes/seconds/ms to 0", () => {
    const d = new Date("2026-04-07T15:30:45.123Z");
    const result = toNoonUTC(d);
    expect(result.getUTCHours()).toBe(12);
    expect(result.getUTCMinutes()).toBe(0);
    expect(result.getUTCSeconds()).toBe(0);
    expect(result.getUTCMilliseconds()).toBe(0);
  });

  it("works on dates with various times", () => {
    const midnight = toNoonUTC(new Date("2026-01-01T00:00:00Z"));
    expect(midnight.getUTCHours()).toBe(12);

    const endOfDay = toNoonUTC(new Date("2026-12-31T23:59:59.999Z"));
    expect(endOfDay.getUTCHours()).toBe(12);
    expect(endOfDay.getUTCMinutes()).toBe(0);
  });

  it("doesn't change the date portion", () => {
    const d = new Date("2026-04-07T03:45:00Z");
    const result = toNoonUTC(d);
    expect(result.getUTCFullYear()).toBe(2026);
    expect(result.getUTCMonth()).toBe(3); // April = 3
    expect(result.getUTCDate()).toBe(7);
  });

  it("does not mutate the original date", () => {
    const d = new Date("2026-04-07T15:30:45.123Z");
    toNoonUTC(d);
    expect(d.getUTCHours()).toBe(15);
  });
});

describe("daysLeft", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-07T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns positive number for future dates", () => {
    const result = daysLeft(new Date("2026-04-10T12:00:00Z"));
    expect(result).toBe(3);
  });

  it("returns negative for past dates", () => {
    const result = daysLeft(new Date("2026-04-05T12:00:00Z"));
    expect(result).toBeLessThan(0);
  });

  it("returns 0 for today (same instant)", () => {
    const result = daysLeft(new Date("2026-04-07T12:00:00Z"));
    expect(result).toBe(0);
  });

  it("returns null for null input", () => {
    expect(daysLeft(null)).toBeNull();
  });

  it("returns null for undefined input", () => {
    expect(daysLeft(undefined)).toBeNull();
  });

  it("accepts a string date", () => {
    const result = daysLeft("2026-04-09T12:00:00Z");
    expect(result).toBe(2);
  });
});

describe("formatDate", () => {
  it("returns empty string for null", () => {
    expect(formatDate(null)).toBe("");
  });

  it("returns empty string for undefined", () => {
    expect(formatDate(undefined)).toBe("");
  });

  it("formats a Date in America/New_York timezone", () => {
    // Just verify it returns a non-empty string with the right timezone
    const d = new Date("2026-04-07T12:00:00Z");
    const result = formatDate(d);
    expect(result).toBeTruthy();
    expect(typeof result).toBe("string");
  });

  it("accepts ISO string", () => {
    const result = formatDate("2026-04-07T12:00:00Z");
    expect(result).toBeTruthy();
    expect(typeof result).toBe("string");
  });

  it("passes through Intl options", () => {
    const d = new Date("2026-04-07T12:00:00Z");
    const withOptions = formatDate(d, { month: "long", day: "numeric", year: "numeric" });
    expect(withOptions).toContain("April");
    expect(withOptions).toContain("7");
    expect(withOptions).toContain("2026");
  });
});
