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

const Joi = require("joi");

const envSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  DISCORD_TOKEN: Joi.string().allow("", null),
  CLIENT_ID: Joi.string().allow("", null),
  DATABASE_URI: Joi.string().uri().allow("", null),
  databaseToken: Joi.string().allow("", null),
  API_PORT: Joi.number().integer().min(1).max(65535).default(3001),
  API_BASE_URL: Joi.string().uri().allow("", null),
  API_SERVICE_TOKEN: Joi.string().allow("", null),
  DISCORD_REDIRECT_URI: Joi.string().uri().allow("", null),
  DISCORD_CLIENT_SECRET: Joi.string().allow("", null),
  DASHBOARD_SESSION_SECRET: Joi.string().allow("", null),
  ROBLOX_API_KEY: Joi.string().allow("", null),
  ROBLOX_UNIVERSE_ID: Joi.string().allow("", null),
  ROBLOX_GROUP_ID: Joi.string().allow("", null),
  ROBLOX_OAUTH_CLIENT_ID: Joi.string().allow("", null),
  ROBLOX_OAUTH_CLIENT_SECRET: Joi.string().allow("", null),
})
  .unknown(true)
  .prefs({ stripUnknown: false });

function loadConfig(rawEnv = process.env) {
  const { value, error } = envSchema.validate(rawEnv);

  if (error) {
    throw new Error(`❌ Invalid environment configuration: ${error.message}`);
  }

  return {
    nodeEnv: value.NODE_ENV,
    discordToken: value.DISCORD_TOKEN || value.token,
    clientId: value.CLIENT_ID,
    databaseUri: value.DATABASE_URI || value.databaseToken,
    apiPort: Number(value.API_PORT || 3001),
    apiBaseUrl: value.API_BASE_URL || null,
    apiServiceToken: value.API_SERVICE_TOKEN || null,
    discordRedirectUri: value.DISCORD_REDIRECT_URI || null,
    discordClientSecret: value.DISCORD_CLIENT_SECRET || null,
    dashboardSessionSecret: value.DASHBOARD_SESSION_SECRET || null,
    robloxApiKey: value.ROBLOX_API_KEY || null,
    robloxUniverseId: value.ROBLOX_UNIVERSE_ID || null,
    robloxGroupId: value.ROBLOX_GROUP_ID || null,
    robloxOAuthClientId: value.ROBLOX_OAUTH_CLIENT_ID || null,
    robloxOAuthClientSecret: value.ROBLOX_OAUTH_CLIENT_SECRET || null,
  };
}

module.exports = {
  loadConfig,
};
