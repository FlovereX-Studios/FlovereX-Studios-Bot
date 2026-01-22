const { Schema, model } = require("mongoose");

const releasenotes = new Schema({
  Updates: String, // stored with \n between lines
  Date: { type: Date, default: Date.now },
  Developer: String,
  Version: Number,
});

module.exports = model("releasenotes223qw4324232a2", releasenotes);
