# HireWise AI — Intelligent Candidate Screening & Recruitment Automation System

HireWise AI is a full-stack AI recruitment platform built with React, TypeScript, Tailwind CSS, Three.js, Framer Motion, Recharts, Express, Drizzle ORM, PostgreSQL, Firebase Authentication, and the Google Gemini Interactions API.

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Three.js 3D Neural Core + Recharts analytics + jsPDF report export.
- **Backend**: Node.js + Express (`server.ts`) with PDF (`unpdf`) and DOCX (`mammoth`) text extraction, multipart upload validation, RBAC middleware, and Gemini AI agent orchestration.
- **AI Multi-Agent Pipeline** (`src/lib/ai-agents.ts`):
  1. **Resume Parsing Agent**: Extracts factual candidate qualifications without fabricating missing fields, defending against prompt injection.
  2. **Job Description Analysis Agent**: Assists recruiters in drafting structured, inclusive job descriptions.
  3. **Candidate Matching Agent**: Evaluates required skills, preferred skills, experience, education, and projects using configurable weights.
  4. **Screening Explanation Agent**: Produces transparent score breakdowns and verbatim evidence citations.
  5. **Recruitment Report Agent**: Separates extracted facts from AI interpretations and generates tailored interview questions.
- **Database**: 13 normalized PostgreSQL tables managed with Drizzle ORM (`src/db/schema.ts`, `migrations/001_initial_schema.sql`).

## Local Development

1. Configure environment variables (see `.env.example` and `firebase-applet-config.json`):
   - `GEMINI_API_KEY`
   - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Push database schema:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
4. Start the full-stack server:
   ```bash
   npm run dev
   ```

## Deployment (Vercel & Cloud Run)

### 1. Vercel Deployment Checklist
- **Vercel Serverless API & SPA**: Configured in `vercel.json` (`dist/` for frontend, `/api/index.ts` for Express API routes).
- **Important — Fix `Firebase: Error (auth/unauthorized-domain)` on Vercel**:
  1. Open the [Firebase Console](https://console.firebase.google.com/) and select project **`charming-philosophy-z9v0l`**.
  2. Go to **Authentication → Settings → Authorized domains**.
  3. Click **Add domain** and add your Vercel hostname (e.g., `hirewise-ai-virid.vercel.app`).
- **Environment Variables in Vercel** (Project Settings → Environment Variables):
  - `GEMINI_API_KEY`
  - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` (from your PostgreSQL / Cloud SQL / Neon / Supabase database)
  - Note: If deploying outside Google Cloud Run/AI Studio, ensure your PostgreSQL host accepts connections from Vercel or configure `SQL_HOST` to an externally reachable PostgreSQL instance and run `migrations/001_initial_schema.sql`.

### 2. Full-Stack Container / Cloud Run
- Run `npm run build && npm start` to run `server.ts`, serving both `/api/*` and the compiled SPA on port `3000` (or `process.env.PORT`).

### 3. API Endpoints
  - `GET /api/health` — Database & Gemini readiness check
  - `GET /api/auth/me`, `PATCH /api/auth/profile` — Authenticated user sync & recruiter profile
  - `GET /api/dashboard` — Aggregated KPIs, pipeline counts, and top matches
  - `GET/POST/PATCH/DELETE /api/jobs`, `POST /api/jobs/ai-assist` — Job management & AI JD assistant
  - `GET /api/candidates`, `POST /api/candidates/upload`, `POST /api/candidates/screen`, `DELETE /api/candidates/:id` — Resume upload, parsing, and screening
  - `PATCH /api/matches/:id/stage`, `PATCH /api/matches/:id/override` — Human-reviewed pipeline transitions & score overrides
  - `POST /api/ai/explore` — Natural-language recruitment analytics copilot
  - `GET /api/admin/overview`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/settings` — Admin governance

