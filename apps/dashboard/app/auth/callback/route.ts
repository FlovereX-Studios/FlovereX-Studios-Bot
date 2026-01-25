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
  getAccessibleGuilds,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    const response = NextResponse.redirect(
      new URL("/auth/login?error=denied", request.url),
    );
    response.cookies.set(destroySessionCookie());
    return response;
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/auth/login?error=missing_code", request.url),
    );
  }

  try {
    const tokenResponse = await exchangeCodeForToken(code);
    const user = await fetchDiscordUser(tokenResponse.access_token);

    // Fetch user's guilds and check for admin permissions
    const guilds = await fetchUserGuilds(tokenResponse.access_token);
    const adminGuilds = await getAccessibleGuilds(guilds);

    // Check if user has access to dashboard (must be admin in at least one guild where bot is a member)
    if (!adminGuilds || adminGuilds.length === 0) {
      return NextResponse.redirect(
        new URL("/auth/login?error=no_admin_access", request.url),
      );
    }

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
      selectedGuildId: adminGuilds[0]?.id, // Default to first guild
    });

    const response = NextResponse.redirect(new URL("/moderation", request.url));
    response.cookies.set(createSessionCookie(sessionToken));
    return response;
  } catch (err) {
    console.error("OAuth callback failed", err);
    return NextResponse.redirect(
      new URL("/auth/login?error=oauth_failed", request.url),
    );
  }
}
