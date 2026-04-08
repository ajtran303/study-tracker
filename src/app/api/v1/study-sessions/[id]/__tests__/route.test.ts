import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  studySession: {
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

import { PATCH, DELETE } from "../route";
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

describe("PATCH /api/v1/study-sessions/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await PATCH(
      makeRequest("/api/v1/study-sessions/s1", {
        method: "PATCH",
        body: JSON.stringify({ notes: "updated" }),
      }),
      makeParams("s1")
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 404 when session not found or belongs to another user", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findFirst.mockResolvedValue(null);

    const res = await PATCH(
      makeRequest("/api/v1/study-sessions/s999", {
        method: "PATCH",
        body: JSON.stringify({ notes: "updated" }),
      }),
      makeParams("s999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("updates endedAt and auto-computes durationMinutes", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const existing = {
      id: "s1",
      userId: "user-1",
      startedAt: new Date("2026-04-07T10:00:00Z"),
    };
    mockPrisma.studySession.findFirst.mockResolvedValue(existing);
    mockPrisma.studySession.update.mockResolvedValue({
      ...existing,
      endedAt: "2026-04-07T11:30:00Z",
      durationMinutes: 90,
    });

    const res = await PATCH(
      makeRequest("/api/v1/study-sessions/s1", {
        method: "PATCH",
        body: JSON.stringify({ endedAt: "2026-04-07T11:30:00Z" }),
      }),
      makeParams("s1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.studySession.update).toHaveBeenCalledWith({
      where: { id: "s1" },
      data: expect.objectContaining({
        endedAt: "2026-04-07T11:30:00Z",
        durationMinutes: 90,
      }),
    });
  });

  it("updates notes", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const existing = { id: "s1", userId: "user-1", startedAt: new Date("2026-04-07T10:00:00Z") };
    mockPrisma.studySession.findFirst.mockResolvedValue(existing);
    mockPrisma.studySession.update.mockResolvedValue({ ...existing, notes: "new notes" });

    const res = await PATCH(
      makeRequest("/api/v1/study-sessions/s1", {
        method: "PATCH",
        body: JSON.stringify({ notes: "new notes" }),
      }),
      makeParams("s1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.studySession.update).toHaveBeenCalledWith({
      where: { id: "s1" },
      data: { notes: "new notes" },
    });
  });

  it("updates durationMinutes manually", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    const existing = { id: "s1", userId: "user-1", startedAt: new Date("2026-04-07T10:00:00Z") };
    mockPrisma.studySession.findFirst.mockResolvedValue(existing);
    mockPrisma.studySession.update.mockResolvedValue({ ...existing, durationMinutes: 45 });

    const res = await PATCH(
      makeRequest("/api/v1/study-sessions/s1", {
        method: "PATCH",
        body: JSON.stringify({ durationMinutes: 45 }),
      }),
      makeParams("s1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.studySession.update).toHaveBeenCalledWith({
      where: { id: "s1" },
      data: { durationMinutes: 45 },
    });
  });
});

describe("DELETE /api/v1/study-sessions/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await DELETE(
      makeRequest("/api/v1/study-sessions/s1", { method: "DELETE" }),
      makeParams("s1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findFirst.mockResolvedValue(null);

    const res = await DELETE(
      makeRequest("/api/v1/study-sessions/s999", { method: "DELETE" }),
      makeParams("s999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("deletes the session", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.studySession.findFirst.mockResolvedValue({ id: "s1", userId: "user-1" });
    mockPrisma.studySession.delete.mockResolvedValue({ id: "s1" });

    const res = await DELETE(
      makeRequest("/api/v1/study-sessions/s1", { method: "DELETE" }),
      makeParams("s1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.studySession.delete).toHaveBeenCalledWith({ where: { id: "s1" } });
  });
});
