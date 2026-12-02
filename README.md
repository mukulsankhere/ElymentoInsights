# Elymento Insights

**The Intelligence Layer for Your Distribution Business.**  
Connect your ERP, field teams, workflows, and distributor network into clear priorities and measurable execution.

This project is a full-stack web application built with **React + Vite + Tailwind CSS** on the frontend and an **Express + Node.js SQLite (`node:sqlite`)** backend (`server.ts`) handling Email OTP authentication, session management, and lead/demo submissions.

---

## Prerequisites

- **Node.js `>= 22.18.0`** (required for built-in `node:sqlite` and native TypeScript execution with `node server.ts`)
- **npm** (or Bun/pnpm)

---

## 1. Environment Variables

Copy `.env.example` to `.env` before running locally or configure these variables in your hosting provider's dashboard:

```bash
cp .env.example .env
```

### Core & Database Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | Port Express listens on (`0.0.0.0`). Set automatically by Cloud Run / Render / Railway. |
| `NODE_ENV` | Production | `development` | Set to `production` to serve the compiled `dist/` bundle instead of Vite middleware. |
| `DATABASE_PATH` | Recommended | `./data/elymento.db` | File path for the SQLite database storing users, sessions, OTP challenges, login events, and leads. |
| `SESSION_SECRET` | Recommended | — | Strong random secret used to sign session tokens and OTP hashes in production. |
| `APP_URL` | Optional | — | Public URL where the app is hosted. |
| `GEMINI_API_KEY` | Optional | — | API key injected via secrets if AI Studio / Gemini server features are enabled. |

### Email OTP Delivery (Required for Real Inbox Delivery)

If neither Resend nor SMTP is configured, the backend falls back to an **Ethereal test inbox** and returns a preview URL in the UI for verification. For production, configure **either** option:

- **Option A — Resend (Recommended)**
  ```env
  RESEND_API_KEY=re_xxxxxxxxx
  RESEND_FROM="Elymento Insights <noreply@yourdomain.com>"
  ```
- **Option B — SMTP (e.g., Gmail App Password, AWS SES, Postmark)**
  ```env
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_SECURE=false
  SMTP_USER=you@gmail.com
  SMTP_PASS=your-app-password
  SMTP_FROM="Elymento Insights <you@gmail.com>"
  ```

---

## 2. Local Development

Install dependencies and start the integrated Vite + Express development server:

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

### Quality Checks

```bash
npm run lint   # TypeScript type-checking (tsc --noEmit)
npm test       # Run unit, integration, accessibility, and security tests (Vitest)
```

---

## 3. Production Build & Start

1. **Install dependencies:**
   ```bash
   npm ci
   ```
2. **Build the frontend bundle (`dist/`):**
   ```bash
   npm run build
   ```
3. **Start the production server (`server.ts` serves both `dist/` and `/api/*`):**
   ```bash
   NODE_ENV=production npm start
   ```

Verify the server is live and check email delivery readiness at:

```
GET /api/auth/config-status
```

---

## 4. Deploying to Cloud Platforms

Because Elymento Insights includes an Express backend (`server.ts`) and a persistent SQLite database (`data/elymento.db`), deploy it as a **Node.js Web Service / Container** rather than static-only hosting.

### Option A: Render / Railway / Fly.io (Node Web Service)

1. Push the repository to GitHub/GitLab.
2. Create a new **Web Service** targeting Node 22+:
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
3. Add environment variables in the service settings:
   - `NODE_ENV=production`
   - `SESSION_SECRET=<generate-a-long-random-string>`
   - `RESEND_API_KEY` / `RESEND_FROM` (or `SMTP_*` variables)
   - `DATABASE_PATH=/var/data/elymento.db`
4. **Attach a Persistent Disk / Volume** mounted at `/var/data` (or the folder matching `DATABASE_PATH`) so user accounts, sessions, and contact/demo leads persist across deploys.

### Option B: Docker / Google Cloud Run

Create a `Dockerfile` in the root when deploying via containers:

```dockerfile
FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080
CMD ["npm", "start"]
```

Build and deploy to Cloud Run:

```bash
gcloud run deploy elymento-insights \
  --source . \
  --region asia-east1 \
  --allow-unauthenticated \
  --set-env-vars "NODE_ENV=production,DATABASE_PATH=/mnt/data/elymento.db"
```

> **Storage Note for Cloud Run:** Default container filesystems are ephemeral and reset when instances scale down. Mount a persistent Cloud Storage FUSE volume (or configure an external disk) at the `DATABASE_PATH` directory for durable SQLite persistence, and store secrets (`SESSION_SECRET`, `RESEND_API_KEY`, `SMTP_PASS`) in Secret Manager.

### Option C: VPS (Ubuntu + PM2 + Nginx)

1. Install Node.js `22.x` LTS and clone the repository onto the server.
2. Create `.env` with production secrets and run:
   ```bash
   npm ci
   npm run build
   ```
3. Start and daemonize with PM2:
   ```bash
   NODE_ENV=production pm2 start npm --name "elymento-insights" -- start
   pm2 save
   ```
4. Reverse-proxy HTTPS traffic (`80`/`443`) via Nginx to `http://127.0.0.1:3000`.
