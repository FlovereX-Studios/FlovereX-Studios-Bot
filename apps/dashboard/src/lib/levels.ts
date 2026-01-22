import { api } from "./api";

export interface LevelProfile {
  _id: string;
  guildId: string;
  userId: string;
  level: number;
  xp: number;
  totalXp: number;
  messageCount: number;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LevelSettings {
  _id: string;
  guildId: string;
  enabled: boolean;
  cooldownMs: number;
  xpMin: number;
  xpMax: number;
  announceChannelId: string | null;
  levelUpMessage: string;
  roleRewards: Array<{
    level: number;
    roleId: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface LevelStats {
  totalProfiles: number;
  totalXpDistributed: number;
  topLevel: number;
  averageLevel: number;
}

export interface LevelLeaderboardResponse {
  data: LevelProfile[];
  pagination: {
    total: number;
    limit: number;
    skip: number;
    pages: number;
  };
}

export interface UserRankResponse {
  data: LevelProfile;
  rank: number;
  percentile: number;
  totalUsers: number;
}

/**
 * Fetch level leaderboard for a guild
 */
export async function fetchLeaderboard(
  guildId: string,
  params: {
    limit?: number;
    skip?: number;
    sortBy?: "level" | "totalxp";
  } = {},
) {
  try {
    const response = await api.get<LevelLeaderboardResponse>(
      `/api/levels/profiles/${guildId}`,
      { params },
    );
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch leaderboard", error);
    return { data: [], pagination: { total: 0, limit: 0, skip: 0, pages: 0 } };
  }
}

/**
 * Fetch a specific user's level profile
 */
export async function fetchUserProfile(guildId: string, userId: string) {
  try {
    const response = await api.get<UserRankResponse>(
      `/api/levels/profiles/${guildId}/${userId}`,
    );
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch user profile", error);
    return null;
  }
}

/**
 * Fetch level settings for a guild
 */
export async function fetchLevelSettings(guildId: string) {
  try {
    const response = await api.get<{ data: LevelSettings }>(
      `/api/levels/settings/${guildId}`,
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch level settings", error);
    return null;
  }
}

/**
 * Update level settings for a guild
 */
export async function updateLevelSettings(
  guildId: string,
  updates: Partial<LevelSettings>,
) {
  try {
    const response = await api.patch<{ data: LevelSettings }>(
      `/api/levels/settings/${guildId}`,
      updates,
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to update level settings", error);
    return null;
  }
}

/**
 * Get user's rank and percentile
 */
export async function fetchUserRank(guildId: string, userId: string) {
  try {
    const response = await api.get<UserRankResponse>(
      `/api/levels/rank/${guildId}/${userId}`,
    );
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch user rank", error);
    return null;
  }
}

/**
 * Get overall level system statistics
 */
export async function fetchLevelStats(guildId: string) {
  try {
    const response = await api.get<{ data: LevelStats }>(
      `/api/levels/stats/${guildId}`,
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch level stats", error);
    return null;
  }
}

/**
 * Add XP to a user (for external integrations)
 */
export async function addUserXp(
  guildId: string,
  userId: string,
  xpAmount: number,
  reason?: string,
) {
  try {
    const response = await api.post<{ data: LevelProfile }>(
      `/api/levels/profiles/${guildId}/${userId}/xp`,
      { xpAmount, reason },
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to add XP", error);
    return null;
  }
}
