# Roblox Verification System

## Overview

Allows Discord users to verify their Roblox account and gain access to the server.

**Flow:**

1. User runs `/verify` in Discord
2. Clicks "Verify with Roblox" button
3. Redirected to Roblox OAuth login
4. System checks group membership (Group ID: 15224068)
5. If member: Token marked verified, user can access Discord
6. If not member: Redirected with message to join group first

## Setup Required

Add to `.env`:

```
ROBLOX_OAUTH_CLIENT_ID=your_oauth_app_id
ROBLOX_OAUTH_CLIENT_SECRET=your_oauth_app_secret
ROBLOX_API_KEY=your_api_key
ROBLOX_GROUP_ID=your_group_id
```

To create Roblox OAuth app:

1. Go to https://create.roblox.com/docs/api-reference/web-api
2. Create OAuth 2.0 app
3. Set redirect URI to: `https://yourdomain.com/api/auth/roblox/callback`

## Files Created

- `packages/data-models/src/verificationToken.js` – Track verification state
- `apps/bot/src/commands/tools/verify.js` – `/verify` command
- `apps/api/src/routes/robloxAuth.js` – OAuth callback handler

## Files Modified

- `packages/data-models/src/index.js` – Export VerificationToken
- `packages/shared-config/src/index.js` – Add OAuth env vars
- `apps/api/src/index.js` – Register OAuth route

## User Experience

**Verified users:** Can see all channels
**Unverified users:** Can only see verification channel (restrict permissions)

**Optional:** Create "Verified" role and assign after verification (manual setup in Discord)

## Tokens

Verification tokens expire after 15 minutes. Auto-deleted from DB.

## Troubleshooting

### /verify command doesn't appear in Discord

- Run `npm run deploy:bot` to register commands (required after code changes)
- Wait 1 minute for Discord to sync commands
- Clear Discord app cache (Settings → Privacy & Safety)

### "Verification token expired" error

- User must complete OAuth flow within 15 minutes of `/verify` command
- Each token is single-use; run `/verify` again if expired
- Tokens auto-delete from MongoDB after 15 min (TTL index)

### User verified but can't access channels

- Check Discord channel permissions: Restrict @everyone, allow "Verified" role
- Verify role was created in Discord (Settings → Roles)
- Optional: Manually assign role after verification (or auto-assign via /verify modification)

### OAuth callback shows "Invalid or expired state"

- Browser cache issue: Clear cookies/session data
- Roblox OAuth app redirect URI doesn't match `API_BASE_URL` in .env
  - Expected: `https://yourdomain.com/api/auth/roblox/callback`
  - Check Roblox dev dashboard → OAuth 2.0 section
- API not running: Verify `npm run dev:api` is active on correct port

### "Missing code or state" error

- Roblox OAuth app not configured (see Setup Required)
- ROBLOX_OAUTH_CLIENT_ID or ROBLOX_OAUTH_CLIENT_SECRET missing from .env
- API_BASE_URL not set in .env (used to build callback URL)

### Group membership check fails

- User not member of group 15224068
- ROBLOX_API_KEY invalid or revoked (check Roblox Creator Dashboard)
- Check bot logs: `grep "Group" logs/api.log`

### MongoDB connection errors on startup

- DATABASE_URI missing or invalid in .env
- VerificationToken model not exported from packages/data-models/src/index.js
- MongoDB TTL index not created: Delete collection and restart (auto-recreates)

## Deployment Notes

**Production:** Use stable Node.js 20.11.0+, set `NODE_ENV=production`

**Clearcast Hosting:** Set these .env variables:

```
NODE_ENV=production
API_BASE_URL=https://panelnode1.clearcasthosting.com:10005
DATABASE_URI=mongodb://...
ROBLOX_OAUTH_CLIENT_ID=...
ROBLOX_OAUTH_CLIENT_SECRET=...
ROBLOX_API_KEY=...
ROBLOX_GROUP_ID=15224068
```

## Future

- Periodic re-verification (check still in group)
- Multiple role assignment based on group rank
- Manual verification allowlist for admins
- Webhook integration: Alert on user verification/de-verification
