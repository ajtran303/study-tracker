import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Mock prisma
vi.mock("@/lib/prisma", () => ({
  prisma: {
    topic: { findFirst: vi.fn() },
    flashcard: { createMany: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
  },
}));

// Mock getAuthUser
vi.mock("@/lib/api-helpers", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-helpers")>(
    "@/lib/api-helpers"
  );
  return { ...actual, getAuthUser: vi.fn() };
});

import { POST } from "../route";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-helpers";

const mockedGetAuthUser = vi.mocked(getAuthUser);
const mockedPrisma = vi.mocked(prisma, true);

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/v1/flashcards/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/v1/flashcards/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockedGetAuthUser.mockResolvedValue(null);
    const res = await POST(makeRequest({ topicId: "t1", cards: [{ front: "Q", back: "A" }] }));
    expect(res.status).toBe(401);
  });

  it("returns 422 when topicId is missing", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const res = await POST(makeRequest({ cards: [{ front: "Q", back: "A" }] }));
    expect(res.status).toBe(422);
  });

  it("returns 422 when cards array is empty", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const res = await POST(makeRequest({ topicId: "t1", cards: [] }));
    expect(res.status).toBe(422);
  });

  it("returns 422 when a card has empty front", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const res = await POST(makeRequest({ topicId: "t1", cards: [{ front: "", back: "A" }] }));
    expect(res.status).toBe(422);
  });

  it("creates flashcards with default SM-2 values (nextReviewAt=null, interval=0, ef=2.5, repetitions=0)", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.topic.findFirst.mockResolvedValue({ id: "t1" } as any);
    mockedPrisma.flashcard.createMany.mockResolvedValue({ count: 2 });

    const cards = [
      { front: "Q1", back: "A1" },
      { front: "Q2", back: "A2" },
    ];
    await POST(makeRequest({ topicId: "t1", cards }));

    expect(mockedPrisma.flashcard.createMany).toHaveBeenCalledWith({
      data: cards.map((c) => ({
        topicId: "t1",
        front: c.front,
        back: c.back,
        nextReviewAt: null,
        reviewInterval: 0,
        easeFactor: 2.5,
        repetitions: 0,
      })),
    });
  });

  it("preserves existing cards when replace=false", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.topic.findFirst.mockResolvedValue({ id: "t1" } as any);
    mockedPrisma.flashcard.createMany.mockResolvedValue({ count: 1 });

    await POST(makeRequest({ topicId: "t1", cards: [{ front: "Q", back: "A" }], replace: false }));

    expect(mockedPrisma.flashcard.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes existing cards before creating new ones when replace=true", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.topic.findFirst.mockResolvedValue({ id: "t1" } as any);
    mockedPrisma.flashcard.deleteMany.mockResolvedValue({ count: 3 });
    mockedPrisma.flashcard.createMany.mockResolvedValue({ count: 1 });

    await POST(makeRequest({ topicId: "t1", cards: [{ front: "Q", back: "A" }], replace: true }));

    expect(mockedPrisma.flashcard.deleteMany).toHaveBeenCalledWith({
      where: { topicId: "t1" },
    });
  });

  it("returns count of created cards", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.topic.findFirst.mockResolvedValue({ id: "t1" } as any);
    mockedPrisma.flashcard.createMany.mockResolvedValue({ count: 3 });

    const res = await POST(
      makeRequest({
        topicId: "t1",
        cards: [
          { front: "Q1", back: "A1" },
          { front: "Q2", back: "A2" },
          { front: "Q3", back: "A3" },
        ],
      })
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.data.count).toBe(3);
  });

  it("returns 404 when topicId doesn't belong to user's course", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.topic.findFirst.mockResolvedValue(null);

    const res = await POST(
      makeRequest({ topicId: "t-not-mine", cards: [{ front: "Q", back: "A" }] })
    );
    expect(res.status).toBe(404);
  });
});
