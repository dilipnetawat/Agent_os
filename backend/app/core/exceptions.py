from typing import Any, Dict, Optional
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse


class AgentOSError(Exception):
    """Base exception for all AgentOS errors."""
    def __init__(self, message: str, code: str = "INTERNAL_ERROR", status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR, details: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}


class AuthenticationError(AgentOSError):
    def __init__(self, message: str = "Invalid credentials or session expired", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="UNAUTHENTICATED", status_code=status.HTTP_401_UNAUTHORIZED, details=details)


class PermissionDeniedError(AgentOSError):
    def __init__(self, message: str = "Permission denied for this resource", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="PERMISSION_DENIED", status_code=status.HTTP_403_FORBIDDEN, details=details)


class NotFoundError(AgentOSError):
    def __init__(self, message: str = "Requested resource was not found", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="NOT_FOUND", status_code=status.HTTP_404_NOT_FOUND, details=details)


class ConflictError(AgentOSError):
    def __init__(self, message: str = "Resource conflict detected", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="CONFLICT", status_code=status.HTTP_409_CONFLICT, details=details)


HTTP_422 = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


class ValidationError(AgentOSError):
    def __init__(self, message: str = "Validation failed for supplied data", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="VALIDATION_ERROR", status_code=HTTP_422, details=details)


class QuotaExceededError(AgentOSError):
    def __init__(self, message: str = "Usage budget or rate limit exceeded", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="QUOTA_EXCEEDED", status_code=status.HTTP_429_TOO_MANY_REQUESTS, details=details)


class ExecutionError(AgentOSError):
    def __init__(self, message: str = "Execution error in workflow agent", details: Optional[Dict[str, Any]] = None):
        super().__init__(message=message, code="EXECUTION_ERROR", status_code=status.HTTP_502_BAD_GATEWAY, details=details)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AgentOSError)
    async def agentos_exception_handler(request: Request, exc: AgentOSError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                    "path": request.url.path
                }
            }
        )
