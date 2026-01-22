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

const mongoose = require("mongoose");

const DEFAULT_OPTIONS = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
};

let cachedConnectionPromise = null;

async function connectToDatabase(uri, options = {}) {
  if (!uri) {
    throw new Error("Missing MongoDB connection URI.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedConnectionPromise) {
    cachedConnectionPromise = mongoose.connect(uri, {
      ...DEFAULT_OPTIONS,
      ...options,
    });
  }

  return cachedConnectionPromise;
}

function getConnection() {
  return mongoose.connection;
}

async function disconnect() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    cachedConnectionPromise = null;
  }
}

module.exports = {
  connectToDatabase,
  getConnection,
  disconnect,
};
