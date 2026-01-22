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

const { LevelSettings } = require("@floverex/data-models");

const settingsCache = new Map();

const DEFAULT_LEVEL_MESSAGE =
  "🎉 {user} reached level {level}! ({xp}/{next_xp} XP)";

const DEFAULT_LEVEL_SETTINGS = {
  enabled: true,
  cooldownMs: 60_000,
  xpMin: 5,
  xpMax: 15,
  announceChannelId: null,
  levelUpMessage: DEFAULT_LEVEL_MESSAGE,
  roleRewards: [],
};

function snapshot(doc) {
  if (!doc) return null;
  return doc.toObject({ depopulate: true, versionKey: false });
}

function getRequiredXp(level) {
  const lvl = Math.max(0, Number(level) || 0);
  return 5 * Math.pow(lvl, 2) + 50 * lvl + 100;
}

async function getLevelSettings(guildId) {
  if (!guildId) return null;
  if (settingsCache.has(guildId)) {
    return settingsCache.get(guildId);
  }

  let doc = await LevelSettings.findOne({ guildId });
  if (!doc) {
    doc = await LevelSettings.create({ guildId });
  }

  const data = snapshot(doc);
  settingsCache.set(guildId, data);
  return data;
}

async function updateLevelSettings(guildId, updates) {
  const doc = await LevelSettings.findOneAndUpdate(
    { guildId },
    { $set: updates },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );

  const data = snapshot(doc);
  settingsCache.set(guildId, data);
  return data;
}

function clearLevelSettingsCache(guildId) {
  if (guildId) {
    settingsCache.delete(guildId);
  } else {
    settingsCache.clear();
  }
}

function formatLevelMessage(template, context) {
  if (!template) return "";
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    if (typeof context[key] === "undefined") return `{${key}}`;
    return String(context[key]);
  });
}

module.exports = {
  getLevelSettings,
  updateLevelSettings,
  clearLevelSettingsCache,
  formatLevelMessage,
  getRequiredXp,
  DEFAULT_LEVEL_MESSAGE,
  DEFAULT_LEVEL_SETTINGS,
};
