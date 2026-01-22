const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env"),
});
const express = require("express");
const cors = require("cors");
const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");
const { connectToDatabase, getConnection } = require("@floverex/shared-mongo");
const moderationRoutes = require("./routes/moderation");
const eventRoutes = require("./routes/events");
const robloxRoutes = require("./routes/roblox");
const levelsRoutes = require("./routes/levels");
const { createAuthMiddleware } = require("./middleware/auth");

const config = loadConfig();
const logger = createLogger("FlovereX Studios Bot API");

const PORT = config.apiPort;
const DATABASE_URI = config.databaseUri;

if (!DATABASE_URI) {
  logger.error("Missing DATABASE_URI in environment.");
  process.exit(1);
}

async function startServer() {
  try {
    await connectToDatabase(DATABASE_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info("Connected to MongoDB");
  } catch (error) {
    logger.error({ err: error }, "API failed to connect to MongoDB");
    process.exit(1);
  }

  const app = express();

  app.use(cors());
  app.use(express.json());

  const authToken = config.apiServiceToken;
  const authMiddleware = createAuthMiddleware(authToken, {
    allowMissingToken: config.nodeEnv === "development",
  });

  if (!authToken && config.nodeEnv !== "development") {
    logger.warn("API service token missing; routes will reject requests.");
  }

  app.use("/api", authMiddleware);

  app.use("/api/moderation", moderationRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/roblox", robloxRoutes);
  app.use("/api/levels", levelsRoutes);

  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      service: "FlovereX Studios Bot API",
      uptime: process.uptime(),
      mongo: {
        readyState: getConnection().readyState,
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use((err, req, res, next) => {
    logger.error({ err }, "Unhandled API error");
    res.status(500).json({ error: "Internal server error" });
  });

  app.listen(PORT, () => {
    logger.info(`API listening on port ${PORT}`);
  });

  return app;
}

startServer();

module.exports = { startServer };
