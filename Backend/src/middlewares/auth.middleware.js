const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const ApiError = require("../utils/ApiError")
const asyncHandler = require("../utils/asyncHandler")


/**
 * Verifies the JWT cookie, checks the logout blacklist, and attaches `req.user`.
 * Throws `ApiError(401)` for missing, blacklisted, or invalid tokens.
 */
const authUser = asyncHandler(async (req, res, next) => {

    const token = req.cookies.token

    if (!token) {
        throw new ApiError(401, "Authentication required. Please log in.")
    }

    const isTokenBlacklisted = await tokenBlacklistModel.findOne({
        token
    })

    if (isTokenBlacklisted) {
        throw new ApiError(401, "Your session has ended. Please log in again.")
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded

    next()
})


module.exports = { authUser }