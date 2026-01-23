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

const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env"),
});
const {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
} = require("discord.js");
const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");
const { connectToDatabase } = require("@floverex/shared-mongo");
const fs = require("fs");

const config = loadConfig();
const logger = createLogger("FlovereX Studios Bot");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction],
});

// Attach collections
client.commands = new Collection();
client.buttons = new Collection();
client.selectMenus = new Collection();
client.modals = new Collection();
client.commandArray = [];
client.logger = logger;
client.config = config;

module.exports = client;

// ✅ Async boot logic
(async () => {
  // 1. Check .env for required vars
  if (!config.discordToken) {
    logger.error("Bot token missing in environment.");
    process.exit(1);
  }
  if (!config.databaseUri) {
    logger.error("MongoDB URI missing in environment.");
    process.exit(1);
  }

  // 2. Load handlers (dynamically from /src/functions)
  const functionFolders = fs.readdirSync(path.join(__dirname, "functions"));

  for (const folder of functionFolders) {
    const functionFiles = fs
      .readdirSync(path.join(__dirname, "functions", folder))
      .filter((file) => file.endsWith(".js"));

    for (const file of functionFiles) {
      require(`./functions/${folder}/${file}`)(client);
    }
  }

  // 3. Connect to MongoDB
  try {
    await connectToDatabase(config.databaseUri);
    logger.info("Connected to MongoDB");
  } catch (err) {
    logger.error({ err }, "MongoDB connection failed");
    process.exit(1);
  }

  // 4. Load event listeners (e.g. interactionCreate, guildMemberAdd, etc.)
  await client.handleEvents();

  // 5. Login and ready logic
  client.once("ready", async () => {
    logger.info({ user: client.user.tag }, "Bot logged in");

    // Load slash commands, components, etc.
    await client.handleCommands();
    await client.handleComponents();

    // Start verification role assigner (polls every 15s for newly verified users)
    const {
      startVerificationRoleAssigner,
    } = require("./utils/verificationRoleAssigner");
    startVerificationRoleAssigner(client);

    logger.info("Bot is ready");
  });

  // 6. Log in to Discord
  await client.login(config.discordToken);

  // 7. Add global error handlers to prevent uncaught exceptions
  process.on("unhandledRejection", (error) => {
    logger.error({ err: error }, "Unhandled promise rejection");
  });

  process.on("uncaughtException", (error) => {
    logger.error({ err: error }, "Uncaught exception");
    process.exit(1);
  });
})();
