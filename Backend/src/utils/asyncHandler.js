/**
 * Wraps an async Express controller/middleware so any rejected promise
 * is automatically forwarded to the global error handler (`next(err)`).
 *
 * Keeps controllers clean without repeating try/catch boilerplate in every handler.
 *
 * Usage:
 *   router.get("/items", asyncHandler(getItemsController));
 *   // or wrap the exported controller function directly.
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;
