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

import { api } from "./api";
import { getSession } from "./session";
import { fetchUserGuilds, getAdminGuilds } from "./auth";

export interface ModerationCase {
  _id: string;
  guildId: string;
  caseNumber: number;
  targetUserId: string;
  targetTag?: string;
  moderatorId: string;
  action: string;
  reason?: string;
  status: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

/**
 * Verify user has admin access before allowing moderation case access
 * This is a security checkpoint - performed at action time, not page load
 */
async function verifyAdminAccessForModeration(): Promise<boolean> {
  try {
    const session = getSession();
    if (!session) {
      console.log(
        "[Moderation Security] No session found - cannot access cases",
      );
      return false;
    }

    // Verify admin status with Discord
    const currentGuilds = await fetchUserGuilds(session.accessToken);
    const adminGuilds = getAdminGuilds(currentGuilds);

    const hasAccess = adminGuilds.length > 0;

    console.log(
      "[Moderation Security] Admin verification:",
      hasAccess ? "ALLOWED" : "DENIED",
      "guilds:",
      adminGuilds.length,
    );

    return hasAccess;
  } catch (error) {
    console.error(
      "[Moderation Security] Verification failed:",
      error instanceof Error ? error.message : error,
    );
    // On error, deny access to be safe
    return false;
  }
}

export async function fetchModerationCases(
  params: {
    guildId?: string;
    limit?: number;
    status?: string;
    action?: string;
    targetUserId?: string;
    startDate?: string;
    endDate?: string;
  } = {},
) {
  try {
    // Verify admin access before fetching cases
    const hasAccess = await verifyAdminAccessForModeration();
    if (!hasAccess) {
      console.log(
        "[Moderation] Access denied - user not admin or verification failed",
      );
      return [];
    }

    const response = await api.get<{ data: ModerationCase[] }>(
      "/api/moderation/cases",
      {
        params,
      },
    );

    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to load moderation cases", error);
    return [];
  }
}
