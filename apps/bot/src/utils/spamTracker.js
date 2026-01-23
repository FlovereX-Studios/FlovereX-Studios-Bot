// floverexstudiosdiscordbot
//
// Copyright 2026 FlovereX Studios All Right Reserved
//
// You are strictly prohibited from:
//
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
//
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

const { Collection } = require("discord.js");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("AutoMod");

/**
 * Message tracker for spam detection
 * Tracks: rapid messages, mentions, links per user per guild
 */
class SpamTracker {
  constructor() {
    this.userMessages = new Collection(); // guildId:userId -> { messages: [], mentions: 0, links: 0 }
    this.cleanupInterval = 60000; // Clean old entries every 60s
    this.messageTimeout = 30000; // Keep messages for 30s
    this.intervalId = null;
    this.start();
  }

  start() {
    // Store interval ID to allow cleanup
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    this.intervalId = setInterval(() => this.cleanup(), this.cleanupInterval);
  }

  stop() {
    // Clean up interval to prevent memory leaks
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.userMessages.clear();
  }

  /**
   * Track a message and detect violations
   * @param {Message} message Discord message
   * @param {Object} rules AutoMod rules config
   * @returns {Object} Detection result: { triggered: boolean, rule: string, details: {...} }
   */
  track(message, rules) {
    const key = `${message.guildId}:${message.author.id}`;
    let tracker = this.userMessages.get(key);

    if (!tracker) {
      tracker = {
        messages: [],
        mentions: 0,
        links: 0,
      };
      this.userMessages.set(key, tracker);
    }

    const now = Date.now();
    tracker.messages.push(now);

    // Count mentions and links in this message
    const mentionCount =
      message.mentions.users.size + message.mentions.roles.size;
    const linkCount = (message.content.match(/https?:\/\/\S+/gi) || []).length;
    const inviteCount = (message.content.match(/discord\.gg\/\w+/gi) || [])
      .length;

    tracker.mentions += mentionCount;
    tracker.links += linkCount;

    // Run checks against enabled rules
    const detections = [];

    // RAPID_MESSAGES: Check if user sent N messages in M seconds
    const rapidRule = rules.find(
      (r) => r.type === "RAPID_MESSAGES" && r.enabled,
    );
    if (rapidRule) {
      const recentMessages = tracker.messages.filter(
        (ts) => now - ts < rapidRule.timewindow * 1000,
      );
      if (recentMessages.length >= rapidRule.threshold) {
        detections.push({
          triggered: true,
          rule: "RAPID_MESSAGES",
          details: {
            count: recentMessages.length,
            timewindow: rapidRule.timewindow,
            threshold: rapidRule.threshold,
          },
          action: rapidRule.action,
          duration: rapidRule.actionDuration,
        });
      }
    }

    // MENTION_FLOOD: Check mentions
    const mentionRule = rules.find(
      (r) => r.type === "MENTION_FLOOD" && r.enabled,
    );
    if (mentionRule && mentionCount > 0) {
      if (tracker.mentions >= mentionRule.threshold) {
        detections.push({
          triggered: true,
          rule: "MENTION_FLOOD",
          details: {
            count: tracker.mentions,
            threshold: mentionRule.threshold,
          },
          action: mentionRule.action,
          duration: mentionRule.actionDuration,
        });
        tracker.mentions = 0; // Reset after detection
      }
    }

    // LINK_FLOOD: Check links (not including invites)
    const linkRule = rules.find((r) => r.type === "LINK_FLOOD" && r.enabled);
    if (linkRule && linkCount > 0) {
      if (tracker.links >= linkRule.threshold) {
        detections.push({
          triggered: true,
          rule: "LINK_FLOOD",
          details: {
            count: tracker.links,
            threshold: linkRule.threshold,
          },
          action: linkRule.action,
          duration: linkRule.actionDuration,
        });
        tracker.links = 0; // Reset after detection
      }
    }

    // INVITE_LINK: Check for Discord invites
    const inviteRule = rules.find((r) => r.type === "INVITE_LINK" && r.enabled);
    if (inviteRule && inviteCount > 0) {
      detections.push({
        triggered: true,
        rule: "INVITE_LINK",
        details: { count: inviteCount },
        action: inviteRule.action,
        duration: inviteRule.actionDuration,
      });
    }

    // REPEATING_CHARS: Check for patterns like "AAAAAA"
    const repeatRule = rules.find(
      (r) => r.type === "REPEATING_CHARS" && r.enabled,
    );
    if (repeatRule) {
      const repeatingPattern = /(.)\1{5,}/; // 6+ same char
      if (repeatingPattern.test(message.content)) {
        detections.push({
          triggered: true,
          rule: "REPEATING_CHARS",
          details: {
            pattern: message.content.match(repeatingPattern)[0],
          },
          action: repeatRule.action,
          duration: repeatRule.actionDuration,
        });
      }
    }

    // CAPS_SPAM: Check if >60% caps (and message length > 5 chars)
    const capsRule = rules.find((r) => r.type === "CAPS_SPAM" && r.enabled);
    if (capsRule && message.content.length > 5) {
      const capsCount = (message.content.match(/[A-Z]/g) || []).length;
      const capsPercent = (capsCount / message.content.length) * 100;
      if (capsPercent >= 60) {
        detections.push({
          triggered: true,
          rule: "CAPS_SPAM",
          details: {
            capsPercent: Math.round(capsPercent),
          },
          action: capsRule.action,
          duration: capsRule.actionDuration,
        });
      }
    }

    return detections.length > 0 ? detections[0] : null;
  }

  cleanup() {
    const now = Date.now();
    for (const [key, tracker] of this.userMessages.entries()) {
      // Remove messages older than messageTimeout
      tracker.messages = tracker.messages.filter(
        (ts) => now - ts < this.messageTimeout,
      );

      // Remove tracker if no recent activity
      if (tracker.messages.length === 0) {
        this.userMessages.delete(key);
      }
    }
  }

  reset(guildId, userId) {
    const key = `${guildId}:${userId}`;
    this.userMessages.delete(key);
  }
}

module.exports = {
  SpamTracker,
};
