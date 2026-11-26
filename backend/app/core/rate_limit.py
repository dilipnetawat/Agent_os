import time
from collections import defaultdict
from typing import Dict, Tuple
from fastapi import Request
from app.core.exceptions import QuotaExceededError


class InMemoryRateLimiter:
    """Sliding-window rate limiter for sensitive endpoints."""
    def __init__(self, requests_per_minute: int = 60):
        self.rpm = requests_per_minute
        self.history: Dict[str, list[float]] = defaultdict(list)

    def check(self, key: str, max_requests: int = 60, window_seconds: int = 60) -> bool:
        now = time.time()
        window_start = now - window_seconds
        # Clean older entries
        self.history[key] = [t for t in self.history[key] if t > window_start]
        if len(self.history[key]) >= max_requests:
            return False
        self.history[key].append(now)
        return True


rate_limiter = InMemoryRateLimiter()


def enforce_rate_limit(request: Request, max_requests: int = 60, window_seconds: int = 60, key_prefix: str = "global") -> None:
    client_ip = request.client.host if request.client else "127.0.0.1"
    key = f"{key_prefix}:{client_ip}"
    if not rate_limiter.check(key, max_requests=max_requests, window_seconds=window_seconds):
        raise QuotaExceededError(
            message="Rate limit exceeded. Please try again later.",
            details={"max_requests": max_requests, "window_seconds": window_seconds}
        )
