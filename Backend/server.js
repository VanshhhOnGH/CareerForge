require("dotenv").config();

// Only override DNS on local Windows/dev environments where ISP DNS may block MongoDB SRV records.
// Never override DNS inside Vercel/serverless containers.
if (!process.env.VERCEL) {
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

// When run directly (`node server.js` / `nodemon server.js`), start the HTTP server.
// When imported by Vercel serverless runtime, only export `app` without calling `listen()`.
if (require.main === module) {
  connectToDB().catch((err) => {
    console.error("Initial DB connection failed (will retry on request):", err.message);
  });

  const server = app.listen(PORT, () => {
    const mode = process.env.NODE_ENV || "development";
    console.log(`Server is running on port ${PORT} (${mode} mode)`);
  });

  /**
   * Process-level safety nets for unhandled promise rejections and uncaught exceptions.
   * Only attached in standalone Node mode (not inside serverless containers).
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
}

module.exports = app;
