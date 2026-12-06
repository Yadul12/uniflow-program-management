# UniFlow — University Program Management & Delivery Command Center

**UniFlow** is an enterprise-grade SaaS operations platform designed for Program Managers, Academic Operations Leads, and University Partnership Directors to manage university-partnered educational programs end-to-end — from institutional onboarding and learner enrolment through cohort delivery, academic scheduling, transparent health monitoring, risk governance, and certification.

---

## Product Overview

Running multi-university certificate, diploma, and postgraduate programs involves coordinating partner university registrars, faculty schedules, learner cohorts, examination timelines, and certification deadlines simultaneously. **UniFlow** brings all of these workflows into a single, responsive command center where **every dashboard metric, program health score, and MIS report is derived live from underlying operational records**.

### Built-In Realistic Operational Scenarios (Interactive Demo Mode)

UniFlow ships with an immediate, zero-friction **Persistent Demo Mode** (`localStorage`-backed with one-click reset in Settings) preloaded with:
- **3 Partner Universities** (Northbridge University, Pacific Tech Institute, Sterling School of Management)
- **6 Academic Programs** across Data & AI, Cloud Engineering, FinTech, Cybersecurity, Product Management, and Healthcare Analytics
- **12 Active Cohorts** with assigned lead and supporting faculty
- **500 Learners** with individual attendance, assignment completion, engagement, and certification records
- **30 Faculty Members** across partner departments
- **50 Academic Calendar Events** covering all 6 event types and an active scheduling conflict
- **25 Operational Issues** with timestamped resolution histories

Four live operational scenarios are active immediately upon launch:
1. **Delayed Partner Examination (`ISS-001`)**: Northbridge University delayed the Applied AI Mid-Term Examination by 10 days, impacting calendar adherence and program health.
2. **Poor Cohort Attendance (`ISS-002` / Cohort `FIN-2026-B`)**: Evening cohort attendance dipped below 70%, triggering Critical status in the Program Health Engine. Adjusting attendance in Cohort Management dynamically restores program health.
3. **Missed Faculty Session (`ISS-003`)**: Dr. Marcus Vance missed a scheduled Applied Statistics live session, flagged on both the Academic Calendar and Risks register.
4. **Approaching Certification Deadline (`ISS-004` / FinTech & Risk)**: Certification closes in 9 days with learners pending final capstone review and clearance.

---

## Core Modules & Features

| Module | Capabilities |
| :--- | :--- |
| **Executive Dashboard (`/`)** | 8 live-derived KPI cards, University/Program/Enrolment-window filters, Enrolment Trend area chart, Program Performance grouped bar chart, Cohort-wise Attendance benchmark chart, Program Health Scorecard, Critical Operational Alerts, Upcoming Academic Milestones, and live Recent Activity audit trail. |
| **University Partnerships (`/universities`)** | Searchable, filterable, sortable directory with full CRUD, derived program & learner counts, renewal countdown indicators, and partner detail modal. |
| **Program Portfolio (`/programs`, `/programs/:id`)** | Table & Card views, full CRUD, detailed Program Overview page with tabbed Cohorts, Learners, Schedule, Risks, and Tasks views. |
| **Transparent Program Health Engine** | Deterministic rule-based scoring across **Attendance (25%)**, **Assignment Completion (20%)**, **Calendar Adherence (20%)**, **Open Critical Issues (20%)**, and **Learner Engagement (15%)** with explicit human-readable reasons behind every *Healthy / Needs Attention / Critical* classification. |
| **Cohort Management & Faculty Roster (`/cohorts`, `/cohorts/:id`)** | Cohort CRUD, interactive learner allocation modal, lead/supporting faculty assignments across 30 faculty, bulk & inline attendance/assignment updates, and one-click eligible certification issuance. |
| **Learners Directory (`/learners`)** | Paginated, searchable, filterable directory of 500 learners with cohort reallocation, progress editing, and certification tracking. |
| **Academic Calendar (`/calendar`)** | Interactive **Month**, **Week**, and **Day** views supporting Lectures, Assignments, Examinations, Faculty Sessions, University Meetings, and Certification Deadlines with **real-time faculty & cohort conflict detection**. |
| **Operational Tasks (`/tasks`)** | Asana-inspired List and 4-column Status Board views with quick completion toggles and program linking. |
| **Risks & Issues (`/risks`)** | Priority & escalation tracking (*None / Watchlist / Escalated to Dean / Executive Escalation*), SLA deadline alerts, guided Resolution modal, and chronological **Resolution History** timeline. |
| **Reports & MIS (`/reports`)** | 7 live operational reports (*Weekly Delivery, University-wise, Cohort-wise, Attendance, Enrollment, Certification, Risk & Issue*) with **CSV** and genuine **Excel (`.xlsx`)** exports. |
| **Settings & Auth (`/settings`, `/login`)** | Editable Program Health Engine benchmark thresholds, Supabase Auth integration, Demo persona switcher, JSON workspace snapshot export, and one-click Demo Data reset. |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, React Router v7
- **Styling & UI**: Tailwind CSS, Radix UI primitives (`shadcn/ui` architecture), Lucide React icons, Inter typography
- **Analytics & Exports**: Recharts, `write-excel-file` (browser `.xlsx` generation), RFC-4180 UTF-8 BOM CSV export
- **Backend & Persistence**: Supabase (`@supabase/supabase-js`) + PostgreSQL schema with Row Level Security (`supabase/schema.sql`), with automatic fallback to Persistent Demo Mode (`localStorage`) when credentials are omitted
- **Hosting & CI/CD**: GitHub + Vercel (with SPA rewrites via `vercel.json`)

---

## Screenshots

> Add or view live screenshots from the deployed application below:

- **Executive Command Overview** — Live KPIs, Enrolment Trend, Program Performance, Cohort Attendance, Health Scorecard, and Operational Alerts (`/`).
- **Program Detail & Health Engine Scorecard** — Transparent 5-factor breakdown with explicit classification reasons (`/programs/prog-3`).
- **Interactive Academic Calendar** — Month / Week / Day views with real-time scheduling conflict alerts (`/calendar`).
- **Executive MIS Reports** — Multi-report preview with instant CSV and `.xlsx` export (`/reports`).

---

## Local Installation & Development

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/Yadul12/uniflow-program-management.git
cd uniflow-program-management

# 2. Install dependencies
npm install

# 3. (Optional) Configure Supabase environment variables
cp .env.example .env

# 4. Start the local development server
npm run dev

# 5. Build for production
npm run build
```

---

## Environment Variables

Copy `.env.example` to `.env` if you wish to connect a live Supabase PostgreSQL project. **When omitted, UniFlow runs in full Persistent Demo Mode with zero external dependencies.**

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_SUPABASE_URL` | Optional | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Optional | Your Supabase project public `anon` API key |

To provision the PostgreSQL database tables, indexes, and Row Level Security policies in Supabase, run the migration file at [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.

---

## Deployment Information

- **Live Production URL**: https://uniflow-program-management.vercel.app
- **GitHub Repository**: https://github.com/Yadul12/uniflow-program-management

UniFlow is deployed on **Vercel** with automatic GitHub CI/CD:

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing Rewrites**: Configured in [`vercel.json`](vercel.json) so direct navigation and page refreshes on nested routes (e.g., `/programs/prog-3`, `/cohorts/coh-6`) resolve cleanly to `/index.html`.
