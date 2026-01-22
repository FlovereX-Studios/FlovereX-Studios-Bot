# FlovereX Studios Bot – AI Coding Agent Instructions

## Architecture Overview

This is a **monorepo Discord bot platform** with a multi-service architecture:

- **Bot** (`apps/bot/`) – Discord.js v14 slash command bot with moderation, community tools, and integrations
- **API** (`apps/api/`) – Express REST service for dashboards, moderation audit logs, and Roblox webhooks
- **Dashboard** (`apps/dashboard/`) – Next.js TypeScript control center (auth via Discord OAuth, moderation UI)
- **Worker** (`apps/worker/`) – Node.js scheduler for cron-based event automation and Roblox integration
- **Shared Packages** (`packages/`) – Centralized config, logging, MongoDB connection, data models, Roblox bridge

All services read from a single root `.env` file and connect to the same MongoDB instance via `@floverex/shared-mongo`. **Node.js ≥20.11.0 & npm ≥10.0.0 required** (see `package.json` engines field).

## Critical Workflows

### Running Services

```bash
# From repo root - each service runs in isolation
npm run dev:bot          # Discord bot (watch mode, nodemon)
npm run dev:api          # API with nodemon (port 3001 default)
npm run dev:dashboard    # Next.js dashboard (localhost:3000)
npm run start:worker     # Scheduler/automation service
```

### Command Deployment

```bash
npm run deploy:bot       # Registers slash commands to Discord (reads from deploy-commands.js)
npm run verify:bot       # Validates command structure against Discord builder rules
```

After editing bot commands, always run `npm run deploy:bot` to register changes in Discord.

### Key Environment Variables

All services require `.env` at repo root:

- `DISCORD_TOKEN`, `CLIENT_ID` – Bot authentication
- `DATABASE_URI` – Shared MongoDB connection string
- `API_SERVICE_TOKEN` – Bearer token for API auth (required in production, optional in dev)
- `API_BASE_URL` – External API URL for dashboard and bot callbacks
- `API_PORT` – API server port (default: 3001)
- `DASHBOARD_SESSION_SECRET` – JWT secret for dashboard session cookies
- `DISCORD_REDIRECT_URI`, `DISCORD_CLIENT_SECRET` – OAuth flow for dashboard
- `ROBLOX_API_KEY`, `ROBLOX_UNIVERSE_ID`, `ROBLOX_GROUP_ID` – Roblox integration

**Dev tip:** Missing config keys throw errors at boot via Joi validation in `@floverex/shared-config`.

## Project Patterns & Conventions

### 1. Command Structure (Discord.js)

Commands use **slash command builder** pattern. Example: `apps/bot/src/commands/moderation/ban.js`:

```javascript
module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Bans the member provided.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option.setName("target").setDescription("...").setRequired(true)
    ),

  async execute(interaction) {
    // Always re-check permissions in execute() even if set in builder
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "❌ No permission",
        ephemeral: true,
      });
    }
    
    // Use createModerationCase() to log moderation actions to API
    await createModerationCase(interaction, "ban", { 
      targetUserId: user.id, 
      reason 
    });
  },
};
```

**Key patterns:**

- Commands organized by category: `commands/moderation/`, `commands/tools/`, `commands/community/`
- Re-check all permissions in `execute()` (builder limits are UI hints only)
- Use `ephemeral: true` for admin feedback, omit for public user-facing responses
- Moderation commands **always** call `createModerationCase()` via `apps/bot/src/utils/moderationCases.js`
- Commands are registered dynamically via `deploy-commands.js` (recursively scans category folders)

### 2. Event Handlers

Events loaded dynamically from `src/events/client/` and `src/events/mongo/`. Each file exports a single event handler.

- `interactionCreate.js` – **Central dispatcher** for slash commands, buttons, modals, select menus (all button/menu IDs routed here)
- `messageCreate.js` – Message-based listeners (automod, auto-responses, non-slash features)
- `guildMemberAdd.js` – Auto-role assignment, welcome messages
- `ready.js` – Bot startup initialization
- Database events in `src/events/mongo/` (connected, disconnected, err)

**Pattern:** The `interactionCreate` event is the hub—all modal/button/select interactions route through it based on customId matching.

### 3. MongoDB Schemas & Data Models

**Schemas** defined in `apps/bot/src/schemas/` (e.g., `guild.js`, `StrikeSchema.js`). Shared **data models** centralized in `packages/data-models/src/`:

- `moderationCase.js` – Moderation action history (guildId, userId, action, reason, timestamps)
- `levelProfile.js` – User XP/leveling state
- `eventSchedule.js` – Cron-based automation triggers
- `staffRole.js` – Bot-managed role permissions

**Patterns:**

- Add indexes for high-frequency queries (e.g., `guildId + userId + timestamp`)
- Use `.lean()` in read-only API queries for performance
- Use `.sort({ createdAt: -1 }).limit(N)` for pagination in routes
- Always validate objectId before querying; use `.findById()` when guildId/userId are the lookup

### 4. API Route & Middleware Pattern

Routes in `apps/api/src/routes/`. Pattern:

```javascript
router.get("/cases", async (req, res, next) => {
  try {
    const { guildId, targetUserId, limit = 25, status } = req.query;
    const query = {};
    if (guildId) query.guildId = guildId;
    
    const cases = await ModerationCase.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();  // Read-only, faster
    
    res.json({ data: cases });
  } catch (error) {
    next(error);  // Passes to error middleware for consistent responses
  }
});
```

**Auth middleware** (`apps/api/src/middleware/auth.js`):

- All `/api/*` routes require `Authorization: Bearer <token>` header
- Token validation uses timing-attack-safe comparison
- Dev mode (`NODE_ENV === "development"`) can set `allowMissingToken: true` to skip auth

**Key pattern:** Bot syncs moderation cases to API via `createModerationCase()` helper in `moderationCases.js` (sends POST to `/api/moderation/cases` with bearer token).

### 5. Dashboard-API Integration

Dashboard (`apps/dashboard/src/lib/api.ts`) wraps all API calls with axios interceptor:

```typescript
api.interceptors.request.use((request) => {
  const token = process.env.API_SERVICE_TOKEN;
  if (token) {
    const headers = (request.headers ?? {}) as AxiosRequestHeaders;
    headers.authorization = `Bearer ${token}`;
  }
  return request;
});
```

**Critical pattern:** Dashboard ALWAYS calls API before reading MongoDB directly. **API is the single source of truth** for audit, business logic, and permissions.

- Dashboard auth uses Discord OAuth via `@floverex/discord` lib
- Session cookies signed with `DASHBOARD_SESSION_SECRET`
- Dashboard uses `.env.local` OR inherits `.env` from root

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

**Used for:** Roblox messaging, scheduled announcements, repeating event triggers.

### 7. Shared Config & Logging

All services import from centralized packages:

```javascript
const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");

const config = loadConfig();  // Validates .env with Joi; errors at boot if missing keys
const logger = createLogger("Service Name");
logger.info({ context }, "message");
logger.error({ err }, "error message");
```

**Pattern:** Config validation is strict—missing required env vars exit(1) at startup, preventing silent failures in production.

## Integration Points & External Dependencies

- **Discord.js v14** – Slash commands, buttons, select menus, modals via `interactionCreate` event
- **MongoDB/Mongoose** – Persistent data (moderation cases, user profiles, guild settings, schedules)
- **Discord OAuth** – Dashboard login (handled via `@floverex/discord` in lib)
- **Roblox Messaging Service** – Worker sends events to Roblox game via API key (`packages/roblox-bridge/`)
- **Express** – API server with CORS enabled for dashboard cross-origin requests
- **Next.js TypeScript** – Dashboard frontend (static export recommended for production)
- **Axios** – HTTP client for inter-service communication (bot → API, dashboard → API)

## Testing & Deployment

- **Bot commands**: Validate with `npm run verify:bot` before `deploy:bot`
- **API tests**: Located in `apps/api/tests/` using `supertest` framework
- **Dashboard**: Build with `npm run build:dashboard`, then `npm run start:dashboard` in prod
- **Config validation**: All services exit(1) if required env vars are missing (Joi validation)
- **MongoDB**: Services fail to boot if connection fails (5 second timeout)

## Common Gotchas

1. **Bot won't respond to commands or interactions:**
   - Check `GatewayIntentBits` in `bot.js` – ensure `MessageContent`, `GuildMessages`, `DirectMessages` intents are enabled
   - Run `npm run deploy:bot` after editing commands
   - Verify `DISCORD_TOKEN` is valid and bot is in the test guild

2. **Commands not appearing in Discord:**
   - Run `npm run deploy:bot` (does NOT run automatically on code changes)
   - Check the deploy script output in console for registration errors

3. **Dashboard can't reach API / 401 errors:**
   - Verify `API_BASE_URL` env var is correct and accessible from dashboard
   - Ensure API service is running (`npm run dev:api` or `npm run start:api`)
   - Confirm `API_SERVICE_TOKEN` is set and matches on both sides

4. **MongoDB connection fails:**
   - Verify `DATABASE_URI` is a valid MongoDB connection string
   - Check network allows database access (firewall, VPN, Atlas IP whitelist)
   - Services exit(1) if connection fails after 5-second timeout

5. **Permission errors in moderation commands:**
   - Bot can only manage members below its own role in hierarchy
   - Always check `interaction.member.permissions.has()` AND bot's role position
   - Use `guild.members.me.roles.highest.position` to check bot's limit

6. **Moderation cases not syncing to API:**
   - Check `API_BASE_URL` is set and API is running
   - Verify `API_SERVICE_TOKEN` is valid (or development mode allows missing token)
   - Look for 5-second timeout on POST to `/api/moderation/cases` in bot logs
