# FlovereX Studios Bot

A comprehensive Discord moderation and community management platform with automated enforcement, audit logging, and live dashboard.

## ⚠️ License & Transparency Notice

**This repository is PUBLIC for transparency and security auditing purposes only.**

The source code is visible to ensure users that their data is safe and no malicious code is present. However, **this code is NOT open source.**

**Copyright © 2026 FlovereX Studios. All Rights Reserved.**

You are strictly prohibited from:

- Copying or redistributing this code
- Using this code in your own projects (private or commercial)
- Modifying this code and claiming it as your own

Permission to use this software is granted only to specific clients under written contract. To purchase a license, contact: **hello@floverex.dev**

---

## Features

- **Automated Moderation** - Spam detection, link filtering, mention flood protection
- **Strike System** - Progressive enforcement with automatic escalation
- **Audit Logging** - Complete moderation history with API sync
- **Dashboard** - Next.js control center for moderation, analytics, and configuration
- **Roblox Integration** - Sync Discord roles with Roblox groups via worker service
- **Custom Commands** - Slash command framework with permission controls
- **Level System** - XP-based ranking and rewards

## Architecture

**Monorepo** with multiple services and shared packages:

```
apps/
  ├── bot/          # Discord.js v14 bot service
  ├── api/          # Express REST API
  ├── dashboard/    # Next.js dashboard
  └── worker/       # Automation/scheduling service

packages/
  ├── shared-config/    # Environment validation
  ├── shared-logger/    # Logging utilities
  ├── shared-mongo/     # MongoDB connection
  ├── data-models/      # Mongoose schemas
  └── roblox-bridge/    # Roblox integration
```

## Quick Start

### Prerequisites

- Node.js ≥ 20.11.0
- npm ≥ 10.0.0
- MongoDB instance
- Discord bot application

### Installation

```bash
# Clone and install
git clone https://github.com/FlovereX/FlovereX-Studios-Bot.git
cd FlovereX-Studios-Bot
npm install

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# Deploy slash commands
npm run deploy:bot

# Start services
npm run dev:bot        # Discord bot
npm run dev:api        # API server
npm run dev:dashboard  # Dashboard
```

### Required Environment Variables

Create `.env` in the repository root:

```env
# Discord
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_client_id

# Database
DATABASE_URI=mongodb://localhost:27017/floverex

# API & Dashboard
API_SERVICE_TOKEN=generate_random_token
DASHBOARD_SESSION_SECRET=generate_random_secret
DISCORD_CLIENT_SECRET=your_oauth_secret
```

See [docs/SETUP.md](docs/SETUP.md) for complete environment variable reference.

## Development Commands

All commands run from repository root:

```bash
# Bot
npm run dev:bot          # Development mode with watch
npm run deploy:bot       # Register slash commands with Discord

# API
npm run dev:api          # Development mode with nodemon
npm run start:api        # Production mode

# Dashboard
npm run dev:dashboard    # Development mode with hot reload
npm run build:dashboard  # Production build

# Worker
npm run start:worker     # Automation/scheduling service
```

## Documentation

- **[Setup Guide](docs/SETUP.md)** - Complete installation and configuration
- **[Development Guide](docs/DEVELOPMENT.md)** - Development workflows and best practices
- **[Environment Template](.env.example)** - Copy to `.env` and configure

### Feature Documentation

- [Escalation System](docs/ESCALATION_README.md) - Automated strike enforcement
- [Levels System](docs/LEVELS_README.md) - XP and ranking features
- [Verification Flow](docs/VERIFICATION_README.md) - User verification system
- [Levels System](docs/LEVELS_README.md) - XP and ranking features
- [Verification Flow](docs/VERIFICATION_README.md) - User verification system

## Security & Auditing

This repository is public to enable:

- ✅ **Security audits** - Review code for vulnerabilities
- ✅ **Transparency** - Understand bot functionality
- ✅ **Accountability** - Verify safe data handling

**Security issues** should be reported to: **security@floverex.dev**

Do not publicly disclose vulnerabilities in issues or discussions.

## Community Contributions

While the core bot code is proprietary, we welcome community contributions through our **plugin system**.

👉 **[FlovereX Community Plugins](https://github.com/FlovereX/floverex-bot-community-plugins)**

Create a plugin, submit it for review, and if approved, it gets integrated into the bot for all users. This way:

- ✅ Community can contribute safely
- ✅ Code quality is maintained through manual review
- ✅ Main bot remains protected
- ✅ Contributors get credited

## Key Workflows

### Adding a Slash Command

1. Create command file in `apps/bot/src/commands/{category}/`
2. Run `npm run deploy:bot`
3. Restart bot with `npm run dev:bot`

### Adding an API Endpoint

1. Create route file in `apps/api/src/routes/`
2. Register in `apps/api/src/index.js`
3. Restart API with `npm run dev:api`

### Updating the Dashboard

1. Edit components in `apps/dashboard/`
2. Build with `npm run build:dashboard`
3. Test locally with `npm run dev:dashboard`

## Project Structure

```
.
├── apps/
│   ├── bot/              # Discord bot
│   │   ├── src/
│   │   │   ├── commands/ # Slash commands
│   │   │   ├── events/   # Event handlers
│   │   │   └── utils/    # Helper functions
│   ├── api/              # REST API
│   │   └── src/routes/   # API endpoints
│   ├── dashboard/        # Next.js dashboard
│   │   └── app/          # App router pages
│   └── worker/           # Scheduler service
├── packages/             # Shared utilities
├── docs/                 # Documentation
└── .env                  # Environment config
```

## Security

This platform implements:

- Timing-safe token comparison
- Permission hierarchy validation
- Race condition prevention
- Input validation and sanitization
- Audit logging for all actions

See [SECURITY_FIXES.md](SECURITY_FIXES.md) for security implementation details.

## Support

For licensing, custom development, or support:

- Email: **hello@floverex.dev**
- GitHub: **@FlovereX**

---

**Built with ❤️ by FlovereX Studios**
