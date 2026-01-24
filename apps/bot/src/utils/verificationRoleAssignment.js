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

const { VerificationToken } = require("@floverex/data-models");
const Settings = require("../schemas/settings");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("Verification Role Assignment");

/**
 * Automatically assign verified role to users who just completed OAuth verification
 * Runs as a background check every minute
 *
 * Flow:
 * 1. Find VerificationTokens marked as verified but not yet role-assigned
 * 2. Get guild settings to find verifiedRoleId
 * 3. Fetch user from Discord and assign role
 * 4. Mark token as roleAssigned to prevent duplicate assignments
 */
async function checkAndAssignVerificationRoles(client) {
  try {
    // Find verified tokens that haven't had roles assigned yet
    const unprocessedTokens = await VerificationToken.find({
      verified: true,
      rolesAssigned: { $ne: true },
    });

    if (unprocessedTokens.length === 0) {
      return; // Nothing to do
    }

    logger.debug(
      `Found ${unprocessedTokens.length} users to assign verified role`,
    );

    for (const token of unprocessedTokens) {
      try {
        const { guildId, discordUserId, robloxUsername } = token;

        // Get guild settings to find verified role
        const settings = await Settings.findOne({ guildId });

        if (!settings?.verifiedRoleId) {
          logger.debug(
            { guildId },
            "No verified role configured, skipping role assignment",
          );
          // Still mark as processed so we don't keep trying
          await VerificationToken.updateOne(
            { _id: token._id },
            { rolesAssigned: true },
          );
          continue;
        }

        // Fetch guild and member
        let guild;
        let member;
        try {
          guild = await client.guilds.fetch(guildId);
          member = await guild.members.fetch(discordUserId);
        } catch (fetchError) {
          logger.warn(
            { error: fetchError, guildId, discordUserId },
            "Could not fetch guild or member, will retry on next check",
          );
          // Don't mark as processed - retry next cycle
          continue;
        }

        // Assign verified role
        try {
          await member.roles.add(settings.verifiedRoleId);
          logger.info(
            {
              discordUserId,
              robloxUsername,
              guildId,
              roleId: settings.verifiedRoleId,
            },
            "Assigned verified role to user",
          );
        } catch (roleError) {
          logger.error(
            {
              error: roleError,
              discordUserId,
              roleId: settings.verifiedRoleId,
            },
            "Failed to assign role to member, will retry",
          );
          // Don't mark as processed - retry next cycle
          continue;
        }

        // Mark token as processed only after successful role assignment
        await VerificationToken.updateOne(
          { _id: token._id },
          { rolesAssigned: true },
        );
      } catch (error) {
        logger.error(
          { error, tokenId: token._id },
          "Failed to assign role to verified user",
        );
        // Continue with next token instead of crashing
      }
    }
  } catch (error) {
    logger.error({ error }, "Error in verification role assignment check");
  }
}

module.exports = { checkAndAssignVerificationRoles };
