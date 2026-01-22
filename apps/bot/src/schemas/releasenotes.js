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

const { Schema, model } = require("mongoose");

const releasenotes = new Schema({
  Updates: String, // stored with \n between lines
  Date: { type: Date, default: Date.now },
  Developer: String,
  Version: Number,
});

module.exports = model("releasenotes223qw4324232a2", releasenotes);
