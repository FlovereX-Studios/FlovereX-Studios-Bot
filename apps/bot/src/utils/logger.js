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

const fs = require("fs");
const path = require("path");
const logPath = path.join(__dirname, "../../command.log");

function logCommand(user, command, args = []) {
  const line = `[${new Date().toISOString()}] ${
    user.tag
  } ran /${command} ${args.join(" ")}\n`;
  fs.appendFileSync(logPath, line, "utf8");
}
module.exports = { logCommand };
