

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { users, User } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import * as crypto from "crypto";

/**
 * Hash password using bcrypt-like approach (simplified for demo)
 * In production, use bcrypt or argon2
 */
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

/**
 * Login with email and password
 */
export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  // Find user by email
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (result.length === 0) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });
  }

  const user = result[0];

  // Verify password
  if (!user.password || !verifyPassword(password, user.password)) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
    });
  }

  // Check if user is active
  if (!user.isActive) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "User account is inactive",
    });
  }

  // Update last signed in
  await db
    .update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, user.id));

  return user;
}

/**
 * Register a new user with email and password
 */
export async function registerWithEmailPassword(
  email: string,
  password: string,
  name: string,
  role: "FleetManager" | "Driver" | "SafetyOfficer" | "FinancialAnalyst" = "Driver"
): Promise<User> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  // Check if email already exists
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "Email already registered",
    });
  }

  // Hash password
  const hashedPassword = hashPassword(password);

  // Generate a unique openId for this user
  const openId = `email_${crypto.randomBytes(16).toString("hex")}`;

  // Create user
  const result = await db.insert(users).values({
    openId,
    email,
    password: hashedPassword,
    name,
    role,
    loginMethod: "email",
    isActive: true,
    lastSignedIn: new Date(),
  } as any);

  // Return the created user
  const newUser = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (newUser.length === 0) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to create user",
    });
  }

  return newUser[0];
}

/**
 * Change user password
 */
export async function changePassword(
  userId: number,
  oldPassword: string,
  newPassword: string
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database unavailable",
    });
  }

  // Get user
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (result.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  const user = result[0];

  // Verify old password
  if (!user.password || !verifyPassword(oldPassword, user.password)) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Current password is incorrect",
    });
  }

  // Hash new password
  const hashedPassword = hashPassword(newPassword);

  // Update password
  await db
    .update(users)
    .set({ password: hashedPassword })
    .where(eq(users.id, userId));
}

/**
 * Validation schemas
 */
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  name: z.string().min(1, "Name is required"),
  role: z.enum(["FleetManager", "Driver", "SafetyOfficer", "FinancialAnalyst"]).default("Driver"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(6, "Password must be at least 6 characters"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});
