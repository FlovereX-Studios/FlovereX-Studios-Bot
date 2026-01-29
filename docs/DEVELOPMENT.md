# Development Guide

Development workflows, commands, and best practices for the FlovereX Studios Bot platform.

## Architecture Overview

This is a **monorepo** with multiple services and shared packages:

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

## Development Commands

All commands should be run from the **repository root**.

### Bot Service

```bash
# Development mode (watch mode with nodemon)
npm run dev:bot

# Production mode
npm run start:bot

# Deploy slash commands to Discord
npm run deploy:bot

# Validate command structure
npm run verify:bot
```

### API Service

```bash
# Development mode (watch mode with nodemon)
npm run dev:api

# Production mode
npm run start:api

# Run tests
cd apps/api && npm test
```

### Dashboard

```bash
# Development mode (hot reload)
npm run dev:dashboard

# Production build
npm run build:dashboard

# Start production server
npm run start:dashboard
```

### Worker

```bash
# Start scheduler/automation service
npm run start:worker
```

## Working with Slash Commands

### Adding a New Command

1. **Create command file** in `apps/bot/src/commands/{category}/`:

   ```javascript
   // apps/bot/src/commands/moderation/example.js
   const { SlashCommandBuilder } = require("discord.js");

   module.exports = {
     data: new SlashCommandBuilder()
       .setName("example")
       .setDescription("Example command"),

     async execute(interaction) {
       await interaction.reply("Hello!");
     },
   };
   ```

2. **Deploy to Discord:**

   ```bash
   npm run deploy:bot
   ```

3. **Restart the bot:**
   ```bash
   npm run dev:bot
   ```

### Updating Existing Commands

**If you only changed the logic (not the command structure):**

- Just restart the bot

**If you changed name, description, or options:**

1. Run `npm run deploy:bot`
2. Restart the bot
3. Wait up to 1 hour for Discord to sync globally

### Command Best Practices

- ✅ Use `SlashCommandBuilder` for all slash commands
- ✅ Re-check permissions in `execute()` even if set in builder
- ✅ Use `ephemeral: true` for admin-only responses
- ✅ Validate bot role hierarchy before moderation actions
- ✅ Handle all errors with try-catch blocks
- ✅ Use optional chaining for Discord object properties

## Working with the API

### Adding a New Endpoint

1. **Create route file** in `apps/api/src/routes/`:

   ```javascript
   // apps/api/src/routes/example.js
   const express = require("express");
   const router = express.Router();

   router.get("/items", async (req, res, next) => {
     try {
       const data = await Model.find().limit(100);
       res.json({ data });
     } catch (error) {
       next(error);
     }
   });

   module.exports = router;
   ```

2. **Register in `apps/api/src/index.js`:**

   ```javascript
   const exampleRoutes = require("./routes/example");
   app.use("/api/example", exampleRoutes);
   ```

3. **Restart API:**
   ```bash
   npm run dev:api
   ```

### API Authentication

All API routes require `Authorization: Bearer <token>` header:

```javascript
// From bot or dashboard
headers: {
  'Authorization': `Bearer ${process.env.API_SERVICE_TOKEN}`
}
```

Development mode can disable auth with `allowMissingToken: true` in middleware.

## Working with Data Models

Data models are centralized in `packages/data-models/src/`.

### Adding a New Model

1. **Create model file:**

   ```javascript
   // packages/data-models/src/newModel.js
   const mongoose = require("mongoose");

   const schema = new mongoose.Schema({
     guildId: { type: String, required: true, index: true },
     userId: { type: String, required: true },
     data: String,
     createdAt: { type: Date, default: Date.now },
   });

   module.exports = mongoose.model("NewModel", schema);
   ```

2. **Export from index:**

   ```javascript
   // packages/data-models/src/index.js
   module.exports = {
     NewModel: require("./newModel"),
     // ... other models
   };
   ```

3. **Use in services:**
   ```javascript
   const { NewModel } = require("@floverex/data-models");
   ```

### Model Best Practices

- ✅ Add indexes for frequently queried fields
- ✅ Use `.lean()` for read-only queries (performance)
- ✅ Use `.sort({ createdAt: -1 }).limit(N)` for pagination
- ✅ Validate ObjectId before querying

## Working with Events

Event handlers in `apps/bot/src/events/` are loaded automatically.

### Adding a New Event Handler

1. **Create event file:**

   ```javascript
   // apps/bot/src/events/client/guildMemberRemove.js
   module.exports = {
     name: "guildMemberRemove",
     async execute(member) {
       console.log(`${member.user.tag} left ${member.guild.name}`);
     },
   };
   ```

2. **Restart bot** - Events are registered on startup

### Event Best Practices

- ✅ Always validate objects exist before accessing properties
- ✅ Use try-catch for all async operations
- ✅ Log errors but don't crash the bot
- ✅ Check bot permissions before taking actions

## Testing

### Running Tests

```bash
# API tests
cd apps/api
npm test

# Bot command validation
npm run verify:bot
```

### Manual Testing Checklist

Before committing changes:

- [ ] Commands work in Discord (test all options)
- [ ] API endpoints return correct data
- [ ] Dashboard displays data correctly
- [ ] No errors in console/logs
- [ ] Moderation actions sync to API
- [ ] AutoMod detects violations correctly

## Common Development Tasks

### Clear and Re-register All Commands

```bash
npm run deploy:bot
```

The deploy script clears existing commands then registers fresh ones.

### Reset Database (Development Only)

```javascript
// Connect to MongoDB and drop collections
use floverex
db.moderationcases.drop()
db.strikes.drop()
```

### Check Logs

Bot and API services log to console in development mode. Check for:

- MongoDB connection status
- API startup confirmation
- Command registration results
- Error stack traces

### Debug Mode

Set `NODE_ENV=development` for verbose logging:

```bash
NODE_ENV=development npm run dev:bot
```

## Code Style Guidelines

### JavaScript/TypeScript

- Use `const` for immutable values
- Use `let` for variables that change
- Avoid `var`
- Use arrow functions for callbacks
- Use async/await over promises
- Use optional chaining: `user?.roles?.cache`

### File Organization

```
apps/bot/src/
  ├── commands/        # Organized by category
  ├── events/          # Client and MongoDB events
  ├── utils/           # Helper functions
  └── components/      # Buttons, modals, select menus
```

### Naming Conventions

- **Files:** camelCase.js or kebab-case.js
- **Functions:** camelCase
- **Classes:** PascalCase
- **Constants:** SCREAMING_SNAKE_CASE
- **Database models:** PascalCase

## Debugging Tips

### Bot Not Responding to Commands

1. Check bot is online in Discord
2. Verify commands registered: `npm run deploy:bot`
3. Check bot has required permissions in server
4. Look for errors in console

### API 401 Errors

1. Verify `API_SERVICE_TOKEN` is set
2. Check auth header format: `Bearer <token>`
3. Ensure API service is running

### Database Connection Errors

1. Check MongoDB is running
2. Verify `DATABASE_URI` is correct
3. Check firewall/IP whitelist (Atlas)
4. Look for connection timeout errors

## Performance Optimization

### Bot

- Use `interaction.deferReply()` for slow operations
- Cache frequently accessed data
- Batch database operations when possible
- Use `Guild.members.fetch()` sparingly

### API

- Use `.lean()` for read-only queries
- Add database indexes for common queries
- Implement pagination for large datasets
- Cache static data in memory

### Dashboard

- Use React.memo for expensive components
- Implement debouncing on filters
- Lazy load heavy components
- Optimize image sizes

## Next Steps

- See [CONTRIBUTING.md](../CONTRIBUTING.md) for contribution guidelines
- See [SETUP.md](./SETUP.md) for environment setup
- See feature-specific docs (ESCALATION_README.md, LEVELS_README.md, etc.)
