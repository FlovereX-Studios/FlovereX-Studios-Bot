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

const DEFAULT_WELCOME_TEMPLATE =
  "Welcome to {server}, {member}! We're excited to have you with us.";

function formatWelcomeMessage(
  template = DEFAULT_WELCOME_TEMPLATE,
  member,
  guild,
) {
  if (!member || !guild) return template;

  const replacements = {
    "{member}": `<@${member.id}>`,
    "{server}": guild.name,
    "{membercount}": guild.memberCount.toLocaleString(),
  };

  return Object.entries(replacements).reduce(
    (message, [token, value]) => message.split(token).join(value),
    template || DEFAULT_WELCOME_TEMPLATE,
  );
}

module.exports = {
  DEFAULT_WELCOME_TEMPLATE,
  formatWelcomeMessage,
};
