import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { loadConfig } from "@flowerex/shared-config";

export const SESSION_COOKIE_NAME = "flowerex_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 6; // 6 hours

export interface SessionPayload {
  userId: string;
  username: string;
  avatar: string | null;
  accessToken: string;
  expiresAt: number;
}

const config = loadConfig();
const sessionSecret = config.dashboardSessionSecret;

if (!sessionSecret) {
  // eslint-disable-next-line no-console
  console.warn("Dashboard session secret missing; authentication will fail.");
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

export function getSession(): SessionPayload | null {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySession(token);
}

export function createSessionCookie(value: string) {
  const secure = config.nodeEnv === "production";
  return {
    name: SESSION_COOKIE_NAME,
    value,
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  };
}

export function destroySessionCookie() {
  const secure = config.nodeEnv === "production";
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    maxAge: 0,
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
  };
}
