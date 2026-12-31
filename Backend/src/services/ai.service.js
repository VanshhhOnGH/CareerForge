const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const ApiError = require("../utils/ApiError");

/**
 * Lazy-initialize the Gemini client so importing this module never throws
 * on serverless cold starts before environment variables are checked.
 */
let aiClient = null;
function getAiClient() {
  if (!process.env.GOOGLE_GENAI_API_KEY) {
    throw new ApiError(
      500,
      "GOOGLE_GENAI_API_KEY environment variable is not configured on the server."
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GOOGLE_GENAI_API_KEY,
    });
  }
  return aiClient;
}

/**
 * Free-tier Gemini model selection with distinct fallback families.
 *
 * `gemini-3.5-flash-lite` is the primary model (~1s latency on the free tier).
 * If it hits a temporary 503 high-demand spike or 429 rate limit, we automatically
 * fall back to `gemini-3.6-flash` and then `gemini-3.1-flash-lite` (different model pools).
 * You can override the primary model anytime using `GEMINI_MODEL` in `.env`.
 */
const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  PRIMARY_MODEL,
  "gemini-3.6-flash",
  "gemini-3.1-flash-lite",
].filter((model, index, arr) => arr.indexOf(model) === index);

/**
 * Helper to detect transient network/quota errors where trying a fallback model is worthwhile.
 */
function isRetryableError(err) {
  const msg = err?.message || "";
  return (
    err?.status === 429 ||
    err?.status === 503 ||
    err?.status === 404 ||
    /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|network|unavailable/i.test(msg)
  );
}

/**
 * Calls Gemini `generateContent` with automatic fallback/retry on transient failures
 * so occasional free-tier hiccups or `fetch failed` errors recover gracefully.
 */
async function callGeminiWithFallback({ contents, responseJsonSchema, timeoutMs = 25000 }) {
  let lastError;

  for (const model of FALLBACK_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await getAiClient().models.generateContent({
        model,
        contents,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema,
          httpOptions: {
            signal: controller.signal,
          },
        },
      });

      if (!response?.text) {
        throw new Error("Empty response received from Gemini AI.");
      }

      return response.text;
    } catch (err) {
      lastError = err;
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[AI] Model "${model}" failed: ${err.message}`);
      }
      if (!isRetryableError(err)) {
        break;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

const interviewReportSchema = z.object({
  title: z
    .string()
    .describe(
      "A concise 2 to 5 word target job title or role derived from the job description, self description, or resume (e.g. 'Senior Frontend Engineer', 'MERN Stack Developer')"
    ),
  matchScore: z
    .number()
    .describe(
      "A score between 0 and 100 indicating how well the candidate's profile matches the job description"
    ),
  technicalQuestions: z
    .array(
      z.object({
        question: z.string().describe("The technical question that can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z
          .string()
          .describe("How to answer this question, what points to cover, what approach to take etc."),
      })
    )
    .describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
  behavioralQuestions: z
    .array(
      z.object({
        question: z.string().describe("The behavioral question that can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z
          .string()
          .describe("How to answer this question, what points to cover, what approach to take etc."),
      })
    )
    .describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
  skillGaps: z
    .array(
      z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z
          .enum(["low", "medium", "high"])
          .describe(
            "The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances"
          ),
      })
    )
    .describe("List of skill gaps in the candidate's profile along with their severity"),
  preparationPlan: z
    .array(
      z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z
          .string()
          .describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z
          .array(z.string())
          .describe("List of tasks to be done on this day to follow the preparation plan"),
      })
    )
    .describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
});

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
  const prompt = `You are an expert technical interviewer and career coach.

Analyze the candidate's resume, self-description and job description.

Generate the following:

1. title: A clean, concise 2-5 word role title (e.g., "Frontend React Developer", "Backend Node.js Engineer") based on the job description, resume, or self-description. Never return "Untitled Position".

2. matchScore: A realistic score between 0 and 100.

3. technicalQuestions: At least 5 technical interview questions with their intention and detailed answers.

4. behavioralQuestions: At least 5 behavioral questions with their intention and sample answers.

5. skillGaps: Identify missing or weak skills based on the job requirements.

6. preparationPlan: A practical 7-day preparation plan with at least 2 tasks per day.

Do not return empty arrays.

IMPORTANT:
Follow the exact JSON structure defined in the response schema.

Candidate Resume:
${resume}

Self Description:
${selfDescription}

Job Description:
${jobDescription}
`;

  const responseText = await callGeminiWithFallback({
    contents: prompt,
    responseJsonSchema: z.toJSONSchema(interviewReportSchema, { target: "openapi-3.0" }),
  });

  const result = JSON.parse(responseText);
  const validatedResult = interviewReportSchema.parse(result);

  if (process.env.NODE_ENV !== "production") {
    console.log("AI GENERATED REPORT:", validatedResult.title, "| Match:", validatedResult.matchScore);
  }

  return validatedResult;
}

/**
 * Escapes HTML special characters so candidate resume text never breaks the layout.
 */
function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Normalizes a profile handle or email into a safe clickable href.
 */
function safeHref(url = "") {
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  if (/^mailto:/i.test(trimmed) || /^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes("@") && !trimmed.includes("/")) return `mailto:${trimmed}`;
  return `https://${trimmed}`;
}

/**
 * Builds clean, classic, ATS-friendly single-page resume HTML matching your preferred layout:
 *  - Centered uppercase name & contact details/links with a dark bottom rule
 *  - Short summary paragraph
 *  - 2-column Technical Skills grid
 *  - Experience / Technical Projects with right-aligned dates, italic stack line, and bullets
 *  - Education & Certifications / Achievements
 */
function buildResumeHtml(data) {
  const contactParts = [];
  if (data.location) contactParts.push(escapeHtml(data.location));
  if (data.phone) contactParts.push(escapeHtml(data.phone));
  if (data.email) {
    contactParts.push(
      `<a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a>`
    );
  }

  const linkParts = (data.links || [])
    .filter((item) => item?.label)
    .map((item) => {
      const href = safeHref(item.url || item.label);
      return href
        ? `<a href="${escapeHtml(href)}">${escapeHtml(item.label)}</a>`
        : escapeHtml(item.label);
    });

  const skillsHtml = (data.skills || [])
    .filter((s) => s?.category && s?.items)
    .map(
      (s) =>
        `<div class="skill-item"><strong>${escapeHtml(s.category)}:</strong> ${escapeHtml(s.items)}</div>`
    )
    .join("");

  const renderEntries = (entries = []) =>
    entries
      .filter((e) => e?.title)
      .map(
        (e) => `
        <div class="entry">
          <div class="entry-header">
            <div class="entry-title">${escapeHtml(e.title)}</div>
            ${e.date ? `<div class="entry-date">${escapeHtml(e.date)}</div>` : ""}
          </div>
          ${e.subtitle ? `<div class="entry-subtitle">${escapeHtml(e.subtitle)}</div>` : ""}
          ${
            Array.isArray(e.bullets) && e.bullets.length > 0
              ? `<ul class="entry-bullets">${e.bullets
                  .filter(Boolean)
                  .map((b) => `<li>${escapeHtml(b)}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>`
      )
      .join("");

  const educationHtml = (data.education || [])
    .filter((ed) => ed?.degree)
    .map(
      (ed) => `
      <div class="entry">
        <div class="entry-header">
          <div class="entry-title">${escapeHtml(ed.degree)}</div>
          ${ed.date ? `<div class="entry-date">${escapeHtml(ed.date)}</div>` : ""}
        </div>
        ${ed.institution ? `<div class="entry-inst">${escapeHtml(ed.institution)}</div>` : ""}
        ${ed.details ? `<div class="entry-details">${escapeHtml(ed.details)}</div>` : ""}
      </div>`
    )
    .join("");

  const certsHtml = (data.certifications || [])
    .filter((c) => c?.text || c?.label)
    .map((c) =>
      c.label
        ? `<li><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.text || "")}</li>`
        : `<li>${escapeHtml(c.text || "")}</li>`
    )
    .join("");

  const experienceSection =
    Array.isArray(data.experience) && data.experience.length > 0
      ? `<section><h2>EXPERIENCE</h2>${renderEntries(data.experience)}</section>`
      : "";

  const projectsSection =
    Array.isArray(data.projects) && data.projects.length > 0
      ? `<section><h2>TECHNICAL PROJECTS</h2>${renderEntries(data.projects)}</section>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.fullName || "Resume")}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 13mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #1f2937;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 9pt;
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    header {
      text-align: center;
      padding-bottom: 7px;
      border-bottom: 1.5px solid #1f2937;
      margin-bottom: 9px;
    }
    h1 {
      margin: 0 0 3px 0;
      font-size: 18pt;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      color: #111827;
    }
    .contact-line {
      font-size: 8.4pt;
      color: #4b5563;
      margin: 1px 0;
    }
    .contact-line a {
      color: #2563eb;
      text-decoration: none;
    }
    .summary {
      margin: 0 0 9px 0;
      font-size: 8.85pt;
      line-height: 1.38;
      color: #1f2937;
    }
    section {
      margin-bottom: 9px;
    }
    h2 {
      margin: 0 0 5px 0;
      padding-bottom: 2px;
      font-size: 9.7pt;
      font-weight: 700;
      letter-spacing: 0.3px;
      text-transform: uppercase;
      color: #111827;
      border-bottom: 1px solid #cbd5e1;
    }
    .skills-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 18px;
      row-gap: 3px;
    }
    .skill-item {
      font-size: 8.75pt;
      line-height: 1.32;
      color: #1f2937;
    }
    .skill-item strong {
      color: #111827;
    }
    .entry {
      margin-bottom: 6px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .entry:last-child {
      margin-bottom: 0;
    }
    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
    }
    .entry-title {
      font-size: 9.1pt;
      font-weight: 700;
      color: #111827;
    }
    .entry-date {
      font-size: 8.2pt;
      color: #4b5563;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .entry-subtitle {
      font-size: 8.2pt;
      font-style: italic;
      color: #4b5563;
      margin: 1px 0 2px 0;
    }
    .entry-inst {
      font-size: 8.75pt;
      color: #374151;
      margin: 1px 0 2px 0;
    }
    .entry-details {
      font-size: 8.2pt;
      color: #4b5563;
      line-height: 1.32;
    }
    .entry-bullets,
    .cert-list {
      margin: 2px 0 0 0;
      padding-left: 16px;
    }
    .entry-bullets li,
    .cert-list li {
      font-size: 8.7pt;
      line-height: 1.33;
      margin-bottom: 1.5px;
      color: #1f2937;
    }
    .cert-list li strong {
      color: #111827;
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(data.fullName || "")}</h1>
    ${contactParts.length ? `<div class="contact-line">${contactParts.join(" | ")}</div>` : ""}
    ${linkParts.length ? `<div class="contact-line">${linkParts.join(" | ")}</div>` : ""}
  </header>

  ${data.summary ? `<p class="summary">${escapeHtml(data.summary)}</p>` : ""}

  ${
    skillsHtml
      ? `<section><h2>TECHNICAL SKILLS</h2><div class="skills-grid">${skillsHtml}</div></section>`
      : ""
  }

  ${experienceSection}
  ${projectsSection}

  ${
    educationHtml
      ? `<section><h2>EDUCATION</h2>${educationHtml}</section>`
      : ""
  }

  ${
    certsHtml
      ? `<section><h2>CERTIFICATIONS &amp; ACHIEVEMENTS</h2><ul class="cert-list">${certsHtml}</ul></section>`
      : ""
  }
</body>
</html>`;
}

/**
 * Converts HTML into a strictly single-page A4 PDF using Puppeteer.
 *
 * Key optimizations to prevent Puppeteer 30000ms timeouts:
 *  - Blocks external network requests (e.g. Google Fonts / CDN assets) that stall rendering.
 *  - Uses `waitUntil: "domcontentloaded"` instead of `networkidle0`.
 *  - Gently scales down ONLY if rendered content exceeds 1 A4 page height so the layout stays intact.
 *  - Always closes the browser inside `finally` to prevent leaked Chromium processes.
 */
/**
 * Launches a headless browser compatible with both:
 *  - Local development (`puppeteer` with bundled Chrome)
 *  - Vercel serverless (`puppeteer-core` + `@sparticuz/chromium-min`)
 */
const DEFAULT_CHROMIUM_PACK_URL =
  process.env.CHROMIUM_PACK_URL ||
  "https://github.com/Sparticuz/chromium/releases/download/v158.0.1/chromium-v158.0.1-pack.x64.tar";

async function launchBrowser() {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = require("@sparticuz/chromium-min");
    const puppeteerCore = require("puppeteer-core");
    return puppeteerCore.launch({
      args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(DEFAULT_CHROMIUM_PACK_URL),
      headless: chromium.headless,
    });
  }

  const puppeteer = require("puppeteer");
  return puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  });
}

async function generatePdfFromHtml(htmlContent) {
  let browser;

  try {
    browser = await launchBrowser();

    const page = await browser.newPage();
    page.setDefaultTimeout(20000);

    // Abort external HTTP(S) requests so missing/slow fonts or CDNs never cause timeouts
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const url = req.url();
      if (url.startsWith("http://") || url.startsWith("https://")) {
        req.abort();
      } else {
        req.continue();
      }
    });

    // A4 printable area at 96dpi with 10mm top/bottom and 13mm left/right margins
    const printableWidthPx = 695; // ~184mm
    const printableHeightPx = 1047; // ~277mm

    await page.setViewport({
      width: printableWidthPx,
      height: printableHeightPx,
      deviceScaleFactor: 1,
    });

    await page.setContent(htmlContent, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });

    // Measure actual rendered height and scale down gently ONLY if content exceeds 1 A4 page
    const scaleFactor = await page.evaluate((maxHeight) => {
      const bodyHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      if (bodyHeight <= maxHeight) {
        return 1;
      }
      return Math.max(0.6, (maxHeight / bodyHeight) * 0.97);
    }, printableHeightPx);

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      scale: scaleFactor,
      pageRanges: "1",
      margin: {
        top: "10mm",
        bottom: "10mm",
        left: "13mm",
        right: "13mm",
      },
      timeout: 20000,
    });

    return pdfBuffer;
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
  const resumeDataSchema = z.object({
    fullName: z.string().describe("Candidate full name exactly as provided in the resume"),
    location: z.string().describe("City, State, Country from resume, or empty string if missing"),
    phone: z.string().describe("Phone number exactly as provided in the resume, or empty string if missing"),
    email: z.string().describe("Email address exactly as provided in the resume, or empty string if missing"),
    links: z
      .array(
        z.object({
          label: z.string().describe("Short display text like linkedin.com/in/name, github.com/username, or portfolio domain"),
          url: z.string().describe("Full URL with https://"),
        })
      )
      .describe("Personal links such as LinkedIn, GitHub, Portfolio from the resume"),
    summary: z
      .string()
      .describe("Concise 3-4 line professional summary tailored to the job description using the candidate's real background"),
    skills: z
      .array(
        z.object({
          category: z.string().describe("Skill category like Frontend, Backend, Databases, Auth & Cloud, Languages & Logic, Tools"),
          items: z.string().describe("Comma-separated skills from the candidate profile"),
        })
      )
      .describe("Grouped technical skills (typically 4 to 6 concise categories)"),
    experience: z
      .array(
        z.object({
          title: z.string().describe("Job Title | Company Name"),
          date: z.string().describe("Date range exactly from resume"),
          subtitle: z.string().describe("Location or key tech stack"),
          bullets: z.array(z.string()).describe("Concise impact-focused bullet points"),
        })
      )
      .describe("Work experience entries if present in the resume; empty array if none"),
    projects: z
      .array(
        z.object({
          title: z.string().describe("Project Name | Short Descriptor"),
          date: z.string().describe("Date range exactly from resume, or empty string"),
          subtitle: z.string().describe("Tech stack used"),
          bullets: z.array(z.string()).describe("Concise technical bullet points"),
        })
      )
      .describe("Technical projects from the resume"),
    education: z
      .array(
        z.object({
          degree: z.string().describe("Degree name"),
          date: z.string().describe("Graduation year or date range"),
          institution: z.string().describe("University/College and location"),
          details: z.string().describe("Relevant coursework, CGPA, or honors if present"),
        })
      )
      .describe("Education entries from the resume"),
    certifications: z
      .array(
        z.object({
          label: z.string().describe("Short bold title of certification or achievement"),
          text: z.string().describe("One-line description"),
        })
      )
      .describe("Certifications and achievements from the resume; empty array if none"),
  });

  const prompt = `Extract and lightly tailor the candidate's resume into a clean, classic, ATS-friendly SINGLE-PAGE resume.

Candidate Resume:
${resume}

Self Description:
${selfDescription}

Job Description:
${jobDescription}

STRICT RULES:
1. Preserve ALL real personal details EXACTLY as provided in the candidate resume (full name, location, phone number, email, LinkedIn, GitHub, portfolio, real project names, real dates, real university, real certifications). NEVER invent fake contact details, companies, or degrees.
2. Do not rewrite everything drastically — keep the content close to the original resume, only lightly tailoring the summary and bullet wording for the job description.
3. Keep bullets concise so the entire resume fits cleanly on 1 A4 page without leaving space of the A4 size, it must cover whole page.
4. Return empty arrays for sections not present in the candidate's resume (e.g. experience if they only have projects).
`;

  const responseText = await callGeminiWithFallback({
    contents: prompt,
    responseJsonSchema: z.toJSONSchema(resumeDataSchema, { target: "openapi-3.0" }),
  });

  const jsonContent = JSON.parse(responseText);
  const validated = resumeDataSchema.parse(jsonContent);
  const html = buildResumeHtml(validated);

  const pdfBuffer = await generatePdfFromHtml(html);

  return pdfBuffer;
}

module.exports = { generateInterviewReport, generateResumePdf, generatePdfFromHtml, buildResumeHtml };
