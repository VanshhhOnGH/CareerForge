const dns = require('node:dns');
dns.setServers(['1.1.1.1']);
require("dotenv").config()
const app = require("./src/app")
const connectToDB = require("./src/config/database")

const PORT = process.env.PORT || 3000

connectToDB()

const server = app.listen(PORT, () => {
    const mode = process.env.NODE_ENV || "development"
    console.log(`Server is running on port ${PORT} (${mode} mode)`)
})

/**
 * Process-level safety nets for unhandled promise rejections and uncaught exceptions.
 * Prevents silent failures and ensures the server closes gracefully before exiting.
 */
process.on("unhandledRejection", (reason) => {
    console.error("[UNHANDLED REJECTION]", reason)
    server.close(() => {
        process.exit(1)
    })
})

process.on("uncaughtException", (err) => {
    console.error("[UNCAUGHT EXCEPTION]", err)
    process.exit(1)
})