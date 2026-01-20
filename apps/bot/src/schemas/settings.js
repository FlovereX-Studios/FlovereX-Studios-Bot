// Copyright 2025 _kazuzu
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
const { Schema, model } = require("mongoose");

const settingsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  loggingEnabled: { type: Boolean, default: true },
  logChannel: { type: String, default: null },

  trelloEnabled: { type: Boolean, default: true },
  trelloChannel: { type: String, default: null },

  // auto-assign roles when a user joins
  autoRoles: { type: [String], default: [] },
});

settingsSchema.index({ guildId: 1 });

module.exports = model("Settings", settingsSchema);
