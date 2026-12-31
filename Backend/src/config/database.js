const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

/**
 * Reuse the MongoDB connection across serverless invocations (Vercel)
 * and prevent opening duplicate connections during hot reloads.
 */
let cached = global._mongooseCache;
if (!cached) {
  cached = global._mongooseCache = { conn: null, promise: null };
}

async function connectToDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!process.env.MONGO_URI) {
    throw new ApiError(
      500,
      "MONGO_URI environment variable is not configured on the server."
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGO_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
      })
      .then((mongooseInstance) => {
        console.log("Connected to Database");
        return mongooseInstance;
      })
      .catch((err) => {
        // Reset cached promise so the next request can retry
        cached.promise = null;
        console.error("Database connection failed:", err.message);
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectToDB;
