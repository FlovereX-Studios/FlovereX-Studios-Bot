const pino = require("pino");

function createLogger(serviceName = "FlovereX Studios Bot", options = {}) {
  const level = process.env.LOG_LEVEL || "info";

  return pino({
    name: serviceName,
    level,
    transport:
      process.env.NODE_ENV === "development"
        ? {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "SYS:standard",
              singleLine: true,
            },
          }
        : undefined,
    ...options,
  });
}

module.exports = {
  createLogger,
};
