# CareerForge

**AI-powered interview preparation platform & single-page tailored resume generator.**

Live App: [https://careerforge-lilac-eta.vercel.app](https://careerforge-lilac-eta.vercel.app)  
Backend API: [https://careerforge-umhd.onrender.com](https://careerforge-umhd.onrender.com) ([Health Check](https://careerforge-umhd.onrender.com/api/health))

Paste a target job description, upload your resume PDF (or enter a short self-description), and CareerForge generates a structured interview strategy—complete with a match score, technical & behavioral questions, skill-gap severity breakdown, a 7-day preparation roadmap, and a clean single-page ATS-friendly PDF resume.

---

## Features

- **Personalized Interview Strategy** — Generates a concise role title, realistic match score (`0–100%`), technical & behavioral questions with interviewer intention and model answers, prioritized skill gaps (`low` / `medium` / `high`), and a 7-day preparation roadmap.
- **Single-Page Tailored Resume PDF** — Extracts and lightly tailors your real personal details, skills, projects/experience, education, and certifications into a classic ATS-friendly layout rendered to **exactly 1 A4 page** using Puppeteer.
- **Fast, Resilient Free-Tier Gemini Integration** — Uses `gemini-3.5-flash-lite` as the primary model with automatic fallback across distinct free-tier pools (`gemini-3.6-flash` → `gemini-3.1-flash-lite`) and request timeouts to handle temporary spikes or network errors.
- **Manage Saved Plans** — Browse your recent interview plans in a compact horizontal carousel with scroll controls, automatic titles (even for older reports), and per-report delete support.
- **Authentication & Security** — JWT authentication stored in HTTP-only cookies, bcrypt password hashing, logout token blacklisting, per-user ownership checks on all report and PDF endpoints, and MongoDB ObjectId validation.
- **Development & Production Error Handling** — Centralized Express error middleware (`ApiError`, `asyncHandler`, `error.middleware.js`) that normalizes Mongoose, Multer, JWT, Zod, Puppeteer, and Gemini errors. Full stack traces are exposed in development and hidden in production. On the frontend, a global `ErrorBoundary`, dismissible `ErrorBanner`, Blob error parser (for PDF downloads), and 404 page handle failures cleanly.
- **Modern Dark UI** — Obsidian-and-violet interface with ambient lighting, framed cards, responsive layouts, dedicated **Privacy Policy**, **Terms of Service**, and **Help Center** (FAQ) pages, and quick Logout access.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, React Router 7, Axios, Sass (SCSS) |
| **Backend** | Node.js, Express 5, Mongoose 9, MongoDB |
| **AI & Validation** | Google Gemini API (`@google/genai`), Zod 4 |
| **PDF Processing** | `pdf-parse` (resume extraction), Puppeteer (1-page A4 PDF generation) |
| **Auth & Uploads** | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, Multer (in-memory, 3MB PDF limit) |
| **Deployment** | Frontend on Vercel, Backend on Render (`render.yaml`) |

---

## Project Structure

```text
CareerForge/
├── render.yaml                        # Render Blueprint config for Backend web service
├── Backend/
│   ├── server.js                      # Entry point, DB connection & process safety nets
│   └── src/
│       ├── app.js                     # Express app, CORS, routes, health check & error handlers
│       ├── config/
│       │   └── database.js            # Cached MongoDB connection
│       ├── controllers/
│       │   ├── auth.controller.js     # Register, login, logout, get-me (cross-site cookies in prod)
│       │   └── interview.controller.js# Generate, list, get, delete reports & export PDF
│       ├── middlewares/
│       │   ├── auth.middleware.js     # JWT cookie & blacklist verification
│       │   ├── error.middleware.js    # 404 & global dev/prod error handler
│       │   └── file.middleware.js     # Multer in-memory upload config (3MB max)
│       ├── models/
│       │   ├── user.model.js
│       │   ├── blacklist.model.js
│       │   └── interviewReport.model.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   └── interview.routes.js
│       ├── services/
│       │   └── ai.service.js          # Gemini fallback calls, HTML resume template & Puppeteer PDF
│       └── utils/
│           ├── ApiError.js            # Custom operational error class
│           ├── asyncHandler.js        # Async controller error forwarder
│           └── reportTitle.js         # Fallback title derivation helper
└── Frontend/
    ├── vercel.json                    # SPA rewrite rules for React Router on Vercel
    ├── index.html
    └── src/
        ├── App.jsx                    # ErrorBoundary + Auth & Interview providers
        ├── app.routes.jsx             # App routes + 404 fallback
        ├── style.scss                 # Global design tokens & shared styles
        ├── components/
        │   ├── ErrorBanner.jsx        # Reusable inline alert banner
        │   ├── ErrorBoundary.jsx      # Global React crash fallback
        │   ├── NotFoundPage.jsx       # 404 page
        │   └── status.scss
        ├── utils/
        │   └── apiError.js            # Axios JSON & Blob error parser
        └── features/
            ├── auth/                  # Login, Register, Protected route, AuthContext
            ├── interview/             # Home (creator + carousel), Interview result page
            └── info/                  # Privacy Policy, Terms of Service, Help Center
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+ (recommended v20+)
- **MongoDB** database (local or MongoDB Atlas)
- **Google Gemini API key** (free tier works via [Google AI Studio](https://aistudio.google.com/))

### 1. Clone the repository

```bash
git clone https://github.com/VanshhhOnGH/CareerForge.git
cd CareerForge
```

### 2. Configure & start the Backend

```bash
cd Backend
npm install
```

Create a `.env` file inside `Backend/`:

```env
GOOGLE_GENAI_API_KEY=your_gemini_api_key
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_strong_jwt_secret

# Optional overrides
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the backend dev server:

```bash
npm run dev
```

The API will run at `http://localhost:3000` (health check: `GET /api/health`).

### 3. Configure & start the Frontend

Open a new terminal:

```bash
cd Frontend
npm install
```

Optional: create `Frontend/.env` if your backend runs on a different URL:

```env
VITE_API_URL=http://localhost:3000
```

Start the Vite dev server:

```bash
npm run dev
```

The app will open at `http://localhost:5173`.

---

## API Overview

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server status & environment |

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Create account & set auth cookie |
| `POST` | `/login` | Public | Sign in & set auth cookie |
| `GET` | `/logout` | Public | Blacklist token & clear auth cookie |
| `GET` | `/get-me` | Private | Get logged-in user details |

### Interviews (`/api/interview`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/` | Private | Generate interview report (`multipart/form-data`: `jobDescription`, `selfDescription`, optional PDF `resume` up to 3MB) |
| `GET` | `/` | Private | Get all interview plans for the logged-in user |
| `GET` | `/report/:interviewId` | Private | Get a single interview report by ID |
| `POST` | `/resume/pdf/:interviewReportId` | Private | Generate and download a 1-page tailored resume PDF |
| `DELETE` | `/:interviewId` | Private | Delete a saved interview report |

---

## Deployment

### Backend — Render
The root [render.yaml](render.yaml) configures the Backend as a Render Web Service:
- **Root Directory:** `Backend`
- **Build Command:** `npm install && npx puppeteer browsers install chrome`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `PUPPETEER_CACHE_DIR=/opt/render/project/.cache/puppeteer`
  - `MONGO_URI`
  - `JWT_SECRET`
  - `GOOGLE_GENAI_API_KEY`
  - `CLIENT_URL` (your Vercel frontend URL; supports comma-separated origins)
  - `GEMINI_MODEL=gemini-3.5-flash-lite`

> **Note:** Render's free tier sleeps after ~15 minutes of inactivity, so the first request after waking up may take 30–50 seconds.

### Frontend — Vercel
- **Root Directory:** `Frontend`
- [Frontend/vercel.json](Frontend/vercel.json) rewrites all routes to `/index.html` so React Router paths (e.g. `/login`, `/interview/:id`) work on page refresh.
- **Environment Variable:**
  - `VITE_API_URL=https://careerforge-umhd.onrender.com` (enable for both **Production** and **Preview** environments, then redeploy so Vite bakes it into the build).

---

## Production Build & Scripts

**Frontend (`Frontend/`):**
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run ESLint

**Backend (`Backend/`):**
- `npm run dev` — Start server with nodemon
- `npm start` — Run server in production (`node server.js`)

> **Note:** In production (`NODE_ENV=production`), error responses hide stack traces, auth cookies automatically switch to `sameSite: "none"` + `secure: true` for cross-origin Vercel → Render authentication, and `CLIENT_URL` controls allowed CORS origins.

---

## Error Handling Behavior

- **Development (`NODE_ENV=development`)**: Logs detailed error metadata to the server console and returns JSON including `stack` and validation `errors`. Frontend `ErrorBoundary` displays the caught error message for quick debugging.
- **Production (`NODE_ENV=production`)**: Exposes safe messages only for operational errors (`4xx`, quota limits, timeouts, etc.) and hides internal details for unexpected `500` errors.

---

## Author

Built by **Vansh Kumar** — [GitHub](https://github.com/VanshhhOnGH)
