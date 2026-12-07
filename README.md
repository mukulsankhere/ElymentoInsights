# Elymento Insights

**The Intelligence Layer for Your Distribution Business.**  
Connect your ERP, field teams, workflows, and distributor network into clear priorities and measurable execution.

This project uses **React + Vite + Tailwind CSS** for the frontend and a **Python + FastAPI + MongoDB** (`mongodb` database) backend in `backend/`, configured for deployment on **Render**.

---

## Architecture

- **Frontend (`/src`)**: React 19, Vite, Tailwind CSS, TypeScript
- **Backend (`/backend`)**: Python 3.11+, FastAPI, Uvicorn, PyMongo (`MONGODB_DB_NAME=mongodb`)
- **Collections in `mongodb`**: `users`, `otp_challenges`, `sessions`, `login_events`, `leads`, `demo_requests`
- **Render Blueprint (`render.yaml`)**: Single Render Web Service that builds the Vite bundle into `dist/` and runs `uvicorn backend.main:app` to serve both `/api/*` and the frontend SPA.

---

## 1. Environment Variables

Copy `.env.example` to `.env` for local development or configure these in your Render service **Environment** settings:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | — | MongoDB Atlas / MongoDB connection string |
| `MONGODB_DB_NAME` | No | `mongodb` | MongoDB database name (`mongodb`) |
| `SESSION_SECRET` | Recommended | auto-generated in Render | Secret key for HMAC-SHA256 OTP & session signing |
| `CORS_ORIGINS` | Optional | `http://localhost:3000,...` | Comma-separated allowed origins if frontend & backend are hosted separately |
| `VITE_API_BASE_URL` | Optional | `""` | Set only if deploying frontend as a separate Render Static Site |
| `RESEND_API_KEY` / `RESEND_FROM` | Optional | — | Live Email OTP delivery via Resend |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | — | Live Email OTP delivery via SMTP |

---

## 2. Local Development

1. **Install frontend & backend dependencies:**
   ```bash
   npm install
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r backend/requirements.txt
   ```

2. **Start FastAPI backend (port `8000`):**
   ```bash
   uvicorn backend.main:app --reload --port 8000
   ```

3. **Start Vite frontend (port `3000`, proxies `/api/*` to `8000`):**
   ```bash
   npm run dev
   ```

### Tests & Checks

```bash
npm run lint                      # TypeScript check
npm test                          # Frontend Vitest suite
python3 -m unittest discover -s backend/tests -v   # Backend Python tests
```

---

## 3. Deploying on Render

1. Push this repository to GitHub or GitLab.
2. In Render, choose **New → Blueprint** (uses `render.yaml`) or create a **Web Service** (`Python 3`):
   - **Build Command:** `npm install && npm run build && pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Set `MONGODB_URI` (from MongoDB Atlas) and `RESEND_API_KEY` or `SMTP_*` variables in Render **Environment**.
