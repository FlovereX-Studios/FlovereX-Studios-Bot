// validate-commands.js
const fs = require("fs");
const path = require("path");

const commandsPath = path.join(__dirname, "src", "commands");

function validateCommands(dir = commandsPath, commandList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      validateCommands(fullPath, commandList);
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      const command = require(fullPath);
      if (command.data && command.data.name) {
        commandList.push({ name: command.data.name, path: fullPath });
      } else {
        console.warn(`⚠️  Skipped: ${fullPath} (missing command.data.name)`);
      }
    }
  }

  return commandList;
}

const allCommands = validateCommands();

console.log(`\n✅ ${allCommands.length} Slash Commands Found:\n`);
allCommands.forEach((cmd, i) => {
  console.log(`${i + 1}. /${cmd.name} → ${cmd.path}`);
});
console.log("\nDone.\n");
