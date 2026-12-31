require("dotenv").config();

// Only override DNS on local Windows dev where ISP DNS can block MongoDB SRV lookups.
// Cloud hosts like Render manage container DNS automatically.
if (process.platform === "win32" && !process.env.RENDER && !process.env.VERCEL) {
  try {
    const dns = require("node:dns");
    dns.setServers(["1.1.1.1"]);
  } catch {
    // Ignore if environment disallows custom DNS servers
  }
}

const app = require("./src/app");
const connectToDB = require("./src/config/database");

const PORT = process.env.PORT || 3000;

connectToDB().catch((err) => {
  console.error("Initial DB connection failed (will retry on request):", err.message);
});

const server = app.listen(PORT, "0.0.0.0", () => {
  const mode = process.env.NODE_ENV || "development";
  console.log(`Server is running on port ${PORT} (${mode} mode)`);
});

/**
 * Process-level safety nets for unhandled promise rejections and uncaught exceptions.
 */
process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);
  server.close(() => {
    process.exit(1);
  });
});

process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]", err);
  process.exit(1);
});

module.exports = app;
