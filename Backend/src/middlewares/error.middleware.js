const multer = require("multer");
const { ZodError } = require("zod");
const ApiError = require("../utils/ApiError");

/**
 * Middleware for unmatched API routes (404 Not Found).
 * Must be registered AFTER all valid routes and BEFORE `errorHandler`.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Converts known library/runtime errors (Mongoose, JWT, Multer, Zod, Gemini, Puppeteer)
 * into clean, consistent `ApiError` instances with appropriate HTTP status codes.
 */
function normalizeError(err) {
  // Already a normalized ApiError
  if (err instanceof ApiError) {
    return err;
  }

  // Mongoose invalid ObjectId (e.g. /api/interview/report/not-an-id)
  if (err.name === "CastError") {
    return new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(400, "Database validation failed.", errors);
  }

  // MongoDB duplicate key error (e.g. duplicate email or username)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const fieldLabel = fields.length > 0 ? fields.join(", ") : "field";
    return new ApiError(
      409,
      `An account or record already exists with that ${fieldLabel}.`
    );
  }

  // Multer file upload errors (file too large, unexpected field, etc.)
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return new ApiError(400, "Uploaded file is too large. Maximum allowed size is 3MB.");
    }
    return new ApiError(400, `File upload error: ${err.message}`);
  }

  // JWT verification/expiration errors
  if (err.name === "JsonWebTokenError") {
    return new ApiError(401, "Invalid authentication token. Please log in again.");
  }
  if (err.name === "TokenExpiredError") {
    return new ApiError(401, "Your session has expired. Please log in again.");
  }

  // Zod schema validation errors (typically AI response did not match expected schema)
  if (err instanceof ZodError) {
    const errors = (err.issues || []).map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return new ApiError(502, "AI service returned an unexpected format. Please try again.", errors);
  }

  // Puppeteer PDF rendering timeout
  if (err.name === "TimeoutError" || /Timed out after waiting/i.test(err.message || "")) {
    return new ApiError(
      504,
      "PDF generation timed out while rendering your resume. Please try again."
    );
  }

  // Google Gemini API / network fetch failures
  const message = err.message || "";
  if (err.status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
    return new ApiError(
      429,
      "AI service rate limit reached (free tier limit). Please wait a moment and try again."
    );
  }
  if (err.status === 503 || /UNAVAILABLE|high demand/i.test(message)) {
    return new ApiError(
      503,
      "AI service is temporarily busy. Please try again in a few seconds."
    );
  }
  if (err.status === 404 && /model/i.test(message)) {
    return new ApiError(
      502,
      "Configured AI model is unavailable. Please check the server AI model configuration."
    );
  }
  if (/fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|network/i.test(message)) {
    return new ApiError(
      503,
      "Unable to reach the AI service right now. Please check your internet connection and try again."
    );
  }

  // Fallback for unknown/unexpected programming errors (non-operational)
  const statusCode = err.statusCode || err.status || 500;
  return new ApiError(
    typeof statusCode === "number" ? statusCode : 500,
    message || "Something went wrong on the server.",
    null,
    false
  );
}

/**
 * Sends detailed error information during development so developers can debug quickly.
 */
function sendErrorDev(err, res) {
  console.error("[ERROR][DEV]", {
    name: err.name,
    statusCode: err.statusCode,
    message: err.message,
    errors: err.errors,
    stack: err.stack,
  });

  res.status(err.statusCode).json({
    success: false,
    status: err.status,
    statusCode: err.statusCode,
    message: err.message,
    ...(err.errors ? { errors: err.errors } : {}),
    stack: err.stack,
  });
}

/**
 * Sends safe, sanitized error responses in production.
 * Operational errors expose their intended message; unexpected bugs return a generic 500.
 */
function sendErrorProd(err, res) {
  // Log full error details internally for server monitoring/debugging
  console.error("[ERROR][PROD]", {
    statusCode: err.statusCode,
    isOperational: err.isOperational,
    message: err.message,
  });

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // Hide internal details/stack traces for unexpected server bugs
  return res.status(500).json({
    success: false,
    status: "error",
    message: "Internal server error. Please try again later.",
  });
}

/**
 * Global Express error-handling middleware.
 * Must have 4 parameters `(err, req, res, next)` so Express recognizes it as an error handler.
 */
function errorHandler(err, req, res, next) {
  // If headers were already sent (e.g. partial streaming response), delegate to Express default
  if (res.headersSent) {
    return next(err);
  }

  const normalized = normalizeError(err);
  const env = process.env.NODE_ENV || "development";

  if (env === "production") {
    return sendErrorProd(normalized, res);
  }

  return sendErrorDev(normalized, res);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
