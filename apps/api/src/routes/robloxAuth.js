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

const express = require("express");
const axios = require("axios");
const { VerificationToken } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("Roblox OAuth");

const ROBLOX_GROUP_ID = process.env.ROBLOX_GROUP_ID || "15224068";

/**
 * OAuth Callback from Roblox
 *
 * Flow:
 * 1. Validate authorization code and state (CSRF protection)
 * 2. Exchange code for access token with Roblox API
 * 3. Fetch user info (Roblox user ID, username)
 * 4. Check if user is member of target group (ROBLOX_GROUP_ID)
 * 5. Mark token as verified if group member, else return error
 *
 * Query Parameters:
 * - code: OAuth authorization code from Roblox
 * - state: CSRF token matching the /verify command request
 */
router.get("/callback", async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).json({ error: "Missing code or state" });
    }

    // Find verification token by state to link callback to original /verify request
    // State must match to prevent attackers from verifying random users
    const token = await VerificationToken.findOne({ state });
    if (!token) {
      return res.status(400).json({ error: "Invalid or expired state" });
    }

    // Check token expiry (15 minutes from creation)
    // User should complete verification within this window
    if (token.expiresAt < new Date()) {
      await VerificationToken.deleteOne({ _id: token._id });
      return res.status(400).json({ error: "Verification token expired" });
    }

    // Exchange authorization code for access token using OAuth client credentials
    // Roblox verifies the code matches the original redirect_uri
    // Note: Roblox requires application/x-www-form-urlencoded, not JSON
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: process.env.ROBLOX_OAUTH_CLIENT_ID,
      client_secret: process.env.ROBLOX_OAUTH_CLIENT_SECRET,
      redirect_uri: `${process.env.API_BASE_URL}/auth/roblox/callback`,
    });

    const tokenResponse = await axios.post(
      "https://apis.roblox.com/oauth/v1/token",
      params.toString(),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    const accessToken = tokenResponse.data.access_token;

    // Fetch user info using the access token (includes Roblox user ID, username, display name)
    // This is included in the "openid" scope requested during OAuth flow
    const userResponse = await axios.get(
      "https://apis.roblox.com/oauth/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    const robloxUser = userResponse.data;
    const robloxUserId = robloxUser.sub; // Format: "roblox_user_id:123456"
    const robloxUsername = robloxUser.preferred_username;

    // Extract stable numeric userId for membership checks
    const robloxUserNumericId =
      typeof robloxUserId === "string" && robloxUserId.includes(":")
        ? robloxUserId.split(":").pop()
        : robloxUserId;

    logger.info({ robloxUserId, robloxUsername }, "Got Roblox user info");

    // Check group membership
    const groupResponse = await axios.get(
      `https://groups.roblox.com/v1/groups/${ROBLOX_GROUP_ID}/users?sortOrder=Asc&limit=100`,
      {
        headers: {
          "x-api-key": process.env.ROBLOX_API_KEY,
        },
      },
    );

    const isMember = groupResponse.data.data.some((member) => {
      // Prefer stable userId match; fallback to username if userId missing
      const memberId = member.user?.userId?.toString();
      const memberName = member.user?.username;
      return (
        (memberId && robloxUserNumericId && memberId === robloxUserNumericId) ||
        (memberName && robloxUsername && memberName === robloxUsername)
      );
    });

    if (!isMember) {
      logger.warn(
        { robloxUsername, groupId: ROBLOX_GROUP_ID },
        "User not in required group",
      );

      return res.status(403).json({
        error: `You must be a member of the group to verify. Join here: https://www.roblox.com/communities/${ROBLOX_GROUP_ID}/`,
      });
    }

    // ===== ALT DETECTION =====

    // #1: Check if this Roblox account is already verified to another Discord user in this guild
    const robloxAlreadyLinked = await VerificationToken.findOne({
      guildId: token.guildId,
      robloxUsername: robloxUsername,
      verified: true,
      discordUserId: { $ne: token.discordUserId }, // Different Discord user
    });

    if (robloxAlreadyLinked) {
      logger.warn(
        {
          robloxUsername,
          newDiscordUserId: token.discordUserId,
          existingDiscordUserId: robloxAlreadyLinked.discordUserId,
          guildId: token.guildId,
        },
        "Alt detected: Roblox account already linked to another Discord user",
      );

      return res.status(409).json({
        error:
          "This Roblox account is already linked to another Discord user. Contact a moderator if this is a mistake.",
      });
    }

    // #2: Check if this Discord user already has a verified Roblox account in this guild
    const discordAlreadyVerified = await VerificationToken.findOne({
      guildId: token.guildId,
      discordUserId: token.discordUserId,
      verified: true,
      _id: { $ne: token._id }, // Different token (don't match self)
    });

    if (discordAlreadyVerified) {
      logger.warn(
        {
          discordUserId: token.discordUserId,
          newRobloxUsername: robloxUsername,
          existingRobloxUsername: discordAlreadyVerified.robloxUsername,
          guildId: token.guildId,
        },
        "Alt prevented: Discord user already verified with another Roblox account",
      );

      return res.status(409).json({
        error: `You're already verified as ${discordAlreadyVerified.robloxUsername}. You cannot verify multiple Roblox accounts. Contact a moderator if you need to switch.`,
      });
    }

    // Update verification token and clear expiry to persist indefinitely
    await VerificationToken.updateOne(
      { _id: token._id },
      {
        robloxUserId,
        robloxUsername,
        verified: true,
        verifiedAt: new Date(),
        expiresAt: null, // Clear expiry - verified tokens should persist for audit trail
      },
    );

    logger.info(
      {
        discordUserId: token.discordUserId,
        robloxUsername,
        guildId: token.guildId,
      },
      "User verified successfully",
    );

    // Return success page with next steps
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Verification Successful</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }
          .container {
            background: white;
            border-radius: 8px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            max-width: 400px;
          }
          h1 { color: #333; margin: 0 0 10px 0; }
          p { color: #666; margin: 10px 0; }
          .username { font-weight: bold; color: #667eea; }
          .step { 
            background: #f0f0f0; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 15px 0;
            text-align: left;
          }
          .success { color: #28a745; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>✅ Verification Successful!</h1>
          <p>You've verified as <span class="username">${robloxUsername}</span></p>
          <div class="step">
            <strong>Next:</strong> Go back to Discord and you'll have access to the server. A verified role will be assigned when it's created.
          </div>
          <p style="color: #999; font-size: 12px; margin-top: 30px;">You can close this window.</p>
        </div>
      </body>
      </html>
    `;

    res.send(html);
  } catch (error) {
    logger.error({ error }, "OAuth callback error");

    if (error.response?.status === 401) {
      return res.status(401).json({ error: "Invalid Roblox credentials" });
    }

    if (error.response?.data) {
      return res.status(error.response.status).json(error.response.data);
    }

    res.status(500).json({ error: "Verification failed. Try again." });
  }
});

module.exports = router;
