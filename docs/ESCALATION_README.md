# AutoMod Escalation System

## Overview

Instead of letting users spam repeatedly with just warnings, the escalation system automatically converts repeated violations into strikes.

**Simple:** 3 warnings in 30 days → 1 strike

## How It Works

When a user gets warned for breaking a rule, the system checks how many times they've been warned in the last 30 days. If they hit the threshold (default 3), a strike is automatically issued.

### Configuration

Just two settings per guild:

- **Enabled?** – Yes (default) or no
- **Warns per strike** – Default 3, can change to 2, 5, etc.

Configure via Discord:
```
/automod-config rule
└─ escalation_enabled: [toggle]
└─ strike_threshold: [number]
```

Or via API if you want to script it.

## Progressive Enforcement

After strikes are issued, use the **Strike Count Ladder** for progressive action:

```javascript
// In automodHandler or manual moderation
strikeCount = 0  → WARN only
strikeCount = 1  → MUTE (5 min timeout)
strikeCount = 2  → KICK
strikeCount = 3+ → BAN
```

**Note:** This is helper logic. Current system issues warns and escalates to strikes. Full strike-based enforcement (MUTE/KICK/BAN) can be wired into commands separately.

## Monitoring & Alerts

### Mod Channel Logs

When escalation occurs, mod channel gets enhanced embed:

```
🤖 AutoMod Action
──────────────────
Rule: RAPID_MESSAGES

User: @Spammer (123456789)    Action: Auto-warn → Escalated to Strike
Details: { ... }

⚠️ Escalation Alert
User has 1 strike (3/3 warns in 30d)
```

**Color coding:**
- `0xff6b6b` – Normal warn
- `0xff4444` – Escalation alert (darker red)

### Dashboard Visibility

View escalation status per user via dashboard:

```
User Profile → Moderation Tab
├─ Strikes: 1
├─ Warnings (30d): 3/3
├─ Escalation Risk: HIGH
└─ Recent Actions: [list of AutomodActions]
```

## API Endpoints

### Get User Escalation Status

```bash
GET /api/automod/escalation/status/:guildId/:userId

Response:
{
  "strikeCount": 1,
  "warnCount": 5,
  "recentWarns": 3,
  "strikeThreshold": 3,
  "escalationEnabled": true,
  "escalationRisk": "HIGH" // LOW | MEDIUM | HIGH
}
```

### Get Recent Escalations

```bash
GET /api/automod/escalations/recent/:guildId?limit=25

Response:
{
  "data": [
    {
      "_id": "...",
      "userId": "123456789",
      "action": "WARN",
      "rule": "RAPID_MESSAGES",
      "escalatedToStrike": true,
      "executedAt": "2025-01-15T10:30:00Z"
    }
  ]
}
```

### Update Escalation Settings

```bash
PATCH /api/automod/escalation/settings/:guildId

{
  "escalationEnabled": true,
  "strikeThreshold": 5
}

Response:
{
  "data": { AutomodConfig document }
}
```

## Database

Strikes stored with source tracking:
- `source: "automod"` – from escalation system
- `source: "manual"` – from admin command

AutomodAction records marked with `escalatedToStrike: true` when they trigger a strike.

## Common Questions

**Q: Can we disable it?**
Yes, `/automod-config rule` has a toggle.

**Q: Why 30 days?**
Catches repeat offenders but forgives users who improve. Can change in code if needed.

**Q: What if warned for different rules?**
All warns count together. Encourages compliance across all rules.

**Q: Do manual strikes count?**
Yes, marked with `source: "manual"`. Both automod and manual strikes count equally.

## Troubleshooting

**Not escalating?**
- Check `escalationEnabled: true` in AutomodConfig
- Check `strikeThreshold` set to 3 or less
- Verify warns are within 30-day window

**API returning 404?**
- Make sure API is running: `npm run dev:api`
- Check endpoint: `/api/automod/escalation/status/:guildId/:userId`

**Strikes not in mod channel log?**
- Set log channel: `/automod-config log-channel #channel`
- Bot needs send message permission
- Only WARN actions trigger escalation (not MUTE/KICK/BAN)

## Future Ideas

- Cache escalation status per user (avoid DB query on every warn)
- Configurable action per strike count (2+ strikes = auto-kick)
- Strike decay after 60 days of good behavior
- User appeals system
