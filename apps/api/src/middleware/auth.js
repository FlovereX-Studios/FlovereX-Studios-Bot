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

const crypto = require("crypto");
const { createLogger } = require("@floverex/shared-logger");

function createAuthMiddleware(
  expectedToken,
  { allowMissingToken = false } = {},
) {
  const logger = createLogger("FlovereX API - Auth");

  return function authMiddleware(req, res, next) {
    try {
      if (!expectedToken) {
        if (allowMissingToken) {
          return next();
        }

        logger.warn("API service token missing; rejecting request");
        return res.status(503).json({ error: "Service token not configured." });
      }

      const authorization = req.get("authorization") || "";

      // Validate header format
      if (!authorization || typeof authorization !== "string") {
        return res.status(401).json({ error: "Missing bearer token." });
      }

      if (!authorization.toLowerCase().startsWith("bearer ")) {
        return res.status(401).json({ error: "Missing bearer token." });
      }

      const token = authorization.slice(7).trim();

      // Use timing-safe comparison to prevent timing attacks
      let tokensMatch = false;
      try {
        if (token.length === expectedToken.length) {
          tokensMatch = crypto.timingSafeEqual(
            Buffer.from(token),
            Buffer.from(expectedToken),
          );
        }
      } catch (e) {
        // timingSafeEqual throws on length mismatch; treat as invalid
        tokensMatch = false;
      }

      if (!tokensMatch) {
        logger.warn(
          { token: token ? "provided" : "empty" },
          "Invalid service token",
        );
        return res.status(401).json({ error: "Invalid token." });
      }

      return next();
    } catch (error) {
      logger.error({ err: error }, "Auth middleware error");
      return res.status(500).json({ error: "Internal auth error" });
    }
  };
}

module.exports = {
  createAuthMiddleware,
};
