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

    try {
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
        },
      );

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
      logger.error({ error }, "Roblox topic publish exception");
      return { success: false, error: error.message };
    }
  }

  async function fetchGroupRoles(userId) {
    if (!groupId) {
      logger.warn("ROBLOX_GROUP_ID missing, cannot fetch group roles");
      return [];
    }

    try {
      const response = await fetch(
        `https://groups.roblox.com/v1/users/${userId}/groups/roles`,
      );
      if (!response.ok) {
        const errorText = await response.text();
        logger.error(
          { status: response.status, errorText },
          "Failed to fetch Roblox group roles",
        );
        return [];
      }

      const json = await response.json();
      return json.data || [];
    } catch (error) {
      logger.error({ error }, "Roblox group roles request failed");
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
