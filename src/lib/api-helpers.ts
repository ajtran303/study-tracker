import { NextResponse, NextRequest } from "next/server";
import { auth } from "./auth";
import { prisma } from "./prisma";

export function successResponse(data: unknown, status = 200) {
  return NextResponse.json({ data, error: null }, { status });
}

export function errorResponse(
  code: string,
  message: string,
  status: number
) {
  return NextResponse.json({ data: null, error: { code, message } }, { status });
}

export async function getAuthUser(req: NextRequest) {
  // Try Bearer token first
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    // For JWT tokens, decode and find user
    try {
      const { decode } = await import("next-auth/jwt");
      const secret = process.env.NEXTAUTH_SECRET;
      if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
      const decoded = await decode({
        token,
        secret,
        salt: "authjs.session-token",
      });
      if (decoded?.id) {
        return prisma.user.findUnique({ where: { id: decoded.id as string } });
      }
    } catch {
      return null;
    }
  }

  // Fall back to session
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}
