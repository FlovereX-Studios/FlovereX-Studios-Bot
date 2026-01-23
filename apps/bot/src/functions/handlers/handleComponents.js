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

module.exports = (client) => {
  client.handleComponents = async () => {
    // point this at your ./src/components folder
    const componentsRoot = path.join(__dirname, "../../components");

    // If components folder doesn't exist, skip gracefully
    if (!fs.existsSync(componentsRoot)) {
      console.warn(
        "⚠️  No components directory found; skipping component load",
      );
      return;
    }

    const componentFolders = fs.readdirSync(componentsRoot);

    for (const folder of componentFolders) {
      const folderPath = path.join(componentsRoot, folder);

      // skip files—only handle directories
      if (!fs.statSync(folderPath).isDirectory()) continue;

      const componentFiles = fs
        .readdirSync(folderPath)
        .filter((file) => file.endsWith(".js"));

      for (const file of componentFiles) {
        const filePath = path.join(folderPath, file);
        let component = require(filePath);

        // unwrap default export if you ever mix ESM/CJS:
        if (!component.data && component.default) {
          component = component.default;
        }

        // route by folder name
        switch (folder) {
          case "buttons":
            if (!component.data?.name) {
              console.warn(`⚠️  Skipping button ${file}: missing data.name`);
              break;
            }
            client.buttons.set(component.data.name, component);
            break;

          case "selectMenus":
            if (!component.data?.name) {
              console.warn(
                `⚠️  Skipping selectMenu ${file}: missing data.name`,
              );
              break;
            }
            client.selectMenus.set(component.data.name, component);
            break;

          case "modals":
            if (!component.data?.customId) {
              console.warn(`⚠️  Skipping modal ${file}: missing data.customId`);
              break;
            }
            client.modals.set(component.data.customId, component);
            break;

          default:
            console.warn(`⚠️  Unknown component folder: ${folder}`);
        }
      }
    }

    console.log("✅ All components loaded.");
  };
};
