import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  course: { findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/api-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-helpers")>();
  return { ...actual, getAuthUser: mockGetAuthUser };
});

import { GET } from "../route";
import { NextRequest } from "next/server";

const fakeUser = { id: "user-1", email: "test@test.com", name: "Test" };

function makeRequest(url: string) {
  return new NextRequest(new URL(url, "http://localhost:3000"));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/deadlines", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetAuthUser.mockResolvedValue(null);
    const res = await GET(makeRequest("/api/v1/deadlines"));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns assignments and exams from ACTIVE courses sorted by dueDate", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "PENDING", type: "HOMEWORK" },
          { id: "a2", title: "HW2", dueDate: new Date("2026-04-08"), status: "DONE", type: "HOMEWORK" },
        ],
        exams: [
          { id: "e1", title: "Midterm", dueDate: new Date("2026-04-09"), status: "UPCOMING", type: "MIDTERM" },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    expect(res.status).toBe(200);
    const body = await res.json();
    const items = body.data;

    // Should be sorted by dueDate ASC
    expect(items[0].title).toBe("HW2");
    expect(items[1].title).toBe("Midterm");
    expect(items[2].title).toBe("HW1");
  });

  it("excludes items from ARCHIVED courses", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    // The query filters by status: ACTIVE, so archived courses won't appear
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual([]);

    expect(mockPrisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", status: "ACTIVE" },
      })
    );
  });

  it("each item includes courseName, courseColor, kind, title, dueDate, done status", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "DONE", type: "HOMEWORK" },
        ],
        exams: [
          { id: "e1", title: "Final", dueDate: new Date("2026-04-15"), status: "UPCOMING", type: "FINAL" },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    const body = await res.json();
    const items = body.data;

    // Check assignment item
    const hw = items.find((i: any) => i.title === "HW1");
    expect(hw).toMatchObject({
      id: "a1",
      kind: "assignment",
      title: "HW1",
      dueDate: new Date("2026-04-10").toISOString(),
      done: true,
      courseName: "Intro CS",
      courseColor: "#ff0000",
      type: "HOMEWORK",
    });

    // Check exam item
    const ex = items.find((i: any) => i.title === "Final");
    expect(ex).toMatchObject({
      id: "e1",
      kind: "exam",
      title: "Final",
      dueDate: new Date("2026-04-15").toISOString(),
      done: false,
      courseName: "Intro CS",
      courseColor: "#ff0000",
      type: "FINAL",
    });
  });

  it("hides completed items when ?hideDone=true", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "DONE", type: "HOMEWORK" },
          { id: "a2", title: "HW2", dueDate: new Date("2026-04-11"), status: "PENDING", type: "HOMEWORK" },
        ],
        exams: [
          { id: "e1", title: "Quiz", dueDate: new Date("2026-04-12"), status: "COMPLETED", type: "QUIZ" },
        ],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/deadlines?hideDone=true"));
    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].title).toBe("HW2");
  });

  it("shows completed items by default", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        assignments: [
          { id: "a1", title: "HW1", dueDate: new Date("2026-04-10"), status: "DONE", type: "HOMEWORK" },
        ],
        exams: [],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].done).toBe(true);
  });

  it("returns empty array when no courses", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    const body = await res.json();
    expect(body.data).toEqual([]);
  });

  it("handles null dueDate items (sorted last)", async () => {
    mockGetAuthUser.mockResolvedValue(fakeUser);
    mockPrisma.course.findMany.mockResolvedValue([
      {
        id: "c1",
        code: "CS101",
        title: "Intro CS",
        color: "#ff0000",
        assignments: [
          { id: "a1", title: "No Date", dueDate: null, status: "PENDING", type: "HOMEWORK" },
          { id: "a2", title: "Has Date", dueDate: new Date("2026-04-10"), status: "PENDING", type: "HOMEWORK" },
        ],
        exams: [],
      },
    ]);

    const res = await GET(makeRequest("/api/v1/deadlines"));
    const body = await res.json();
    expect(body.data[0].title).toBe("Has Date");
    expect(body.data[1].title).toBe("No Date");
    expect(body.data[1].dueDate).toBeNull();
  });
});
