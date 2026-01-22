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
const { checkAndAssignVerificationRoles } = require("../../utils/verificationRoleAssignment");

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

    // Start background task to assign verified roles (runs every minute)
    setInterval(() => {
      checkAndAssignVerificationRoles(client).catch((error) => {
        console.error("Error in verification role assignment:", error);
      });
    }, 60000); // Every 60 seconds

    // Run once immediately on startup
    await checkAndAssignVerificationRoles(client);
  },
};
