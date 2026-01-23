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

"use server";

import apiClient from "@/lib/api-client";
import {
  getSession,
  signSession,
  createSessionCookie,
  SESSION_COOKIE_NAME,
} from "@/lib/session";
import { cookies } from "next/headers";

export async function saveBotSettings(guildId: string, settings: any) {
  try {
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3001"}/api/guild-settings`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.API_SERVICE_TOKEN || ""}`,
        },
        body: JSON.stringify({ guildId, ...settings }),
      },
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error saving bot settings:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function saveAutomodConfig(guildId: string, config: any) {
  try {
    const result = await apiClient.updateAutomodConfig(guildId, config);
    return { success: true, data: result };
  } catch (error) {
    console.error("Error saving automod config:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createScheduledEvent(guildId: string, eventData: any) {
  try {
    const result = await apiClient.createScheduledEvent({
      guildId,
      ...eventData,
    });
    return { success: true, data: result };
  } catch (error) {
    console.error("Error creating event:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function updateScheduledEvent(eventId: string, eventData: any) {
  try {
    const result = await apiClient.updateScheduledEvent(eventId, eventData);
    return { success: true, data: result };
  } catch (error) {
    console.error("Error updating event:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteScheduledEvent(eventId: string) {
  try {
    const result = await apiClient.deleteScheduledEvent(eventId);
    return { success: result };
  } catch (error) {
    console.error("Error deleting event:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function getModerationCases(
  guildId: string,
  options?: { limit?: number; status?: string; action?: string },
) {
  try {
    const cases = await apiClient.getModerationCases(guildId, options);
    return { success: true, data: cases };
  } catch (error) {
    console.error("Error fetching moderation cases:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      data: [],
    };
  }
}

export async function getAutomodActions(guildId: string, limit = 50) {
  try {
    const actions = await apiClient.getAutomodActions(guildId, limit);
    return { success: true, data: actions };
  } catch (error) {
    console.error("Error fetching automod actions:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      data: [],
    };
  }
}

export async function saveNotificationPreferences(
  guildId: string,
  preferences: any,
) {
  try {
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3001"}/api/notifications`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.API_SERVICE_TOKEN || ""}`,
        },
        body: JSON.stringify({ guildId, ...preferences }),
      },
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error saving notification preferences:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function createCustomCommand(guildId: string, command: any) {
  try {
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3001"}/api/custom-commands`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.API_SERVICE_TOKEN || ""}`,
        },
        body: JSON.stringify({ guildId, ...command }),
      },
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error creating custom command:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function updateCustomCommand(commandId: string, command: any) {
  try {
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3001"}/api/custom-commands/${commandId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.API_SERVICE_TOKEN || ""}`,
        },
        body: JSON.stringify(command),
      },
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error updating custom command:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteCustomCommand(commandId: string) {
  try {
    const response = await fetch(
      `${process.env.API_BASE_URL || "http://localhost:3001"}/api/custom-commands/${commandId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${process.env.API_SERVICE_TOKEN || ""}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Error deleting custom command:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function setSelectedGuild(guildId: string) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: "Not authenticated" };
    }

    // Verify guild is in user's admin guilds
    const guildExists = session.adminGuilds.some((g) => g.id === guildId);
    if (!guildExists) {
      return { success: false, error: "Guild not found or no admin access" };
    }

    // Update session with new guild selection
    const updatedSession = { ...session, selectedGuildId: guildId };
    const newToken = signSession(updatedSession);

    // Update cookie
    const cookieStore = await cookies();
    cookieStore.set(createSessionCookie(newToken));

    return { success: true, guildId };
  } catch (error) {
    console.error("Error selecting guild:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
