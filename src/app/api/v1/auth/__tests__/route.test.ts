import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Mock prisma
const mockPrisma = {
  user: {
    count: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
  },
};
vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

// Mock bcryptjs
const mockBcrypt = {
  hash: vi.fn(),
  compare: vi.fn(),
};
vi.mock("bcryptjs", () => ({
  default: mockBcrypt,
  ...mockBcrypt,
}));

// Mock next-auth/jwt
const mockEncode = vi.fn();
vi.mock("next-auth/jwt", () => ({
  encode: mockEncode,
}));

function makeRequest(url: string, body: unknown) {
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/v1/auth/register", () => {
  let POST: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/app/api/v1/auth/register/route");
    POST = mod.POST;
  });

  it("creates a user when no users exist and returns 201 with user data (no password in response)", async () => {
    mockPrisma.user.count.mockResolvedValue(0);
    mockBcrypt.hash.mockResolvedValue("hashed-password");
    mockPrisma.user.create.mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      name: "Test User",
      password: "hashed-password",
    });

    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      password: "password123",
      name: "Test User",
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data).toEqual({
      id: "user-1",
      email: "test@example.com",
      name: "Test User",
    });
    expect(json.data.password).toBeUndefined();
    expect(json.error).toBeNull();
  });

  it("hashes the password with bcrypt before storing", async () => {
    mockPrisma.user.count.mockResolvedValue(0);
    mockBcrypt.hash.mockResolvedValue("hashed-pw");
    mockPrisma.user.create.mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      name: "Test",
      password: "hashed-pw",
    });

    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      password: "password123",
      name: "Test",
    });

    await POST(req);

    expect(mockBcrypt.hash).toHaveBeenCalledWith("password123", 10);
    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: {
        email: "test@example.com",
        password: "hashed-pw",
        name: "Test",
      },
    });
  });

  it("returns 403 when a user already exists", async () => {
    mockPrisma.user.count.mockResolvedValue(1);

    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      password: "password123",
      name: "Test User",
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.error.code).toBe("FORBIDDEN");
    expect(json.error.message).toBe("Registration is closed");
  });

  it("returns 422 when email is missing", async () => {
    const req = makeRequest("/api/v1/auth/register", {
      password: "password123",
      name: "Test User",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("returns 422 when password is missing", async () => {
    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      name: "Test User",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("returns 422 when name is missing", async () => {
    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      password: "password123",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("returns 422 when email format is invalid", async () => {
    const req = makeRequest("/api/v1/auth/register", {
      email: "not-an-email",
      password: "password123",
      name: "Test User",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("returns 422 when password is too short (min 8 chars)", async () => {
    const req = makeRequest("/api/v1/auth/register", {
      email: "test@example.com",
      password: "short",
      name: "Test User",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });
});

describe("POST /api/v1/auth/login", () => {
  let POST: (req: NextRequest) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.NEXTAUTH_SECRET = "test-secret";
    const mod = await import("@/app/api/v1/auth/login/route");
    POST = mod.POST;
  });

  it("returns 200 with a JWT token for valid credentials", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      name: "Test User",
      password: "$2a$10$hashedpassword",
    });
    mockBcrypt.compare.mockResolvedValue(true);
    mockEncode.mockResolvedValue("jwt-token-123");

    const req = makeRequest("/api/v1/auth/login", {
      email: "test@example.com",
      password: "password123",
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.token).toBe("jwt-token-123");
    expect(json.data.user).toEqual({
      id: "user-1",
      email: "test@example.com",
      name: "Test User",
    });
    expect(json.data.user.password).toBeUndefined();
  });

  it("returns 401 for wrong password", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "test@example.com",
      name: "Test User",
      password: "$2a$10$hashedpassword",
    });
    mockBcrypt.compare.mockResolvedValue(false);

    const req = makeRequest("/api/v1/auth/login", {
      email: "test@example.com",
      password: "wrongpassword",
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error.code).toBe("UNAUTHORIZED");
    expect(json.error.message).toBe("Invalid credentials");
  });

  it("returns 401 for nonexistent email", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    const req = makeRequest("/api/v1/auth/login", {
      email: "nobody@example.com",
      password: "password123",
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error.code).toBe("UNAUTHORIZED");
    expect(json.error.message).toBe("Invalid credentials");
  });

  it("returns 422 when email is missing", async () => {
    const req = makeRequest("/api/v1/auth/login", {
      password: "password123",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });

  it("returns 422 when password is missing", async () => {
    const req = makeRequest("/api/v1/auth/login", {
      email: "test@example.com",
    });

    const res = await POST(req);
    expect(res.status).toBe(422);
  });
});
