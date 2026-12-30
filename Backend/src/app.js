const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const { notFoundHandler, errorHandler } = require("./middlewares/error.middleware")

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}))

/* Health check route (useful for testing & production monitoring) */
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "ok",
        environment: process.env.NODE_ENV || "development"
    })
})

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

/* Error handling middlewares (must be registered AFTER all routes) */
app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app