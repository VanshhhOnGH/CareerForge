const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const mongoose = require("mongoose");
const connectToDB = require("./config/database");
const asyncHandler = require("./utils/asyncHandler");
const { notFoundHandler, errorHandler } = require("./middlewares/error.middleware");

const app = express();

// Trust Vercel / reverse-proxy headers so secure cookies and client IPs work properly
app.set("trust proxy", 1);

/**
 * Build allowed CORS origins list.
 * Supports comma-separated origins in `CLIENT_URL`, strips trailing slashes,
 * and adds `https://` automatically if a hostname was entered without a protocol.
 * Example: CLIENT_URL=https://my-frontend.vercel.app,http://localhost:5173
 */
function normalizeOrigin(raw = "") {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed.toLowerCase();
  return `https://${trimmed.toLowerCase()}`;
}

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

// Allow this project's own Vercel preview URLs without opening CORS to unrelated sites
const ownVercelPreviewPattern =
  /^https:\/\/careerforge-[a-z0-9-]+-vanshhhonghs-projects\.vercel\.app$/i;

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, Postman, health checks) with no Origin header
      if (!origin) return callback(null, true);

      const normalized = origin.trim().replace(/\/+$/, "").toLowerCase();
      if (allowedOrigins.includes(normalized) || ownVercelPreviewPattern.test(normalized)) {
        return callback(null, true);
      }

      // Log blocked origin for quick debugging in Vercel logs without throwing a 500 error
      console.warn("[CORS BLOCKED]", { origin: normalized, allowedOrigins });
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* Friendly root route so visiting the backend URL directly returns 200 */
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    name: "CareerForge API",
    status: "ok",
    health: "/api/health",
  });
});

/* Prevent browsers requesting /favicon.ico from logging noisy 404/500 errors */
app.get("/favicon.ico", (req, res) => {
  res.status(204).end();
});

/* Health check route (DB-free so it stays fast even during cold starts) */
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    platform: process.env.VERCEL ? "vercel" : "node",
    dbConnected: mongoose.connection.readyState === 1,
  });
});

/* Ensure MongoDB is connected before running database-backed API routes */
const ensureDB = asyncHandler(async (req, res, next) => {
  await connectToDB();
  next();
});

/* require all the routes here */
const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/interview.routes");

/* using all the routes here */
app.use("/api/auth", ensureDB, authRouter);
app.use("/api/interview", ensureDB, interviewRouter);

/* Error handling middlewares (must be registered AFTER all routes) */
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
