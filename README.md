<!--
 floverexstudiosdiscordbot
 
 Copyright 2026 FlovereX Studios All Right Reserved
 
 You are strictly prohibited from:
 
 Copying or redistributing this code.
 Using this code in your own projects (private or commercial).
 Modifying this code and claiming it as your own.
 Permission to use this software is granted only to specific clients under a written contract.
 
 To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.
-->

## ⚠️ LICENSE & TRANSPARENCY NOTICE

This repository is PUBLIC for TRANSPARENCY and SECURITY AUDITING PURPOSES ONLY.

To ensure users that their data is safe and that no malicious code is present, the source code is visible. However, this code is NOT Open Source.

Copyright (c) 2026 FlovereX Studios. All Rights Reserved.

You are strictly prohibited from:

Copying or redistributing this code.
Using this code in your own projects (private or commercial).
Modifying this code and claiming it as your own.
Permission to use this software is granted only to specific clients under a written contract. To purchase a license or host this bot, contact FlovereX Studios.

## 💡 FlovereX Studios Bot Workspace

This repository is a multi-service workspace managed from the repo root with npm scripts. Services live under `apps/` and share utility packages under `packages/`.

### Available Apps

- `@floverex/bot` – Discord bot service (discord.js v14)
- `@floverex/api` – Express API for dashboards, moderation tooling, and integrations
- `@floverex/dashboard` – Next.js control center for moderation & live ops
- `@floverex/worker` – Schedule processor & automation bridge

### Environment Keys (root `.env`)

| Key                        | Description                                        |
| -------------------------- | -------------------------------------------------- |
| `DISCORD_TOKEN`            | Bot token for gateway/login                        |
| `CLIENT_ID`                | Discord application client ID                      |
| `DATABASE_URI`             | MongoDB connection string shared by services       |
| `API_PORT`                 | Port for the API service (default `3001`)          |
| `API_BASE_URL`             | External base URL for API (dashboard + bot use it) |
| `API_SERVICE_TOKEN`        | Bearer token required by API routes                |
| `DISCORD_REDIRECT_URI`     | OAuth callback URL for the dashboard               |
| `DISCORD_CLIENT_SECRET`    | Discord OAuth client secret                        |
| `DASHBOARD_SESSION_SECRET` | JWT signing secret for dashboard sessions          |
| `ROBLOX_API_KEY`           | Roblox Messaging Service API key                   |
| `ROBLOX_UNIVERSE_ID`       | Roblox universe ID targeted by automation          |
| `ROBLOX_GROUP_ID`          | Roblox group ID for roster lookups                 |

### Service Runners

```
npm run dev:bot            # Discord bot (watch mode)
npm run start:bot          # Bot production start
npm run dev:api            # API with nodemon
npm run start:api          # API production start
npm run dev:dashboard      # Next.js dashboard (localhost:3000)
npm run build:dashboard    # Production build of dashboard
npm run start:dashboard    # Start dashboard in production mode
npm run start:worker       # Launch schedule/automation worker
```

> ℹ️ Run these commands from the repository root. Each script proxies into the correct app using `npm --prefix …`.

All services expect the root `.env` file to be populated. The worker and API share the same Mongo connection via `@floverex/shared-mongo`.

### Running the Dashboard & API Together

The dashboard relies on the REST endpoints provided by `@floverex/api` for authentication, moderation data, and event streaming. Start the API before launching the dashboard.

1. Populate `.env` at the repo root with the keys in the table above. At minimum for local dev:
   - `DISCORD_TOKEN`, `CLIENT_ID`, `DATABASE_URI`
   - `API_SERVICE_TOKEN` (any random string; dashboard uses it when calling the API)
   - `API_BASE_URL` (optional — defaults to `http://localhost:${API_PORT}`)
   - `DASHBOARD_SESSION_SECRET`
2. From the repo root, start the API:
   ```bash
   npm run dev:api   # or npm run start:api
   ```
3. In a new terminal, start the dashboard:
   ```bash
   npm run dev:dashboard
   ```
   This runs Next.js at `http://localhost:3000`.
4. For production mode, build then start:
   ```bash
   npm run build:dashboard
   npm run start:dashboard
   ```

If the dashboard cannot reach the API you will see warnings in the console (check `apps/dashboard/src/lib/api.ts`). Ensure the API terminal shows "API listening on port …" and that `API_BASE_URL` points to it.

### Common Commands

```
# Install (from repo root)
npm install

# Bot service
npm run dev:bot
npm run start:bot
npm run deploy:bot

# API service
npm run dev:api
npm run start:api
```

Environment variables live in `.env` at the repo root and are shared across services via the `@floverex/shared-config` package. See the table above for required keys.

### Shared Packages

- `@floverex/shared-config` – Joi-backed environment validation and normalized config object.
- `@floverex/shared-logger` – Pino logger factory with pretty output in development.
- `@floverex/shared-mongo` – Singleton MongoDB connection helper used by bot/API services.

## 💡 FlovereX Studios Bot Command Management

- **Slash commands are registered via `npm run deploy:bot` only.**
- Never register slash commands in runtime code (`src/bot.js`, handlers, etc).
- Always restart the bot after deploying commands to Discord.
- Keep secrets in `.env` — never commit tokens!

### 🚀 Updating Slash Commands

1. Edit or add command files in `apps/bot/src/commands/`
2. Run:

   ```bash
   npm run deploy:bot
   ```

3. Restart the bot with:

   ```bash
   npm run dev:bot
   ```

   or

   ```bash
   npm run start:bot
   ```

_Contribute cleanly, deploy safely, and keep FlovereX Studios Bot scalable!_

---

## 🧑‍💻 Contributor Checklist

- Never add REST deploy logic to bot runtime or handlers
- Place new slash commands in `apps/bot/src/commands/` (organized by folder as needed)
- Use `.env` for secrets (`DISCORD_TOKEN`, etc)
- Run `npm run deploy:bot` after changing command files
- Restart bot after deploying commands
- Commit only code, **never** `.env` or `node_modules/`
- Test new/updated commands in Discord after deployment

---

## ❓ Frequently Asked Questions

**Q: Why do we use `npm run deploy:bot` instead of registering commands at startup?**
A: This prevents duplicate commands, accidental API spam, and keeps the bot startup fast and reliable. Registering only on command change is best practice for production bots.

**Q: What if I get duplicate commands?**
A: Clear all commands globally using the deploy script (it wipes then registers). Wait up to 1 hour for Discord to sync.

**Q: How do I add a new slash command?**
A: Add a new JS file to `apps/bot/src/commands/`, run `npm run deploy:bot`, restart the bot.

**Q: I changed command logic but not the command’s signature—do I need to redeploy?**
A: No! Only redeploy when the command’s name, description, or options (the slash command “shape”) changes. Logic-only updates just need a bot restart.

**Q: What about prefix (`?`) commands?**
A: Prefix commands are handled at runtime and don’t need to be registered with Discord.

---

## 🛡️ Security Tips

- Keep your `.env` file out of git
- Use a bot token with the minimum scopes needed
- Rotate tokens if you suspect compromise

```
Contribute cleanly, deploy safely, and keep FlovereX Studios Bot scalable!
```
