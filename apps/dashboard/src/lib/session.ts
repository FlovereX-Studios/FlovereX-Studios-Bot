// floverexstudiosdiscordbot
//
// Copyright 2026 FlovereX Studios All Right Reserved
//
// You are strictly prohibited from:
//
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
//
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "flowerex_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 6; // 6 hours

export interface AdminGuild {
  id: string;
  name: string;
  icon: string | null;
}

export interface SessionPayload {
  userId: string;
  username: string;
  avatar: string | null;
  accessToken: string;
  expiresAt: number;
  adminGuilds: AdminGuild[]; // Guilds where user has admin permissions
  selectedGuildId?: string; // Currently selected guild for management
}

// Get session secret from environment directly to avoid config validation issues in dev
const sessionSecret = process.env.DASHBOARD_SESSION_SECRET || "";

if (!sessionSecret) {
  // eslint-disable-next-line no-console
  console.error(
    "DASHBOARD_SESSION_SECRET not configured. Session management will fail.",
  );
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  }
}

if (!sessionSecret && process.env.NODE_ENV !== "development") {
  // eslint-disable-next-line no-console
  console.error(
    "FATAL: Dashboard session secret missing (DASHBOARD_SESSION_SECRET). Authentication cannot work.",
  );
  process.exit(1);
}

if (process.env.NODE_ENV === "production" && sessionSecret.length < 32) {
  // eslint-disable-next-line no-console
  console.warn(
    "WARNING: Session secret should be at least 32 characters in production.",
  );
}

export function signSession(payload: SessionPayload) {
  if (!sessionSecret) {
    throw new Error("Dashboard session secret is not configured.");
  }
  return jwt.sign(payload, sessionSecret, {
    expiresIn: SESSION_TTL_SECONDS,
  });
}

export function verifySession(token: string): SessionPayload | null {
  if (!sessionSecret) return null;
  try {
    const decoded = jwt.verify(token, sessionSecret);
    if (typeof decoded === "string") return null;
    return decoded as SessionPayload;
  } catch (error) {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySession(token);
}

export function createSessionCookie(value: string) {
  const secure = process.env.NODE_ENV === "production";
  // Use "lax" for better compatibility with OAuth redirects
  const sameSite = "lax" as const;
  return {
    name: SESSION_COOKIE_NAME,
    value,
    httpOnly: true,
    secure: secure || process.env.NODE_ENV === "development", // Always secure in dev for testing
    sameSite,
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  };
}

export function destroySessionCookie() {
  const secure = process.env.NODE_ENV === "production";
  const sameSite = "lax" as const;
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    maxAge: 0,
    httpOnly: true,
    secure: secure || process.env.NODE_ENV === "development",
    sameSite,
    path: "/",
  };
}
