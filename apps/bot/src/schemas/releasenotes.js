// Copyright 2025 _kazuzu
//
// Licensed under the Apache License, Version 2.0 (the "License");
// You may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// events/client/interactionCreate.js

const { Schema, model } = require("mongoose");

const releasenotes = new Schema({
  Updates: String, // stored with \n between lines
  Date: { type: Date, default: Date.now },
  Developer: String,
  Version: Number,
});

module.exports = model("releasenotes223qw4324232a2", releasenotes);
