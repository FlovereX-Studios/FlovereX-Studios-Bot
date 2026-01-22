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
