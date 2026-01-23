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

const path = require("path");
const fs = require("fs");
const https = require("https");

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
const automodRoutes = require("./routes/automod");
const robloxAuthRoutes = require("./routes/robloxAuth");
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

  // Configure CORS with restrictions for production
  const corsOptions = {
    origin: (origin, callback) => {
      // In development, allow all origins. In production, restrict to configured origin
      if (
        config.nodeEnv === "development" ||
        !origin ||
        (config.apiBaseUrl &&
          new URL(origin).origin === new URL(config.apiBaseUrl).origin)
      ) {
        callback(null, true);
      } else {
        logger.warn({ origin }, "CORS request from unauthorized origin");
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };

  app.use(cors(corsOptions));
  app.use(express.json({ limit: "1mb" })); // Prevent large payload DoS

  const authToken = config.apiServiceToken;
  const authMiddleware = createAuthMiddleware(authToken, {
    allowMissingToken: config.nodeEnv === "development",
  });

  if (!authToken && config.nodeEnv !== "development") {
    logger.warn("API service token missing; routes will reject requests.");
  }

  // Add security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
    next();
  });

  // Bypass auth for Roblox OAuth callback (must be publicly reachable)
  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/roblox")) {
      return next();
    }
    return authMiddleware(req, res, next);
  });

  app.use("/api/moderation", moderationRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/roblox", robloxRoutes);
  app.use("/api/levels", levelsRoutes);
  app.use("/api/automod", automodRoutes);
  app.use("/api/auth/roblox", robloxAuthRoutes); // No auth middleware needed for OAuth callback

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

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    logger.error(
      { err, path: req.path, method: req.method },
      "Unhandled API error",
    );
    // Don't leak error details to client in production
    const message =
      config.nodeEnv === "production"
        ? "Internal server error"
        : err.message || "Internal server error";
    res.status(err.status || 500).json({ error: message });
  });

  // Start HTTPS server in production, HTTP in development
  if (config.nodeEnv === "production") {
    const certDir =
      process.env.SSL_CERT_PATH || "/etc/letsencrypt/live/api.yourdomain.com";
    const keyPath = path.join(certDir, "privkey.pem");
    const certPath = path.join(certDir, "fullchain.pem");

    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      const httpsOptions = {
        key: fs.readFileSync(keyPath),
        cert: fs.readFileSync(certPath),
      };
      https.createServer(httpsOptions, app).listen(PORT, () => {
        logger.info(`🔒 API listening on HTTPS port ${PORT}`);
      });
    } else {
      logger.warn(
        `SSL certificates not found at ${certDir}. Falling back to HTTP.`,
        "This is not secure for production!",
      );
      app.listen(PORT, () => {
        logger.info(`⚠️  API listening on HTTP port ${PORT} (insecure)`);
      });
    }
  } else {
    app.listen(PORT, () => {
      logger.info(`API listening on port ${PORT}`);
    });
  }

  return app;
}

startServer();

module.exports = { startServer };
