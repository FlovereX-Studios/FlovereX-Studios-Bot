# FlovereX Studios Bot – AI Agent Instructions

## Quick File Lookup

| Task         | Primary Files                                | Related Files                               |
| ------------ | -------------------------------------------- | ------------------------------------------- |
| Bot commands | `apps/bot/src/commands/{category}/{name}.js` | `apps/bot/deploy-commands.js`               |
| Moderation   | `apps/bot/src/utils/moderationCases.js`      | `apps/api/src/routes/moderation.js`         |
| AutoMod      | `apps/bot/src/utils/automodHandler.js`       | `packages/data-models/src/automodConfig.js` |
| Events       | `apps/bot/src/events/client/{event}.js`      | `apps/bot/src/bot.js`                       |
| API routes   | `apps/api/src/routes/{feature}.js`           | `apps/api/src/middleware/auth.js`           |
| Models       | `packages/data-models/src/{model}.js`        | `packages/shared-mongo/src/index.js`        |
| Levels/XP    | `apps/bot/src/utils/levels.js`               | `packages/data-models/src/levelProfile.js`  |

## Architecture

**Monorepo** with 4 services + shared packages. All services share root `.env` and MongoDB via `@floverex/shared-mongo`.

```
apps/bot/        → Discord.js v14 (slash commands, events, moderation)
apps/api/        → Express REST (auth, audit logs, Roblox webhooks)
apps/dashboard/  → Next.js TypeScript (Discord OAuth, admin UI)
apps/worker/     → Node-cron scheduler (Roblox sync, automation)
packages/        → @floverex/* (config, logger, mongo, data-models)
```

**Data flow:** Bot → API → MongoDB. All moderation actions sync via `createModerationCase()` helper.  
**Critical:** Changes to `packages/data-models/` affect ALL services. Node.js ≥20.11.0 required.

## Essential Workflows

### Decision Tree: Where to Start

**Adding/modifying commands:**

1. Read existing command in `apps/bot/src/commands/{category}/{name}.js`
2. Edit using SlashCommandBuilder pattern (see [ban.js](apps/bot/src/commands/moderation/ban.js))
3. Run `npm run verify:bot` to validate
4. Run `npm run deploy:bot` to register with Discord
5. Test in Discord

**Bug/error reported:**

1. Use `get_errors` tool first
2. `grep_search` for error message
3. Read file with full context
4. Fix and verify

**API endpoint:**

1. Read `apps/api/src/index.js` for route registration pattern
2. Create/edit `apps/api/src/routes/{feature}.js`
3. Import models from `packages/data-models/src/`
4. Add auth middleware if needed (`Authorization: Bearer`)

**Moderation features:**

- Start: `apps/bot/src/utils/moderationCases.js` (all actions funnel through here)
- Command: `apps/bot/src/commands/moderation/{action}.js`
- API sync: `apps/api/src/routes/moderation.js`
- Model: `packages/data-models/src/moderationCase.js`

**AutoMod/spam:**

- Detection: `apps/bot/src/utils/automodHandler.js`
- Escalation: `apps/bot/src/utils/escalation.js`
- Config: `packages/data-models/src/automodConfig.js`
- Entry: `apps/bot/src/events/client/messageCreate.js`

### Running Services

```bash
npm run dev:bot         # Bot with nodemon watch
npm run dev:api         # API (port 3001)
npm run dev:dashboard   # Dashboard (localhost:3000)
npm run start:worker    # Cron scheduler

npm run deploy:bot      # Register commands to Discord
npm run verify:bot      # Validate command structure
```

**After editing commands:** Always run `npm run deploy:bot` to register with Discord.

### Environment Variables (`.env` at root)

Required:

- `DISCORD_TOKEN`, `CLIENT_ID` – Bot auth
- `DATABASE_URI` – MongoDB connection
- `API_SERVICE_TOKEN` – Bearer token (optional in dev)
- `API_BASE_URL`, `API_PORT` – API service config
- `DASHBOARD_SESSION_SECRET` – JWT secret
- `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI` – OAuth
- `ROBLOX_API_KEY`, `ROBLOX_UNIVERSE_ID`, `ROBLOX_GROUP_ID` – Integration

**Validation:** Joi validation in `@floverex/shared-config` exits(1) at boot if keys missing.

## Research Before Coding

Before ANY code change, gather context:

1. **Search semantically** for feature/function: `semantic_search("feature name")`
2. **Check existing patterns** – Read 2-3 similar files in same category
3. **Verify dependencies** – Find all imports: `grep_search("from './modelName'")`
4. **Read related docs** in `docs/` folder

**Never guess.** Use `file_search`, `grep_search`, or `semantic_search` to find exact files first.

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
      option.setName("target").setDescription("...").setRequired(true),
    ),

  async execute(interaction) {
    // Always re-check permissions in execute() even if set in builder
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ No permission",
        ephemeral: true,
      });
    }

    // Use createModerationCase() to log moderation actions to API
    await createModerationCase(interaction, "ban", {
      targetUserId: user.id,
      reason,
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

**Security checklist for commands:**

- ✅ Always validate `interaction.member`, `interaction.guild`, `interaction.user` exist
- ✅ Re-check permissions in execute() even if set in builder
- ✅ Validate bot's role hierarchy before moderation actions (see [ban.js](apps/bot/src/commands/moderation/ban.js))
- ✅ Use optional chaining for all Discord object property access
- ✅ Catch and handle all async errors (wrap in try-catch or use .catch())

### 2. Event Handlers

Events loaded dynamically from `src/events/client/` and `src/events/mongo/`. Each file exports a single event handler.

- `interactionCreate.js` – **Central dispatcher** for slash commands, buttons, modals, select menus (all button/menu IDs routed here)
- `messageCreate.js` – Message-based listeners (automod, auto-responses, non-slash features)
- `guildMemberAdd.js` – Auto-role assignment, welcome messages
- `ready.js` – Bot startup initialization
- Database events in `src/events/mongo/` (connected, disconnected, err)

**Pattern:** The `interactionCreate` event is the hub—all modal/button/select interactions route through it based on customId matching.

**Common event patterns:**

- `messageCreate.js` - ALL messages flow through here first, then automod check
- `interactionCreate.js` - Route by type: `isCommand()`, `isButton()`, `isModalSubmit()`, `isSelectMenu()`
- `guildMemberAdd.js` - Auto-role, welcome embed, verification flow
- `ready.js` - One-time setup, register commands if needed, set bot status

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

**Common query patterns:**

```javascript
// Find by guild + user
Model.findOne({ guildId, userId });

// Paginated recent items
Model.find(query).sort({ createdAt: -1 }).limit(25).lean();

// Count with filters
Model.countDocuments({ guildId, status: "active" });

// Update or create
Model.findOneAndUpdate({ guildId, userId }, update, {
  upsert: true,
  new: true,
});
```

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
      .lean(); // Read-only, faster

    res.json({ data: cases });
  } catch (error) {
    next(error); // Passes to error middleware for consistent responses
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

### 5a. AutoMod System (Automatic Moderation)

AutoMod detects and acts on spam, abuse, and disruptive behavior automatically.

**Detection rules** (`packages/data-models/src/automodConfig.js`):

- `RAPID_MESSAGES` – 5+ messages in 10 seconds
- `MENTION_FLOOD` – 5+ mentions in one message
- `LINK_FLOOD` – 3+ external links in 10 seconds
- `INVITE_LINK` – Discord invite links (discord.gg/)
- `REPEATING_CHARS` – 6+ same character (e.g., AAAAAA)
- `CAPS_SPAM` – >60% uppercase letters

**Actions:** WARN (delete + ephemeral notice), MUTE (timeout), KICK, BAN

**Flow:**

1. `messageCreate` event calls `SpamTracker.track()` to detect violations
2. If triggered, `applyAction()` executes (delete, timeout, etc.)
3. `AutomodAction` logs to database for dashboard review
4. Integrates with moderation cases for audit trail
5. Escalates to strikes after configurable threshold

**Key files:**

- `apps/bot/src/utils/spamTracker.js` – In-memory tracking of messages/mentions/links per user
- `apps/bot/src/utils/automodHandler.js` – Detection logic and action execution
- `apps/bot/src/commands/tools/automod-config.js` – Admin configuration command
- `apps/api/src/routes/automod.js` – API endpoints for stats, logs, rule management
- Dashboard client: `apps/dashboard/src/lib/automod.ts` – Fetch/update config from UI
- Dashboard uses `.env.local` OR inherits `.env` from root

### 5b. Escalation System (Warn → Strike)

The **Escalation System** converts repeated AutoMod warnings into strikes automatically, creating progressive enforcement without human intervention.

**Flow:**

1. User triggers AutoMod rule → WARN action executed
2. `trackWarningAndEscalate()` checks warning count in last 30 days
3. If count ≥ threshold (default 3) → Automatically issue strike
4. Mark AutomodAction as `escalatedToStrike: true`
5. Log to mod channel with escalation alert
6. Strike recorded with `source: "automod"` for audit trail

**Configuration:**

- `escalationEnabled: Boolean` – Enable/disable system (default: true)
- `strikeThreshold: Number` – Warns before strike (default: 3)
- Lookback period: 30 days (configurable in code)

**Key files:**

- `apps/bot/src/utils/escalation.js` – Core escalation logic
- `packages/data-models/src/strike.js` – Strike schema with source field
- `apps/bot/src/commands/moderation/strike.js` – Manual strike command
- `apps/api/src/routes/automod.js` – Escalation endpoints
- `docs/ESCALATION_README.md` – Feature documentation
- `docs/ESCALATION_DEPLOYMENT.md` – Testing and deployment guide

**Strike Schema Update:**

```javascript
{
  guildId, userId, reason, issuedBy, caseId,
  source: "automod" | "manual",
  escalationContext: { rule, warnCount, violationCount },
  timestamp
}
```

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

const config = loadConfig(); // Validates .env with Joi; errors at boot if missing keys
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

7. **Escalation system not triggering strikes:**
   - Verify `escalationEnabled: true` in AutomodConfig (default is true)
   - Check `strikeThreshold` is set to 3 or less
   - Ensure warns are counted within 30-day lookback period
   - Confirm Strike model from `@floverex/data-models` is properly imported
   - Check bot logs for errors: `grep "escalat\|strike" logs/bot.log`

8. **Escalation not showing in mod logs:**
   - Verify mod log channel set: `/automod-config log-channel #channel`
   - Check bot has permission to send messages in that channel
   - Confirm AutoMod action is `WARN` (only warns can escalate)
   - Look for Discord API errors in bot logs when sending embeds
