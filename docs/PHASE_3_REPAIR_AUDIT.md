# AgentOS — Phase 3: UI/UX Repair, Layout & Landing Page Audit

**Document Version**: 3.0.0  
**Audit Target**: Layout whitespace, responsive rendering, interactive controls, dashboard hierarchy, and public landing page  
**Product**: AgentOS (Universal AI Workforce Operating System)  
**Date**: November 2026  

---

## 1. Executive Summary & Problems Discovered

A comprehensive inspection of the AgentOS codebase across the frontend client layer and backend services revealed several critical layout, state-management, and rendering issues:

### 1.1 Root Cause of Excessive Left Whitespace
- **Primary Defect**: In `frontend/src/components/layout/AppLayout.tsx`, line 20:
  ```tsx
  <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
  ```
- **Why It Broke the Layout**: `flex-1 flex flex-col min-w-0` correctly reserves the desktop sidebar width (256px), but placing `max-w-7xl` (1280px) with `mx-auto` inside the flex container forces content to be horizontally centered in the remaining viewport space. On standard 1920px displays (1920 - 256 = 1664px available), `mx-auto` generates a `(1664 - 1280) / 2 = 192px` artificial empty margin between the sidebar and the main content! On 2560px ultra-wide displays, this creates an enormous 500px void.
- **Compounding Nested Max-Widths**: Multiple individual pages (such as `NewTaskPage.tsx`, `AgentDetailPage.tsx`, `SettingsPage.tsx`, `HelpPage.tsx`) further applied `max-w-4xl mx-auto` (896px) inside the already-centered `max-w-7xl` container, squeezing forms into a narrow strip with massive dead gutters on both sides.

### 1.2 Non-Working or Misaligned Interactive Elements
- **Reviewer Audit Telemetry Mismatch**: In `frontend/src/features/tasks/TaskWorkspacePage.tsx`, the audit tab inspected `reviewerRun.output_data?.overall_rating` and `reviewerRun.output_data?.compliance_status`. However, the actual backend schema in `backend/app/agents/reviewer.py` produces:
  ```python
  class ReviewerOutputSchema(BaseModel):
      passed: bool
      score: float
      compliance_with_objective: str
      evidence_audit: str
      identified_issues: List[str]
      revision_directives: List[str]
  ```
  Because the frontend looked for non-existent field names, the score badge and compliance statement failed to render properly, falling back to a raw JSON dump.
- **Planner Output Schema Inconsistency**: The Chief Planner agent (`backend/app/agents/planner.py`) outputs `stages: List[PlannerStageItem]` with fields `step`, `agent_name`, and `objective`. The frontend looked for `st.agent` and `st.focus`, causing undefined text rendering in blueprint views unless aliased.
- **Passive Pipeline Stages on Dashboard**: In `DashboardPage.tsx`, the 6-agent workforce pipeline stages were rendered as passive non-clickable `div` elements, rather than allowing operators to click an agent to inspect its active context, review its specification, or jump to its workspace console.
- **Settings Persistence Limitations**: In `SettingsPage.tsx`, editing the workspace name simulated saving with a local timeout without updating the workspace name or handling multi-workspace creation feedback cleanly.
- **Missing Filter Reset State**: In `TasksPage.tsx` and `HistoryPage.tsx`, filtering by status did not provide a quick 1-click "Clear Filters" mechanism when zero matching records were found.

### 1.3 Inconsistent Spacing and Visual Density
- **Header vs Content Alignment**: `Header.tsx` used `px-4 sm:px-6` while `AppLayout.tsx` used `p-4 sm:p-6 lg:p-8`. On large monitors (`lg:`), the header was indented 24px while the content was indented 32px (plus the `mx-auto` void), creating misaligned visual edges.
- **Vertical Spacing Scale Discrepancies**: Different pages fluctuated arbitrarily between `space-y-4`, `space-y-6`, and `space-y-8` without an intentional vertical rhythm.

### 1.4 Public Landing Page Requirements
- The landing page at `/` was an early draft that lacked the structured 12-section narrative required to clearly explain how AgentOS coordinates multi-agent work:
  - Needs clear Problem & Solution statements.
  - Needs a step-by-step 7-stage workflow diagram.
  - Needs individual breakdowns for all 6 agents (**Planner**, **Researcher**, **Analyst**, **Developer / Architect**, **Writer**, **Reviewer**).
  - Needs an explanation of the Controlled Autonomy security model.
  - Needs an honest Transparency & Trust section establishing limits and human oversight.
  - Must share the exact dark-first design system tokens with the authenticated app.

---

## 2. Affected Components and Files

| File | Subsystem | Issue Identified | Planned Repair |
| :--- | :--- | :--- | :--- |
| `frontend/src/components/layout/AppLayout.tsx` | Layout Shell | `max-w-7xl mx-auto` causing massive 192px-500px left whitespace void | Remove `max-w-7xl mx-auto`; implement fluid container with `px-4 sm:px-6 lg:px-8 py-6 w-full min-w-0 max-w-[1600px]` |
| `frontend/src/components/layout/Header.tsx` | App Shell | Header padding `px-4 sm:px-6` misaligned with main content | Align padding to `px-4 sm:px-6 lg:px-8` |
| `frontend/src/features/dashboard/DashboardPage.tsx` | Dashboard | Pipeline stages non-clickable; spacing scale inconsistent; empty state button layout | Make pipeline stages interactive; tighten spacing to 16/24px system; align telemetry |
| `frontend/src/features/tasks/TaskWorkspacePage.tsx` | Main AI Workspace | Reviewer fields mismatched (`overall_rating` vs `score`); planner field mismatch (`focus` vs `objective`) | Bind directly to `score`, `passed`, `compliance_with_objective`, `evidence_audit`; expand width |
| `frontend/src/features/landing/LandingPage.tsx` | Public Landing | Missing 12-section narrative; generic marketing copy; missing workflow diagram | Implement complete 12-section architectural landing page sharing exact design tokens |
| `frontend/src/features/tasks/NewTaskPage.tsx` | Task Creation | Squeezed into `max-w-4xl` with empty margins | Expand to `max-w-5xl w-full` with balanced 24px gutters |
| `frontend/src/features/settings/SettingsPage.tsx` | Settings | Narrow container; simulated save without backend sync feedback | Expand width; wire clean workspace creation and profile validation |
| `frontend/src/features/help/HelpPage.tsx` | Documentation | Squeezed container; static text | Expand to `max-w-5xl w-full` with clear operational reference |
| `frontend/src/features/tasks/TasksPage.tsx` | Tasks List | Filter bar lacks active clear action; container width | Make fluid with `max-w-[1600px] w-full`; add 1-click filter reset |
| `frontend/src/features/history/HistoryPage.tsx` | History | Container width; filter reset | Make fluid with `max-w-[1600px] w-full`; add 1-click filter reset |
| `frontend/src/features/artifacts/ArtifactsPage.tsx` | Artifacts | Container width; filter sync | Fluid container; instant preview dialog |
| `frontend/src/features/approvals/ApprovalsPage.tsx` | Approvals | Narrow styling; parameter wrapping | Fluid container; clear parameter code blocks |

---

## 3. Existing Functionality That Must Be Preserved

1. **Authentication & Session Management**:
   - `AuthContext` with Bearer JWT tokens stored in `sessionStorage`.
   - Argon2id password hashing and revocable session tracking.
   - Google OAuth 2.0 flow with state verification.
2. **Multi-Tenant Workspace Scoping**:
   - Workspace isolation enforced via `verify_workspace_access` with `403 Forbidden` protection.
3. **Six Autonomous Agents & Handoff Contracts**:
   - **Planner**: `backend/app/agents/planner.py`
   - **Researcher**: `backend/app/agents/researcher.py` (DuckDuckGo live HTML search)
   - **Analyst**: `backend/app/agents/analyst.py`
   - **Developer**: `backend/app/agents/developer.py`
   - **Writer**: `backend/app/agents/writer.py`
   - **Reviewer**: `backend/app/agents/reviewer.py`
4. **Controlled Autonomy State Machine**:
   - `policies.py` rule evaluation halting external actions in `waiting_approval`.
   - `submitApprovalDecision` resuming execution via the orchestrator engine.
5. **Artifact Storage & Direct Download**:
   - Deliverables saved to disk and database.
   - Attachment downloads via `GET /api/v1/artifacts/{id}/download?token=...`.
6. **Token Quotas & Telemetry**:
   - Usage meters and monthly budget enforcement.

---

## 4. Spacing System to Be Applied

- **4px (`gap-1`, `p-1`)**: Micro adjustments, badges, icon spacing.
- **8px (`gap-2`, `p-2`)**: Compact internal spacing, button gaps, list chips.
- **12px (`gap-3`, `p-3`)**: Related content grouping, alert paddings.
- **16px (`gap-4`, `p-4`)**: Standard component spacing, cards, form fields.
- **24px (`gap-6`, `p-6`, `space-y-6`)**: Section spacing, grid separations.
- **32px (`gap-8`, `p-8`, `space-y-8`)**: Major section separation.

---

## 5. Next Steps

Proceed directly to Phase 2 (Layout & Rendering Repair) followed by Phase 3 (Interaction Repair), Phase 4 (Dashboard & Workspace Polish), Phase 5 (Public Landing Page), and Phase 6 (Testing & Regression Verification).
