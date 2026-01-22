import { api } from "./api";

export interface AutoModConfig {
  guildId: string;
  rules: Array<{
    type: string;
    enabled: boolean;
    threshold: number;
    timewindow: number;
    action: string;
    actionDuration?: number;
    customMessage?: string;
  }>;
  bypassRoles: string[];
  bypassUsers: string[];
  bypassChannels: string[];
  escalationEnabled: boolean;
  strikeThreshold: number;
  logChannelId?: string;
  stats: {
    messagesScanned: number;
    actionsTriggered: number;
    lastTriggeredAt?: string;
  };
}

/**
 * Fetch automod config for a guild
 */
export async function fetchAutoModConfig(guildId: string) {
  try {
    const response = await api.get<{ data: AutoModConfig }>(
      `/api/automod/config/${guildId}`
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch automod config", error);
    return null;
  }
}

/**
 * Update a single automod rule
 */
export async function updateAutoModRule(
  guildId: string,
  ruleType: string,
  updates: {
    enabled?: boolean;
    threshold?: number;
    timewindow?: number;
    action?: string;
    actionDuration?: number;
  }
) {
  try {
    const response = await api.patch<{ data: AutoModConfig }>(
      `/api/automod/config/${guildId}/rule/${ruleType}`,
      updates
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to update automod rule", error);
    return null;
  }
}

/**
 * Get automod statistics and action history
 */
export async function fetchAutoModStats(guildId: string) {
  try {
    const response = await api.get<{
      data: {
        messagesScanned: number;
        actionsTriggered: number;
        rulesTriggered: Record<string, number>;
        lastTriggeredAt?: string;
        recentActions: Array<{
          userId: string;
          rule: string;
          action: string;
          timestamp: string;
        }>;
      };
    }>(`/api/automod/stats/${guildId}`);
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch automod stats", error);
    return null;
  }
}

/**
 * Set automod logging channel
 */
export async function setAutoModLogChannel(guildId: string, channelId: string) {
  try {
    const response = await api.patch<{ data: AutoModConfig }>(
      `/api/automod/config/${guildId}`,
      { logChannelId: channelId }
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to set log channel", error);
    return null;
  }
}

/**
 * Add or remove bypass role
 */
export async function toggleBypassRole(
  guildId: string,
  roleId: string,
  action: "add" | "remove"
) {
  try {
    const response = await api.patch<{ data: AutoModConfig }>(
      `/api/automod/config/${guildId}/bypass-role`,
      { roleId, action }
    );
    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to toggle bypass role", error);
    return null;
  }
}
