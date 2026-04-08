import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  topic: {
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET, PATCH, DELETE } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

type NextRequestInit = ConstructorParameters<typeof NextRequest>[1];

function makeRequest(url: string, options?: RequestInit) {
  return new NextRequest(new URL(url, "http://localhost:3000"), options as NextRequestInit);
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/topics/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/topics/t1"), makeParams("t1"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns topic with flashcards and linked exams", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const topic = {
      id: "t1",
      title: "Arrays",
      chapter: "1",
      status: "NOT_STARTED",
      flashcards: [{ id: "f1", front: "Q", back: "A" }],
      examTopics: [{ id: "et1", exam: { id: "e1", title: "Midterm" } }],
    };
    mockPrisma.topic.findFirst.mockResolvedValue(topic);

    const res = await GET(makeRequest("/api/v1/topics/t1"), makeParams("t1"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(topic);
    expect(mockPrisma.topic.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "t1", course: { userId: "user-1" } },
        include: {
          flashcards: true,
          examTopics: { include: { exam: true } },
        },
      })
    );
  });

  it("returns 404 when topic not found or belongs to another user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue(null);

    const res = await GET(makeRequest("/api/v1/topics/t999"), makeParams("t999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });
});

describe("PATCH /api/v1/topics/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await PATCH(
      makeRequest("/api/v1/topics/t1", {
        method: "PATCH",
        body: JSON.stringify({ status: "STARTED" }),
      }),
      makeParams("t1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue(null);

    const res = await PATCH(
      makeRequest("/api/v1/topics/t999", {
        method: "PATCH",
        body: JSON.stringify({ status: "STARTED" }),
      }),
      makeParams("t999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("changes status from NOT_STARTED to STARTED", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue({ id: "t1", status: "NOT_STARTED" });
    mockPrisma.topic.update.mockResolvedValue({ id: "t1", status: "STARTED" });

    const res = await PATCH(
      makeRequest("/api/v1/topics/t1", {
        method: "PATCH",
        body: JSON.stringify({ status: "STARTED" }),
      }),
      makeParams("t1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("STARTED");
  });

  it("changes status from STARTED to DONE", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue({ id: "t1", status: "STARTED" });
    mockPrisma.topic.update.mockResolvedValue({ id: "t1", status: "DONE" });

    const res = await PATCH(
      makeRequest("/api/v1/topics/t1", {
        method: "PATCH",
        body: JSON.stringify({ status: "DONE" }),
      }),
      makeParams("t1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("DONE");
  });

  it("updates title and assignedDate", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue({ id: "t1", status: "NOT_STARTED" });
    const updated = { id: "t1", title: "New Title", assignedDate: "2026-04-10T00:00:00.000Z" };
    mockPrisma.topic.update.mockResolvedValue(updated);

    const res = await PATCH(
      makeRequest("/api/v1/topics/t1", {
        method: "PATCH",
        body: JSON.stringify({ title: "New Title", assignedDate: "2026-04-10T00:00:00.000Z" }),
      }),
      makeParams("t1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.topic.update).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { title: "New Title", assignedDate: "2026-04-10T00:00:00.000Z" },
    });
  });

  it("returns 422 for invalid status", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue({ id: "t1", status: "NOT_STARTED" });

    const res = await PATCH(
      makeRequest("/api/v1/topics/t1", {
        method: "PATCH",
        body: JSON.stringify({ status: "INVALID" }),
      }),
      makeParams("t1")
    );
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("DELETE /api/v1/topics/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await DELETE(makeRequest("/api/v1/topics/t1", { method: "DELETE" }), makeParams("t1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue(null);

    const res = await DELETE(makeRequest("/api/v1/topics/t999", { method: "DELETE" }), makeParams("t999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("deletes the topic", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.topic.findFirst.mockResolvedValue({ id: "t1" });
    mockPrisma.topic.delete.mockResolvedValue({ id: "t1" });

    const res = await DELETE(makeRequest("/api/v1/topics/t1", { method: "DELETE" }), makeParams("t1"));
    expect(res.status).toBe(200);
    expect(mockPrisma.topic.delete).toHaveBeenCalledWith({ where: { id: "t1" } });
  });
});
