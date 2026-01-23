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

import axios, { AxiosError } from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "http://localhost:3001";
const API_SERVICE_TOKEN = process.env.API_SERVICE_TOKEN;

export interface ModerationCase {
  _id: string;
  guildId: string;
  targetUserId: string;
  action: string;
  reason: string;
  createdAt: string;
  updatedAt: string;
  status: string;
}

export interface LevelProfile {
  _id: string;
  userId: string;
  guildId: string;
  xp: number;
  level: number;
  lastXpUpdate: string;
}

export interface Analytics {
  totalCases: number;
  casesByType: { [key: string]: number };
  activeModerators: number;
  averageResolutionTime: number;
}

export interface AutomodConfig {
  guildId: string;
  enabled: boolean;
  rules: { [key: string]: boolean };
  actions: { [key: string]: string };
}

class ApiClient {
  private baseURL = API_BASE_URL;
  private token = API_SERVICE_TOKEN;

  private getHeaders() {
    return {
      Authorization: this.token ? `Bearer ${this.token}` : "",
      "Content-Type": "application/json",
    };
  }

  // Moderation endpoints
  async getModerationCases(
    guildId: string,
    options?: {
      limit?: number;
      status?: string;
      action?: string;
    },
  ): Promise<ModerationCase[]> {
    try {
      const params = new URLSearchParams();
      params.append("guildId", guildId);
      if (options?.limit) params.append("limit", options.limit.toString());
      if (options?.status) params.append("status", options.status);
      if (options?.action) params.append("action", options.action);

      const response = await axios.get(
        `${this.baseURL}/api/moderation/cases?${params}`,
        { headers: this.getHeaders() },
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching moderation cases:", error);
      return [];
    }
  }

  async createModerationCase(
    data: Partial<ModerationCase>,
  ): Promise<ModerationCase | null> {
    try {
      const response = await axios.post(
        `${this.baseURL}/api/moderation/cases`,
        data,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error creating moderation case:", error);
      return null;
    }
  }

  async updateModerationCase(
    caseId: string,
    data: Partial<ModerationCase>,
  ): Promise<ModerationCase | null> {
    try {
      const response = await axios.patch(
        `${this.baseURL}/api/moderation/cases/${caseId}`,
        data,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error updating moderation case:", error);
      return null;
    }
  }

  // Levels/XP endpoints
  async getLevelProfile(
    guildId: string,
    userId: string,
  ): Promise<LevelProfile | null> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/levels/profile?guildId=${guildId}&userId=${userId}`,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching level profile:", error);
      return null;
    }
  }

  async getLevelLeaderboard(
    guildId: string,
    limit = 50,
  ): Promise<LevelProfile[]> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/levels/leaderboard?guildId=${guildId}&limit=${limit}`,
        { headers: this.getHeaders() },
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      return [];
    }
  }

  // AutoMod endpoints
  async getAutomodConfig(guildId: string): Promise<AutomodConfig | null> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/automod/config?guildId=${guildId}`,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching automod config:", error);
      return null;
    }
  }

  async updateAutomodConfig(
    guildId: string,
    config: Partial<AutomodConfig>,
  ): Promise<AutomodConfig | null> {
    try {
      const response = await axios.post(
        `${this.baseURL}/api/automod/config`,
        { guildId, ...config },
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error updating automod config:", error);
      return null;
    }
  }

  async getAutomodActions(guildId: string, limit = 50): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/automod/actions?guildId=${guildId}&limit=${limit}`,
        { headers: this.getHeaders() },
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching automod actions:", error);
      return [];
    }
  }

  // Analytics endpoints
  async getAnalytics(guildId: string): Promise<Analytics | null> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/moderation/analytics?guildId=${guildId}`,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error fetching analytics:", error);
      return null;
    }
  }

  // Events endpoints
  async getScheduledEvents(guildId: string): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.baseURL}/api/events?guildId=${guildId}`,
        { headers: this.getHeaders() },
      );
      return response.data.data || [];
    } catch (error) {
      console.error("Error fetching scheduled events:", error);
      return [];
    }
  }

  async createScheduledEvent(data: any): Promise<any> {
    try {
      const response = await axios.post(`${this.baseURL}/api/events`, data, {
        headers: this.getHeaders(),
      });
      return response.data.data;
    } catch (error) {
      console.error("Error creating scheduled event:", error);
      return null;
    }
  }

  async updateScheduledEvent(eventId: string, data: any): Promise<any> {
    try {
      const response = await axios.patch(
        `${this.baseURL}/api/events/${eventId}`,
        data,
        { headers: this.getHeaders() },
      );
      return response.data.data;
    } catch (error) {
      console.error("Error updating scheduled event:", error);
      return null;
    }
  }

  async deleteScheduledEvent(eventId: string): Promise<boolean> {
    try {
      await axios.delete(`${this.baseURL}/api/events/${eventId}`, {
        headers: this.getHeaders(),
      });
      return true;
    } catch (error) {
      console.error("Error deleting scheduled event:", error);
      return false;
    }
  }
}

export const apiClient = new ApiClient();
export default apiClient;
