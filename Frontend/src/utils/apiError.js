/**
 * Extracts a clean, human-readable error message from Axios or JS errors.
 *
 * Handles:
 *  - Standard JSON API errors returned by the backend (`{ message, errors }`)
 *  - Blob API errors (e.g. when PDF download fails with `responseType: "blob"`)
 *  - Network errors / offline / server down
 *  - Request timeouts
 *
 * Logs full error details in development mode only so production consoles stay clean.
 *
 * @param {any} error
 * @param {string} [fallback="Something went wrong. Please try again."]
 * @returns {Promise<string>}
 */
export async function parseApiError(error, fallback = "Something went wrong. Please try again.") {
  if (import.meta.env.DEV) {
    console.error("[API ERROR][DEV]", error);
  }

  if (!error) return fallback;

  // Axios error with a server response
  if (error.response) {
    const { data, status } = error.response;

    // When a blob request (like PDF download) fails, Axios wraps the JSON error in a Blob
    if (typeof Blob !== "undefined" && data instanceof Blob) {
      try {
        const text = await data.text();
        const json = JSON.parse(text);
        if (json?.message) return json.message;
      } catch {
        // Ignore parse failures and fall back to status-based message
      }
    }

    if (data?.message) {
      return data.message;
    }

    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 404) return "The requested resource could not be found.";
    if (status === 429) return "Too many requests. Please wait a moment and try again.";
    if (status >= 500) return "Server error. Please try again in a moment.";
  }

  // Request timeout
  if (error.code === "ECONNABORTED") {
    return "The request took too long and timed out. Please try again.";
  }

  // Server unreachable / CORS / offline
  if (error.request && !error.response) {
    return "Unable to connect to the server. Please check that the backend is running.";
  }

  return error.message || fallback;
}
