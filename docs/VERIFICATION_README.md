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
ROBLOX_GROUP_ID=15224068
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

## Future

- Periodic re-verification (check still in group)
- Multiple role assignment based on group rank
- Manual verification allowlist for admins
