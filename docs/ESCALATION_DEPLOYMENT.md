# Escalation System – Testing & Deployment

## Quick Start

### Local Testing

1. **Setup** – Configure AutoMod with threshold=2 for testing
   ```
   /automod-config rule
   └─ rule_type: RAPID_MESSAGES
   └─ strike_threshold: 2
   ```

2. **Trigger 3 warnings** – Send 5 messages in 10 seconds (3 times, 1 min apart)
   - Each triggers RAPID_MESSAGES violation
   - Third warn should create a strike

3. **Verify in MongoDB**
   ```javascript
   // Check AutomodAction records
   db.automod_actions.find({ userId: "<test-user-id>" }).pretty()
   
   // Check strike created
   db.strikes.find({ userId: "<test-user-id>" }).pretty()
   ```

4. **Test API endpoint**
   ```bash
   curl http://localhost:3001/api/automod/escalation/status/{guildId}/{userId}
   ```

5. **Check mod channel** – Should see escalation alert with red embed

### Pre-Deployment Checklist

- [ ] All imports working
- [ ] MongoDB connection stable
- [ ] Strike model exports from data-models
- [ ] API routes registered
- [ ] No JS errors in bot startup logs

### Deploy

```bash
git pull origin main
npm install
npm run start:bot &
npm run start:api &
```

Monitor logs:
```bash
tail -f logs/bot.log | grep "escalat"
```
