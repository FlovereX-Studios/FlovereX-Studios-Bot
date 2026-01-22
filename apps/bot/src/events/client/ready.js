const { ActivityType } = require("discord.js");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    console.log(
      `Ready!! ${client.user.tag} is logged in and ready for action!`,
    );

    // your presence
    client.user.setPresence({
      activities: [{ name: "Playing Valorant", type: ActivityType.Playing }],
      status: "dnd",
    });
  },
};
