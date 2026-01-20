// Copyright 2025 _kazuzu
//
// Licensed under the Apache License, Version 2.0 (the "License");
// You may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// events/client/interactionCreate.js

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const ReleaseNotes = require("../../schemas/releasenotes");

// Add other dev IDs here
const allowedUsers = ["579682915231727616", "710346052380786773"];

/** Parse input into array of lines (supports | or real newlines) */
function parseLines(raw) {
  if (!raw) return [];
  const parts = raw.includes("|") ? raw.split("|") : raw.split(/\r?\n/);
  return parts.map((s) => s.trim()).filter(Boolean);
}

/** Build the pretty embed for one release record */
function buildReleaseEmbed(doc) {
  const lines = (doc.Updates || "").split("\n").filter(Boolean);
  const bulletBlock = lines.length
    ? "```md\n" + lines.map((l) => `• ${l}`).join("\n") + "\n```"
    : "—";

  const versionStr =
    typeof doc.Version === "number" ? doc.Version.toFixed(1) : `${doc.Version}`;

  const when = doc.Date
    ? `<t:${Math.floor(new Date(doc.Date).getTime() / 1000)}:R>`
    : "—";

  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setTitle("🌐 Release Notes")
    .setDescription(`\`${versionStr}\``)
    .addFields(
      { name: "Update Information:", value: bulletBlock },
      {
        name: "Updating Developer",
        value: doc.Developer || "Unknown",
        inline: true,
      },
      { name: "Update Date", value: when, inline: true }
    );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("release-notes")
    .setDescription("Release Notes")
    .addSubcommand((cmd) =>
      cmd
        .setName("publish")
        .setDescription("Add new release notes (developers only)")
        .addStringOption((opt) =>
          opt
            .setName("updated-notes")
            .setDescription(
              "Use | to separate items (e.g. Fix A | Add B | Improve C)"
            )
            .setRequired(true)
        )
    )
    .addSubcommand((cmd) =>
      cmd.setName("view").setDescription("View the most recent release notes")
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    const reply = (content, embeds) =>
      interaction.reply({ content, embeds, ephemeral: true });

    if (sub === "publish") {
      if (!allowedUsers.includes(interaction.user.id)) {
        return reply("⚠️ Only developers can publish release notes.");
      }

      const raw = interaction.options.getString("updated-notes", true);
      const lines = parseLines(raw);
      if (!lines.length) {
        return reply("❌ No valid lines found. Use `|` to separate items.");
      }

      // Prepare data to save
      const updatesJoined = lines.join("\n");

      // Get next version from the latest doc (no deletions)
      const latest = await ReleaseNotes.findOne().sort({ Version: -1 }).lean();
      const nextVersion = latest
        ? Math.round((Number(latest.Version || 1.0) + 0.1) * 10) / 10
        : 1.0;

      await ReleaseNotes.create({
        Updates: updatesJoined,
        Date: new Date(), // Date object; schema handles it
        Developer: interaction.user.username,
        Version: nextVersion,
      });

      return reply("🌎 Release notes published successfully.");
    }

    if (sub === "view") {
      // Most recent by Date
      const latest = await ReleaseNotes.findOne().sort({ Date: -1 }).lean();
      if (!latest) return reply("⚠️ There are no release notes to view.");

      const embed = buildReleaseEmbed(latest);
      return reply(null, [embed]);
    }
  },
};
