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

const { ActivityType } = require("discord.js");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    console.log(
      `Ready!! ${client.user.tag} is logged in and ready for action!`,
    );

    // Set presence
    client.user.setPresence({
      activities: [{ name: "Playing Valorant", type: ActivityType.Playing }],
      status: "dnd",
    });

    // Note: Verification role assignment is handled by startVerificationRoleAssigner in bot.js
  },
};
