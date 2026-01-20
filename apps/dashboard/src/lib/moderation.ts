import { api } from "./api";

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

export async function fetchModerationCases(
  params: {
    guildId?: string;
    limit?: number;
    status?: string;
  } = {}
) {
  try {
    const response = await api.get<{ data: ModerationCase[] }>(
      "/api/moderation/cases",
      {
        params,
      }
    );

    return response.data.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to load moderation cases", error);
    return [];
  }
}
