/**
 * Custom operational error class for CareerForge API.
 *
 * Usage:
 *   throw new ApiError(404, "Interview report not found.");
 *   throw new ApiError(400, "Validation failed.", [{ field: "email", message: "Required" }]);
 *
 * `isOperational = true` marks expected errors (bad input, missing resource, rate limit, etc.)
 * so the global error handler knows it is safe to send the message to clients in production.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 404, 429, 500)
   * @param {string} message - Human-readable error message
   * @param {Array|null} [errors=null] - Optional structured validation/field errors
   * @param {boolean} [isOperational=true] - Whether this is an expected operational error
   */
  constructor(statusCode, message, errors = null, isOperational = true) {
    super(message);

    this.name = "ApiError";
    this.statusCode = statusCode;
    // Standard JSend-style status: "fail" for 4xx client errors, "error" for 5xx server errors
    this.status = String(statusCode).startsWith("4") ? "fail" : "error";
    this.errors = errors;
    this.isOperational = isOperational;

    // Preserve a clean stack trace pointing to where the error was thrown (not this constructor)
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
