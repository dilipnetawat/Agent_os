import logging
import re
import sys
from typing import Any, Dict


REDACTED_PATTERNS = [
    re.compile(r"(password|secret|key|token|authorization)[\"']?\s*[:=]\s*[\"']?([^\"'\s,]+)", re.IGNORECASE),
    re.compile(r"(Bearer\s+)([A-Za-z0-9_\-\.]+)", re.IGNORECASE)
]


class SafeFormatter(logging.Formatter):
    """Custom logging formatter that automatically redacts sensitive credentials."""
    def format(self, record: logging.LogRecord) -> str:
        original = super().format(record)
        redacted = original
        for pattern in REDACTED_PATTERNS:
            redacted = pattern.sub(r"\1: [REDACTED]", redacted)
        return redacted


def setup_logging(level: str = "INFO") -> logging.Logger:
    logger = logging.getLogger("agentos")
    logger.setLevel(getattr(logging, level.upper(), logging.INFO))

    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(
            SafeFormatter("[%(asctime)s] [%(levelname)s] [%(name)s] %(message)s", datefmt="%Y-%m-%d %H:%M:%S")
        )
        logger.addHandler(handler)

    return logger


logger = setup_logging()
