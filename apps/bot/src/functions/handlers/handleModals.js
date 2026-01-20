const fs = require("fs");

module.exports = (client) => {
  const modalFiles = fs
    .readdirSync(`./src/components`)
    .filter((file) => file.endsWith(".js"));

  for (const file of modalFiles) {
    const modal = require(`./src/components/modals/${file}`);
    client.modals.set(modal.data.customId, modal);
  }
};
