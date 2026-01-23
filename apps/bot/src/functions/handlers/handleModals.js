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
  const componentsPath = path.join(__dirname, "../../components");
  const modalFiles = fs
    .readdirSync(componentsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of modalFiles) {
    const modal = require(path.join(componentsPath, "modals", file));
    client.modals.set(modal.data.customId, modal);
  }
};
