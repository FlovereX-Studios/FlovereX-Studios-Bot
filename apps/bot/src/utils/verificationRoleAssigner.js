// Auto-assigns verified roles to users who complete Roblox OAuth verification
const { VerificationToken } = require("@floverex/data-models");
const Settings = require("../schemas/settings");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("Verification Role Assigner");

/**
 * Polls for newly verified users and assigns configured roles
 * Runs every 15 seconds to check for verification tokens marked as verified: true
 *
 * @param {Client} client - Discord.js client instance
 */
async function startVerificationRoleAssigner(client) {
  // Poll every 15 seconds
  setInterval(async () => {
    try {
      // Find all verified tokens that haven't had roles assigned yet
      const verifiedTokens = await VerificationToken.find({
        verified: true,
        rolesAssigned: { $ne: true },
      });

      for (const token of verifiedTokens) {
        try {
          const guild = client.guilds.cache.get(token.guildId);
          if (!guild) {
            logger.warn(
              { guildId: token.guildId },
              "Guild not found, skipping",
            );
            continue;
          }

          const member = await guild.members
            .fetch(token.discordUserId)
            .catch(() => null);
          if (!member) {
            logger.warn(
              { userId: token.discordUserId, guildId: token.guildId },
              "Member not found, skipping",
            );
            continue;
          }

          // Get server settings for verified roles
          const settings = await Settings.findOne({ guildId: token.guildId });
          const rolesToAdd = [];
          let roleToRemove = null;

          // Add all configured verified roles
          if (settings?.verifiedRoles?.length > 0) {
            rolesToAdd.push(...settings.verifiedRoles);
          }

          // Remove unverified role if configured
          if (settings?.unverifiedRole) {
            roleToRemove = settings.unverifiedRole;
          }

          // Add verified roles
          if (rolesToAdd.length > 0) {
            await member.roles.add(rolesToAdd);
            logger.info(
              {
                userId: member.id,
                username: member.user.username,
                robloxUsername: token.robloxUsername,
                roles: rolesToAdd,
              },
              "Assigned verification roles",
            );
          }

          // Remove unverified role
          if (roleToRemove && member.roles.cache.has(roleToRemove)) {
            await member.roles.remove(roleToRemove);
            logger.info(
              {
                userId: member.id,
                username: member.user.username,
                removedRole: roleToRemove,
              },
              "Removed unverified role",
            );
          }

          // Mark token as processed
          await VerificationToken.updateOne(
            { _id: token._id },
            { rolesAssigned: true },
          );
        } catch (error) {
          logger.error(
            { error, tokenId: token._id },
            "Failed to assign roles for verified user",
          );
        }
      }
    } catch (error) {
      logger.error({ error }, "Verification role assigner error");
    }
  }, 15000); // Check every 15 seconds

  logger.info("Verification role assigner started (polling every 15s)");
}

module.exports = { startVerificationRoleAssigner };
