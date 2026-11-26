"""AgentOS Help Assistant & Chat Knowledge Engine.

Provides verified, accurate, conversational answers about AgentOS features,
agent roles, workflow execution, deliverables, and troubleshooting.
Operates deterministically without requiring a Gemini API key.
"""

import re
from typing import Dict, List, Optional, Tuple
from pydantic import BaseModel
from app.core.config import settings
from app.core.logging import logger


class ChatResponse(BaseModel):
    reply: str
    suggested_questions: List[str]
    intent: str
    action_url: Optional[str] = None
    action_label: Optional[str] = None


class AgentOSChatEngine:
    """Intelligent, lightweight local help assistant for AgentOS."""

    def __init__(self):
        self.ai_available = bool(settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY.strip()) > 5)

    def process_message(self, message: str) -> ChatResponse:
        cleaned = message.strip()
        if not cleaned:
            return ChatResponse(
                reply="Please enter a question or topic about AgentOS, and I'll be glad to help!",
                suggested_questions=["What is AgentOS?", "How do I create a task?", "Explain the AI agents"],
                intent="empty_input"
            )

        norm = cleaned.lower()

        # 1. Natural Greetings
        if self._matches(norm, [r"^(hi|hello|hey|howdy|hola|greetings)\b", r"^good\s+(morning|afternoon|evening)", r"^sup\b"]):
            return ChatResponse(
                reply=(
                    "Hello! 👋 I'm your **AgentOS Assistant**.\n\n"
                    "I can answer questions about how AgentOS works, guide you through creating objectives, "
                    "explain our 6-agent workforce, and help you find your deliverables.\n\n"
                    "What would you like to know?"
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "How do I start?",
                    "Where is my output?",
                    "Explain in simple words"
                ],
                intent="greeting"
            )

        # 2. "How are you?" / Conversational check
        if self._matches(norm, [r"how\s+are\s+you", r"how\'s\s+it\s+going", r"how\s+do\s+you\s+do"]):
            return ChatResponse(
                reply=(
                    "I'm doing well, thank you! 😊\n\n"
                    "I'm here to assist you with anything related to AgentOS. "
                    "Whether you want to learn how tasks work, understand what the agents do, "
                    "or find your completed reports, just let me know!"
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "How do I start?",
                    "What can you do?"
                ],
                intent="conversational"
            )

        # 3. "Who are you?" / Assistant Identity
        if self._matches(norm, [r"^who\s+are\s+you", r"^what\s+are\s+you"]):
            return ChatResponse(
                reply=(
                    "I am the **AgentOS Help Assistant** 🤖.\n\n"
                    "I'm a built-in guide designed to help you navigate and use the AgentOS platform. "
                    "I can:\n"
                    "- Explain what AgentOS is and how our 6-agent workforce operates\n"
                    "- Guide you on how to start and track tasks\n"
                    "- Help you locate, read, and download your deliverables\n"
                    "- Assist with troubleshooting and API configuration\n\n"
                    "Feel free to ask me any question about the platform!"
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "How do I start?",
                    "Explain the AI agents"
                ],
                intent="who_are_you"
            )

        # 4. "Explain in simple words" / Simple Explanation
        if self._matches(norm, [r"explain.*(simple|easy|plain|basic|layman|beginner)", r"in\s+simple\s+words", r"simple\s+explanation"]):
            return ChatResponse(
                reply=(
                    "Here is **AgentOS in simple words**:\n\n"
                    "Imagine having a team of 6 specialized assistants working for you:\n\n"
                    "1. 🧭 **Planner**: Creates a step-by-step checklist for your project.\n"
                    "2. 🔍 **Researcher**: Searches the web for facts, figures, and sources.\n"
                    "3. 📊 **Analyst**: Identifies competitors, market gaps, and risks.\n"
                    "4. 💻 **Developer**: Designs the technical blueprint and database structure.\n"
                    "5. ✍️ **Writer**: Writes a clear, professional executive report.\n"
                    "6. 🛡️ **Auditor**: Reviews the final report to ensure all requirements were met.\n\n"
                    "Instead of answering back-and-forth like a regular chatbot, you give AgentOS **one objective**, "
                    "and the entire team works automatically to produce a finished report you can download."
                ),
                suggested_questions=[
                    "How do I start?",
                    "Where is my output?",
                    "What can you do?"
                ],
                intent="explain_simple",
                action_url="/tasks/new",
                action_label="Try It Out"
            )

        # 5. "What is AgentOS?" / Core Identity
        if self._matches(norm, [r"what\s+is\s+agentos", r"explain\s+agentos", r"about\s+agentos"]):
            return ChatResponse(
                reply=(
                    "**AgentOS** is an **Autonomous AI Workforce Operating System**.\n\n"
                    "Rather than just having a conversation with a single chatbot, AgentOS coordinates a team of "
                    "**6 specialized AI agents** (Planner, Researcher, Analyst, Developer, Writer, and Reviewer) "
                    "that collaborate sequentially to complete complex projects from start to finish.\n\n"
                    "Key features:\n"
                    "- **Autonomous Workflow**: Agents plan steps, search for evidence, and write deliverables automatically.\n"
                    "- **Controlled Autonomy**: High-impact actions require your manual authorization before executing.\n"
                    "- **Independent Review**: A dedicated auditor checks deliverables for completeness before release."
                ),
                suggested_questions=[
                    "How does AgentOS work?",
                    "How do I start?",
                    "What is the difference between a chatbot and AgentOS?"
                ],
                intent="about_agentos",
                action_url="/tasks/new",
                action_label="Create First Objective"
            )

        # 6. "What can you do?" / Capabilities
        if self._matches(norm, [r"what\s+can\s+you\s+do", r"what\s+can\s+agentos\s+do", r"capabilities", r"what\s+can\s+i\s+do"]):
            return ChatResponse(
                reply=(
                    "AgentOS can execute end-to-end strategic, technical, and analytical objectives for you:\n\n"
                    "1. 📊 **Market & Competitive Research**: Gather market sizes, competitor strengths/weaknesses, and customer trends.\n"
                    "2. 💡 **Startup & Product Proposals**: Formulate business models, unit economics, risk matrices, and MVP plans.\n"
                    "3. 💻 **Technical Architecture Specifications**: Design system architectures, database schemas, and REST API contracts.\n"
                    "4. 📄 **Executive Reports**: Produce comprehensive, formatted Markdown documents ready to read, copy, or download.\n\n"
                    "*Note*: For questions about the platform, ask me here! To generate a full research report or technical plan, deploy an **Objective**."
                ),
                suggested_questions=[
                    "How do I start?",
                    "Where is my output?",
                    "Explain the AI agents"
                ],
                intent="capabilities",
                action_url="/tasks/new",
                action_label="Deploy Workforce"
            )

        # 7. "What is the difference between a chatbot and AgentOS?"
        if self._matches(norm, [r"difference\s+between\s+(a\s+)?chatbot\s+and\s+agentos", r"chatbot\s+vs\s+agentos"]):
            return ChatResponse(
                reply=(
                    "Here is the key difference:\n\n"
                    "- **A Chatbot (like me)** is a conversational helper. You ask a question, and it provides an immediate direct answer or FAQ assistance.\n"
                    "- **AgentOS** is an **orchestration engine**. When you submit an objective, AgentOS deploys multiple specialized agents who work collaboratively across sequential stages—planning dependencies, querying real-world search sources, conducting competitive analysis, drafting architecture schemas, writing an executive document, and conducting an independent quality audit."
                ),
                suggested_questions=[
                    "How does the workflow work?",
                    "What are AI agents?",
                    "How do I start?"
                ],
                intent="chatbot_vs_agentos"
            )

        # 8. "How does AgentOS work?" / Workflow explanation
        if self._matches(norm, [r"how\s+does\s+agentos\s+work", r"how\s+does\s+the\s+workflow\s+work", r"how\s+it\s+works", r"workflow\s+work", r"orchestration"]):
            return ChatResponse(
                reply=(
                    "AgentOS executes your goal in **6 sequential steps**:\n\n"
                    "1. **Milestone Planning**: The **Chief Planner** breaks your objective into ordered milestones.\n"
                    "2. **Intelligence Gathering**: The **Researcher** gathers verified live web citations and market evidence.\n"
                    "3. **Strategic Analysis**: The **Analyst** maps competitors, market gaps, and addressable market sizing.\n"
                    "4. **Technical Specification**: The **Developer** drafts database schemas and API contracts.\n"
                    "5. **Executive Authoring**: The **Writer** compiles all findings into a publication-grade report.\n"
                    "6. **Independent Verification**: The **Reviewer** audits factual compliance and structure.\n\n"
                    "When finished, you can view or download the complete deliverable."
                ),
                suggested_questions=[
                    "How do I start?",
                    "Where is my output?",
                    "Explain in simple words"
                ],
                intent="how_it_works",
                action_url="/tasks/new",
                action_label="Start an Objective"
            )

        # 7. "How do I start?" / "How to start" / "How to create a task"
        if self._matches(norm, [
            r"^how\s+(do|can)\s+i\s+start",
            r"^how\s+to\s+start",
            r"^get\s+started",
            r"how\s+(do|can)\s+i\s+(create|launch|make)\s+(a\s+)?(new\s+)?task",
            r"create\s+a\s+task",
            r"start\s+a\s+task"
        ]):
            return ChatResponse(
                reply=(
                    "Getting started with AgentOS takes just **3 simple steps**:\n\n"
                    "1. **Enter an Objective**: Go to the **Dashboard** or click **'+ New Objective'** in the navigation bar.\n"
                    "2. **Deploy the Workforce**: Type what you want researched or built (e.g. *'Research EV charging market in India'*) or pick one of the suggested examples, then click **'Deploy Workforce'**.\n"
                    "3. **Receive Your Deliverable**: Watch the 6 agents complete their stages in real-time. When finished, your complete Markdown report is displayed right at the top of the workspace, ready to download or copy!\n\n"
                    "*Tip: Make sure your objective is a clear task or research topic, rather than a conversational greeting.*"
                ),
                suggested_questions=[
                    "Where is my output?",
                    "What can you do?",
                    "Explain in simple words"
                ],
                intent="create_task_help",
                action_url="/tasks/new",
                action_label="Go to New Objective"
            )

        # 8. "Where is my output?" / "Where are my results?" / "What is an artifact?"
        if self._matches(norm, [r"where\s+(are|is)\s+my\s+(results|output|deliverable|report|file)", r"what\s+is\s+an\s+artifact", r"find\s+my\s+results"]):
            return ChatResponse(
                reply=(
                    "Your final results and deliverables are easily accessible in two places:\n\n"
                    "1. **Task Workspace**: Immediately after a task finishes, the full deliverable report is displayed prominently at the top of the page under **'Final Deliverable & Results'**.\n"
                    "2. **Deliverables Page**: Click **'Deliverables'** in the left sidebar to view a library of all completed reports and technical artifacts across your workspace.\n\n"
                    "Every deliverable includes a **'Download (.md)'** button and a **'Copy Markdown'** button so you can take your content anywhere."
                ),
                suggested_questions=[
                    "How do I download my results?",
                    "How do I start?",
                    "Explain the AI agents"
                ],
                intent="find_results",
                action_url="/artifacts",
                action_label="Open Deliverables"
            )

        # 9. "Can you help me build a website / application?" / Software project guidance
        if self._matches(norm, [
            r"(can\s+you\s+)?(help\s+me\s+)?(build|create|make|design)\s+(a\s+)?(website|web\s*site|web\s*app|application|app|software|system)",
            r"i\s+want\s+to\s+build\s+(a|an)\s+(application|app|website|software|product)"
        ]):
            return ChatResponse(
                reply=(
                    "AgentOS can help you plan and architect your software project through our specialized agents! 💻\n\n"
                    "When you submit your application idea as an objective, the workforce will deliver:\n"
                    "- **Technology Stack Recommendations** (frontend, backend, database)\n"
                    "- **System Architecture Specifications** and data flows\n"
                    "- **Database Schema Designs** (PostgreSQL tables and relationships)\n"
                    "- **REST API Endpoint Contracts**\n"
                    "- **A Phased 6-Week MVP Development Roadmap**\n\n"
                    "*(Note: AgentOS produces production-ready architecture blueprints and technical documentation rather than directly hosting live web servers.)*\n\n"
                    "Ready to architect your application?"
                ),
                suggested_questions=[
                    "How do I start?",
                    "What can you do?",
                    "Explain the AI agents"
                ],
                intent="build_software_help",
                action_url="/tasks/new?prefill=Technical+architecture+and+MVP+development+roadmap+for+a+web+application",
                action_label="Deploy Architecture Task"
            )

        # 10. General Concept Questions (AI, Python, API)
        if self._matches(norm, [r"what\s+is\s+ai\b", r"explain\s+ai\b", r"artificial\s+intelligence"]):
            return ChatResponse(
                reply=(
                    "**Artificial Intelligence (AI)** refers to computer systems capable of performing tasks that traditionally require human intelligence—such as reasoning, research, analysis, and drafting.\n\n"
                    "In **AgentOS**, AI is utilized through **specialized autonomous agents**:\n"
                    "- Instead of a single chatbot trying to do everything, AgentOS assigns distinct roles (Planner, Researcher, Analyst, Developer, Writer, Auditor).\n"
                    "- Agents hand off structured data to each other, resulting in higher-quality, audited outputs."
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "Explain the AI agents",
                    "How does AgentOS work?"
                ],
                intent="concept_ai"
            )

        if self._matches(norm, [r"what\s+is\s+python\b", r"explain\s+python\b"]):
            return ChatResponse(
                reply=(
                    "**Python** is a popular high-level programming language known for readability, rapid development, and rich ecosystem support for AI and data science.\n\n"
                    "In **AgentOS**:\n"
                    "- The backend orchestration engine is built with **Python 3.12+** using **FastAPI**, **Pydantic v2**, and **SQLAlchemy**.\n"
                    "- Python powers the autonomous state machine, background tasks, search integrations, and API endpoints."
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "Explain API",
                    "How does AgentOS work?"
                ],
                intent="concept_python"
            )

        if self._matches(norm, [r"explain\s+api\b", r"what\s+is\s+(an\s+)?api\b"]):
            return ChatResponse(
                reply=(
                    "An **API (Application Programming Interface)** is a set of rules and protocols that allows different software applications to communicate with each other.\n\n"
                    "In **AgentOS**:\n"
                    "- The **FastAPI backend** provides clean REST endpoints (e.g., `/api/v1/tasks`, `/api/v1/chat`, `/api/v1/artifacts`).\n"
                    "- The React frontend interacts with these APIs to launch agent workflows and display deliverables.\n"
                    "- When live AI is enabled, AgentOS connects to the **Google Gemini API** to generate intelligent content."
                ),
                suggested_questions=[
                    "Does AgentOS use Gemini?",
                    "How do I connect my API key?",
                    "What is AgentOS?"
                ],
                intent="concept_api"
            )

        # 9. "How do I download my results?"
        if self._matches(norm, [r"how\s+(do|can)\s+i\s+download", r"download\s+(my\s+)?(results|output|deliverable|report)"]):
            return ChatResponse(
                reply=(
                    "To download your results:\n\n"
                    "1. Open your completed task in the **Task Workspace**, or go to **Deliverables** in the sidebar.\n"
                    "2. In the deliverable card or reader header, click the **'Download (.md)'** button.\n"
                    "3. The system will deliver a clean, formatted Markdown document directly to your browser's download folder.\n\n"
                    "You can also use the **'Copy'** button to paste the formatted text directly into Notion, Google Docs, or your notes."
                ),
                suggested_questions=[
                    "Where are my results?",
                    "What is an artifact?",
                    "How do I create a new task?"
                ],
                intent="download_help",
                action_url="/artifacts",
                action_label="Go to Deliverables"
            )

        # 10. Agent Roles: "What are AI agents?" / "Explain the AI agents"
        if self._matches(norm, [r"what\s+are\s+ai\s+agents", r"explain\s+(the\s+)?(ai\s+)?agents", r"agent\s+roles", r"workforce\s+directory"]):
            return ChatResponse(
                reply=(
                    "AgentOS features **6 specialized agents**, each with a distinct competency:\n\n"
                    "1. 🧭 **Planner**: Decomposes your objective into milestone dependencies.\n"
                    "2. 🔍 **Researcher**: Gathers live web evidence, market datasets, and authoritative citations.\n"
                    "3. 📊 **Analyst**: Analyzes competitive moats, target personas, risks, and market sizing frameworks.\n"
                    "4. 💻 **Developer**: Specifies technical architectures, database schemas, and API contracts.\n"
                    "5. ✍️ **Writer**: Synthesizes all agent findings into an executive report.\n"
                    "6. 🛡️ **Reviewer**: Audits deliverable structure, verifies schema compliance, and evaluates evidence coverage."
                ),
                suggested_questions=[
                    "What is a Researcher agent?",
                    "What does the Analyst do?",
                    "What does the Reviewer do?",
                    "How does AgentOS work?"
                ],
                intent="explain_agents",
                action_url="/agents",
                action_label="View Agent Directory"
            )

        # Specific Agent: Researcher
        if self._matches(norm, [r"researcher\s+agent", r"what\s+does\s+the\s+researcher\s+do", r"research\s+agent"]):
            return ChatResponse(
                reply=(
                    "🔍 **The Researcher Agent** is your intelligence scout.\n\n"
                    "- **Role**: Scours authoritative web sources and market databases relevant to your objective.\n"
                    "- **Output**: A structured dossier with verified key findings, market assumptions, and clickable evidence citations with reliability scores.\n"
                    "- **Transparency**: Never fabricates data; links every claim back to a real citation."
                ),
                suggested_questions=[
                    "What does the Analyst do?",
                    "What does the Reviewer do?",
                    "How does AgentOS work?"
                ],
                intent="agent_researcher"
            )

        # Specific Agent: Analyst
        if self._matches(norm, [r"analyst\s+agent", r"what\s+does\s+the\s+analyst\s+do"]):
            return ChatResponse(
                reply=(
                    "📊 **The Analyst Agent** is your strategic strategist.\n\n"
                    "- **Role**: Evaluates market landscape, competitor strengths/weaknesses, and strategic moats.\n"
                    "- **Output**: Competitor matrices, target customer persona profiles, commercial risk mitigations, and addressable market sizing (TAM / SAM / SOM)."
                ),
                suggested_questions=[
                    "What does the Developer do?",
                    "What does the Writer do?",
                    "Explain the AI agents"
                ],
                intent="agent_analyst"
            )

        # Specific Agent: Reviewer
        if self._matches(norm, [r"reviewer\s+agent", r"what\s+does\s+the\s+reviewer\s+do", r"auditor"]):
            return ChatResponse(
                reply=(
                    "🛡️ **The Reviewer Agent** is an independent quality auditor.\n\n"
                    "- **Role**: Inspects the final deliverable against your original objective before marking it complete.\n"
                    "- **Verification**: Checks citation authenticity, verifies required sections, and evaluates objective compliance.\n"
                    "- **Revisions**: If critical gaps exist, it can trigger targeted revision cycles."
                ),
                suggested_questions=[
                    "Where are my results?",
                    "What does approval mean?",
                    "Explain the AI agents"
                ],
                intent="agent_reviewer"
            )

        # 11. Controlled Autonomy & Approvals: "What does approval mean?" / "Why is my task pending?"
        if self._matches(norm, [r"what\s+does\s+approval\s+mean", r"controlled\s+autonomy", r"why\s+is\s+my\s+task\s+pending", r"waiting_approval"]):
            return ChatResponse(
                reply=(
                    "**Controlled Autonomy** is AgentOS's human-in-the-loop safety protocol.\n\n"
                    "When an agent encounters a high-impact action (such as an external API call, deployment action, or financial operation), "
                    "the workflow pauses in a **'Waiting Approval'** state.\n\n"
                    "To proceed:\n"
                    "1. Open the **Approvals** console from the sidebar (or inside the task workspace).\n"
                    "2. Review the proposed action and parameters.\n"
                    "3. Click **'Authorize Action'** to resume, or **'Reject Action'** to cancel."
                ),
                suggested_questions=[
                    "How does AgentOS work?",
                    "How can I cancel a running task?",
                    "Where are my results?"
                ],
                intent="controlled_autonomy",
                action_url="/approvals",
                action_label="Open Approvals Console"
            )

        # 12. Troubleshooting: "Why did my task fail?" / "How can I cancel a running task?"
        if self._matches(norm, [r"why\s+did\s+my\s+task\s+fail", r"task\s+failed", r"error"]):
            return ChatResponse(
                reply=(
                    "A task can fail for a few specific reasons:\n\n"
                    "1. **Token Budget Limit**: Every task has a default budget (100,000 tokens). If an objective loops or exceeds this, it safely stops to prevent costs.\n"
                    "2. **Retry Cap Reached**: If an agent stage fails twice consecutively, the state machine marks the run failed.\n"
                    "3. **AI Provider Missing in Prod**: In strict production mode, a valid Gemini API key is required.\n\n"
                    "You can always view the exact failure error in the task workspace or click **'Retry Run'**."
                ),
                suggested_questions=[
                    "How can I cancel a running task?",
                    "Why is AI unavailable?",
                    "How do I connect my API key?"
                ],
                intent="task_failure_help"
            )

        if self._matches(norm, [r"how\s+(can|do)\s+i\s+cancel", r"cancel\s+(a\s+)?(running\s+)?task"]):
            return ChatResponse(
                reply=(
                    "To cancel an active task execution:\n\n"
                    "1. Open the task in the **Task Workspace**.\n"
                    "2. Click the **'Cancel Execution'** button in the header.\n"
                    "3. The state machine will immediately release locks and transition the run to **Cancelled**."
                ),
                suggested_questions=[
                    "How do I create a new task?",
                    "Where are my results?"
                ],
                intent="cancel_task_help"
            )

        # 13. Billing, Gemini & API Key Questions
        if self._matches(norm, [r"is\s+agentos\s+free", r"pricing", r"how\s+much\s+does\s+it\s+cost"]):
            return ChatResponse(
                reply=(
                    "**Yes! AgentOS includes a generous Free tier** for evaluation and developer workflows:\n\n"
                    "- **Free Plan**: 25 tasks per month, 100,000 tokens monthly budget, 1 concurrent execution.\n"
                    "- **Starter Plan**: 100 tasks/mo, 500k tokens.\n"
                    "- **Pro Plan**: 500 tasks/mo, 2M tokens.\n\n"
                    "You can monitor your monthly usage and quota meters on the **Usage** page."
                ),
                suggested_questions=[
                    "Does AgentOS use Gemini?",
                    "How do I connect my API key?",
                    "How do I create a task?"
                ],
                intent="pricing_help",
                action_url="/usage",
                action_label="View Usage & Plans"
            )

        if self._matches(norm, [r"does\s+agentos\s+use\s+gemini", r"gemini", r"ai\s+model"]):
            return ChatResponse(
                reply=(
                    "**Yes.** AgentOS is integrated with Google's official **Gen AI SDK**:\n\n"
                    "- **`gemini-2.0-flash`**: Used for high-speed planning, research analysis, and document drafting.\n"
                    "- **`gemini-1.5-pro`**: Used for complex reasoning and independent auditor verification.\n\n"
                    "When no API key is provided, AgentOS operates in **deterministic evaluation mode**, allowing you to explore the product and workflow safely without incurring cloud charges."
                ),
                suggested_questions=[
                    "Why is AI unavailable?",
                    "How do I connect my API key?",
                    "What is AgentOS?"
                ],
                intent="gemini_info"
            )

        if self._matches(norm, [r"why\s+is\s+ai\s+unavailable", r"ai\s+unavailable", r"api\s+key\s+missing"]):
            return ChatResponse(
                reply=(
                    "AI generation shows as unavailable when the **`GEMINI_API_KEY`** has not been configured in the backend environment.\n\n"
                    "In this mode:\n"
                    "- The Help Assistant continues answering all AgentOS questions via its built-in knowledge engine.\n"
                    "- The workforce operates in deterministic blueprint mode for testing.\n"
                    "- When in offline mode, deliverables are structural templates clearly labeled '[Template — not AI-generated]' with zero fabricated statistics or invented citations.\n\n"
                    "To enable live Google Gemini intelligence, add your free key to `backend/.env`."
                ),
                suggested_questions=[
                    "How do I connect my API key?",
                    "Is AgentOS free?",
                    "What can AgentOS do?"
                ],
                intent="ai_unavailable_info"
            )

        if self._matches(norm, [r"how\s+do\s+i\s+connect\s+(my\s+)?api\s+key", r"connect\s+(my\s+)?api\s+key", r"add\s+api\s+key"]):
            return ChatResponse(
                reply=(
                    "To connect your Google Gemini API key:\n\n"
                    "1. Get a key from **Google AI Studio** (https://aistudio.google.com).\n"
                    "2. Open `backend/.env` in your project.\n"
                    "3. Add your key:\n"
                    "   ```bash\n"
                    "   GEMINI_API_KEY=\"AIzaSyYourSecretKeyHere\"\n"
                    "   ```\n"
                    "4. Restart the backend server.\n\n"
                    "AgentOS will automatically detect the key and activate live Gemini generation."
                ),
                suggested_questions=[
                    "Does AgentOS use Gemini?",
                    "What can AgentOS do?",
                    "How do I create a task?"
                ],
                intent="connect_key_help"
            )

        # 14. Objective Redirection Detection:
        # If the user typed an actual workforce objective into the help chatbot
        # (e.g. "Create a proposal for...", "Research EV market...", "Analyze competitors in...")
        if self._is_workforce_objective_intent(norm):
            suggested_title = cleaned[:60]
            return ChatResponse(
                reply=(
                    f"That sounds like an **execution objective**! 🚀\n\n"
                    f"You entered: *\"{cleaned}\"*\n\n"
                    f"I'm the **AgentOS Help Assistant**, which is designed to answer questions about the platform. "
                    f"To have the **6-agent autonomous workforce** actually plan, research, analyze, and build this deliverable, "
                    f"submit it as an **Objective**."
                ),
                suggested_questions=[
                    "How does the workflow work?",
                    "Where are my results?",
                    "Explain the AI agents"
                ],
                intent="redirect_to_workforce",
                action_url=f"/tasks/new?prefill={self._url_encode(cleaned)}",
                action_label="Deploy This Objective"
            )

        # 15. Entertainment / Jokes (honest offline limitation)
        if self._matches(norm, [r"\bjoke\b", r"\bfunny\b", r"\briddle\b", r"\bstory\b"]):
            return ChatResponse(
                reply=(
                    "I am the **AgentOS Help Assistant** operating in offline documentation mode, so I don't have jokes or creative writing capabilities without a live LLM connected.\n\n"
                    "My specialty is helping you navigate AgentOS! You can ask me:\n"
                    "- *'What is AgentOS?'*\n"
                    "- *'Explain in simple words'*\n"
                    "- *'How do I start?'*\n"
                    "- *'Where is my output?'*\n\n"
                    "To enable creative and general LLM responses, connect a Google Gemini API key in `backend/.env`."
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "Explain in simple words",
                    "How do I start?",
                    "Where is my output?"
                ],
                intent="entertainment_unsupported"
            )

        # 16. General Help query
        if self._matches(norm, [r"^help(\s+me)?\b", r"^i\s+need\s+help\b", r"^what\s+can\s+i\s+ask"]):
            return ChatResponse(
                reply=(
                    "Here are the main things you can ask me:\n\n"
                    "- **Platform**: *'What is AgentOS?'*, *'Explain in simple words'*, *'Is AgentOS free?'*\n"
                    "- **Getting Started**: *'How do I start?'*, *'What can you do?'*\n"
                    "- **Agents**: *'Explain the AI agents'*, *'What is a researcher agent?'*, *'What does the Reviewer do?'*\n"
                    "- **Deliverables**: *'Where is my output?'*, *'How do I download?'*\n"
                    "- **Safety & Approvals**: *'What is controlled autonomy?'*, *'Why is my task pending?'*\n"
                    "- **Setup**: *'How do I connect my API key?'*, *'Why is AI unavailable?'*"
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "Explain in simple words",
                    "How do I start?",
                    "Where is my output?"
                ],
                intent="help_overview"
            )

        # 17. Unsupported or Arbitrary Question (Honest transparent handling)
        if not self.ai_available:
            return ChatResponse(
                reply=(
                    f"I am the **AgentOS Help Assistant**, currently running in **offline mode** without an external AI key.\n\n"
                    f"I can answer questions about **AgentOS features, autonomous agents, creating tasks, and viewing deliverables**, "
                    f"but I cannot generate open-ended answers for *\"{cleaned}\"* without a connected AI provider.\n\n"
                    "💡 **To explore AgentOS**, try asking:\n"
                    "- *'What is AgentOS?'*\n"
                    "- *'Explain in simple words'*\n"
                    "- *'How do I start?'*\n"
                    "- *'Where is my output?'*\n\n"
                    "To unlock live generative AI for arbitrary questions, add your free `GEMINI_API_KEY` to `backend/.env`."
                ),
                suggested_questions=[
                    "What is AgentOS?",
                    "Explain in simple words",
                    "How do I start?",
                    "Where is my output?"
                ],
                intent="unsupported_offline_fallback"
            )
        else:
            # When live Gemini key is present, forward to Gemini
            try:
                from app.integrations.ai.gemini import GeminiProvider
                from app.integrations.ai.base import AICompletionRequest

                provider = GeminiProvider()
                sys_inst = (
                    "You are the AgentOS Help Assistant. Answer the user's question concisely, professionally, "
                    "and accurately, keeping answers grounded in AgentOS's role as a multi-agent AI workforce OS."
                )
                resp = provider.generate_completion(AICompletionRequest(
                    prompt=cleaned,
                    system_instruction=sys_inst,
                    temperature=0.3,
                    max_output_tokens=500
                ))
                return ChatResponse(
                    reply=resp.content,
                    suggested_questions=[
                        "How do I create a task?",
                        "Where are my results?",
                        "What is AgentOS?"
                    ],
                    intent="live_gemini_response"
                )
            except Exception as e:
                logger.error(f"Live Gemini response failed in chat: {e}")
                return ChatResponse(
                    reply=(
                        "I had trouble reaching the AI provider to answer that general query. "
                        "However, I can still answer any questions about AgentOS features, agents, and deliverables!"
                    ),
                    suggested_questions=[
                        "What is AgentOS?",
                        "How do I create a task?",
                        "Explain the AI agents"
                    ],
                    intent="provider_error_fallback"
                )

    def _matches(self, text: str, patterns: List[str]) -> bool:
        for p in patterns:
            if re.search(p, text):
                return True
        return False

    def _is_workforce_objective_intent(self, text: str) -> bool:
        cleaned = text.strip().lower()

        # Guard 1: Interrogative queries, FAQs, and conversational questions are NOT operational objectives
        if cleaned.endswith("?"):
            return False
        if re.match(r"^(how|what|why|where|who|when|which|is|are|can\s+you|could\s+you|tell\s+me|explain)\b", cleaned):
            return False

        # Guard 2: Exclude explicit platform operations like "create a task", "start a task", "new task"
        if re.search(r"\b(create|start|launch|make|run)\s+(a\s+)?(new\s+)?task\b", cleaned):
            return False

        # Supported operational deliverable noun targets
        deliverable_nouns = (
            r"(proposal|plan|report|roadmap|strategy|architecture|blueprint|prd|"
            r"product\s+requirements\s+document|dossier|brief|threat\s+model|feasibility\s+study)"
        )

        # 1. Action verbs targeting operational deliverables with multi-word modifiers
        # Supports: "create a SaaS business proposal", "create a student productivity app project plan",
        # "prepare an executive roadmap", "draft a technical architecture", "build an MVP roadmap and blueprint"
        creation_verbs = r"^(create|prepare|draft|develop|build|design|author|write|produce|generate)\s+"
        if re.match(rf"{creation_verbs}(?:a\s+|an\s+)?(?:[\w\s/-]{{0,80}}\s+)?{deliverable_nouns}\b", cleaned):
            return True

        # 2. Domain investigation, research, and analysis objectives
        # Supports: "research EV adoption in India", "analyze cybersecurity risks in AI agents",
        # "investigate battery supply chain bottlenecks", "evaluate competitive landscape"
        investigation_verbs = r"^(research|analyze|analyse|investigate|evaluate|assess|survey|audit)\s+([a-z0-9])"
        if re.match(investigation_verbs, cleaned):
            return True

        return False

    def _url_encode(self, text: str) -> str:
        import urllib.parse
        return urllib.parse.quote_plus(text)


chat_engine = AgentOSChatEngine()
