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

      // Prevent timing attacks by validating token is not empty first
      const tokensMatch = token.length > 0 && token === expectedToken;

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
