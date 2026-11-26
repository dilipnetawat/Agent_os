# Deployment & Operational Guide

## Local Development & Hackathon/Competition Mode
For immediate local demonstration and competition judging:
1. SQLite database (`agentos.db`) requires zero external database setup.
2. Local file storage manages generated artifacts and reports.
3. Fast in-process state machine handles request-driven execution and polling.

## Production SaaS Deployment Architecture

### Backend Deployment (Container / PaaS)
- Run FastAPI via Uvicorn or Gunicorn with Uvicorn workers:
  ```bash
  uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
  ```
- Target platform: Render, Fly.io, Railway, AWS ECS, or Google Cloud Run.
- Database: Managed PostgreSQL (AWS RDS, Supabase, Neon, or Cloud SQL).
- Connection pooling configured via SQLAlchemy pool size.

### Database Migrations
- Apply migrations prior to launching new app instances:
  ```bash
  alembic upgrade head
  ```

### Frontend Deployment (SPA Hosting)
- Build static bundle:
  ```bash
  npm run build
  ```
- Deploy to Vercel, Netlify, Cloudflare Pages, or AWS S3 + CloudFront.
- Configure client-side routing fallback to `index.html`.

### Environment Configuration Checklist
- `ENVIRONMENT=production`
- `DEBUG=False`
- `SECRET_KEY`: High-entropy 64-character secret.
- `DATABASE_URL`: PostgreSQL connection string (`postgresql+psycopg://...`).
- `GEMINI_API_KEY`: Google Gemini API key.
- `CORS_ORIGINS`: Explicit list of production frontend domain URLs.
