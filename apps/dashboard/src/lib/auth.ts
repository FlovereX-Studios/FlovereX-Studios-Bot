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

const DISCORD_API_BASE = "https://discord.com/api";

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
}

/**
 * Fetch all guilds the user has access to
 */
export async function fetchUserGuilds(
  accessToken: string,
): Promise<DiscordGuild[]> {
  const response = await fetch(`${DISCORD_API_BASE}/users/@me/guilds`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch guilds: ${response.status} ${errorBody}`);
  }

  return await response.json();
}

/**
 * Check if user has ADMINISTRATOR permission in a guild
 * Permission value 0x8 = ADMINISTRATOR
 */
export function hasAdminPermission(permissions: string): boolean {
  const ADMINISTRATOR = 0x8;
  return (
    (BigInt(permissions) & BigInt(ADMINISTRATOR)) === BigInt(ADMINISTRATOR)
  );
}

/**
 * Filter guilds to only those where user has admin permissions
 */
export function getAdminGuilds(guilds: DiscordGuild[]): DiscordGuild[] {
  return guilds.filter(
    (guild) => guild.owner || hasAdminPermission(guild.permissions),
  );
}

/**
 * Fetch all guilds the bot is in using the bot token
 */
export async function fetchBotGuilds(): Promise<string[]> {
  const botToken = process.env.DISCORD_TOKEN;
  if (!botToken) {
    throw new Error("Bot token not configured");
  }

  const response = await fetch(`${DISCORD_API_BASE}/users/@me/guilds`, {
    headers: {
      Authorization: `Bot ${botToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Failed to fetch bot guilds: ${response.status} ${errorBody}`,
    );
  }

  const guilds = await response.json();
  return guilds.map((g: { id: string }) => g.id);
}

/**
 * Filter user's admin guilds to only those where the bot is a member
 */
export async function getAccessibleGuilds(
  guilds: DiscordGuild[],
): Promise<DiscordGuild[]> {
  const adminGuilds = getAdminGuilds(guilds);

  try {
    const botGuildIds = await fetchBotGuilds();
    const botGuildIdSet = new Set(botGuildIds);
    return adminGuilds.filter((guild) => botGuildIdSet.has(guild.id));
  } catch (error) {
    console.warn(
      "Failed to fetch bot guilds, returning all admin guilds",
      error,
    );
    return adminGuilds;
  }
}

/**
 * Check if user has access to the dashboard (must be admin in at least one guild where bot is a member)
 */
export async function canAccessDashboard(
  guilds: DiscordGuild[],
): Promise<boolean> {
  const accessibleGuilds = await getAccessibleGuilds(guilds);
  return accessibleGuilds.length > 0;
}
