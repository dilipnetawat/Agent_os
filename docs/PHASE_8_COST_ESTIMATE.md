# AgentOS Phase 8 — Production Cost & Usage Controls Analysis

**Document Version**: 1.0.0  
**Target Milestone**: Commercial SaaS Launch & Unit Economic Viability  
**Cost Philosophy**: Lean, Pay-as-You-Grow, Zero Idle Infrastructure Waste

---

## 1. Executive Cost Summary

AgentOS is architected to achieve **exceptional SaaS gross margins (> 85%)** by eliminating expensive cluster infrastructure (Kubernetes, distributed Redis pools, multi-zone microservice meshes) in favor of a lean, high-throughput asynchronous monolith backed by managed serverless infrastructure.

---

## 2. Infrastructure & Hosting Cost Matrix

| Scale Tier | Target Users | Monthly Tasks | Frontend (CDN) | Backend (PaaS) | Managed Database | AI API (Gemini) | Total Monthly Spend |
|---|---|---|---|---|---|---|:---:|
| **Tier 0: Competition / MVP** | 1 - 25 | < 500 | $0.00 *(Cloudflare)* | $0.00 *(Local / Free)* | $0.00 *(Local SQLite)* | $0.00 *(Eval / Free tier)* | **$0.00** |
| **Tier 1: Early-Stage SaaS** | 100 - 500 | 2,500 | $0.00 *(Cloudflare)* | $7.00 *(Render/Railway)* | $0.00 - $10.00 *(Neon/Supabase)* | $12.50 *(Gemini 2.0 Flash)* | **$19.50 - $29.50** |
| **Tier 2: Growth SaaS** | 1,000 - 5,000 | 25,000 | $20.00 *(Vercel Pro / CF)* | $25.00 *(Autoscaling PaaS)* | $25.00 *(Neon/RDS 0.5 CU)* | $125.00 *(Gemini Flash + Pro)* | **$195.00** |

---

## 3. Unit Economics: Cost Per Agent Workflow Execution

Each full 6-agent objective execution involves planning, ground-truth research, competitive analysis, code/strategy development, markdown writing, and reviewer auditing.

### Token Consumption Breakdown (Standard Startup Intelligence Benchmark)
- **Planner Agent**: ~1,500 input / 800 output tokens
- **Researcher Agent**: ~2,000 input / 1,200 output tokens + search query
- **Analyst Agent**: ~3,000 input / 1,500 output tokens
- **Developer Agent**: ~3,500 input / 2,000 output tokens
- **Writer Agent**: ~4,000 input / 2,500 output tokens
- **Reviewer Agent**: ~4,500 input / 1,000 output tokens
- **Total Workflow Run Average**: ~18,500 input tokens + ~9,000 output tokens = **~27,500 tokens**.

### Gemini Pricing Model (Official Google Gen AI Rates)
- **`gemini-2.0-flash`**:
  - Input: $0.10 per 1,000,000 tokens ($0.0000001 / token)
  - Output: $0.40 per 1,000,000 tokens ($0.0000004 / token)
  - **Cost per workflow execution**:
    $$\text{Cost} = (18,500 \times 0.0000001) + (9,000 \times 0.0000004) = \$0.00185 + \$0.00360 = \mathbf{\$0.00545}$$
    *(Roughly half of one US cent per complete multi-agent deliverable)*

- **`gemini-1.5-pro` (Optional Reasoning Tier)**:
  - Input: $1.25 per 1,000,000 tokens
  - Output: $5.00 per 1,000,000 tokens
  - **Cost per workflow execution**: ~**$0.068** *(approx. 6.8 cents)*.

---

## 4. Built-In Cost & Usage Controls

AgentOS embeds multiple programmatic circuit-breakers to safeguard against runaway costs and API abuse:

### 4.1. Task-Level Token Budget
- **Implementation**: `DEFAULT_TASK_TOKEN_BUDGET = 100000` (configurable in `core/config.py`).
- **Behavior**: Every agent execution tracks cumulative token expenditure. If total tokens exceed the task budget, `check_token_budget()` halts execution immediately with `QuotaExceededError` (HTTP 429), preventing infinite execution loops.

### 4.2. Bounded Agent Retries
- **Implementation**: `MAX_AGENT_RETRY_ATTEMPTS = 2`.
- **Behavior**: An individual stage is permitted a maximum of 2 retry attempts upon failure. Beyond this, the workflow transitions to terminal state `FAILED`.

### 4.3. Workspace Subscription Plans & Quotas
Baseline plans are automatically initialized into PostgreSQL (`Plan` model):
- **Free Tier**: 25 tasks / month, 100,000 token monthly budget, max 1 concurrent run.
- **Starter Tier ($29/mo)**: 100 tasks / month, 500,000 token monthly budget, max 3 concurrent runs.
- **Pro Tier ($99/mo)**: 500 tasks / month, 2,000,000 token monthly budget, max 5 concurrent runs.

### 4.4. Rate Limiting Protection
- Sliding-window IP rate limiter guards sensitive entry points:
  - Registration: Maximum 10 requests / minute.
  - Login: Maximum 15 requests / minute.

### 4.5. Cloud Provider Spending Safeguards
- Configure **Google Cloud Billing Budgets & Alerts**:
  - Alert 1: 50% of budget ($10.00).
  - Alert 2: 80% of budget ($20.00).
  - Alert 3: 100% of budget ($25.00) with automatic webhook shutoff.

---

## 5. Gross Margin & Revenue Projections

| Subscription Tier | Monthly Price | Average Workflows | Cost of Goods Sold (COGS) | Gross Profit | Gross Margin |
|---|---|---|---|---|:---:|
| **Free** | $0.00 | 10 | $0.05 | -$0.05 | N/A (Acquisition) |
| **Starter** | $29.00 | 80 | $0.44 | $28.56 | **98.4%** |
| **Pro** | $99.00 | 400 | $2.18 | $96.82 | **97.8%** |

**Conclusion**: The combination of Gemini 2.0 Flash token efficiency, in-process state machine coordination, and static frontend hosting delivers near-pure-margin SaaS profitability.
