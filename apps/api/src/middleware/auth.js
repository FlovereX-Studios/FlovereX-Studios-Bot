const { createLogger } = require("@floverex/shared-logger");

function createAuthMiddleware(
  expectedToken,
  { allowMissingToken = false } = {},
) {
  const logger = createLogger("FlovereX API - Auth");

  return function authMiddleware(req, res, next) {
    if (!expectedToken) {
      if (allowMissingToken) {
        return next();
      }

      logger.warn("API service token missing; rejecting request");
      return res.status(503).json({ error: "Service token not configured." });
    }

    const authorization = req.get("authorization") || "";

    if (!authorization.toLowerCase().startsWith("bearer ")) {
      return res.status(401).json({ error: "Missing bearer token." });
    }

    const token = authorization.slice(7).trim();

    if (token !== expectedToken) {
      logger.warn(
        { token: token ? "provided" : "empty" },
        "Invalid service token",
      );
      return res.status(401).json({ error: "Invalid token." });
    }

    return next();
  };
}

module.exports = {
  createAuthMiddleware,
};
