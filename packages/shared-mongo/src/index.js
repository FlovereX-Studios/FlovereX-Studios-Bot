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
