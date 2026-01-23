# FlovereX Studios Bot – AI Coding Agent Instructions

## Quick Reference: File Lookup Table

**When you need to modify specific features, start here:**

| Feature/Task          | Primary Files                                                                       | Related Files                                                                     |
| --------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Add/edit bot commands | `apps/bot/src/commands/{category}/{name}.js`                                        | `apps/bot/deploy-commands.js`                                                     |
| Moderation actions    | `apps/bot/src/commands/moderation/*.js`, `apps/bot/src/utils/moderationCases.js`    | `apps/api/src/routes/moderation.js`, `packages/data-models/src/moderationCase.js` |
| AutoMod rules         | `apps/bot/src/utils/automodHandler.js`, `packages/data-models/src/automodConfig.js` | `apps/bot/src/utils/spamTracker.js`, `apps/api/src/routes/automod.js`             |
| Strike/escalation     | `apps/bot/src/utils/escalation.js`, `packages/data-models/src/strike.js`            | `apps/bot/src/commands/moderation/strike.js`                                      |
| Event handling        | `apps/bot/src/events/client/{eventName}.js`                                         | `apps/bot/src/bot.js`                                                             |
| API endpoints         | `apps/api/src/routes/{feature}.js`                                                  | `apps/api/src/middleware/auth.js`, `apps/api/src/index.js`                        |
| Database models       | `packages/data-models/src/{modelName}.js`                                           | `packages/shared-mongo/src/index.js`                                              |
| Dashboard pages       | `apps/dashboard/app/{page}/page.tsx`                                                | `apps/dashboard/src/lib/api.ts`                                                   |
| Config/env vars       | `.env` (root), `packages/shared-config/src/index.js`                                | All service entry points                                                          |
| Logging               | `packages/shared-logger/src/index.js`                                               | `apps/bot/src/utils/logger.js`                                                    |
| Levels/XP system      | `apps/bot/src/utils/levels.js`, `packages/data-models/src/levelProfile.js`          | `apps/api/src/routes/levels.js`                                                   |

## Architecture Overview

This is a **monorepo Discord bot platform** with a multi-service architecture:

- **Bot** (`apps/bot/`) – Discord.js v14 slash command bot with moderation, community tools, and integrations
- **API** (`apps/api/`) – Express REST service for dashboards, moderation audit logs, and Roblox webhooks
- **Dashboard** (`apps/dashboard/`) – Next.js TypeScript control center (auth via Discord OAuth, moderation UI)
- **Worker** (`apps/worker/`) – Node.js scheduler for cron-based event automation and Roblox integration
- **Shared Packages** (`packages/`) – Centralized config, logging, MongoDB connection, data models, Roblox bridge

All services read from a single root `.env` file and connect to the same MongoDB instance via `@floverex/shared-mongo`. **Node.js ≥20.11.0 & npm ≥10.0.0 required** (see `package.json` engines field).

### Critical Path Dependencies

```
Bot ──→ API ──→ MongoDB
 ↓       ↑
 └──→ Shared Packages ←──┘
      (config, logger, data-models, mongo)
```

**Key insight:** Changes to `packages/data-models/` affect ALL services. Always verify imports after schema changes.

## Critical Workflows

### Decision Tree: What to Do First

**User asks to add/modify a command:**

1. Read existing command from `apps/bot/src/commands/{category}/{name}.js`
2. Make changes using the slash command builder pattern
3. Run `npm run verify:bot` to validate syntax
4. Run `npm run deploy:bot` to register with Discord
5. Test in Discord with `/command-name`

**User reports a bug/error:**

1. Check `get_errors` tool first for compile/lint errors
2. Search for error message using `grep_search` across codebase
3. Check relevant log files or console output
4. Read the file causing the error with full context
5. Fix and verify with `get_errors` again

**User wants to add API endpoint:**

1. Read `apps/api/src/index.js` to see route registration pattern
2. Create/edit route file in `apps/api/src/routes/{feature}.js`
3. Import and use data models from `packages/data-models/src/`
4. Add auth middleware if needed (requires `Authorization: Bearer` header)
5. Test with curl or dashboard integration

**User asks about moderation features:**

1. Start with `apps/bot/src/utils/moderationCases.js` - all mod actions funnel through here
2. Check specific command in `apps/bot/src/commands/moderation/{action}.js`
3. Verify API sync in `apps/api/src/routes/moderation.js`
4. Check data model in `packages/data-models/src/moderationCase.js`

**User mentions AutoMod/spam/escalation:**

1. Read `apps/bot/src/utils/automodHandler.js` for detection logic
2. Check `apps/bot/src/utils/escalation.js` for strike thresholds
3. Review config in `packages/data-models/src/automodConfig.js`
4. Verify message flow in `apps/bot/src/events/client/messageCreate.js`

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

### Before Making Changes: Research Checklist

**For ANY code change, gather context first:**

1. **Search semantically** for the feature/function name to find all related code:

   ```
   semantic_search("feature name or function")
   ```

2. **Check for existing patterns** by reading similar files:
   - Commands? Read 2-3 existing commands in the same category
   - API route? Read existing routes in `apps/api/src/routes/`
   - Event handler? Check similar events in `apps/bot/src/events/client/`

3. **Verify dependencies** before editing:
   - Data model changes? Search for all imports: `grep_search("from './modelName'", isRegexp=false)`
   - Shared package changes? Check all service entry points (`apps/*/src/index.js`, `apps/bot/src/bot.js`)

4. **Read related documentation** in `docs/` folder:
   - Check for `{FEATURE}_README.md` or `{FEATURE}_DEPLOYMENT.md`
   - Review `SECURITY_FIXES.md` for security patterns to follow

**Key principle:** Never guess file locations or patterns. Use `file_search`, `grep_search`, or `semantic_search` to find the exact files first.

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
