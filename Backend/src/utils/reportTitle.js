/**
 * Derives a short, readable interview plan title when the AI-generated title
 * is missing or an older database record does not yet have a `title` saved.
 *
 * Priority:
 *  1. Existing non-empty AI title (if not "Untitled Position")
 *  2. First meaningful role/heading phrase from `jobDescription`
 *  3. First meaningful phrase from `selfDescription`
 *  4. First meaningful line from `resume`
 *  5. Fallback: "Interview Prep Plan"
 */
function cleanSnippet(text) {
  if (!text || typeof text !== "string") return "";

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s#*•\-–—]+/, "").trim())
    .filter((line) => line.length >= 3);

  for (const line of lines) {
    // Strip common JD labels like "Job Title:", "Role:", "Position:"
    const stripped = line
      .replace(/^(job\s*title|role|position|title|looking\s*for|hiring\s*for)\s*[:\-–]\s*/i, "")
      .trim();

    if (stripped.length >= 3) {
      // Keep the title compact so report cards stay clean and readable
      const words = stripped.split(/\s+/).slice(0, 6).join(" ");
      return words.length > 48 ? `${words.slice(0, 45).trim()}...` : words;
    }
  }

  return "";
}

function deriveReportTitle({ title, jobDescription, selfDescription, resume } = {}) {
  const existing = typeof title === "string" ? title.trim() : "";
  if (existing && existing.toLowerCase() !== "untitled position") {
    return existing;
  }

  return (
    cleanSnippet(jobDescription) ||
    cleanSnippet(selfDescription) ||
    cleanSnippet(resume) ||
    "Interview Prep Plan"
  );
}

module.exports = { deriveReportTitle };
