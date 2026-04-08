import { describe, it, expect } from "vitest";
import { dayBoundsInTz, weekBoundsInTz, localDatePartsInTz } from "@/lib/tz";

describe("dayBoundsInTz", () => {
  it("returns start (midnight) and end (next midnight) in the given timezone", () => {
    // 2026-04-07 noon UTC = 8am ET (EDT, UTC-4)
    const d = new Date("2026-04-07T12:00:00Z");
    const { start, end } = dayBoundsInTz(d, "America/New_York");

    // The day in ET for April 7 starts at midnight EDT = 04:00 UTC
    expect(start.toISOString()).toBe("2026-04-07T04:00:00.000Z");
    // End is next midnight EDT = 04:00 UTC on April 8
    expect(end.toISOString()).toBe("2026-04-08T04:00:00.000Z");
  });

  it("start and end are 24 hours apart", () => {
    const d = new Date("2026-04-07T12:00:00Z");
    const { start, end } = dayBoundsInTz(d, "America/New_York");
    const diffMs = end.getTime() - start.getTime();
    expect(diffMs).toBe(24 * 60 * 60 * 1000);
  });

  it("works with a different timezone", () => {
    const d = new Date("2026-04-07T12:00:00Z");
    const { start, end } = dayBoundsInTz(d, "Europe/London");
    // April 7 in BST (UTC+1): midnight BST = 23:00 UTC April 6
    expect(start.toISOString()).toBe("2026-04-06T23:00:00.000Z");
    expect(end.toISOString()).toBe("2026-04-07T23:00:00.000Z");
  });
});

describe("weekBoundsInTz", () => {
  it("returns Monday start to Sunday end", () => {
    // 2026-04-07 is a Tuesday
    const d = new Date("2026-04-07T12:00:00Z");
    const { start, end } = weekBoundsInTz(d, "America/New_York");

    // Monday April 6 midnight EDT = 04:00 UTC
    expect(start.toISOString()).toBe("2026-04-06T04:00:00.000Z");
    // Sunday April 12, next midnight (end of Sunday = Monday April 13 midnight EDT)
    expect(end.toISOString()).toBe("2026-04-13T04:00:00.000Z");
  });

  it("handles mid-week dates correctly", () => {
    // 2026-04-09 is a Thursday
    const d = new Date("2026-04-09T12:00:00Z");
    const { start, end } = weekBoundsInTz(d, "America/New_York");

    // Same week: Monday April 6
    expect(start.toISOString()).toBe("2026-04-06T04:00:00.000Z");
    expect(end.toISOString()).toBe("2026-04-13T04:00:00.000Z");
  });

  it("handles a Monday correctly", () => {
    // 2026-04-06 is a Monday
    const d = new Date("2026-04-06T12:00:00Z");
    const { start, end } = weekBoundsInTz(d, "America/New_York");
    expect(start.toISOString()).toBe("2026-04-06T04:00:00.000Z");
    expect(end.toISOString()).toBe("2026-04-13T04:00:00.000Z");
  });

  it("handles a Sunday correctly", () => {
    // 2026-04-12 is a Sunday
    const d = new Date("2026-04-12T12:00:00Z");
    const { start, end } = weekBoundsInTz(d, "America/New_York");
    expect(start.toISOString()).toBe("2026-04-06T04:00:00.000Z");
    expect(end.toISOString()).toBe("2026-04-13T04:00:00.000Z");
  });
});

describe("localDatePartsInTz", () => {
  it("returns correct year, month, day, hour, minute, second for a timezone", () => {
    // 2026-04-07T12:00:00Z in EDT (UTC-4) = 8:00 AM
    const d = new Date("2026-04-07T12:00:00Z");
    const parts = localDatePartsInTz(d, "America/New_York");
    expect(parts.year).toBe(2026);
    expect(parts.month).toBe(4);
    expect(parts.day).toBe(7);
    expect(parts.hour).toBe(8);
    expect(parts.minute).toBe(0);
    expect(parts.second).toBe(0);
  });

  it("handles timezone where date differs from UTC", () => {
    // 2026-04-07T02:00:00Z in EDT (UTC-4) = April 6, 10:00 PM
    const d = new Date("2026-04-07T02:00:00Z");
    const parts = localDatePartsInTz(d, "America/New_York");
    expect(parts.year).toBe(2026);
    expect(parts.month).toBe(4);
    expect(parts.day).toBe(6);
    expect(parts.hour).toBe(22);
  });

  it("works with UTC timezone", () => {
    const d = new Date("2026-04-07T15:30:45Z");
    const parts = localDatePartsInTz(d, "UTC");
    expect(parts.year).toBe(2026);
    expect(parts.month).toBe(4);
    expect(parts.day).toBe(7);
    expect(parts.hour).toBe(15);
    expect(parts.minute).toBe(30);
    expect(parts.second).toBe(45);
  });
});
