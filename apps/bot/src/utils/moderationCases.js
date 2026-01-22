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

const axios = require("axios");

function resolveBaseUrl(config = {}) {
  if (config.apiBaseUrl) return config.apiBaseUrl.replace(/\/$/, "");
  if (process.env.API_BASE_URL)
    return process.env.API_BASE_URL.replace(/\/$/, "");
  if (config.apiPort) return `http://localhost:${config.apiPort}`;
  if (process.env.API_PORT) return `http://localhost:${process.env.API_PORT}`;
  return null;
}

async function createModerationCase(interaction, action, details = {}) {
  const client = interaction.client || {};
  const logger = client.logger || console;
  const config = client.config || {};

  const baseUrl = resolveBaseUrl(config);
  if (!baseUrl) {
    logger.warn(
      { action },
      "Skipping moderation case sync – API base URL not configured"
    );
    return;
  }

  const token = config.apiServiceToken || process.env.API_SERVICE_TOKEN || null;

  const body = {
    guildId: interaction.guild?.id,
    caseNumber: details.caseNumber,
    action,
    reason: details.reason,
    targetUserId: details.targetUserId,
    targetTag: details.targetTag,
    moderatorId: interaction.user?.id,
    moderatorTag: interaction.user?.tag,
    evidence: details.evidence,
    contextChannelId: interaction.channel?.id,
    contextMessageUrl: details.contextMessageUrl,
    metadata: details.metadata,
  };

  Object.keys(body).forEach((key) => {
    if (body[key] === undefined || body[key] === null) {
      delete body[key];
    }
  });

  try {
    const response = await axios.post(`${baseUrl}/api/moderation/cases`, body, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 5000,
    });
    return response.data?.data || null;
  } catch (err) {
    logger.error({ err, action }, "Failed to sync moderation case to API");
    return null;
  }
}

async function updateModerationCase(interaction, caseId, updates = {}) {
  if (!caseId) return null;

  const client = interaction.client || {};
  const logger = client.logger || console;
  const config = client.config || {};

  const baseUrl = resolveBaseUrl(config);
  if (!baseUrl) {
    logger.warn(
      { caseId },
      "Skipping moderation case update – API base URL not configured"
    );
    return null;
  }

  const token = config.apiServiceToken || process.env.API_SERVICE_TOKEN || null;

  try {
    const response = await axios.patch(
      `${baseUrl}/api/moderation/cases/${caseId}`,
      updates,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        timeout: 5000,
      }
    );
    return response.data?.data || null;
  } catch (err) {
    logger.error({ err, caseId }, "Failed to update moderation case");
    return null;
  }
}

module.exports = {
  createModerationCase,
  updateModerationCase,
};
