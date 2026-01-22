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

"use strict";

const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");

function createRobloxBridge(overrides = {}) {
  const config = loadConfig();
  const logger = createLogger("FlovereX Roblox Bridge");

  const apiKey = overrides.apiKey || config.robloxApiKey;
  const universeId = overrides.universeId || config.robloxUniverseId;
  const groupId = overrides.groupId || config.robloxGroupId;

  if (!apiKey || !universeId) {
    logger.warn(
      "Roblox API credentials missing (ROBLOX_API_KEY / ROBLOX_UNIVERSE_ID). Bridge will operate in no-op mode.",
    );
  }

  async function publishTopicMessage(topic, payload = {}) {
    if (!apiKey || !universeId) {
      return { success: false, error: "Roblox API missing configuration" };
    }

    // Validate topic name to prevent injection
    if (!topic || typeof topic !== "string" || topic.length === 0 || topic.length > 100) {
      return { success: false, error: "Invalid topic name" };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(
        `https://apis.roblox.com/messaging-service/v1/universes/${universeId}/topics/${encodeURIComponent(
          topic,
        )}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify({ message: JSON.stringify(payload) }),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        logger.error(
          { status: response.status, errorText },
          "Roblox topic publish failed",
        );
        return { success: false, error: errorText };
      }

      logger.info({ topic }, "Published Roblox topic message");
      return { success: true };
    } catch (error) {
      if (error.name === "AbortError") {
        logger.warn({ topic }, "Roblox topic publish timeout");
        return { success: false, error: "Request timeout" };
      }
      logger.error({ error }, "Roblox topic publish exception");
      return { success: false, error: error.message };
    }
  }

  async function fetchGroupRoles(userId) {
    if (!groupId) {
      logger.warn("ROBLOX_GROUP_ID missing, cannot fetch group roles");
      return [];
    }

    // Validate userId is numeric (Roblox format)
    if (!userId || typeof userId !== "string" || !userId.match(/^\d+$/)) {
      logger.warn({ userId }, "Invalid Roblox user ID format");
      return [];
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(
        `https://groups.roblox.com/v1/users/${encodeURIComponent(userId)}/groups/roles`,
        {
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        logger.error(
          { status: response.status, errorText },
          "Failed to fetch Roblox group roles",
        );
        return [];
      }

      const json = await response.json();
      if (!Array.isArray(json.data)) {
        logger.warn({ json }, "Unexpected Roblox response format for group roles");
        return [];
      }
      return json.data;
    } catch (error) {
      if (error.name === "AbortError") {
        logger.warn({ userId }, "Roblox group roles request timeout");
      } else {
        logger.error({ error }, "Roblox group roles request failed");
      }
      return [];
    }
  }

  return {
    publishTopicMessage,
    fetchGroupRoles,
  };
}

module.exports = {
  createRobloxBridge,
};
