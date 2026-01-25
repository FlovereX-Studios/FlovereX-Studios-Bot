# Setup Guide

Complete environment setup and installation instructions for the FlovereX Studios Bot platform.

## Prerequisites

- **Node.js** ≥ 20.11.0
- **npm** ≥ 10.0.0
- **MongoDB** instance (local or Atlas)
- **Discord Bot Application** with token

## Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/FlovereX/FlovereX-Studios-Bot.git
   cd FlovereX-Studios-Bot
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables:**

   Create a [`.env`](../.env.example) file in the repository root with the following keys:

## Environment Variables

### Required Variables

| Key             | Description                             | Example                              |
| --------------- | --------------------------------------- | ------------------------------------ |
| `DISCORD_TOKEN` | Bot token from Discord Developer Portal | `MTIzNDU2Nzg5...`                    |
| `CLIENT_ID`     | Discord application client ID           | `1234567890123456789`                |
| `DATABASE_URI`  | MongoDB connection string               | `mongodb://localhost:27017/floverex` |

### API & Dashboard

| Key                        | Description                         | Default                               |
| -------------------------- | ----------------------------------- | ------------------------------------- |
| `API_PORT`                 | Port for API service                | `3001`                                |
| `API_BASE_URL`             | External API URL                    | `http://localhost:3001`               |
| `API_SERVICE_TOKEN`        | Bearer token for API authentication | Generate random string                |
| `DASHBOARD_SESSION_SECRET` | JWT signing secret for sessions     | Generate random string                |
| `DISCORD_REDIRECT_URI`     | OAuth callback URL                  | `http://localhost:3000/auth/callback` |
| `DISCORD_CLIENT_SECRET`    | Discord OAuth client secret         | From Discord Developer Portal         |

### Roblox Integration (Optional)

| Key                  | Description                        |
| -------------------- | ---------------------------------- |
| `ROBLOX_API_KEY`     | Roblox Messaging Service API key   |
| `ROBLOX_UNIVERSE_ID` | Target Roblox universe ID          |
| `ROBLOX_GROUP_ID`    | Roblox group ID for roster lookups |

### Example `.env` File

See [`.env.example`](../.env.example) for a template.

```env
# Discord Bot
DISCORD_TOKEN=your_discord_bot_token_here
CLIENT_ID=your_client_id_here

# Database
DATABASE_URI=mongodb://localhost:27017/floverex

# API & Dashboard
API_PORT=3001
API_BASE_URL=http://localhost:3001
API_SERVICE_TOKEN=your_random_secure_token_here
DASHBOARD_SESSION_SECRET=your_random_jwt_secret_here
DISCORD_REDIRECT_URI=http://localhost:3000/auth/callback
DISCORD_CLIENT_SECRET=your_discord_oauth_secret_here

# Roblox (Optional)
ROBLOX_API_KEY=
ROBLOX_UNIVERSE_ID=
ROBLOX_GROUP_ID=
```

## First-Time Setup

### 1. Register Slash Commands

Before running the bot, register slash commands with Discord:

```bash
npm run deploy:bot
```

This command reads all command files from `apps/bot/src/commands/` and registers them with Discord's API.

### 2. Start MongoDB

Ensure your MongoDB instance is running and accessible at the `DATABASE_URI` you configured.

**Local MongoDB:**

```bash
mongod
```

**MongoDB Atlas:**

- Ensure your IP address is whitelisted
- Connection string includes credentials

### 3. Verify Configuration

The bot validates all required environment variables on startup. If any are missing, you'll see a clear error message indicating which keys need to be added.

## Discord Bot Setup

### 1. Create Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application"
3. Name your application (e.g., "FlovereX Studios Bot")
4. Navigate to "Bot" section
5. Click "Add Bot"
6. Copy the bot token → use as `DISCORD_TOKEN`

### 2. Configure Bot Permissions

**Required Intents (Bot → Privileged Gateway Intents):**

- ✅ Server Members Intent
- ✅ Message Content Intent

**Recommended Bot Permissions:**

- Manage Roles
- Kick Members
- Ban Members
- Manage Messages
- Send Messages
- Embed Links
- Read Message History
- Add Reactions
- Use Slash Commands

### 3. OAuth Configuration

1. Navigate to "OAuth2" → "General"
2. Add redirect URI: `http://localhost:3000/auth/callback` (or your production URL)
3. Copy Client Secret → use as `DISCORD_CLIENT_SECRET`

### 4. Invite Bot to Server

Generate invite URL with required permissions:

```
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

Replace `YOUR_CLIENT_ID` with your application's client ID.

## MongoDB Configuration

### Option 1: MongoDB Atlas (Recommended for Production)

1. Create free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create database user with read/write permissions
3. Whitelist your IP address (or `0.0.0.0/0` for development)
4. Get connection string from "Connect" → "Connect your application"
5. Use as `DATABASE_URI` in `.env`

### Option 2: Local MongoDB

1. Install MongoDB Community Edition
2. Start MongoDB service
3. Use connection string: `mongodb://localhost:27017/floverex`

## Troubleshooting

### Bot won't start

**Check:**

- All required environment variables are set
- MongoDB is accessible at `DATABASE_URI`
- `DISCORD_TOKEN` is valid and not expired

### Slash commands not appearing

**Solutions:**

1. Run `npm run deploy:bot` to register commands
2. Wait up to 1 hour for Discord to sync globally
3. Kick and re-invite bot if commands still missing

### Dashboard can't authenticate

**Check:**

- `DISCORD_CLIENT_SECRET` matches Developer Portal
- `DISCORD_REDIRECT_URI` matches OAuth configuration
- API service is running on `API_PORT`

### API connection errors

**Check:**

- API service is running (`npm run dev:api`)
- `API_BASE_URL` is accessible from dashboard
- `API_SERVICE_TOKEN` matches between services

## Next Steps

Once setup is complete:

- See [DEVELOPMENT.md](./DEVELOPMENT.md) for development workflows
- See [CONTRIBUTING.md](../CONTRIBUTING.md) for contribution guidelines
- See [ESCALATION_README.md](./ESCALATION_README.md) for moderation escalation features
- See [LEVELS_README.md](./LEVELS_README.md) for XP and ranking system
- See [VERIFICATION_README.md](./VERIFICATION_README.md) for user verification
- See feature-specific docs in `docs/` folder for detailed guides
