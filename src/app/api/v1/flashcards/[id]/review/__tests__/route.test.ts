import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    flashcard: { findFirst: vi.fn(), update: vi.fn() },
  },
}));

vi.mock("@/lib/api-helpers", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-helpers")>(
    "@/lib/api-helpers"
  );
  return { ...actual, getAuthUser: vi.fn() };
});

vi.mock("@/lib/srs", async () => {
  const actual = await vi.importActual<typeof import("@/lib/srs")>("@/lib/srs");
  return { ...actual, computeSrs: vi.fn(actual.computeSrs) };
});

import { POST } from "../route";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-helpers";
import { computeSrs } from "@/lib/srs";

const mockedGetAuthUser = vi.mocked(getAuthUser);
const mockedPrisma = vi.mocked(prisma, true);
const mockedComputeSrs = vi.mocked(computeSrs);

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/v1/flashcards/card1/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeParams(id = "card1") {
  return { params: Promise.resolve({ id }) };
}

const now = new Date("2026-04-07T10:00:00Z");

describe("POST /api/v1/flashcards/[id]/review", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 401 when unauthenticated", async () => {
    mockedGetAuthUser.mockResolvedValue(null);
    const res = await POST(makeRequest({ quality: 4 }), makeParams());
    expect(res.status).toBe(401);
  });

  it("returns 422 when quality is missing", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const res = await POST(makeRequest({}), makeParams());
    expect(res.status).toBe(422);
  });

  it("returns 422 when quality is outside 0-5", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);

    const res1 = await POST(makeRequest({ quality: -1 }), makeParams());
    expect(res1.status).toBe(422);

    const res2 = await POST(makeRequest({ quality: 6 }), makeParams());
    expect(res2.status).toBe(422);
  });

  it("updates card SM-2 fields for quality >= 3 (interval progresses, repetitions increments)", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = {
      id: "card1",
      front: "Q",
      back: "A",
      reviewInterval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: null,
      topic: { course: { userId: "u1" } },
    };
    mockedPrisma.flashcard.findFirst.mockResolvedValue(card as any);
    mockedPrisma.flashcard.update.mockResolvedValue({ ...card, reviewInterval: 1, repetitions: 1 } as any);

    await POST(makeRequest({ quality: 4 }), makeParams());

    const updateCall = mockedPrisma.flashcard.update.mock.calls[0][0] as any;
    // For quality=4, rep=0: interval goes to 1, repetitions to 1
    expect(updateCall.data.reviewInterval).toBe(1);
    expect(updateCall.data.repetitions).toBe(1);
  });

  it("resets interval to 1 and repetitions to 0 for quality < 3", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = {
      id: "card1",
      front: "Q",
      back: "A",
      reviewInterval: 6,
      easeFactor: 2.5,
      repetitions: 3,
      nextReviewAt: null,
      topic: { course: { userId: "u1" } },
    };
    mockedPrisma.flashcard.findFirst.mockResolvedValue(card as any);
    mockedPrisma.flashcard.update.mockResolvedValue({ ...card, reviewInterval: 1, repetitions: 0 } as any);

    await POST(makeRequest({ quality: 2 }), makeParams());

    const updateCall = mockedPrisma.flashcard.update.mock.calls[0][0] as any;
    expect(updateCall.data.reviewInterval).toBe(1);
    expect(updateCall.data.repetitions).toBe(0);
  });

  it("easeFactor never drops below 1.3", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = {
      id: "card1",
      front: "Q",
      back: "A",
      reviewInterval: 1,
      easeFactor: 1.3,
      repetitions: 1,
      nextReviewAt: null,
      topic: { course: { userId: "u1" } },
    };
    mockedPrisma.flashcard.findFirst.mockResolvedValue(card as any);
    mockedPrisma.flashcard.update.mockResolvedValue(card as any);

    await POST(makeRequest({ quality: 0 }), makeParams());

    const updateCall = mockedPrisma.flashcard.update.mock.calls[0][0] as any;
    expect(updateCall.data.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it("sets nextReviewAt to noon UTC", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = {
      id: "card1",
      front: "Q",
      back: "A",
      reviewInterval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: null,
      topic: { course: { userId: "u1" } },
    };
    mockedPrisma.flashcard.findFirst.mockResolvedValue(card as any);
    mockedPrisma.flashcard.update.mockResolvedValue(card as any);

    await POST(makeRequest({ quality: 4 }), makeParams());

    const updateCall = mockedPrisma.flashcard.update.mock.calls[0][0] as any;
    const reviewAt = updateCall.data.nextReviewAt as Date;
    expect(reviewAt.getUTCHours()).toBe(12);
    expect(reviewAt.getUTCMinutes()).toBe(0);
    expect(reviewAt.getUTCSeconds()).toBe(0);
  });

  it("returns the updated card", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = {
      id: "card1",
      front: "Q",
      back: "A",
      reviewInterval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: null,
      topic: { course: { userId: "u1" } },
    };
    const updated = { ...card, reviewInterval: 1, repetitions: 1, easeFactor: 2.5 };
    mockedPrisma.flashcard.findFirst.mockResolvedValue(card as any);
    mockedPrisma.flashcard.update.mockResolvedValue(updated as any);

    const res = await POST(makeRequest({ quality: 4 }), makeParams());
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.id).toBe("card1");
  });

  it("returns 404 when card doesn't belong to user's course", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findFirst.mockResolvedValue(null);

    const res = await POST(makeRequest({ quality: 4 }), makeParams());
    expect(res.status).toBe(404);
  });
});
