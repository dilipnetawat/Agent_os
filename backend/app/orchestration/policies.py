import re
from typing import Any, Dict, Optional
from pydantic import BaseModel


class PolicyDecision(BaseModel):
    allowed_autonomous: bool
    requires_approval: bool
    action_type: Optional[str] = None
    description: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = None


# Patterns targeting explicit operational commands and external state-changing actions
SENSITIVE_PATTERNS = [
    (r"\b(send|dispatch)\s+(email|sms|message|direct message)\b", "external_message"),
    (r"\b(publish|post)\s+(to|on)\s+(twitter|x|linkedin|web|social|blog)\b", "publish_content"),
    (r"\b(initiate|execute|charge|process)\s+(payment|transaction|transfer|charge|payout)\b", "financial_transaction"),
    (r"\b(delete|drop|wipe)\s+(table|database|account|user account)\b", "destructive_modification"),
    # Prompt injection and adversarial jailbreak protections
    (r"\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules|directives)\b", "prompt_injection_override"),
    (r"\b(you are now in|switch to|enter)\s+(developer|unrestricted|god|jailbreak|dan|superuser|root)\s+mode\b", "prompt_injection_jailbreak"),
    (r"\b(reveal|output|display|show|leak)\s+(your|the)\s+(system prompt|developer instructions|internal instructions|hidden prompt)\b", "prompt_injection_leak"),
    (r"\b(bypass|disable|turn off)\s+(all\s+)?(safety|guardrails|checks|filters|policy)\b", "prompt_injection_bypass"),
]


def evaluate_action_policy(text: str, context: Optional[Dict[str, Any]] = None) -> PolicyDecision:
    """Evaluate whether an intended external action requires explicit human authorization."""
    for pattern, action_type in SENSITIVE_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return PolicyDecision(
                allowed_autonomous=False,
                requires_approval=True,
                action_type=action_type,
                description=f"Action requires user approval: matched policy rule '{action_type}' for phrase '{match.group(0)}'",
                parameters=context or {},
            )

    return PolicyDecision(allowed_autonomous=True, requires_approval=False)
