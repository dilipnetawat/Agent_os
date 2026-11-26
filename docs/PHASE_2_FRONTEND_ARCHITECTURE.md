# AgentOS — Phase 2 Frontend Architecture & Redesign Specification

**Document Version**: 2.0.0  
**Phase**: Phase 2 — Complete Premium UI/UX Transformation  
**Product**: AgentOS (Universal AI Workforce Operating System)  
**Target Visual Identity**: Premium AI Operations Workspace  
**Status**: Architecture Baseline & Implementation Plan  

---

## 1. Existing Frontend Architecture

### Framework, Runtime & Dependencies
- **Core Framework**: React 18.3.1 + TypeScript 5.7.2
- **Build Tool / Bundler**: Vite 6.0.1 with `@vitejs/plugin-react`
- **Routing**: `react-router-dom` 6.28.0 (Browser router with client-side state)
- **Styling Architecture**: Tailwind CSS 3.4.16 + PostCSS + Autoprefixer
- **Utility Libraries**: `clsx` 2.1.1, `tailwind-merge` 2.5.5
- **Iconography**: `lucide-react` 0.475.0 (tree-shakable SVG icons)
- **State Management**:
  - `AuthContext`: Tracks JWT token in `sessionStorage`, current `User`, and login/register/logout handlers.
  - `WorkspaceContext`: Tracks workspace memberships, active selected workspace, and workspace switching.
  - Local state (`useState`, `useRef`, `useEffect`) across feature pages with 3s active polling on executing runs.
- **API Client**: Standardized fetch wrapper (`ApiClient` in `frontend/src/services/api.ts`) injecting `Bearer` authorization headers, handling JSON bodies, and unwrapping structured error details.

---

## 2. Current Page and Route Inventory

| Route Path | Component | Protection | Description & Current State |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage.tsx` | Public | SaaS marketing hero, 3 architectural pillar cards, basic footer. |
| `/login` | `LoginPage.tsx` | Public | Email and password sign-in form with error alerts. |
| `/register` | `RegisterPage.tsx` | Public | Name, email, password, and workspace creation form. |
| `/onboarding` | `OnboardingPage.tsx` | Protected | Post-registration welcome screen showing 6 agents and quick actions. |
| `/dashboard` | `DashboardPage.tsx` | Protected | Operational overview: stats counters, recent tasks list, pending approvals, ready agents. |
| `/tasks` | `TasksPage.tsx` | Protected | Workforce tasks list with status pills (all, running, completed, draft, failed, cancelled). |
| `/tasks/new` | `NewTaskPage.tsx` | Protected | Objective creation form with 3 suggested benchmark presets and launch/save actions. |
| `/tasks/:taskId` | `TaskWorkspacePage.tsx` | Protected | Main execution console: task objective, action controls (Advance, Cancel, Retry), stage timeline, execution events, findings, deliverable preview. |
| `/agents` | `AgentsPage.tsx` | Protected | Grid of the 6 specialized AI workforce agents showing capabilities. |
| `/agents/:agentId` | `AgentDetailPage.tsx` | Protected | Detailed agent view displaying role contracts, input/output schemas, and system prompt summaries. |
| `/approvals` | `ApprovalsPage.tsx` | Protected | Human-in-the-loop authorization center with Approve and Reject actions. |
| `/artifacts` | `ArtifactsPage.tsx` | Protected | Generated reports repository with in-browser markdown preview modal and file download. |
| `/history` | `HistoryPage.tsx` | Protected | Persistent task and run timeline. |
| `/usage` | `UsagePage.tsx` | Protected | Workspace quotas: Subscription tier, monthly tasks, token consumption bar. |
| `/settings` | `SettingsPage.tsx` | Protected | User profile details, active workspace name, and slug. |
| `*` | `NotFoundPage.tsx` | Public | 404 recovery page returning users to `/dashboard`. |

---

## 3. Existing Backend API Integrations

The frontend interfaces cleanly with the existing FastAPI backend (`/api/v1`):

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/google`, `GET /auth/google/callback`.
- **Workspaces**: `GET /workspaces`, `POST /workspaces`, `GET /workspaces/{id}`, `PATCH /workspaces/{id}`.
- **Tasks**: `GET /tasks?workspace_id=...`, `POST /tasks`, `GET /tasks/{id}`, `PATCH /tasks/{id}`, `POST /tasks/{id}/execute`.
- **Runs & Execution**: `GET /runs/{id}`, `POST /runs/{id}/advance`, `POST /runs/{id}/cancel`, `POST /runs/{id}/retry`, `GET /runs/{id}/events`.
- **Agents**: `GET /agents`, `GET /agents/{id}`.
- **Approvals**: `GET /approvals?workspace_id=...`, `POST /approvals/{id}/decision`.
- **Artifacts**: `GET /artifacts?workspace_id=...`, `GET /artifacts/{id}`, `GET /artifacts/{id}/download?token=...`.
- **Usage & Limits**: `GET /usage?workspace_id=...`, `GET /usage/limits?workspace_id=...`.

**Contract Preservation Guarantee**: No API endpoints, request bodies, query parameters, or response structures will be changed. The redesigned UI binds strictly to these existing contracts.

---

## 4. Reusable Primitives & Components Inventory

### Currently Implemented Primitives:
- `Button` (`primary`, `secondary`, `outline`, `danger`, `ghost` with loading spin state).
- `Badge` & `StatusBadge` (semantic color mapping for workflow states).
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`.
- `Input` with labels, hint, and error states.
- `EmptyState` with icon, title, description, and action button.
- `Skeleton` & `CardSkeleton` for loading states.

### Planned New & Enhanced Primitives for Phase 2:
- **`Textarea`**: Unified styled multiline input with character counters and focus rings.
- **`Select`**: Styled custom select / dropdown menu with consistent dark styling.
- **`Modal` / `Dialog`**: Accessible backdrop modal with focus containment, header, body, footer, and keyboard ESC closure.
- **`Tabs`**: Segmented tab control with smooth active state indicators.
- **`Toast` / `Notification`**: Lightweight transient feedback for user actions (copied, saved, approved, cancelled).
- **`Breadcrumbs`**: Contextual hierarchical navigation (`Workspaces > Tasks > Task Name`).
- **`Tooltip`**: Micro-interaction hover tooltip for collapsed sidebar icons and status hints.
- **`DropdownMenu`**: Account menu, workspace selector popup, and action overflow triggers.
- **`MetricStatCard`**: High-polish operational metrics card with trend indicators and status dots.
- **`StageTimeline`**: Stepped sequential visualization representing the 6-agent milestone pipeline.
- **`MarkdownViewer`**: Syntax-styled, accessible markdown renderer for final deliverables.

---

## 5. Design-System Implementation Plan: "Premium AI Operations Workspace"

### 5.1 Color Tokens & Surfaces
- **App Background**: `#0B0F17` (Deep Obsidian Void)
- **Subtle Surface / Sidebar**: `#101725` (Dark Navy Console)
- **Primary Card Surface**: `#151E2D` (Elevated Panel)
- **Hover / Active Surface**: `#1B2638` (Interactive Surface)
- **Primary Accent**: `#3987FF` (Vibrant Electric Cobalt)
- **Accent Hover / Highlight**: `#5B9CFF` (Bright Sky Cobalt)
- **Accent Glow**: `rgba(57, 135, 255, 0.15)`
- **Borders**:
  - `border`: `rgba(255, 255, 255, 0.08)`
  - `border-subtle`: `rgba(255, 255, 255, 0.04)`
  - `border-active`: `rgba(57, 135, 255, 0.40)`
- **Typography Colors**:
  - `text-primary`: `#F3F6FC`
  - `text-secondary`: `#A0AEC0`
  - `text-muted`: `#718096`
  - `text-accent`: `#60A5FA`
- **Semantic Colors**:
  - Success: `#10B981` (Emerald)
  - Warning: `#F59E0B` (Amber)
  - Error: `#EF4444` (Rose)
  - Info: `#3B82F6` (Blue)
  - Review: `#8B5CF6` (Violet)

### 5.2 Typography & Scale
- Primary Font: `Inter`, system fallback
- Code / Data Font: `JetBrains Mono`, `Fira Code`, monospace
- Hierarchy:
  - Page Title: `text-2xl font-bold tracking-tight text-white`
  - Section Header: `text-base font-semibold text-white`
  - Card Heading: `text-sm font-semibold text-white`
  - Body: `text-xs leading-relaxed text-text-secondary`
  - Micro / Meta: `text-[11px] font-medium text-text-muted`

### 5.3 Shell & Layout
- **Collapsible Sidebar**:
  - Desktop: 64px collapsed (icon-only with tooltips) or 240px expanded.
  - Active indicator bar on selected navigation item.
  - Quick workspace dropdown with badge.
  - User profile trigger at bottom with quick logout and settings link.
- **Header**:
  - Sticky frosted header (`backdrop-blur-md`).
  - Breadcrumb navigation.
  - System status indicator ("Operational").
  - Quick "+ New Task" primary CTA.
- **Mobile Navigation Drawer**:
  - Accessible slide-out navigation for viewports `< 768px`.

---

## 6. Files Planned for Modification & Creation

### Design Tokens & Base Styles:
- `frontend/tailwind.config.js` (update tokens: surfaces, accents, radii, shadows)
- `frontend/src/styles/index.css` (custom utilities, focus rings, scrollbar, animations)
- `frontend/index.html` (fix meta descriptions, font preloads, title)

### New Reusable Primitives (`src/components/ui/`):
- `frontend/src/components/ui/Textarea.tsx`
- `frontend/src/components/ui/Select.tsx`
- `frontend/src/components/ui/Dialog.tsx`
- `frontend/src/components/ui/Tabs.tsx`
- `frontend/src/components/ui/Toast.tsx`
- `frontend/src/components/ui/Breadcrumbs.tsx`
- `frontend/src/components/ui/Tooltip.tsx`
- `frontend/src/components/ui/StatusDot.tsx`

### Enhanced Existing Primitives:
- `frontend/src/components/ui/Button.tsx`
- `frontend/src/components/ui/Badge.tsx`
- `frontend/src/components/ui/Card.tsx`
- `frontend/src/components/ui/Input.tsx`
- `frontend/src/components/ui/EmptyState.tsx`
- `frontend/src/components/ui/LoadingSkeleton.tsx`

### Layout Shell (`src/components/layout/`):
- `frontend/src/components/layout/AppLayout.tsx`
- `frontend/src/components/layout/Sidebar.tsx`
- `frontend/src/components/layout/Header.tsx`

### Redesigned Feature Pages (`src/features/`):
- `frontend/src/features/landing/LandingPage.tsx`
- `frontend/src/features/auth/LoginPage.tsx`
- `frontend/src/features/auth/RegisterPage.tsx`
- `frontend/src/features/onboarding/OnboardingPage.tsx`
- `frontend/src/features/dashboard/DashboardPage.tsx`
- `frontend/src/features/tasks/TasksPage.tsx`
- `frontend/src/features/tasks/NewTaskPage.tsx`
- `frontend/src/features/tasks/TaskWorkspacePage.tsx` (Core operational workspace)
- `frontend/src/features/agents/AgentsPage.tsx`
- `frontend/src/features/agents/AgentDetailPage.tsx`
- `frontend/src/features/approvals/ApprovalsPage.tsx`
- `frontend/src/features/artifacts/ArtifactsPage.tsx`
- `frontend/src/features/history/HistoryPage.tsx`
- `frontend/src/features/usage/UsagePage.tsx`
- `frontend/src/features/settings/SettingsPage.tsx`
- `frontend/src/features/shared/NotFoundPage.tsx`

---

## 7. Compatibility Risks & Mitigations

1. **Backend Contract Drift Risk**:
   - *Mitigation*: Strictly maintain `api.ts` method signatures and JSON schemas. Redesign views without modifying response expectations.
2. **Polling & Concurrency Interruption Risk**:
   - *Mitigation*: Preserve the 3s polling interval in `TaskWorkspacePage.tsx` and ensure active runs cleanly handle rapid state transitions (`queued` -> `planning` -> `running` -> `reviewing` -> `completed`).
3. **Download URL Token Serialization Risk**:
   - *Mitigation*: Retain `getArtifactDownloadUrl(art.id)` which appends `?token=...` for browser attachment downloads.
4. **TypeScript Build Breakage Risk**:
   - *Mitigation*: Run `npm run build` (`tsc && vite build`) after each stage to guarantee 0 compile errors before moving to the next stage.
