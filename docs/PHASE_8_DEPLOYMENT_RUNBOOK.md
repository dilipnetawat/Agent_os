# AgentOS Phase 8 — Production Deployment Runbook

**Document Version**: 1.0.0  
**Target Audience**: DevOps Engineers, Principal Cloud Architects, System Administrators  
**Approval Gate**: Requires explicit user authorization before performing Part B actions.

---

## 1. Deployment Overview & Philosophy

This runbook outlines the exact sequence required to transition AgentOS from local development/evaluation mode into a secure, high-performance, cost-effective production SaaS environment.

### Deployment Boundary Matrix
- **Part A (Deployment Preparation — COMPLETED)**: Code hardening, Docker configuration, environment variable templates, migration scripts, unit and integration tests, production build verification.
- **Part B (Live Infrastructure Activation — REQUIRES APPROVAL)**: Provisioning production databases, executing cloud migrations, deploying live containers, publishing frontend CDN, and modifying DNS records.

---

## 2. Pre-Deployment Verification Checklist

Execute these checks in your local staging environment prior to initiating any cloud deployment:

- [x] **Backend Unit & Integration Suite**: All 32 automated tests pass cleanly (`pytest -v`).
- [x] **12-Step End-to-End Workflow Audit**: Independent verification script passes (`python backend/tests/verify_e2e_audit.py`).
- [x] **Frontend Production Build**: Vite bundle compiles with zero errors (`tsc && vite build`).
- [x] **Database Migrations Verified**: Alembic heads are aligned at revision `82762a90a209`.
- [x] **Health Check Endpoint**: `/health` verifies database connectivity via `SELECT 1` probe.
- [x] **Deprecation Warnings**: Zero Starlette/FastAPI/Pydantic deprecation warnings.
- [x] **Container Builds**: Dockerfiles for both frontend and backend validated.
- [x] **No Secrets in Code**: Scanned repository to confirm no hardcoded API keys or secrets exist.

---

## 3. Step-by-Step Production Deployment Guide

### Step 1: Provision Managed PostgreSQL Database
1. Provision a PostgreSQL 16+ instance on **Supabase**, **Neon**, **Render Postgres**, or **AWS RDS**.
2. Require SSL by ensuring `?sslmode=require` is appended to the connection string.
3. Obtain the connection string in the standard format:
   ```text
   postgresql+psycopg://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:<DB_PORT>/<DB_NAME>?sslmode=require
   ```
4. Note: If the provider supplies a URI starting with `postgres://` or `postgresql://`, the AgentOS configuration layer automatically normalizes it to use the `psycopg` driver.

### Step 2: Configure Backend Environment Variables
Configure the following environment variables in your cloud hosting provider (Render, Railway, Fly.io, or Cloud Run):

| Variable | Recommended Production Value | Description |
|---|---|---|
| `PROJECT_NAME` | `AgentOS` | Application identifier |
| `ENVIRONMENT` | `production` | Enables strict production guards |
| `DEBUG` | `False` | Disables debug stack traces in responses |
| `API_V1_STR` | `/api/v1` | Base API router prefix |
| `SECRET_KEY` | *(Generate via `openssl rand -hex 32`)* | 64-character high-entropy JWT signing key |
| `DATABASE_URL` | *(From Step 1)* | PostgreSQL connection URI |
| `CORS_ORIGINS` | `https://agentos.yourdomain.com` | Strict frontend production domain |
| `GEMINI_API_KEY` | *(From Google Cloud Console / AI Studio)* | Production Gemini API key |
| `GEMINI_DEFAULT_MODEL`| `gemini-2.0-flash` | Fast execution model |
| `GEMINI_REASONING_MODEL`| `gemini-1.5-pro` | High-complexity reasoning model |
| `GOOGLE_CLIENT_ID` | `xxx.apps.googleusercontent.com` | Optional Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-xxx` | Optional Google OAuth secret |
| `GOOGLE_REDIRECT_URI` | `https://agentos.yourdomain.com/auth/google/callback` | OAuth redirect callback |
| `STORAGE_BACKEND` | `local` | Storage mode (`local` or volume) |
| `LOCAL_STORAGE_DIR` | `/app/storage` | Container storage path |

### Step 3: Run Database Migrations
Before directing traffic to the backend instances, execute the Alembic migration command:

```bash
# In the backend directory with production DATABASE_URL loaded:
alembic upgrade head
```

Verify that the output finishes with:
```text
INFO  [alembic.runtime.migration] Running upgrade b1c01b0935b4 -> 82762a90a209, add retry_count to workflow_runs
```

### Step 4: Deploy Backend Service
#### Option A: Container Deployment (Docker / Render / Railway)
Build and run using `backend/Dockerfile`:
```bash
docker build -t agentos-backend:latest ./backend
docker run -d \
  --name agentos-backend \
  -p 8000:8000 \
  --env-file backend/.env.production \
  agentos-backend:latest
```

#### Option B: Direct Python / Uvicorn Service
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2 --proxy-headers --forwarded-allow-ips "*"
```

### Step 5: Build and Deploy Frontend SPA
1. Set the production backend URL in `frontend/.env.production`:
   ```bash
   VITE_API_BASE_URL="https://api.yourdomain.com/api/v1"
   VITE_APP_NAME="AgentOS"
   ```
2. Compile the production bundle:
   ```bash
   cd frontend
   npm run build
   ```
3. Deploy the compiled `frontend/dist/` directory:
   - **Cloudflare Pages / Netlify**: Connect repository or upload `dist/`. The included `_redirects` file ensures all routes resolve to `index.html`.
   - **Vercel**: Deploy directory. The included `vercel.json` ensures client-side routing.
   - **Nginx Container**: Build with `frontend/Dockerfile` and run on port 80/443.

### Step 6: DNS, SSL & Domain Routing
1. In your DNS manager (e.g., Cloudflare):
   - Add CNAME for Frontend: `agentos.yourdomain.com` -> Cloudflare Pages / Vercel endpoint.
   - Add CNAME for Backend API: `api.yourdomain.com` -> Render / Railway / PaaS endpoint.
2. Enable SSL/TLS encryption:
   - Select **Full (Strict)** SSL in Cloudflare.
   - Confirm automatic Let's Encrypt certificates are issued for both hostnames.

### Step 7: Configure Google OAuth 2.0 Credentials
1. Go to **Google Cloud Console** > **APIs & Services** > **Credentials**.
2. Select your OAuth 2.0 Web Client ID.
3. Under **Authorized JavaScript origins**, add:
   - `https://agentos.yourdomain.com`
4. Under **Authorized redirect URIs**, add:
   - `https://agentos.yourdomain.com/auth/google/callback`
5. Save changes.

---

## 4. Post-Deployment Smoke Test Suite

Verify all production endpoints using `curl`:

### Test 1: Service Health & Database Probe
```bash
curl -i https://api.yourdomain.com/health
```
**Expected Response**:
```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "status": "healthy",
  "service": "AgentOS",
  "environment": "production",
  "database": "connected",
  "version": "0.1.0"
}
```

### Test 2: User Registration & Workspace Initialization
```bash
curl -i -X POST https://api.yourdomain.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@yourdomain.com",
    "password": "SecureProductionPassword2026!",
    "full_name": "AgentOS Administrator",
    "workspace_name": "Executive Workspace"
  }'
```
**Expected Response**: `HTTP/1.1 201 Created` with `access_token` and `default_workspace_id`.

### Test 3: Authenticated Session Verification
```bash
curl -i -X GET https://api.yourdomain.com/api/v1/auth/me \
  -H "Authorization: Bearer <TOKEN_FROM_STEP_2>"
```
**Expected Response**: `HTTP/1.1 200 OK` returning user profile and workspace membership.

### Test 4: SPA Routing Check
Visit `https://agentos.yourdomain.com/tasks` directly in an incognito browser window. The application should load cleanly without a 404 error and redirect to `/login`.

---

## 5. Database Backup & Restore Runbook

### 5.1. Automated Daily Snapshots
Ensure your managed PostgreSQL provider has daily point-in-time recovery (PITR) enabled with a minimum 7-day retention period (standard on Supabase, Neon, and AWS RDS).

### 5.2. Manual Database Backup
To create an on-demand snapshot prior to major deployments or maintenance:
```bash
pg_dump -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> \
  -F c -b -v -f "agentos_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### 5.3. Disaster Recovery / Database Restoration
To restore a snapshot into a clean target database:
```bash
pg_restore -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> \
  -v -c "agentos_backup_<TIMESTAMP>.dump"
```
> [!CAUTION]
> Never restore or overwrite a database in production without verifying the target host and obtaining explicit engineering sign-off.

### 5.4. Migration Rollback Strategy
If a database migration must be rolled back:
```bash
# Roll back one revision:
alembic downgrade -1

# Roll back to baseline schema:
alembic downgrade b1c01b0935b4
```

---

## 6. Incident Response & Troubleshooting

### Scenario A: Backend Returns `503 Service Unavailable`
- **Root Cause**: Database health probe failed.
- **Action**: Check PostgreSQL instance CPU/RAM, active connection pool exhaustion, or network egress security groups.

### Scenario B: AI Workflow Fails with `502 Bad Gateway`
- **Root Cause**: Gemini API quota exhaustion or invalid `GEMINI_API_KEY`.
- **Action**: Verify Gemini billing quota in Google Cloud Console. Check for rate limiting (`429`) from the upstream AI provider.

### Scenario C: Cross-Origin Resource Sharing (CORS) Errors in Browser
- **Root Cause**: Mismatch between `CORS_ORIGINS` on backend and the frontend domain.
- **Action**: Update `CORS_ORIGINS` in backend environment settings to include the exact protocol and hostname (e.g. `https://agentos.yourdomain.com` without trailing slash).
