# Contributing Guidelines

Guidelines for contributing to the FlovereX Studios Bot platform.

## Code of Conduct

- Be respectful and professional
- Write clean, maintainable code
- Test thoroughly before committing
- Document your changes

## Before You Start

1. **Read the documentation:**
   - [SETUP.md](./SETUP.md) - Environment setup
   - [DEVELOPMENT.md](./DEVELOPMENT.md) - Development workflows
   - Feature docs in `docs/` folder

2. **Set up your development environment:**
   - Install dependencies: `npm install`
   - Configure `.env` file
   - Register commands: `npm run deploy:bot`

3. **Understand the architecture:**
   - Monorepo structure with multiple services
   - Shared packages for common functionality
   - Bot → API → Dashboard data flow

## Contribution Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
```

Use prefixes:

- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation updates

### 2. Make Your Changes

Follow the guidelines in the sections below.

### 3. Test Your Changes

```bash
# Test bot commands in Discord
npm run dev:bot

# Test API endpoints
npm run dev:api

# Build dashboard
npm run build:dashboard

# Validate commands
npm run verify:bot
```

### 4. Commit Your Changes

Write clear, descriptive commit messages:

```bash
git commit -m "Add user timeout command with duration options

- Implement /timeout command with slash command builder
- Add duration validation (1m to 28d)
- Sync timeout actions to moderation API
- Add permission checks for moderator role"
```

**Good commit message format:**

```
<type>: <short summary>

<detailed description of changes>
<bullet points for specific changes>
```

### 5. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a PR on GitHub with:

- Clear description of changes
- Screenshots (if UI changes)
- Testing steps performed
- Related issue numbers

## Code Standards

### JavaScript/TypeScript

**Do:**

- ✅ Use `const` and `let`, avoid `var`
- ✅ Use async/await over promises
- ✅ Use optional chaining: `user?.roles?.cache`
- ✅ Handle all errors with try-catch
- ✅ Add JSDoc comments for complex functions
- ✅ Use meaningful variable names

**Don't:**

- ❌ Commit commented-out code
- ❌ Use console.log in production code (use logger)
- ❌ Ignore errors or use empty catch blocks
- ❌ Hard-code values (use config/env vars)

### Discord.js Commands

**Required patterns:**

```javascript
const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("command")
    .setDescription("Description")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    // 1. Validate permissions
    if (
      !interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ No permission",
        ephemeral: true,
      });
    }

    // 2. Validate required objects
    if (!interaction.guild || !interaction.member) {
      return interaction.reply({
        content: "❌ This command only works in servers",
        ephemeral: true,
      });
    }

    try {
      // 3. Execute command logic
      // ...

      await interaction.reply({ content: "✅ Success" });
    } catch (error) {
      console.error("Command error:", error);
      await interaction.reply({
        content: "❌ An error occurred",
        ephemeral: true,
      });
    }
  },
};
```

**Security checklist:**

- ✅ Always re-check permissions in execute()
- ✅ Validate bot role hierarchy before moderation
- ✅ Use optional chaining for all Discord objects
- ✅ Never trust user input - validate everything
- ✅ Use ephemeral replies for sensitive data

### API Routes

**Required patterns:**

```javascript
const express = require("express");
const router = express.Router();

router.get("/items", async (req, res, next) => {
  try {
    // 1. Validate query parameters
    const { guildId, limit = 25 } = req.query;

    if (!guildId) {
      return res.status(400).json({
        error: "guildId is required",
      });
    }

    // 2. Build query
    const query = { guildId };

    // 3. Execute with pagination
    const items = await Model.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    // 4. Return response
    res.json({ data: items });
  } catch (error) {
    next(error); // Pass to error middleware
  }
});

module.exports = router;
```

**Best practices:**

- ✅ Use `.lean()` for read-only queries
- ✅ Implement pagination with limit/skip
- ✅ Validate all input parameters
- ✅ Return consistent JSON structure
- ✅ Use HTTP status codes correctly

### Database Models

**Required patterns:**

```javascript
const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  // 1. Always index frequently queried fields
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },

  // 2. Provide defaults where appropriate
  status: { type: String, default: "active" },
  createdAt: { type: Date, default: Date.now },

  // 3. Use descriptive field names
  moderatorId: String,
  reason: String,
});

// 4. Add compound indexes for common queries
schema.index({ guildId: 1, userId: 1, createdAt: -1 });

module.exports = mongoose.model("ModelName", schema);
```

## Security Requirements

### Critical Rules

1. **Never commit secrets:**
   - No tokens, API keys, or passwords in code
   - Use `.env` for all secrets
   - Add to `.gitignore`

2. **Validate all input:**
   - User IDs from Discord
   - API request parameters
   - Command options

3. **Check permissions:**
   - Bot role hierarchy
   - User permissions
   - Channel permissions

4. **Use timing-safe comparisons:**

   ```javascript
   const crypto = require("crypto");
   const tokensMatch = crypto.timingSafeEqual(
     Buffer.from(token1),
     Buffer.from(token2),
   );
   ```

5. **Prevent SQL/NoSQL injection:**
   - Never use string concatenation in queries
   - Use Mongoose query builders

## Testing Requirements

Before creating a PR:

### Bot Commands

- [ ] Command appears in Discord after deploy
- [ ] All options work correctly
- [ ] Permission checks work
- [ ] Error handling works
- [ ] Moderation actions sync to API

### API Endpoints

- [ ] Returns correct data structure
- [ ] Handles missing parameters
- [ ] Returns appropriate status codes
- [ ] Authentication works
- [ ] Pagination works

### Dashboard

- [ ] Builds without errors
- [ ] Data displays correctly
- [ ] Forms submit successfully
- [ ] Responsive on mobile
- [ ] No console errors

## Documentation Requirements

### When to Update Docs

Update documentation when you:

- Add new commands → Update command list
- Add new API endpoints → Update API docs
- Change environment variables → Update SETUP.md
- Add new features → Create feature README in `docs/`
- Change workflows → Update DEVELOPMENT.md

### Documentation Style

**Good documentation:**

- Clear, concise descriptions
- Code examples for complex features
- Step-by-step instructions
- Troubleshooting tips

**Example:**

```markdown
## Command Name

Description of what the command does.

### Usage

/command-name <required> [optional]

### Options

- `required` - Description
- `optional` - Description (default: value)

### Examples

/command-name user:@User reason:"Spam"

### Permissions Required

- Administrator
```

## Pull Request Guidelines

### PR Title Format

```
<type>: <clear summary>
```

Examples:

- `feat: Add user timeout command`
- `fix: Resolve race condition in strike escalation`
- `refactor: Simplify moderation case creation`
- `docs: Update setup guide with OAuth steps`

### PR Description Template

```markdown
## Description

Brief overview of changes

## Changes Made

- Bullet point list of specific changes
- Include file names when relevant

## Testing Performed

- [ ] Tested in development environment
- [ ] Verified bot commands work
- [ ] Checked API endpoints
- [ ] Built dashboard successfully

## Screenshots (if applicable)

Add screenshots for UI changes

## Related Issues

Fixes #123
```

## Common Mistakes to Avoid

### ❌ Don't Do This

```javascript
// Registering commands at runtime
client.on('ready', () => {
  client.application.commands.create(/* ... */);
});

// Not checking permissions
async execute(interaction) {
  await member.ban(); // No permission check!
}

// Ignoring errors
try {
  // ...
} catch (error) {
  // Silent failure
}

// Hard-coding values
const ADMIN_ID = '123456789';
```

### ✅ Do This Instead

```javascript
// Deploy commands via npm script
// npm run deploy:bot

// Check permissions
if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
  return interaction.reply({ content: "❌ No permission", ephemeral: true });
}

// Handle errors
try {
  // ...
} catch (error) {
  logger.error({ err: error }, "Command failed");
  await interaction.reply({ content: "❌ Error occurred", ephemeral: true });
}

// Use config
const ADMIN_ID = process.env.ADMIN_USER_ID;
```

## Getting Help

- Check existing documentation in `docs/`
- Search existing issues on GitHub
- Review similar implementations in the codebase
- Ask in discussions (if enabled)

## License

By contributing, you agree that your contributions will be licensed under the same terms as the project (proprietary license - see README.md).

---

**Thank you for contributing to FlovereX Studios Bot!** 🚀
