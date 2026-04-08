import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { LoginSchema } from "@/lib/schemas/auth";
import bcrypt from "bcryptjs";
import { encode } from "next-auth/jwt";

export async function POST(req: NextRequest) {
  // 1. Parse and validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("VALIDATION_ERROR", "Invalid JSON body", 422);
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.errors[0].message, 422);
  }

  const { email, password } = parsed.data;

  // 2. Find user by email
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return errorResponse("UNAUTHORIZED", "Invalid credentials", 401);
  }

  // 3. Compare password with bcrypt
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return errorResponse("UNAUTHORIZED", "Invalid credentials", 401);
  }

  // 4. Generate JWT
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return errorResponse("INTERNAL_ERROR", "Server misconfiguration", 500);

  const token = await encode({
    token: { id: user.id, email: user.email, name: user.name },
    secret,
    salt: "authjs.session-token",
  });

  // 5. Return token and user data
  return successResponse({
    token,
    user: { id: user.id, email: user.email, name: user.name },
  });
}
