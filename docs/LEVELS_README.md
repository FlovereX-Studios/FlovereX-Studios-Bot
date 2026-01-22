<!--
 floverexstudiosdiscordbot
 
 Copyright 2026 FlovereX Studios All Right Reserved
 
 You are strictly prohibited from:
 
 Copying or redistributing this code.
 Using this code in your own projects (private or commercial).
 Modifying this code and claiming it as your own.
 Permission to use this software is granted only to specific clients under a written contract.
 
 To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.
-->

# Level System

A Discord leveling system that rewards active community members with automatic XP, levels, and role assignments.

## Quick Start

### For Users

Use these commands to check your progress:

#### `/rank`

View your current level, rank, and XP progress

```
/rank                    # Your stats
/rank @username          # Check someone else
```

#### `/leaderboard`

See who's the most active in the guild

```
/leaderboard             # View by level
/leaderboard sort: totalxp   # View by total XP
```

Use **Previous** and **Next** buttons to browse pages.

### For Admins

Configure the leveling system with `/levels` command:

```
/levels view             # See current settings
/levels toggle           # Turn on/off
/levels xprange          # Set XP per message (e.g., 5-15)
/levels cooldown         # Wait time between XP gains (e.g., 60 seconds)
/levels announcechannel  # Choose where level-ups are announced
/levels message          # Customize the level-up message
/levels rolereward       # Give roles at specific levels
```

## How It Works

### Earning XP

- Send messages in the guild
- Get random XP each message (within configured range)
- Wait cooldown time before earning XP again
- Once you have enough XP, **automatically level up!**

### Level-Up

When you reach the next level:

- ✨ Announcement posted in the configured channel
- 🎁 Automatic role assignment (if configured)
- 📊 Your rank updates on the leaderboard

### Leaderboard

- Top active members listed by level
- 🥇 🥈 🥉 medals for top 3
- Can view by level or total XP
- Pagination shows more users

## Configuration Examples

### Example 1: Standard Setup

```
/levels toggle enabled: true
/levels xprange min: 5 max: 15
/levels cooldown seconds: 60
/levels announcechannel #announcements
```

### Example 2: Add Role Rewards

```
/levels rolereward action: add level: 5 role: @Member
/levels rolereward action: add level: 10 role: @Veteran
/levels rolereward action: add level: 25 role: @Founder
```

### Example 3: Customize Message

```
/levels message template: "🎉 {user} is now level {level}! Keep it up! 💪"
```

**Available variables:**

- `{user}` - Mentions the user
- `{level}` - New level number
- `{xp}` - Current XP in this level
- `{next_xp}` - Total XP needed for next level
- `{total_xp}` - Lifetime XP earned

## FAQ

**Q: How often can I earn XP?**
A: You earn XP for each message, but there's a cooldown between gains (default 60 seconds). This prevents spam farming.

**Q: Can I get XP from bots or commands?**
A: No, XP only comes from regular messages in text channels.

**Q: What if I want to disable it?**
A: Admins can use `/levels toggle enabled: false` to turn it off anytime.

**Q: Can I see how much XP I need for the next level?**
A: Yes! Use `/rank` to see your progress bar and exact numbers.

**Q: Do roles stay if I leave the guild?**
A: Roles are tied to your account in the guild. If you rejoin, you'll need to relevel, but the roles return when you reach that level again.

## Admin Tips

### Best Practices

- Start with **default settings** to get a feel for it
- Set role rewards at **milestone levels** (5, 10, 25, 50)
- Use an **#announcements** channel to keep chat clean
- Make the **level-up message fun** to celebrate members

### Common Issues

**XP not being awarded?**

- Check `/levels view` — is it enabled?
- Check cooldown hasn't just passed
- Make sure you're posting regular messages, not commands

**Roles not being given?**

- Verify the role exists and is below the bot's role
- Check the level threshold with `/levels view`
- Make sure role ID is correct in configuration

**Want to reset?**

- Disable and re-enable: `/levels toggle enabled: false` then `true`
- This clears the leaderboard but keeps history in database

## Permissions

- **`/rank`** - Everyone can use
- **`/leaderboard`** - Everyone can use
- **`/levels`** - Admins only (requires Administrator permission)

## Support

Questions or issues? Contact your server admins or contact FlovereX Studios at: hello@floverex.dev.

---

**System Status:** Active and monitoring performance  
**Last Updated:** January 2026
