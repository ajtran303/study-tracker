import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { RegisterSchema } from "@/lib/schemas/auth";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  // 1. Parse and validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("VALIDATION_ERROR", "Invalid JSON body", 422);
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse("VALIDATION_ERROR", parsed.error.errors[0].message, 422);
  }

  const { email, password, name } = parsed.data;

  // 2. Check if any user already exists (single-user lock)
  const count = await prisma.user.count();
  if (count > 0) {
    return errorResponse("FORBIDDEN", "Registration is closed", 403);
  }

  // 3. Hash password with bcrypt (10 rounds)
  const hashedPassword = await bcrypt.hash(password, 10);

  // 4. Create user
  const user = await prisma.user.create({
    data: { email, password: hashedPassword, name },
  });

  // 5. Return user data without password
  return successResponse(
    { id: user.id, email: user.email, name: user.name },
    201
  );
}
