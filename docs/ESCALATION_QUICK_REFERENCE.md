# Escalation System – Quick Ref

## Basics
3 warns in 30 days = 1 strike (automatic)

## Config
```
/automod-config rule
└─ escalation_enabled: true/false
└─ strike_threshold: 3 (default)
```

Or via API:
```bash
curl -X PATCH http://localhost:3001/api/automod/escalation/settings/{guildId} \
  -d '{"escalationEnabled": true, "strikeThreshold": 3}'
```

## Check Status
```bash
curl http://localhost:3001/api/automod/escalation/status/{guildId}/{userId}
```

Returns: strike count, recent warns, risk level

## Common Issues

**Not escalating?**
- `escalationEnabled: true`?
- `strikeThreshold` ≤ 3?
- Warns within 30 days?

**API 404?**
- Is API running? `npm run dev:api`
- Correct URL? `/api/automod/escalation/status/...`

**No mod channel log?**
- Set channel: `/automod-config log-channel #channel`
- Bot has permissions?
- Only WARN triggers escalation

## Files

- `apps/bot/src/utils/escalation.js` – Core logic
- `apps/api/src/routes/automod.js` – API endpoints
- `docs/ESCALATION_README.md` – Full guide
- `docs/ESCALATION_DEPLOYMENT.md` – Testing & deploy

## Monitor

```bash
# Real-time escalations
tail -f logs/bot.log | grep "escalat"

# Count strikes today
db.strikes.count({
  timestamp: { $gte: new Date(new Date().toDateString()) },
  source: "automod"
})
```

## Disable (Emergency)

```bash
curl -X PATCH http://localhost:3001/api/automod/escalation/settings/{guildId} \
  -d '{"escalationEnabled": false}'
```
