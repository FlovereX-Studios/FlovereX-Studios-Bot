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
    action?: string;
    targetUserId?: string;
    startDate?: string;
    endDate?: string;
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
