# AgentOS Phase 8 — Production Architecture Specification

**Status**: Verified & Production-Ready (Part A Complete)  
**Target Milestone**: Embarko Student Challenge 2026 & Early-Stage SaaS Launch  
**Architectural Tier**: Lean, Cost-Conscious, Scalable Monolith (No Kubernetes, No Redis, No Distributed Microservices)

---

## 1. Executive Summary & Design Philosophy

AgentOS is architected as an **AI Workforce Operating System** designed for high reliability, minimal operational overhead, and predictable early-stage unit economics. 

### Core Architectural Principles
1. **Simplicity First (The Lean SaaS Monolith)**: A unified FastAPI asynchronous backend paired with a static React/Vite single-page application (SPA). Microservices, Kubernetes clusters, and distributed Redis caches introduce substantial DevOps drag and cost without demonstrable early-stage benefit.
2. **Deterministic State Machine**: Agent workflow execution is tracked directly in a PostgreSQL relational database. Long-running state transitions are idempotent, resumable, and auditable across crashes and server restarts.
3. **Multi-Tenant Isolation by Design**: Every task, run, artifact, and approval is scoped strictly to a `workspace_id`, enforced at the database query level with cryptographically validated JWT session tokens.
4. **Zero Frontend Secret Leakage**: The browser bundle receives only the public API base URL. Google OAuth client secrets, Gemini AI API keys, and database credentials exist exclusively in secure backend server memory.
5. **Cost-Conscious Unit Economics**: Optimized for sub-$35/month baseline operational expenditure with bounded Gemini token budgets (default 100,000 tokens per task) and sliding-window rate limiting.

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    User([End User Browser])
    
    subgraph Edge ["Edge & CDN Layer (Cloudflare / Vercel)"]
        DNS[DNS & Anycast Edge]
        SSL[Automated TLS Termination]
        CDN[Static Assets Cache /assets/*]
        WAF[Edge WAF & DDoS Shield]
    end

    subgraph FrontendApp ["Frontend Application"]
        SPA[React 18 + Vite SPA]
        Router[React Router DOM]
        State[Auth & Workspace Context]
    end

    subgraph BackendApp ["FastAPI Backend (Container PaaS)"]
        Proxy[Uvicorn Workers / Reverse Proxy]
        AuthMid[Auth & Session Guard]
        RateLimiter[Sliding-Window Rate Limiter]
        APIRouters[API v1 Endpoints]
        Engine[Agent Orchestration Engine]
        Registry[6-Agent Workforce Registry]
    end

    subgraph DataStorage ["Data & Persistence"]
        DB[(Managed PostgreSQL 16)]
        Artifacts[(Artifact DB & Local Storage)]
    end

    subgraph ExternalProviders ["External Cloud Services"]
        Gemini[Google Gemini API / GenAI SDK]
        OAuth[Google OAuth 2.0 Auth Server]
        Search[GroundTruth / Web Search Provider]
    end

    User -->|HTTPS :443| DNS
    DNS --> SSL --> WAF
    WAF -->|Static Files| CDN
    CDN --> SPA
    SPA --> Router --> State
    State -->|API Requests Bearer JWT| APIRouters

    APIRouters --> AuthMid --> RateLimiter
    RateLimiter --> Engine
    Engine --> Registry
    Registry --> Gemini
    Registry --> Search

    AuthMid --> DB
    Engine --> DB
    Engine --> Artifacts
    APIRouters --> OAuth
```

---

## 3. Component Deep Dive

### 3.1. Frontend Architecture (React + Vite SPA)
- **Framework**: React 18 with TypeScript and Tailwind CSS dark-first theme.
- **Delivery**: Static HTML, CSS, and JS bundles compiled via Vite (`tsc && vite build`).
- **Target Hosting**: Cloudflare Pages, Vercel, Netlify, or containerized Nginx Alpine.
- **Routing**: Client-side routing with `react-router-dom`. Configured with `_redirects` and `vercel.json` SPA fallbacks (`/* -> /index.html 200`) to eliminate 404 errors on deep linking.
- **Asset Optimization**: Immutable content-hashed bundles (`assets/index-[hash].js`), HTTP gzip/brotli compression, and 1-year cache headers (`Cache-Control: public, max-age=31536000, immutable`).
- **Security Headers**:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### 3.2. Backend Architecture (FastAPI Asynchronous Engine)
- **Framework**: FastAPI (Python 3.12+), Pydantic v2 schemas, SQLAlchemy 2 ORM.
- **Process Supervisor**: Uvicorn with 2 to 4 asynchronous workers behind a reverse proxy.
- **Execution Model**: Request-driven, resumable state machine (`/api/v1/runs/{id}/advance`) with optimistic locking and duplicate execution guards (`409 Conflict`).
- **Health & Readiness Check**:
  - Endpoint: `GET /health` and `GET /api/v1/health`
  - Behavior: Executes active database connectivity probe (`SELECT 1`), returning `200 OK` when healthy and `503 Service Unavailable` with degraded diagnostics if database fails.

### 3.3. Database Architecture (Managed PostgreSQL 16)
- **Dialect**: PostgreSQL 16+ via SQLAlchemy 2 and `psycopg` (v3 binary).
- **URL Normalization**: Automatic translation of cloud connection strings (`postgres://` -> `postgresql+psycopg://`).
- **Connection Pooling**:
  - `pool_size`: 10 connections per worker.
  - `max_overflow`: 20 burst connections.
  - `pool_recycle`: 1,800 seconds (30 minutes) to prevent stale connections.
  - `pool_pre_ping`: True (verifies connection liveness before checking out).
- **Migration Framework**: Alembic revision tree (`b1c01b0935b4` -> `82762a90a209` head), supporting zero-downtime forward migrations and reversible downgrades.

### 3.4. Artifact & File Storage Architecture
- **Dual-Storage Strategy**:
  1. **Primary**: Artifact text/markdown content is stored directly in PostgreSQL (`artifacts.content_text`), guaranteeing atomic transactions, instant previews, and zero external dependency failures.
  2. **Secondary Disk Cache**: Optional disk files in `LOCAL_STORAGE_DIR` with strict path traversal validation (`os.path.abspath(path).startswith(storage_base)`).
  3. **Future Extension**: S3/Cloudflare R2 pre-signed URLs are supported via storage backend interface without altering client API contracts.

### 3.5. AI Provider Integration (Google Gen AI SDK)
- **Official SDK**: `google-genai` (v0.1.0+).
- **Fast Tier Model**: `gemini-2.0-flash` (Sub-second execution for planning, analysis, writing, and reviewer audits).
- **Reasoning Tier Model**: `gemini-1.5-pro` (Complex architectural synthesis and high-complexity validation).
- **Production Guard**: In `ENVIRONMENT=production`, missing or failed Gemini credentials strictly raise `ExecutionError` (HTTP 502). Evaluation mock fallbacks are prohibited in production.
- **Structured Outputs**: Pydantic models validated directly against Gemini JSON response schemas with markdown fence cleaning.

### 3.6. Search Provider Integration
- **Engine**: `GroundTruthSearchProvider` combining authenticated domain data with live DuckDuckGo HTML/Instant Answer queries.
- **Evidence Provenance**: Output includes source title, canonical URL, publication date, and reliability score (0.0 to 1.0).

---

## 4. State Machine & Execution Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Queued: User creates Task & executes Run
    Queued --> Planning: Run Advanced
    Planning --> Running: Plan Generated (4-6 Stages)
    Running --> WaitingApproval: High-Risk Action Detected
    WaitingApproval --> Running: Authorized by Human
    WaitingApproval --> Failed: Rejected by Human
    Running --> Reviewing: All Stages Completed
    Reviewing --> Completed: Quality Audit Passed (>= 8.0/10)
    Reviewing --> Running: Audit Failed (Revision Cycle < 2)
    Reviewing --> Completed: Reached Max Revision (2)
    Running --> Failed: Unrecoverable Error / Budget Exhausted
    Running --> Cancelled: User Initiated Cancel
    Completed --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

---

## 5. Security & Isolation Architecture

| Layer | Security Control | Implementation Detail |
|---|---|---|
| **Passwords** | Argon2id Hashing | 64 MB memory cost, 2 time passes, 2 parallelism threads |
| **Sessions** | JWT Signed Bearer Tokens | HS256, 60-min access expiration, 7-day refresh tokens |
| **Revocation** | Database Session Tracking | SHA-256 hashed refresh tokens with explicit revocation flag |
| **Tenancy** | Workspace Authorization | Strict query filtering on `workspace_id`; 403 Forbidden on boundary crossings |
| **CORS** | Strict Domain Whitelisting | Single explicit origin (`https://agentos.yourdomain.com`); no wildcards |
| **Rate Limiting** | Sliding Window Counter | 10 req/min for registration, 15 req/min for login |
| **AI Safety** | Prompt Injection Filter | Sanitizes jailbreak patterns, system prompt overrides, and unauthorized commands |
| **Path Traversal** | Normalized File Canonicalization | Verifies file path remains inside sandboxed storage directory |
| **Redaction** | Sensitive Log Filtering | Automatically masks bearer tokens, Gemini keys, and client secrets in stdout/logs |

---

## 6. Recommended SaaS Hosting Topology

### Recommended Platform: Render / Railway / Supabase
- **Frontend**: Cloudflare Pages (Free, global Anycast CDN, unlimited bandwidth).
- **Backend**: Render Web Service or Railway App ($7/month starter container, autoscaling ready).
- **Database**: Supabase or Neon Serverless Postgres ($0 - $25/month, daily backups included).
- **Custom Domain**: Managed via Cloudflare DNS with Full (Strict) SSL.

**Estimated Baseline Total**: **$7.00 - $32.00 / month**.
