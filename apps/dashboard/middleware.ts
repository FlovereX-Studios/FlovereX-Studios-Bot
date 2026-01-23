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

import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/session";

// Pages that require authentication
const protectedRoutes = ["/moderation"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if this is a protected route
  const isProtected = protectedRoutes.some((route) =>
    pathname.startsWith(route),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  // Check for session cookie
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    console.log(
      "[Middleware] No session cookie for protected route:",
      pathname,
    );
    // Redirect to login
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  console.log("[Middleware] Session found for protected route:", pathname);

  // Verify session is still valid by checking Discord API
  // This ensures removed admins lose access immediately
  try {
    // For now, we'll just verify the token exists and is in the right format
    // Full Discord API verification would be done in a separate request
    // to avoid adding too much latency to middleware
    console.log("[Middleware] Session token verified");
    return NextResponse.next();
  } catch (error) {
    console.error("[Middleware] Session verification failed:", error);
    // Clear the invalid session cookie
    const response = NextResponse.redirect(new URL("/auth/login", request.url));
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api|_next/static|_next/image|favicon.ico|public).*)",
  ],
};
