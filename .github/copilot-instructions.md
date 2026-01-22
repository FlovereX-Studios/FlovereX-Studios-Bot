# FlovereX Studios Bot – AI Coding Agent Instructions

## Architecture Overview

This is a **monorepo Discord bot platform** with a multi-service architecture:

- **Bot** (`apps/bot/`) – Discord.js v14 slash command bot with moderation, community tools, and integrations
- **API** (`apps/api/`) – Express REST service for dashboards, moderation audit logs, and Roblox webhooks
- **Dashboard** (`apps/dashboard/`) – Next.js TypeScript control center (auth via Discord OAuth, moderation UI)
- **Worker** (`apps/worker/`) – Node.js scheduler for cron-based event automation and Roblox integration
- **Shared Packages** (`packages/`) – Centralized config, logging, MongoDB connection, data models, Roblox bridge

All services read from a single root `.env` file and connect to the same MongoDB instance via `@floverex/shared-mongo`.

## Critical Workflows

### Running Services

```bash
# From repo root - each service runs in isolation
npm run dev:bot          # Discord bot (watch mode)
npm run dev:api          # API with nodemon (port 3001 default)
npm run dev:dashboard    # Next.js dashboard (localhost:3000)
npm run start:worker     # Scheduler/automation service
```

### Command Deployment

```bash
npm run deploy:bot       # Registers slash commands to Discord (edit & run deploy-commands.js)
npm run verify:bot       # Validates command structure
```

### Key Environment Variables

All services require `.env` at repo root:

- `DISCORD_TOKEN`, `CLIENT_ID` – Bot authentication
- `DATABASE_URI` – Shared MongoDB connection
- `API_SERVICE_TOKEN` – Bearer token for API auth (required in production)
- `API_BASE_URL` – External API URL (dashboard uses this to call API)
- `DASHBOARD_SESSION_SECRET` – JWT secret for session cookies
- `ROBLOX_API_KEY`, `ROBLOX_UNIVERSE_ID`, `ROBLOX_GROUP_ID` – Roblox integration

## Project Patterns & Conventions

### 1. Command Structure (Discord.js)

Commands use **slash command builder** pattern. Example: `apps/bot/src/commands/moderation/ban.js`:

```javascript
module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Bans the member provided.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) => option.setName("target").setRequired(true)),

  async execute(interaction) {
    // Always check permissions inside execute, not just in builder
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ No permission",
        ephemeral: true,
      });
    }
    // Execute command logic
  },
};
```

**Key patterns:**

- Commands organized by category: `commands/moderation/`, `commands/tools/`, `commands/community/`
- Always check permissions in `execute()` even if set in builder
- Use `ephemeral: true` for admin feedback, public for user-facing responses
- Moderation commands use `createModerationCase()` utility to log actions

### 2. Event Handlers

Events loaded dynamically from `src/events/client/` and `src/events/mongo/`. Each file exports a single event handler.

- `interactionCreate.js` – Central routing for slash commands, buttons, modals, select menus
- `messageCreate.js` – Message-based listeners (automod, auto-responses)
- `guildMemberAdd.js` – Auto-role assignment, welcome messages
- Database events (connected, disconnected, err) in `src/events/mongo/`

### 3. MongoDB Schemas & Data Models

**Schemas** defined in `apps/bot/src/schemas/` (e.g., `guild.js`, `StrikeSchema.js`). Data models centralized in `packages/data-models/src/`:

```javascript
// Example: Strike schema
{
  guildId: String,
  userId: String,
  reason: String,
  issuedBy: String,
  caseId: String,
  timestamp: Date (default: now)
}
```

**Patterns:**

- Always add indexes for frequently queried fields (e.g., `guildId + userId + timestamp`)
- Use `lean()` in API queries for performance (read-only)
- Use `.sort({ createdAt: -1 }).limit()` for pagination in API routes

### 4. API Route & Middleware Pattern

Routes in `apps/api/src/routes/`. Example: `moderation.js`:

```javascript
router.get("/cases", async (req, res, next) => {
  try {
    const { guildId, targetUserId, limit = 25, status } = req.query;
    const query = {};
    if (guildId) query.guildId = guildId;
    // Query with lean() for read-only
    const cases = await ModerationCase.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();
    res.json({ data: cases });
  } catch (error) {
    next(error); // Pass to error middleware
  }
});
```

**Auth middleware** (`apps/api/src/middleware/auth.js`):

- All `/api/*` routes require Bearer token in `Authorization` header
- Development mode allows missing token if `NODE_ENV === "development"`
- Set `allowMissingToken: true` in dev to bypass auth

### 5. Dashboard-API Integration

Dashboard (`apps/dashboard/src/lib/api.ts`) auto-adds Bearer token to all requests:

```typescript
api.interceptors.request.use((request) => {
  const token = config.apiServiceToken || process.env.API_SERVICE_TOKEN;
  if (token) {
    const headers = (request.headers ?? {}) as AxiosRequestHeaders;
    headers.authorization = `Bearer ${token}`;
  }
  return request;
});
```

**Key pattern:** Dashboard always calls API **before** fetching data from MongoDB directly. API is the single source of truth for audit/business logic.

### 6. Worker Scheduler

Worker (`apps/worker/src/index.js`) uses `node-cron` + `cron-parser` for event automation:

```javascript
const schedule = await EventSchedule.findOne({ _id: scheduleId });
if (schedule.repeat?.cron) {
  const interval = cronParser.parseExpression(schedule.repeat.cron, {
    currentDate: new Date(),
    tz: schedule.repeat.timezone || "UTC",
  });
  const nextDate = interval.next().toDate();
  // Execute if next run is within 15 minutes
}
```

**Used for:** Roblox messaging, scheduled announcements, automation triggers.

### 7. Shared Config & Logging

All services import from `@floverex/shared-config` and `@floverex/shared-logger`:

```javascript
const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");

const config = loadConfig(); // Validates .env with Joi
const logger = createLogger("Service Name");
logger.info({ key: "value" }, "Message");
logger.error({ err }, "Error message");
```

Config uses **Joi validation** – missing required keys throw errors at boot, preventing silent failures.

## Integration Points & External Dependencies

- **Discord.js** – Slash commands, buttons, select menus, modals via `interactionCreate` event
- **MongoDB/Mongoose** – Persistent data (moderation cases, user profiles, guild settings)
- **Discord OAuth** – Dashboard login flow (handled via `@floverex/discord` in lib)
- **Roblox Messaging Service** – Worker sends events to Roblox game via API key (Roblox bridge in `packages/roblox-bridge/`)
- **Express/CORS** – API must allow dashboard cross-origin requests
- **Next.js TypeScript** – Dashboard uses `.env.local` OR reads from shared config

## Testing & Deployment

- Bot commands validated with `npm run verify:bot` before deploying
- API tests in `apps/api/tests/` use `supertest`
- Deployment requires all env vars set; services will exit(1) if critical keys missing
- Dashboard builds with `npm run build:dashboard` (static export recommended for production)

## Common Gotchas

1. **Bot won't respond**: Check `GatewayIntentBits` in `bot.js` – ensure `MessageContent` intent is enabled for message-based features
2. **Commands not appearing**: Run `npm run deploy:bot` after editing commands
3. **Dashboard can't reach API**: Verify `API_BASE_URL` is correct and API service is running on configured port
4. **MongoDB connection fails**: Check `DATABASE_URI` is valid and network allows connection
5. **Permission errors in moderation**: Always check user roles vs bot role hierarchy; bot can only manage roles below its own
