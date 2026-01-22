const { Schema, model } = require("mongoose");

const settingsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  loggingEnabled: { type: Boolean, default: true },
  logChannel: { type: String, default: null },

  trelloEnabled: { type: Boolean, default: true },
  trelloChannel: { type: String, default: null },

  // auto-assign roles when a user joins
  autoRoles: { type: [String], default: [] },

  // welcome message configuration
  welcomeEnabled: { type: Boolean, default: true },
  welcomeChannel: { type: String, default: null },
  welcomeMessage: {
    type: String,
    default: null,
    maxlength: 2000,
  },
});

settingsSchema.index({ guildId: 1 });

module.exports = model("Settings", settingsSchema);
