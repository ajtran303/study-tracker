import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  assignment: {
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

describe("PATCH /api/v1/assignments/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await PATCH(
      makeRequest("/api/v1/assignments/a1", {
        method: "PATCH",
        body: JSON.stringify({ status: "DONE" }),
      }),
      makeParams("a1")
    );
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue(null);

    const res = await PATCH(
      makeRequest("/api/v1/assignments/a999", {
        method: "PATCH",
        body: JSON.stringify({ status: "DONE" }),
      }),
      makeParams("a999")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("marks as DONE", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue({ id: "a1", status: "PENDING" });
    mockPrisma.assignment.update.mockResolvedValue({ id: "a1", status: "DONE" });

    const res = await PATCH(
      makeRequest("/api/v1/assignments/a1", {
        method: "PATCH",
        body: JSON.stringify({ status: "DONE" }),
      }),
      makeParams("a1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("DONE");
  });

  it("marks back as PENDING", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue({ id: "a1", status: "DONE" });
    mockPrisma.assignment.update.mockResolvedValue({ id: "a1", status: "PENDING" });

    const res = await PATCH(
      makeRequest("/api/v1/assignments/a1", {
        method: "PATCH",
        body: JSON.stringify({ status: "PENDING" }),
      }),
      makeParams("a1")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.status).toBe("PENDING");
  });

  it("updates title, dueDate", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue({ id: "a1", status: "PENDING" });
    const updated = { id: "a1", title: "New HW", dueDate: "2026-04-15T00:00:00.000Z" };
    mockPrisma.assignment.update.mockResolvedValue(updated);

    const res = await PATCH(
      makeRequest("/api/v1/assignments/a1", {
        method: "PATCH",
        body: JSON.stringify({ title: "New HW", dueDate: "2026-04-15T00:00:00.000Z" }),
      }),
      makeParams("a1")
    );
    expect(res.status).toBe(200);
    expect(mockPrisma.assignment.update).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { title: "New HW", dueDate: "2026-04-15T00:00:00.000Z" },
    });
  });
});

describe("DELETE /api/v1/assignments/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await DELETE(makeRequest("/api/v1/assignments/a1", { method: "DELETE" }), makeParams("a1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when not found", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue(null);

    const res = await DELETE(makeRequest("/api/v1/assignments/a999", { method: "DELETE" }), makeParams("a999"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("deletes the assignment", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.assignment.findFirst.mockResolvedValue({ id: "a1" });
    mockPrisma.assignment.delete.mockResolvedValue({ id: "a1" });

    const res = await DELETE(makeRequest("/api/v1/assignments/a1", { method: "DELETE" }), makeParams("a1"));
    expect(res.status).toBe(200);
    expect(mockPrisma.assignment.delete).toHaveBeenCalledWith({ where: { id: "a1" } });
  });
});
