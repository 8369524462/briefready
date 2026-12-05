# BriefReady — AI-Powered Project Clarity Platform

Developed by **Team VisionHackers**, BriefReady converts incomplete or ambiguous client project requests into evidence-linked requirements, priority-based gap analyses, interactive deliverables checklists, and exportable project briefs before development begins.

---

## Key Capabilities

- **Evidence-Linked AI Analysis (`POST /api/analyze`)**: Separates **Confirmed Requirements** (paired with verbatim quotes from the client's message), **Unclear Requirements**, and **Missing Information** using the official `@google/genai` SDK without inventing budgets, deadlines, or features.
- **Priority-Based Gap Detection**: Ranks unresolved scope, effort, schedule, budget, and acceptance gaps (`High`, `Medium`, `Low`) with impact explanations, suggested client questions, and explicit resolution tracking.
- **Editable Project Brief Workspace**: Edit project overview, objectives, requirements, deliverables, constraints, acceptance criteria, and team notes, then export branded **PDF** or editable **DOCX** documents.
- **Firebase Auth & Cloud Firestore Persistence**: Supports Google Sign-In, Email/Password sign-up/login, password reset, email verification, private per-user Firestore storage, plus a local-browser **Guest Mode** with one-click draft sync upon sign-in.
- **Live Recharts Dashboard**: Displays real user metrics and 4 interactive charts computed strictly from saved projects.

---

## Project Structure

```
BriefReady/
├── server/
│   ├── config/env.ts
│   ├── middleware/
│   │   ├── errorHandler.ts
│   │   └── rateLimit.ts
│   ├── routes/
│   │   ├── analyzeRoutes.ts
│   │   └── healthRoutes.ts
│   ├── services/geminiAnalysisService.ts
│   ├── validators/analyzeValidator.ts
│   └── app.ts
├── shared/
│   └── schemas.ts
├── src/
│   ├── assets/images/
│   ├── components/ui/
│   ├── context/
│   ├── layouts/
│   ├── pages/
│   ├── services/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/
├── firebase-blueprint.json
├── firestore.rules
├── server.ts
├── .env.example
└── package.json
```

---

## Setup & Configuration

### 1. Environment Variables

Copy `.env.example` to `.env` (or configure Secrets in AI Studio):

- `GEMINI_API_KEY`: Required server-side Gemini API key (never exposed to client code).
- `GEMINI_MODEL`: Optional model name (defaults to `gemini-4-hydrogen`).
- `PORT`: Server port (defaults to `3000`).

### 2. Firebase Setup

`firebase-applet-config.json` is automatically generated when Firebase is provisioned.

- **Google Sign-In**: Enabled by default.
- **Email/Password Authentication**: In Firebase Console -> **Authentication -> Sign-in method**, ensure **Email/Password** is enabled so users can register and reset passwords via email.
- **Firestore Security Rules**: Hardened rules live in `firestore.rules` and restrict every user's profile, settings, and project briefs strictly to `request.auth.uid`.

### 3. Commands

```bash
npm install
npm run dev      # Starts unified Express API + Vite frontend on port 3000
npm run test     # Runs Vitest unit and rules invariant suites
npm run lint     # TypeScript type check
npm run build    # Builds production frontend bundle into dist/
npm start        # Runs production server
```
