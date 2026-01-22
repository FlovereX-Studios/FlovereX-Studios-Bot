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
