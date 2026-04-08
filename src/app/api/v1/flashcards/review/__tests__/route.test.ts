import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    flashcard: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/api-helpers", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api-helpers")>(
    "@/lib/api-helpers"
  );
  return { ...actual, getAuthUser: vi.fn() };
});

import { GET } from "../route";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-helpers";

const mockedGetAuthUser = vi.mocked(getAuthUser);
const mockedPrisma = vi.mocked(prisma, true);

function makeRequest() {
  return new NextRequest("http://localhost/api/v1/flashcards/review", {
    method: "GET",
  });
}

const now = new Date("2026-04-07T10:00:00Z");

describe("GET /api/v1/flashcards/review", () => {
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
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns cards with nextReviewAt IS NULL as due immediately", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const card = { id: "c1", front: "Q", back: "A", nextReviewAt: null };
    mockedPrisma.flashcard.findMany.mockResolvedValue([card] as any);

    const res = await GET(makeRequest());
    const json = await res.json();
    expect(json.data).toHaveLength(1);
    expect(json.data[0].id).toBe("c1");
  });

  it("returns cards with nextReviewAt <= now as due", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    const pastDate = new Date("2026-04-06T12:00:00Z");
    const card = { id: "c2", front: "Q", back: "A", nextReviewAt: pastDate };
    mockedPrisma.flashcard.findMany.mockResolvedValue([card] as any);

    const res = await GET(makeRequest());
    const json = await res.json();
    expect(json.data).toHaveLength(1);
  });

  it("does NOT return cards with nextReviewAt in the future", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest());
    const json = await res.json();
    expect(json.data).toHaveLength(0);

    // Verify the where clause filters correctly
    const call = mockedPrisma.flashcard.findMany.mock.calls[0][0] as any;
    expect(call.where.OR).toEqual(
      expect.arrayContaining([
        { nextReviewAt: null },
        { nextReviewAt: { lte: expect.any(Date) } },
      ])
    );
  });

  it("only returns cards for topics linked to UPCOMING exams via ExamTopic", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    await GET(makeRequest());

    const call = mockedPrisma.flashcard.findMany.mock.calls[0][0] as any;
    // Verify the query includes exam topic filter with UPCOMING status
    expect(call.where.topic.examTopics.some.exam.status).toBe("UPCOMING");
  });

  it("does NOT return cards linked only to COMPLETED exams", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    await GET(makeRequest());

    const call = mockedPrisma.flashcard.findMany.mock.calls[0][0] as any;
    // The status filter should only match UPCOMING
    expect(call.where.topic.examTopics.some.exam.status).toBe("UPCOMING");
  });

  it("only considers ACTIVE courses", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    await GET(makeRequest());

    const call = mockedPrisma.flashcard.findMany.mock.calls[0][0] as any;
    expect(call.where.topic.course.status).toBe("ACTIVE");
  });

  it("returns empty array when no cards due", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest());
    const json = await res.json();
    expect(json.data).toEqual([]);
  });

  it("orders by nextReviewAt ASC NULLS FIRST", async () => {
    mockedGetAuthUser.mockResolvedValue({ id: "u1" } as any);
    mockedPrisma.flashcard.findMany.mockResolvedValue([]);

    await GET(makeRequest());

    const call = mockedPrisma.flashcard.findMany.mock.calls[0][0] as any;
    expect(call.orderBy).toEqual({
      nextReviewAt: { sort: "asc", nulls: "first" },
    });
  });
});
