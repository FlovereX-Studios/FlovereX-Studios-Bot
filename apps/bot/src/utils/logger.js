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
