import html
import json
import os
import re
import time
from typing import Any, Dict, List, Optional, Type, TypeVar
from urllib.parse import unquote
from pydantic import BaseModel
from app.core.config import settings
from app.core.exceptions import ExecutionError
from app.core.logging import logger
from app.integrations.ai.base import AICompletionRequest, AICompletionResponse, BaseAIProvider

T = TypeVar("T", bound=BaseModel)


class GeminiProvider(BaseAIProvider):
    """Google Gemini AI integration supporting structured output validation."""

    def __init__(self, api_key: Optional[str] = None, default_model: Optional[str] = None):
        self.api_key = api_key if api_key is not None else settings.GEMINI_API_KEY
        self.default_model = default_model or settings.GEMINI_DEFAULT_MODEL
        self._client = None

        if self.api_key:
            try:
                from google import genai
                from google.genai import types
                http_opts = types.HttpOptions(
                    timeout=10000,
                    retry_options=types.HttpRetryOptions(attempts=1),
                )
                self._client = genai.Client(api_key=self.api_key, http_options=http_opts)
                logger.info(f"Initialized Google Gen AI Client with model {self.default_model}")
            except Exception as e:
                logger.error(f"Failed to initialize Google Gen AI Client: {e}")
                self._client = None
                if settings.ENVIRONMENT == "production":
                    raise ExecutionError(f"Critical AI provider initialization failure: {e}")
        else:
            if settings.ENVIRONMENT == "production":
                raise ExecutionError("GEMINI_API_KEY is required in production environment. Evaluation mode is prohibited.")
            logger.info("No GEMINI_API_KEY detected. Running in deterministic evaluation mode for development/testing.")

    @property
    def is_live(self) -> bool:
        return self._client is not None

    def _sanitize(self, msg: str) -> str:
        if self.api_key and self.api_key in msg:
            return msg.replace(self.api_key, "[REDACTED]")
        return msg

    @staticmethod
    def _extract_response_text(response) -> str:
        if response is None:
            return ""
        if hasattr(response, "text") and response.text:
            return response.text.strip()
        if hasattr(response, "candidates") and response.candidates:
            c0 = response.candidates[0]
            if hasattr(c0, "content") and c0.content and hasattr(c0.content, "parts") and c0.content.parts:
                parts = [getattr(p, "text", "") for p in c0.content.parts if getattr(p, "text", None)]
                return "".join(parts).strip()
        return ""

    def generate_completion(self, request: AICompletionRequest) -> AICompletionResponse:
        primary_model = self.default_model
        models_to_try = [primary_model]
        for m in ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"]:
            if m not in models_to_try:
                models_to_try.append(m)

        if self.is_live and self._client:
            from google.genai import types

            last_error = None
            for model in models_to_try:
                try:
                    config = types.GenerateContentConfig(
                        system_instruction=request.system_instruction,
                        temperature=request.temperature,
                        max_output_tokens=max(request.max_output_tokens or 2048, 1024),
                    )

                    response = self._client.models.generate_content(
                        model=model,
                        contents=request.prompt,
                        config=config,
                    )

                    prompt_tokens = 0
                    comp_tokens = 0
                    if hasattr(response, "usage_metadata") and response.usage_metadata:
                        prompt_tokens = getattr(response.usage_metadata, "prompt_token_count", 0) or 0
                        comp_tokens = getattr(response.usage_metadata, "candidates_token_count", 0) or 0

                    content_text = self._extract_response_text(response)
                    return AICompletionResponse(
                        content=content_text,
                        prompt_tokens=prompt_tokens,
                        completion_tokens=comp_tokens,
                        total_tokens=prompt_tokens + comp_tokens,
                        model_name=model,
                    )
                except Exception as e:
                    last_error = e
                    sanitized_err = self._sanitize(str(e))
                    logger.warning(f"Gemini API invocation attempt on '{model}' failed: {sanitized_err}")
                    if not any(code in str(e) for code in ["503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "timeout", "DeadlineExceeded"]):
                        break

            sanitized_err = self._sanitize(str(last_error))
            logger.error(f"Gemini API invocation error: {sanitized_err}")
            if settings.ENVIRONMENT == "production":
                raise ExecutionError(f"AI Provider error during completion: {sanitized_err}")
            logger.warning(f"Live Gemini completion failed ({sanitized_err}). Falling back to evaluation mode.")

        # Evaluation / Offline fallback
        if settings.ENVIRONMENT == "production":
            raise ExecutionError("Live AI generation failed or provider is offline. Deterministic evaluation fallback is prohibited in production mode.")

        return AICompletionResponse(
            content=f"Generated output based on objective: {request.prompt[:100]}...",
            prompt_tokens=150,
            completion_tokens=300,
            total_tokens=450,
            model_name=f"{primary_model} (evaluation-mode)",
        )

    def generate_structured(self, request: AICompletionRequest, schema: Type[T]) -> T:
        primary_model = self.default_model
        models_to_try = [primary_model]
        for m in ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"]:
            if m not in models_to_try:
                models_to_try.append(m)

        if self.is_live and self._client:
            from google.genai import types

            last_error = None
            for model in models_to_try:
                try:
                    config = types.GenerateContentConfig(
                        system_instruction=request.system_instruction,
                        temperature=request.temperature,
                        max_output_tokens=max(request.max_output_tokens or 2048, 1024),
                        response_mime_type="application/json",
                        response_schema=schema,
                    )

                    response = self._client.models.generate_content(
                        model=model,
                        contents=request.prompt,
                        config=config,
                    )

                    raw_text = self._extract_response_text(response)
                    if not raw_text:
                        raw_text = "{}"
                    if raw_text.startswith("```json"):
                        raw_text = raw_text[7:]
                    elif raw_text.startswith("```"):
                        raw_text = raw_text[3:]
                    if raw_text.endswith("```"):
                        raw_text = raw_text[:-3]
                    raw_text = raw_text.strip()

                    data = json.loads(raw_text)
                    return schema.model_validate(data)
                except Exception as e:
                    last_error = e
                    sanitized_err = self._sanitize(str(e))
                    logger.warning(f"Google Gemini live structured generation on '{model}' failed: {sanitized_err}")
                    if not any(code in str(e) for code in ["503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "timeout", "DeadlineExceeded"]):
                        break

            sanitized_err = self._sanitize(str(last_error))
            logger.error(f"Google Gemini live structured generation failed: {sanitized_err}")
            if settings.ENVIRONMENT == "production":
                raise ExecutionError(f"AI Provider error during structured generation: {sanitized_err}")
            logger.warning(f"Live Gemini structured generation failed ({sanitized_err}). Falling back to deterministic evaluation template.")

        if settings.ENVIRONMENT == "production":
            raise ExecutionError("Live AI generation failed or provider is offline. Deterministic evaluation fallback is prohibited in production mode.")

        # Deterministic generation conforming to schema fields
        return self._generate_fallback_structured(request, schema)

    def _extract_topic_context(self, prompt: str) -> dict:
        """Extract clean topic and domain keywords from prompt."""
        topic = ""
        m = re.search(r"objective:\s*([^\n\r]+)", prompt, re.IGNORECASE)
        if m and m.group(1).strip():
            topic = m.group(1).strip()
        else:
            lines = [l.strip() for l in prompt.split("\n") if l.strip()]
            for i, l in enumerate(lines):
                if l.lower() == "objective:" and i + 1 < len(lines):
                    topic = lines[i + 1].strip()
                    break
        if not topic:
            for l in prompt.split("\n"):
                clean = l.strip()
                if clean and not clean.lower().startswith(("establish", "handoff", "upstream", "produce", "original")):
                    topic = clean
                    break
        if not topic:
            topic = "Strategic Business Opportunity"

        topic = re.sub(r"[#*`]", "", topic).strip()

        # Parse upstream citations if present in prompt
        citations = []
        raw_cites = re.findall(r"- \[([^\]]+)\]\(([^)]+)\):\s*([^\n\r]+)", prompt)
        for t, u, s in raw_cites:
            citations.append({
                "title": t.strip(),
                "url": u.strip(),
                "snippet": s.strip(),
                "is_live": not ("agentos.ai/docs" in u or "[Offline Template]" in t),
            })

        archetype = self._detect_archetype(topic)

        return {
            "topic": topic,
            "citations": citations,
            "archetype": archetype,
        }

    def _detect_archetype(self, topic: str) -> str:
        """Classify objective into a specific functional domain."""
        lower = topic.lower()
        if any(k in lower for k in ["cybersecurity", "security", "threat", "vulnerability", "prompt injection", "attack", "risk analysis"]):
            return "security"
        if any(k in lower for k in ["ev", "electric vehicle", "adoption", "automotive", "charging", "clean energy", "market research", "industry"]):
            return "research"
        if any(k in lower for k in ["student", "productivity", "app", "mobile app", "web app", "software", "project plan"]):
            return "app_project"
        if any(k in lower for k in ["saas", "business proposal", "startup", "proposal", "business plan", "commercial", "monetization"]):
            return "business_proposal"
        return "general"

    def _generate_fallback_structured(self, request: AICompletionRequest, schema: Type[T]) -> T:
        """Create a useful, transparent structural template conforming strictly to schema."""
        schema_name = schema.__name__
        ctx = self._extract_topic_context(request.prompt)
        topic = ctx["topic"]
        archetype = ctx["archetype"]
        live_cites = [c for c in ctx["citations"] if c.get("is_live")]

        # =========================================================================
        # 1. PLANNER
        # =========================================================================
        if "Plan" in schema_name:
            if archetype == "security":
                stages = [
                    {"step": 0, "agent_name": "researcher", "objective": f"Catalog threat vectors, agentic attack surfaces, and known CVE patterns for {topic[:60]}"},
                    {"step": 1, "agent_name": "analyst", "objective": f"Classify OWASP agent risk categories, blast radius impacts, and governance gaps for {topic[:60]}"},
                    {"step": 2, "agent_name": "developer", "objective": f"Specify defense-in-depth security architecture, sandbox isolation, and audit logging for {topic[:60]}"},
                    {"step": 3, "agent_name": "writer", "objective": f"Synthesize complete cybersecurity threat model and mitigation blueprint for {topic[:60]}"},
                ]
            elif archetype == "research":
                stages = [
                    {"step": 0, "agent_name": "researcher", "objective": f"Formulate research framework and evidence requirements for {topic[:60]}"},
                    {"step": 1, "agent_name": "analyst", "objective": f"Structure segment dynamics, infrastructure bottlenecks, and policy gaps for {topic[:60]}"},
                    {"step": 2, "agent_name": "developer", "objective": f"Design telemetry data collection pipeline and monitoring architecture for {topic[:60]}"},
                    {"step": 3, "agent_name": "writer", "objective": f"Synthesize comprehensive market investigation report and evidence matrix for {topic[:60]}"},
                ]
            elif archetype == "app_project":
                stages = [
                    {"step": 0, "agent_name": "researcher", "objective": f"Survey target user workflow pain points, existing tooling, and feature benchmarks for {topic[:60]}"},
                    {"step": 1, "agent_name": "analyst", "objective": f"Prioritize core user personas, feature friction points, and retention risks for {topic[:60]}"},
                    {"step": 2, "agent_name": "developer", "objective": f"Design full-stack software architecture, data schemas, API contracts, and MVP sprint plan for {topic[:60]}"},
                    {"step": 3, "agent_name": "writer", "objective": f"Author complete product requirements document (PRD) and implementation plan for {topic[:60]}"},
                ]
            elif archetype == "business_proposal":
                stages = [
                    {"step": 0, "agent_name": "researcher", "objective": f"Investigate target buyer workflow bottlenecks and software category dynamics for {topic[:60]}"},
                    {"step": 1, "agent_name": "analyst", "objective": f"Structure competitive differentiation, unit economics framework, and TAM formulas for {topic[:60]}"},
                    {"step": 2, "agent_name": "developer", "objective": f"Specify multi-tenant cloud architecture, billing integration, and tenant isolation for {topic[:60]}"},
                    {"step": 3, "agent_name": "writer", "objective": f"Author executive business proposal and commercial launch roadmap for {topic[:60]}"},
                ]
            else:
                stages = [
                    {"step": 0, "agent_name": "researcher", "objective": f"Formulate research framework and evidence requirements for {topic[:60]}"},
                    {"step": 1, "agent_name": "analyst", "objective": f"Structure strategic analysis framework and hypothesis matrix for {topic[:60]}"},
                    {"step": 2, "agent_name": "developer", "objective": f"Design technical systems architecture and schema specifications for {topic[:60]}"},
                    {"step": 3, "agent_name": "writer", "objective": f"Compile executive deliverable report and roadmap for {topic[:60]}"},
                ]

            data = {
                "summary": f"[Template — not AI-generated] Execution roadmap framework for: {topic[:90]}",
                "missing_information": [
                    "Empirical market statistics and figures require live web retrieval or active Gemini API connection.",
                    "Quantitative domain metrics require direct customer survey inputs or verified primary datasets.",
                ],
                "stages": stages,
                "constraints": [
                    "Zero-fabrication rule: Do not invent market sizes, growth rates, competitor stats, or citations in offline mode",
                    "Explicitly label all hypotheses as [Unverified hypothesis] and architectures as [Suggested approach]",
                ],
            }

        # =========================================================================
        # 2. RESEARCHER
        # =========================================================================
        elif "Research" in schema_name:
            if live_cites:
                citations = [
                    {
                        "title": c["title"],
                        "url": c["url"],
                        "snippet": c["snippet"],
                        "reliability": "medium",
                    }
                    for c in live_cites
                ]
                findings = [
                    f"[Verified from source] Retrieved relevant source '{c['title']}': {c['snippet'][:120]}"
                    for c in live_cites[:2]
                ]
                findings.append(
                    "[Data unavailable] Additional quantitative verification and synthesis require active Gemini API connection."
                )
            else:
                citations = [
                    {
                        "title": f"[Offline Template] Research Framework: {topic[:50]}",
                        "url": "https://agentos.ai/docs/research-guidelines",
                        "snippet": "Notice: Offline mode active. Live empirical web search was not executed. Populate this table with verified URLs upon connecting live search or Gemini API.",
                        "reliability": "unverified",
                    }
                ]
                findings = [
                    f"[Template — not AI-generated] Structured research framework established for: '{topic[:60]}'.",
                    "[Data unavailable] Quantitative statistics, market valuations, and empirical growth rates require live search retrieval or Gemini connectivity.",
                    f"[Suggested approach] Focus investigation on key operational bottlenecks, regulatory constraints, and current manual workflows in '{topic[:50]}'.",
                ]

            data = {
                "topic": topic[:70],
                "key_findings": findings,
                "assumptions": [
                    f"[Unverified hypothesis] Target cohort experiences meaningful operational friction in {topic[:50]}.",
                    "[User-provided information] Research scope initialized directly from user-provided objective prompt.",
                ],
                "conflicts_detected": [
                    "[Data unavailable] Conflicting external claims require multi-source live web search or empirical survey data."
                ],
                "citations": citations,
            }

        # =========================================================================
        # 3. ANALYST
        # =========================================================================
        elif "Analyst" in schema_name or "Analysis" in schema_name:
            if archetype == "security":
                comps = [
                    {
                        "name": "[Template — not AI-generated] Legacy Rule-Based WAF / API Gateway",
                        "strength": "[Suggested approach] Deterministic regex matching for structured SQL/XSS signatures",
                        "weakness": "[Unverified hypothesis] Blind to semantic prompt injection and indirect agent manipulation",
                    },
                    {
                        "name": "[Template — not AI-generated] Autonomous Agent Framework (Ungated)",
                        "strength": "[Suggested approach] Rapid end-to-end task execution without human bottlenecks",
                        "weakness": "[Unverified hypothesis] Vulnerable to excessive agency, credential leakage, and cascading tool failure",
                    },
                ]
                market_gaps = [
                    "[Suggested approach] Deterministic tool gating, semantic boundary inspection, and tamper-evident execution logs.",
                    "[Data unavailable] Precise vulnerability prevalence statistics require CVE database queries or enterprise audit scans.",
                ]
                target_customers = [
                    f"[User-provided information] Security architects, enterprise compliance officers, and platform teams deploying {topic[:50]}"
                ]
                risks = [
                    {
                        "category": "[Suggested approach] Indirect Prompt Injection",
                        "description": "Adversarial instructions embedded within external untrusted inputs override system directives",
                        "mitigation": "Enforce strict isolation between reasoning prompts and untrusted inputs using dual-model verification",
                    },
                    {
                        "category": "[Suggested approach] Excessive Agency & Privilege Escalation",
                        "description": "Agent executes sensitive tool invocations without human-in-the-loop validation",
                        "mitigation": "Enforce controlled autonomy with explicit operator approval gates on destructive operations",
                    },
                ]
                tam = "[Data unavailable] Enterprise blast radius calculation framework: Impact Scope = Connected APIs * Sensitivity Classification * Maximum Autonomous Action Limit. Specific financial loss metrics require audited incident disclosure reports."

            elif archetype == "research":
                comps = [
                    {
                        "name": "[Template — not AI-generated] Incumbent Category Provider",
                        "strength": "[Suggested approach] Established brand presence, manufacturing scale, and distribution networks",
                        "weakness": "[Unverified hypothesis] Slower software iteration and reliance on legacy operational models",
                    },
                    {
                        "name": "[Template — not AI-generated] Specialized Category Innovator",
                        "strength": "[Suggested approach] Dedicated purpose-built platform with high technical optimization",
                        "weakness": "[Unverified hypothesis] Smaller service footprint, component supply vulnerabilities, and higher unit costs",
                    },
                ]
                market_gaps = [
                    f"[Suggested approach] Standardized operational infrastructure and automated diagnostics tailored to {topic[:50]}.",
                    "[Data unavailable] Segment-specific market share percentages require audited regulatory filings or primary telemetry.",
                ]
                target_customers = [
                    f"[User-provided information] Operators, fleet managers, and end-users participating in {topic[:50]}"
                ]
                risks = [
                    {
                        "category": "[Suggested approach] Infrastructure & Adoption Bottlenecks",
                        "description": "Adoption pace constrained by uneven regional infrastructure rollout and capital costs",
                        "mitigation": "Target high-density commercial corridors and utilize leasing or BaaS financing structures",
                    },
                    {
                        "category": "[Suggested approach] Regulatory & Compliance Variations",
                        "description": "Changing subsidy policies and local municipal standard shifts",
                        "mitigation": "Design modular, standard-agnostic operational processes adaptable to policy changes",
                    },
                ]
                tam = "[Data unavailable] Specific dollar figures require verified live research. Estimation Framework: TAM = Total active registered vehicle fleet * EV transition replacement rate; SAM = Accessible urban and commercial fleet segment; SOM = Target 12-month vehicle or infrastructure deployment capacity."

            elif archetype == "app_project":
                comps = [
                    {
                        "name": "[Template — not AI-generated] Generic Note & Task Management Tool",
                        "strength": "[Suggested approach] Broad cross-platform adoption, rich markdown support, and flexible templates",
                        "weakness": "[Unverified hypothesis] High setup friction, steep learning curve, and lack of proactive academic deadline tracking",
                    },
                    {
                        "name": "[Template — not AI-generated] Dedicated Study Timer / Flashcard Tool",
                        "strength": "[Suggested approach] Deeply optimized single-mechanic habit loop (Pomodoro, spaced repetition)",
                        "weakness": "[Unverified hypothesis] Fragmented tooling requiring manual data re-entry across separate apps",
                    },
                ]
                market_gaps = [
                    f"[Suggested approach] Zero-setup automated syllabus import, task auto-scheduling, and distraction-free study blocks for {topic[:50]}.",
                    "[Data unavailable] Student willingness-to-pay and retention metrics require structured user surveys.",
                ]
                target_customers = [
                    f"[User-provided information] Students and educators managing multi-course workloads and study groups in {topic[:50]}"
                ]
                risks = [
                    {
                        "category": "[Suggested approach] Semester-End Churn",
                        "description": "Cyclical drop in daily active usage during academic break periods",
                        "mitigation": "Provide non-academic project tracking, personal goal-setting, and habit retention features",
                    },
                    {
                        "category": "[Suggested approach] Mobile Distraction Overload",
                        "description": "App notifications competing with social media for student attention",
                        "mitigation": "Implement batch notification digests, strict focus modes, and clean minimalist UI",
                    },
                ]
                tam = "[Data unavailable] Student market sizing framework: TAM = Total enrolled higher-education and secondary students; SAM = Smartphone-enabled students in target language/region; SOM = Campus ambassador and direct digital acquisition cohort for Year 1."

            elif archetype == "business_proposal":
                comps = [
                    {
                        "name": "[Template — not AI-generated] Legacy Enterprise Software Suite",
                        "strength": "[Suggested approach] Multi-year enterprise contracts, brand recognition, and vendor consolidation",
                        "weakness": "[Unverified hypothesis] Bloated feature set, complex 6-month onboarding, and high seat-based licensing",
                    },
                    {
                        "name": "[Template — not AI-generated] Fragmented Niche Point Solutions",
                        "strength": "[Suggested approach] Fast self-serve signup and targeted single-workflow optimization",
                        "weakness": "[Unverified hypothesis] Poor interoperability, multiple subscription bills, and siloed organization data",
                    },
                ]
                market_gaps = [
                    f"[Suggested approach] Unified, automated workflow combining modular APIs, usage-based billing, and sub-1-day time-to-value for {topic[:50]}.",
                    "[Data unavailable] Segment-specific customer acquisition cost (CAC) and LTV require live market testing.",
                ]
                target_customers = [
                    f"[User-provided information] Operations leads, team managers, and enterprise buyers addressing {topic[:50]}"
                ]
                risks = [
                    {
                        "category": "[Suggested approach] Procurement & Sales Cycle Delays",
                        "description": "Enterprise procurement inertia and security review friction delaying contract closure",
                        "mitigation": "Offer product-led growth (PLG) self-serve tier with instant departmental onboarding",
                    },
                    {
                        "category": "[Suggested approach] Platform License Under-Utilization",
                        "description": "Incomplete team onboarding leading to seat churn at renewal",
                        "mitigation": "Establish proactive customer success checkpoints, automated usage nudges, and milestone alerts",
                    },
                ]
                tam = "[Data unavailable] SaaS Market Sizing Model (No fabricated figures): TAM = Total addressable target businesses globally * Estimated annual ACV; SAM = Addressable businesses matching ideal customer profile (ICP) in target launch countries; SOM = Year 1-2 realistic customer capture target based on sales capacity."

            else:
                comps = [
                    {
                        "name": "[Template — not AI-generated] Incumbent Category Provider",
                        "strength": "[Suggested approach] Established market presence and enterprise distribution channels",
                        "weakness": "[Unverified hypothesis] Slower release cycles, high maintenance overhead, and legacy technical debt",
                    },
                    {
                        "name": "[Template — not AI-generated] Specialized Point Solution",
                        "strength": "[Suggested approach] Deeply optimized single-feature workflow",
                        "weakness": "[Unverified hypothesis] Fragmented integration capabilities requiring manual data coordination",
                    },
                ]
                market_gaps = [
                    f"[Suggested approach] Automated, end-to-end workflow execution tailored to {topic[:50]}.",
                    "[Data unavailable] Specific verified market share gaps require primary customer surveys or live web search.",
                ]
                target_customers = [
                    f"[User-provided information] Stakeholders, operators, and end-users addressing {topic[:50]}"
                ]
                risks = [
                    {
                        "category": "[Suggested approach] Adoption Friction",
                        "description": "Target users relying on established manual workarounds or spreadsheet habits",
                        "mitigation": "Provide frictionless onboarding, clear time-to-value milestones, and data import tools",
                    },
                    {
                        "category": "[Suggested approach] Data Accuracy & Verification",
                        "description": "Operating on unverified assumptions before empirical customer validation",
                        "mitigation": "Validate core hypotheses with structured interviews before committing development resources",
                    },
                ]
                tam = "[Data unavailable] Specific dollar figures require verified live research. Framework: TAM (Total potential target units * expected annual value) | SAM (Accessible segment via target channels) | SOM (Achievable year 1-2 capture capacity)."

            data = {
                "competitors": comps,
                "market_gaps": market_gaps,
                "target_customers": target_customers,
                "risks": risks,
                "tam_sam_som": tam,
            }

        # =========================================================================
        # 4. DEVELOPER
        # =========================================================================
        elif "Developer" in schema_name or "Tech" in schema_name:
            if archetype == "security":
                stack = [
                    "[Suggested approach] Python 3.12 / FastAPI (Secure Gateway & Policy Enforcement)",
                    "[Suggested approach] OpenFGA / OPA (Fine-Grained Role-Based Access Control)",
                    "[Suggested approach] PostgreSQL 16 (Tamper-Evident Audit Trails & Incident Records)",
                    "[Suggested approach] Docker & gVisor (Isolated Sandboxed Tool Execution)",
                ]
                arch = (
                    f"[Suggested approach] Defense-in-depth security runtime architecture for {topic[:60]}. "
                    "Enforces strict perimeter isolation between reasoning engines, untrusted external inputs, and privileged execution tools."
                )
                db = [
                    {"table": "security_policies", "columns": ["id", "workspace_id", "policy_name", "allowed_actions", "requires_human_approval", "created_at"]},
                    {"table": "tool_execution_audits", "columns": ["id", "agent_name", "tool_name", "invocation_params_hash", "authorization_status", "executed_at"]},
                    {"table": "security_incidents", "columns": ["id", "threat_category", "severity", "payload_excerpt", "mitigation_action", "resolved_at"]},
                ]
                endpoints = [
                    {"method": "POST", "path": "/api/v1/security/validate-input", "description": "Inspect user prompt and input data for adversarial prompt injection"},
                    {"method": "POST", "path": "/api/v1/security/authorize-action", "description": "Evaluate tool execution against controlled autonomy approval policies"},
                    {"method": "GET", "path": "/api/v1/security/audit-log", "description": "Query immutable execution and authorization audit records"},
                ]
            elif archetype == "research":
                stack = [
                    "[Suggested approach] Python 3.12 / FastAPI (Telemetry Ingestion & Data Pipeline)",
                    "[Suggested approach] PostgreSQL 16 + TimescaleDB (Timeseries Metrics & Spatial Indexing)",
                    "[Suggested approach] Redis 7 (Real-Time Ingestion Buffer & Cache)",
                    "[Suggested approach] Docker & OpenAPI (Service Packaging & API Contract)",
                ]
                arch = (
                    f"[Suggested approach] Telemetry and market data ingestion pipeline for {topic[:60]}. "
                    "Supports high-frequency timeseries aggregation, spatial station queries, and automated adoption rate benchmarking."
                )
                db = [
                    {"table": "infrastructure_nodes", "columns": ["id", "operator_name", "latitude", "longitude", "capacity_kw", "connector_type", "status"]},
                    {"table": "telemetry_metrics", "columns": ["id", "node_id", "metric_name", "metric_value", "recorded_at"]},
                    {"table": "adoption_benchmarks", "columns": ["id", "region_code", "category", "verified_units", "reporting_period"]},
                ]
                endpoints = [
                    {"method": "GET", "path": "/api/v1/infrastructure/nodes", "description": "List infrastructure nodes filtered by region and operational status"},
                    {"method": "POST", "path": "/api/v1/telemetry/ingest", "description": "Ingest device or operational telemetry batches with schema validation"},
                    {"method": "GET", "path": "/api/v1/benchmarks/adoption", "description": "Retrieve aggregated regional adoption metrics across reporting periods"},
                ]
            elif archetype == "app_project":
                stack = [
                    "[Suggested approach] React Native / Flutter (Cross-Platform Mobile Client)",
                    "[Suggested approach] Python 3.12 / FastAPI (Backend Application API)",
                    "[Suggested approach] PostgreSQL 16 + Redis (Relational Persistence & Session Caching)",
                    "[Suggested approach] SQLite / WatermelonDB (Offline-First Local Device Storage)",
                ]
                arch = (
                    f"[Suggested approach] Offline-first client-server architecture designed for {topic[:60]}. "
                    "Features optimistic local UI updates, background synchronization, and conflict-free delta replication."
                )
                db = [
                    {"table": "user_profiles", "columns": ["id", "email", "timezone", "academic_stage", "created_at"]},
                    {"table": "course_modules", "columns": ["id", "user_id", "course_code", "title", "instructor", "semester"]},
                    {"table": "assignments", "columns": ["id", "course_id", "title", "due_date", "estimated_minutes", "priority", "status"]},
                    {"table": "focus_sessions", "columns": ["id", "assignment_id", "duration_minutes", "distraction_count", "completed_at"]},
                ]
                endpoints = [
                    {"method": "GET", "path": "/api/v1/assignments", "description": "Retrieve student assignments sorted by urgency and priority"},
                    {"method": "POST", "path": "/api/v1/assignments", "description": "Create course assignment with deadline alerts and time budget"},
                    {"method": "POST", "path": "/api/v1/sessions/start", "description": "Log focus study session with local timer telemetry"},
                ]
            elif archetype == "business_proposal":
                stack = [
                    "[Suggested approach] Next.js / TypeScript (Multi-Tenant Web Console)",
                    "[Suggested approach] Python 3.12 / FastAPI (Core Business Logic & Webhook Workers)",
                    "[Suggested approach] PostgreSQL 16 (Row-Level Security Multi-Tenant Persistence)",
                    "[Suggested approach] Stripe Billing & Redis (Subscription Meters & Rate Limiting)",
                ]
                arch = (
                    f"[Suggested approach] Scalable multi-tenant cloud SaaS architecture for {topic[:60]}. "
                    "Enforces row-level tenant data isolation, role-based access control, and asynchronous worker queues."
                )
                db = [
                    {"table": "organizations", "columns": ["id", "name", "slug", "subscription_tier", "stripe_customer_id", "created_at"]},
                    {"table": "organization_members", "columns": ["id", "organization_id", "user_id", "role", "status"]},
                    {"table": "usage_meters", "columns": ["id", "organization_id", "metric_name", "quantity", "billing_period_start"]},
                    {"table": "subscription_invoices", "columns": ["id", "organization_id", "stripe_invoice_id", "amount_usd", "status"]},
                ]
                endpoints = [
                    {"method": "GET", "path": "/api/v1/workspace/metrics", "description": "Retrieve organization usage meters against subscription tier limits"},
                    {"method": "POST", "path": "/api/v1/billing/checkout", "description": "Generate Stripe checkout session for plan upgrade or add-ons"},
                    {"method": "POST", "path": "/api/v1/organization/invite", "description": "Invite team member with role-based workspace permissions"},
                ]
            else:
                stack = [
                    "[Suggested approach] Python 3.12 / FastAPI (Backend Services)",
                    "[Suggested approach] React 18 / TypeScript (Client Interface)",
                    "[Suggested approach] PostgreSQL 16 (Relational Persistence)",
                    "[Suggested approach] Docker & OpenAPI (Packaging & Contract)",
                ]
                arch = (
                    f"[Suggested approach] Modular client-server architecture designed for {topic[:60]}. "
                    "Enforces decoupled API contracts, strict schema validation, and isolated tenant persistence."
                )
                db = [
                    {"table": "core_entities", "columns": ["id", "workspace_id", "title", "status", "created_at"]},
                    {"table": "execution_pipelines", "columns": ["id", "entity_id", "current_stage", "metadata_json"]},
                    {"table": "deliverable_records", "columns": ["id", "pipeline_id", "content_markdown", "verified_at"]},
                ]
                endpoints = [
                    {"method": "GET", "path": "/api/v1/resources", "description": "List resources matching user criteria"},
                    {"method": "POST", "path": "/api/v1/resources", "description": "Create resource with input validation"},
                    {"method": "GET", "path": "/api/v1/resources/{id}/status", "description": "Retrieve execution status"},
                ]

            data = {
                "tech_stack": stack,
                "architecture_overview": arch,
                "database_schema": db,
                "api_endpoints": endpoints,
                "mvp_timeline_weeks": 6,
            }

        # =========================================================================
        # 5. WRITER
        # =========================================================================
        elif "Writer" in schema_name or "Deliverable" in schema_name:
            clean_title = topic[:60].strip().title()

            if live_cites:
                cites_block = "\n".join([f"- [{c['title']}]({c['url']}): *\"{c['snippet'][:100]}...\"*" for c in live_cites])
                cites_table_rows = "\n".join([
                    f"| {c['title'][:40]} | **[Verified from source]** | [{c['url'][:45]}...]({c['url']}) | High |"
                    for c in live_cites
                ])
                citations_list = [{"title": c["title"], "url": c["url"]} for c in live_cites]
            else:
                cites_block = "- *Notice: Live web search was unavailable or unconfigured. No live URLs were parsed.*"
                cites_table_rows = (
                    "| Quantitative Market Sizing | **[Data unavailable]** | Primary industry reports, census data, SEC/regulatory filings | To be populated |\n"
                    "| Annual Growth Projections | **[Data unavailable]** | Published economic analyses with documented sample sizes | To be populated |\n"
                    "| Competitor Benchmarking | **[Unverified hypothesis]** | Direct user testing, audited financial reports, public pricing | To be populated |\n"
                    "| Customer Need Validation | **[Unverified hypothesis]** | Structured interviews with target cohort (min. 20 participants) | To be populated |"
                )
                citations_list = [
                    {
                        "title": f"[Offline Template] Research & Verification Guidelines: {clean_title}",
                        "url": "https://agentos.ai/docs/research-guidelines",
                    }
                ]

            # Custom Report Generation by Archetype
            if archetype == "security":
                report_title = f"Cybersecurity Threat Model & Risk Analysis: {clean_title}"
                exec_summary = (
                    f"[Template — not AI-generated] Comprehensive threat model, vulnerability taxonomy, "
                    f"and defensive security architecture framework for: {topic[:90]}."
                )
                body = f"""# Cybersecurity Threat Model & Risk Analysis: {clean_title}

> 📋 **Template — not AI-generated**: This deliverable was created in deterministic offline mode (no `GEMINI_API_KEY` configured).
> ⚠️ **Verification Notice**: Empirical claims, vulnerability stats, and real CVE citations are omitted or labeled `[Data unavailable]`. Connect a Google Gemini API key in `backend/.env` to enable live generative threat analysis.

## 1. Executive Summary & Scope
- **User-Provided Objective**: {topic}
- **Assessment Scope**: [User-provided information] Critical attack surfaces, prompt injection vectors, tool invocation privileges, and data exfiltration pathways.
- **Deliverable Purpose**: Provide a defensive security architecture, risk taxonomy, and mitigation checklist ready for audit validation.

## 2. Threat Surface Taxonomy & Vulnerability Breakdown
- **Indirect Prompt Injection**: [Suggested approach] Attackers embed adversarial payload strings into external data (web pages, emails, databases) that hijack LLM agent reasoning.
- **Excessive Agency & Privilege Escalation**: [Suggested approach] Autonomous tool execution without boundary checks allowing unvetted external modifications.
- **Sensitive Data & Credential Exfiltration**: [Suggested approach] Context window leakage through unauthorized API egress or prompt reflection.

## 3. Security Risk Assessment Matrix (Ready for Evidence)

| Threat Vector | Current Status | Impact Severity | Mitigation Pattern |
| :--- | :--- | :--- | :--- |
| Indirect Prompt Injection | **[Unverified hypothesis]** | Critical | Isolated dual-model validation & semantic input boundaries |
| Excessive Tool Agency | **[Unverified hypothesis]** | High | Controlled autonomy human-in-the-loop approval gates |
| Credential Exposure | **[Unverified hypothesis]** | High | Ephemeral scoped tokens & centralized secrets vault |
| Supply Chain Vulnerabilities | **[Data unavailable]** | Medium | Dependency pinning, checksum validation & container scanning |

## 4. Defensive Architecture & Sandbox Isolation
- **Perimeter Gateway**: [Suggested approach] Python FastAPI with strict input schema validation and sanitization filters.
- **Policy Enforcement Engine**: [Suggested approach] OpenFGA / OPA defining fine-grained tool invocation authorization.
- **Runtime Sandboxing**: [Suggested approach] Docker & gVisor container isolation preventing host filesystem traversal.
- **Audit Trails**: [Suggested approach] Immutable PostgreSQL event ledger recording every agent tool invocation and approval decision.

## 5. Security Governance & Operational Mitigations
- **Controlled Autonomy Gating**: [Suggested approach] High-impact operations (financial, deployment, external writes) require mandatory operator authorization.
- **Context Boundary Defense**: [Suggested approach] Separate untrusted user inputs from system instructions using structural tags and separate LLM evaluations.
- **Continuous Penetration Testing**: [Suggested approach] Schedule red-team adversarial injection probes prior to production deployment.

## 6. Document Provenance & Verification Notice
- **Verification Status**: [Template — not AI-generated] Conforms to structural security review schema.
- **Live Fact Audit**: [Live AI Review Unavailable — requires active GEMINI_API_KEY]
- **Reference Standards**: [AgentOS Security & Verification Guidelines](https://agentos.ai/docs/research-guidelines)
"""

            elif archetype == "research":
                report_title = f"Industry Research & Market Analysis: {clean_title}"
                exec_summary = (
                    f"[Template — not AI-generated] Comprehensive structural investigation framework, "
                    f"infrastructure dynamics, and evidence matrix for: {topic[:90]}."
                )
                body = f"""# Industry Research & Market Analysis: {clean_title}

> 📋 **Template — not AI-generated**: This deliverable was created in deterministic offline mode (no `GEMINI_API_KEY` configured).
> ⚠️ **Verification Notice**: No empirical research was conducted and no live search results were retrieved. All numerical market figures, competitor claims, and citations are omitted or marked `[Data unavailable]`. Connect a Google Gemini API key in `backend/.env` to enable live web retrieval, empirical synthesis, and LLM verification.

## 1. Executive Summary & Objective Scope
- **User-Provided Objective**: {topic}
- **Status**: [User-provided information]
- **Deliverable Purpose**: Provide a comprehensive structural blueprint, analysis framework, and technical roadmap ready for evidence population.

## 2. Research Plan & Evidence Requirements
To convert this framework into an empirical report, gather verifiable data addressing the following items:

| Research Item | Current Status | Required Data Source | Target Metrics |
| :--- | :--- | :--- | :--- |
{cites_table_rows}

## 3. Strategic Analysis Framework
- **TAM / SAM / SOM Framework (No Fabricated Numbers)**:
  - **TAM (Total Addressable Market)**: [Data unavailable — calculate by multiplying total potential users or registered fleet by expected annual value]
  - **SAM (Serviceable Addressable Market)**: [Data unavailable — segment of TAM reached through initial geographic and distribution channels]
  - **SOM (Serviceable Obtainable Market)**: [Data unavailable — realistic year 1–2 target capture based on team execution capacity]

- **Competitive Matrix (Ready for Evidence)**:
| Entity / Competitor | Observed Advantage | Known Vulnerability | Verification Source |
| :--- | :--- | :--- | :--- |
| *Incumbent Category Provider* | [Suggested approach] Existing brand trust & manufacturing scale | [Unverified hypothesis] Legacy architecture & high unit costs | *To be verified* |
| *Specialized Category Innovator* | [Suggested approach] Focused user experience & modern stack | [Unverified hypothesis] Fragmented distribution & supply constraints | *To be verified* |

## 4. Technical Architecture Suggestions
- **Architecture Pattern**: [Suggested approach] Telemetry and data collection pipeline with decoupled API services and relational persistence.
- **Recommended Baseline Stack**:
  - **Frontend / Dashboard**: [Suggested approach] React 18 / TypeScript
  - **Backend API**: [Suggested approach] Python FastAPI
  - **Database Persistence**: [Suggested approach] PostgreSQL 16 + TimescaleDB
- **Phased Implementation Roadmap**:
  - **Phase 1 (Weeks 1–2)**: [Suggested approach] Stakeholder requirements validation, core data model setup, and environment config.
  - **Phase 2 (Weeks 3–4)**: [Suggested approach] Core data ingestion interface and fundamental API endpoints.
  - **Phase 3 (Weeks 5–6)**: [Suggested approach] End-to-end testing, security audits, and deployment preparation.

## 5. Risk Assessment & Mitigations
- **Infrastructure & Adoption Bottlenecks**: [Unverified hypothesis] Uneven regional infrastructure and initial capital costs. *Mitigation: Focus on high-density corridors and flexible financing models.*
- **Data Accuracy Risk**: [Suggested approach] Over-engineering features ahead of validated user need. *Mitigation: Validate customer demand with primary interviews before committing development resources.*

## 6. Document Provenance & Verification Status
- **Factual Integrity**: [Data unavailable — offline template not audited against live sources]
- **Structure Check**: [Template — not AI-generated] Completed schema structure and section completeness.
- **Reference Guidelines**: [AgentOS Research & Deliverable Standards](https://agentos.ai/docs/research-guidelines)
"""

            elif archetype == "app_project":
                report_title = f"Product Requirements & Project Plan: {clean_title}"
                exec_summary = (
                    f"[Template — not AI-generated] Full-stack product requirements document (PRD), "
                    f"architecture specification, and 6-week MVP implementation plan for: {topic[:90]}."
                )
                body = f"""# Product Requirements & Project Plan: {clean_title}

> 📋 **Template — not AI-generated**: This deliverable was created in deterministic offline mode (no `GEMINI_API_KEY` configured).
> ⚠️ **Verification Notice**: User research figures, retention rates, and competitor metrics are unverified templates. Connect a Google Gemini API key in `backend/.env` to enable live generative synthesis.

## 1. Product Vision & User Problem
- **User-Provided Objective**: {topic}
- **Target User Cohort**: [User-provided information] Students and self-directed learners managing deadlines, multi-course workloads, and study routines.
- **Core Value Proposition**: [Suggested approach] Minimize cognitive friction through automated task prioritization, deadline countdowns, and distraction-free study blocks.
- **Empirical Validation**: [Data unavailable — quantitative willingness-to-pay and cohort retention rates require primary student survey data].

## 2. Product Requirements & Feature Work Breakdown (WBS)
- **Module 1: Academic Course & Deadline Manager**:
  - [Suggested approach] Centralized syllabus tracking with automated assignment countdowns.
  - [Suggested approach] Priority tagging (urgent vs long-term project) with estimated completion times.
- **Module 2: Focused Study Timer & Session Logging**:
  - [Suggested approach] Customizable Pomodoro / interval timers with break reminders.
  - [Suggested approach] Session outcome tracking (completed task items, focus score, distraction counter).
- **Module 3: Progress & Habit Analytics**:
  - [Suggested approach] Weekly study velocity trends, completion ratios, and calendar sync connectors.

## 3. Technical Systems Architecture & Data Models
- **Interface Layer**: [Suggested approach] React Native / Flutter for offline-first cross-platform mobile delivery.
- **Service Layer**: [Suggested approach] Python FastAPI backend with lightweight REST endpoints.
- **Persistence Layer**: [Suggested approach] SQLite for client-side local cache; PostgreSQL 16 for cloud backup sync.
- **Data Schema Specification**:
  - `user_profiles` (id, email, academic_institution, timezone, created_at)
  - `course_modules` (id, user_id, course_code, title, instructor, semester)
  - `assignments` (id, course_id, title, due_date, estimated_minutes, priority, status)
  - `focus_sessions` (id, assignment_id, duration_minutes, distraction_count, completed_at)

## 4. 6-Week Phased MVP Implementation Plan
- **Sprint 1 (Weeks 1–2: Foundations)**:
  - [Suggested approach] User onboarding, authentication, and local SQLite data store setup.
  - [Suggested approach] Course and assignment CRUD data entry forms.
- **Sprint 2 (Weeks 3–4: Core Engine)**:
  - [Suggested approach] Interactive focus timer, session logger, and priority sorting algorithm.
  - [Suggested approach] Cloud backup sync API and local-first offline resolution.
- **Sprint 3 (Weeks 5–6: Polish & Launch)**:
  - [Suggested approach] Notification scheduler, analytics dashboard, and beta testing feedback cycles.

## 5. Adoption Risks & Mitigations
- **Semester Break Churn**: [Unverified hypothesis] Usage drops dramatically between academic terms. *Mitigation: Introduce personal goal setting, reading lists, and extracurricular project tracking.*
- **Mobile Notification Fatigue**: [Suggested approach] Students disabling notifications due to overload. *Mitigation: Implement batch daily briefing digests instead of intrusive real-time alerts.*

## 6. Document Provenance & Verification Notice
- **Verification Status**: [Template — not AI-generated] Conforms to structural PRD and engineering plan schema.
- **Live Fact Audit**: [Live AI Review Unavailable — requires active GEMINI_API_KEY]
- **Reference Standards**: [AgentOS Engineering & Planning Guidelines](https://agentos.ai/docs/research-guidelines)
"""

            elif archetype == "business_proposal":
                report_title = f"Executive Business Proposal: {clean_title}"
                exec_summary = (
                    f"[Template — not AI-generated] Comprehensive commercial proposal, target market analysis, "
                    f"multi-tenant cloud architecture, and go-to-market plan for: {topic[:90]}."
                )
                body = f"""# Executive Business Proposal: {clean_title}

> 📋 **Template — not AI-generated**: This deliverable was created in deterministic offline mode (no `GEMINI_API_KEY` configured).
> ⚠️ **Verification Notice**: Financial projections, customer acquisition figures, and market shares are omitted or marked `[Data unavailable]`. Connect a Google Gemini API key in `backend/.env` to enable live generative modeling.

## 1. Executive Summary & Value Proposition
- **User-Provided Objective**: {topic}
- **Value Proposition**: [User-provided information] Unified, software-driven workflow that replaces fragmented point tools with an integrated multi-tenant SaaS platform.
- **Target Customer Personas**: [Suggested approach] Operations directors, technical team leads, and SMB business operators seeking workflow efficiency.

## 2. Market Sizing Methodology (No Fabricated Numbers)
- **TAM (Total Addressable Market)**: [Data unavailable — calculate as: Total operational businesses globally * Estimated annual average contract value (ACV)]
- **SAM (Serviceable Addressable Market)**: [Data unavailable — addressable subset matching ideal customer profile (ICP) in primary target regions]
- **SOM (Serviceable Obtainable Market)**: [Data unavailable — achievable Year 1–2 contract capture based on direct sales and marketing capacity]

## 3. Competitive Matrix & Strategic Moats (Ready for Evidence)

| Feature Dimension | Legacy Enterprise Suites | Fragmented Point Tools | Proposed SaaS Platform |
| :--- | :--- | :--- | :--- |
| Time to Value | 3–6 months | Immediate (Single Feature) | **[Suggested approach] Sub-1-day onboarding** |
| Pricing Model | Opaque multi-year contracts | Multiple credit card bills | **[Suggested approach] Transparent tiered SaaS** |
| System Integration | Complex custom middleware | Siloed data stores | **[Suggested approach] Turnkey REST APIs & webhooks** |
| Evidence Validation | **[Unverified hypothesis]** | **[Unverified hypothesis]** | *Subject to customer trial verification* |

## 4. Multi-Tenant Cloud Architecture & Billing
- **Frontend Console**: [Suggested approach] Next.js / TypeScript dashboard with tenant workspace switcher.
- **Backend Services**: [Suggested approach] Python FastAPI REST microservices with asynchronous background worker queues.
- **Multi-Tenant Persistence**: [Suggested approach] PostgreSQL 16 with Row-Level Security (RLS) guaranteeing strict tenant data isolation.
- **Subscription Billing**: [Suggested approach] Stripe Billing integration supporting Free tier, Starter tier, and Pro usage metering.

## 5. Commercial Go-To-Market & 6-Week Launch Plan
- **Weeks 1–2: Product-Led Validation**: [Suggested approach] Build self-serve onboarding flow and deploy pilot testing with 10 design partners.
- **Weeks 3–4: Billing & Core Workflows**: [Suggested approach] Integrate Stripe subscription checkout, automated team invitations, and usage metrics.
- **Weeks 5–6: Security & Public Launch**: [Suggested approach] Complete SOC2-readiness audit, documentation publishing, and targeted digital launch.

## 6. Commercial Risks & Mitigations
- **Sales Cycle Inertia**: [Unverified hypothesis] Extended procurement reviews slowing conversion. *Mitigation: Offer self-serve free trial with zero setup friction.*
- **License Churn**: [Suggested approach] Incomplete team adoption after initial sign-up. *Mitigation: Automated in-app onboarding checklists and weekly value digest summaries.*

## 7. Document Provenance & Verification Notice
- **Verification Status**: [Template — not AI-generated] Conforms to structural business proposal schema.
- **Live Fact Audit**: [Live AI Review Unavailable — requires active GEMINI_API_KEY]
- **Reference Standards**: [AgentOS Commercial Standards](https://agentos.ai/docs/research-guidelines)
"""

            else:
                report_title = f"Strategic Project Framework: {clean_title}"
                exec_summary = (
                    f"[Template — not AI-generated] Comprehensive structural framework, research outline, "
                    f"and technical roadmap for: {topic[:90]}."
                )
                body = f"""# Strategic Project Framework: {clean_title}

> 📋 **Template — not AI-generated**: This deliverable was created in deterministic offline mode (no `GEMINI_API_KEY` configured).
> ⚠️ **Verification Notice**: No empirical research was conducted and no live search results were retrieved. All numerical market figures, competitor claims, and citations are omitted or marked `[Data unavailable]`. Connect a Google Gemini API key in `backend/.env` to enable live web retrieval, empirical synthesis, and LLM verification.

## 1. Executive Summary & Objective Scope
- **User-Provided Objective**: {topic}
- **Status**: [User-provided information]
- **Deliverable Purpose**: Provide a comprehensive structural blueprint, analysis framework, and technical roadmap ready for evidence population.

## 2. Research Plan & Evidence Requirements
To convert this framework into an empirical report, gather verifiable data addressing the following items:

| Research Item | Current Status | Required Data Source |
| :--- | :--- | :--- |
{cites_table_rows}

## 3. Strategic Analysis Framework
- **TAM / SAM / SOM Framework (No Fabricated Numbers)**:
  - **TAM (Total Addressable Market)**: [Data unavailable — calculate by multiplying total potential users by expected annual ACV]
  - **SAM (Serviceable Addressable Market)**: [Data unavailable — segment of TAM reached through initial geographic and platform distribution]
  - **SOM (Serviceable Obtainable Market)**: [Data unavailable — year 1–2 target capture based on team execution capacity]

- **Competitive Matrix (Ready for Evidence)**:
| Entity / Competitor | Claimed Advantage | Observed Limitation | Verification Source |
| :--- | :--- | :--- | :--- |
| *Incumbent Category Provider* | [Suggested approach] Existing brand trust | [Unverified hypothesis] Legacy architecture & high cost | *To be verified* |
| *Specialized Point Solution* | [Suggested approach] Focused user experience | [Unverified hypothesis] Fragmented integration capabilities | *To be verified* |

## 4. Technical Architecture Suggestions
- **Architecture Pattern**: [Suggested approach] Modular client-server architecture with decoupled API services and relational persistence.
- **Recommended Baseline Stack**:
  - **Frontend Interface**: [Suggested approach] React 18 / TypeScript
  - **Backend API**: [Suggested approach] Python FastAPI
  - **Database Persistence**: [Suggested approach] PostgreSQL 16
- **Phased Implementation Roadmap**:
  - **Phase 1 (Weeks 1–2)**: [Suggested approach] User requirements validation, core data model setup, and environment config.
  - **Phase 2 (Weeks 3–4)**: [Suggested approach] Core MVP interface and fundamental API endpoints.
  - **Phase 3 (Weeks 5–6)**: [Suggested approach] End-to-end testing, security audits, and deployment preparation.

## 5. Risk Assessment & Mitigations
- **Adoption Friction**: [Unverified hypothesis] Reluctance of users to adopt new workflow patterns. *Mitigation: Conduct prototype testing and offer guided onboarding.*
- **Data Accuracy Risk**: [Suggested approach] Over-engineering features ahead of validated user need. *Mitigation: Validate customer demand with primary interviews before committing development resources.*

## 6. Document Provenance & Verification Status
- **Factual Integrity**: [Data unavailable — offline template not audited against live sources]
- **Structure Check**: [Template — not AI-generated] Completed schema structure and section completeness.
- **Reference Guidelines**: [AgentOS Research & Deliverable Standards](https://agentos.ai/docs/research-guidelines)
"""

            data = {
                "title": report_title,
                "executive_summary": exec_summary,
                "deliverable_markdown": body,
                "citations_preserved": citations_list,
            }

        # =========================================================================
        # 6. REVIEWER
        # =========================================================================
        elif "Reviewer" in schema_name or "Review" in schema_name:
            data = {
                "passed": True,
                "score": 0.0,
                "compliance_with_objective": (
                    f"Template Structure Checked: Structural format, headers, and required sections validated for: {topic[:60]}. "
                    "Not Fact-Verified: Empirical claims, market statistics, and external citations were not verified because live AI review is unavailable."
                ),
                "evidence_audit": (
                    "Template Structure Checked | Not Fact-Verified | Live AI Review Unavailable. "
                    "Verified: Output conforms to expected schema, headers, and section structure. "
                    "NOT Verified: Factual claims, market figures, and live source provenance (requires active GEMINI_API_KEY)."
                ),
                "identified_issues": [
                    "Offline Mode Active: Live empirical fact verification and quality scoring require an active GEMINI_API_KEY."
                ],
                "revision_directives": [],
            }

        # =========================================================================
        # 7. GENERIC SCHEMA FALLBACK
        # =========================================================================
        else:
            fields = schema.model_fields
            data = {}
            for field_name, field_info in fields.items():
                annotation = str(field_info.annotation)
                if "str" in annotation:
                    data[field_name] = f"Sample {field_name}"
                elif "int" in annotation:
                    data[field_name] = 1
                elif "float" in annotation:
                    data[field_name] = 0.0
                elif "bool" in annotation:
                    data[field_name] = True
                elif "list" in annotation or "List" in annotation:
                    data[field_name] = []
                elif "dict" in annotation or "Dict" in annotation:
                    data[field_name] = {}
                else:
                    data[field_name] = None

        return schema.model_validate(data)
