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
import { exchangeCodeForToken, fetchDiscordUser } from "@/lib/discord";
import {
  createSessionCookie,
  destroySessionCookie,
  signSession,
} from "@/lib/session";
import {
  fetchUserGuilds,
  getAdminGuilds,
  canAccessDashboard,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  console.log("[OAuth Callback] ROUTE HIT - Environment:", {
    hasSecret: !!process.env.DASHBOARD_SESSION_SECRET,
    nodeEnv: process.env.NODE_ENV,
  });

  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  console.log(
    "[OAuth Callback] Starting - code:",
    code ? "present" : "missing",
    "error:",
    error,
  );

  if (error) {
    console.log("[OAuth Callback] User denied - error:", error);
    const response = NextResponse.redirect(
      new URL("/auth/login?error=denied", request.url),
    );
    response.cookies.set(destroySessionCookie());
    return response;
  }

  if (!code) {
    console.log("[OAuth Callback] Missing authorization code");
    return NextResponse.redirect(
      new URL("/auth/login?error=missing_code", request.url),
    );
  }

  try {
    console.log("[OAuth Callback] Exchanging code for token...");
    const tokenResponse = await exchangeCodeForToken(code);
    console.log("[OAuth Callback] Token obtained, fetching user...");

    const user = await fetchDiscordUser(tokenResponse.access_token);
    console.log("[OAuth Callback] User fetched:", user.id, user.username);

    // Fetch user's guilds and check for admin permissions
    console.log("[OAuth Callback] Fetching user guilds...");
    const guilds = await fetchUserGuilds(tokenResponse.access_token);
    console.log("[OAuth Callback] Guilds fetched:", guilds.length);

    const adminGuilds = getAdminGuilds(guilds);
    console.log("[OAuth Callback] Admin guilds:", adminGuilds.length);
    console.log(
      "[OAuth Callback] Admin guilds details:",
      JSON.stringify(adminGuilds.slice(0, 3)),
    );

    // TODO: Temporarily disabled for debugging
    // Check if user has access to dashboard (must be admin in at least one guild)
    // if (!canAccessDashboard(guilds)) {
    //   console.log("[OAuth Callback] User has no admin access - redirecting");
    //   return NextResponse.redirect(
    //     new URL("/auth/login?error=no_admin_access", request.url),
    //   );
    // }

    console.log("[OAuth Callback] Creating session...");
    const sessionToken = signSession({
      userId: user.id,
      username: user.global_name || user.username,
      avatar: user.avatar,
      accessToken: tokenResponse.access_token,
      expiresAt: Date.now() + tokenResponse.expires_in * 1000,
      adminGuilds: adminGuilds.map((g) => ({
        id: g.id,
        name: g.name,
        icon: g.icon,
      })),
    });

    console.log("[OAuth Callback] Session token created:", {
      tokenLength: sessionToken.length,
      tokenPrefix: sessionToken.substring(0, 20),
    });

    console.log(
      "[OAuth Callback] Session created, setting cookie and redirecting to moderation",
    );
    const response = NextResponse.redirect(new URL("/moderation", request.url));
    const cookieData = createSessionCookie(sessionToken);
    console.log("[OAuth Callback] Cookie data:", {
      name: cookieData.name,
      httpOnly: cookieData.httpOnly,
      secure: cookieData.secure,
      sameSite: cookieData.sameSite,
      maxAge: cookieData.maxAge,
    });
    response.cookies.set(cookieData);
    console.log("[OAuth Callback] Cookie set, returning redirect response");
    return response;
  } catch (err) {
    console.error(
      "[OAuth Callback] Error:",
      err instanceof Error ? err.message : err,
    );
    console.error(
      "[OAuth Callback] Stack:",
      err instanceof Error ? err.stack : "",
    );
    return NextResponse.redirect(
      new URL("/auth/login?error=oauth_failed", request.url),
    );
  }
}
