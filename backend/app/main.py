from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import logger
from app.db.init_db import init_db
from app.db.session import SessionLocal, get_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize database schema & seed data
    logger.info("Initializing AgentOS backend database...")
    db = SessionLocal()
    try:
        init_db(db)
    finally:
        db.close()
    logger.info("AgentOS backend initialized successfully.")
    yield
    # Shutdown
    logger.info("AgentOS backend shutting down.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
    description="Universal AI Workforce Operating System API",
    lifespan=lifespan
)

# Exception handlers
register_exception_handlers(app)

# CORS Middleware
origins = settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [settings.CORS_ORIGINS]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/health", tags=["Health"])
@app.get(f"{settings.API_V1_STR}/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        logger.error(f"Database health check probe failed: {exc}")
        db_status = "unhealthy"

    is_healthy = db_status == "connected"
    response_payload = {
        "status": "healthy" if is_healthy else "degraded",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "database": db_status,
        "version": "0.1.0"
    }
    return JSONResponse(
        status_code=status.HTTP_200_OK if is_healthy else status.HTTP_503_SERVICE_UNAVAILABLE,
        content=response_payload
    )


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to AgentOS API — Universal AI Workforce Operating System",
        "docs_url": "/docs",
        "version": "0.1.0"
    }
