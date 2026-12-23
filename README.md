# Retail Media Dashboard (self-study project)

A small full-stack dashboard modelled on a retail-media customer dashboard, built to practise
**TypeScript/React + Python/FastAPI + PostgreSQL + Redis caching + ClickHouse/Athena SQL analytics**.

> **Honesty note.** This is a self-study project, not commercial work.
> - Campaign data is **synthetic** (`backend/seed.py`).
> - Analytics use the **public Amazon customer reviews** dataset (ClickHouse example dataset, first
>   3M rows, 2015-01-21 to 2015-03-03) as a stand-in for ecommerce event data. It contains no ad data.
> - Athena (eu-west-3) was run on the same 3M-row slice, exported as Snappy Parquet to my own S3 bucket
>   (the public files are LZ4-compressed, which Athena cannot read). Results match ClickHouse. See
>   `athena/reviews.sql`. It is a standalone SQL exercise, not wired into the API.

## Architecture
- `backend/` – FastAPI + SQLAlchemy 2 (Postgres) for campaign CRUD with filtering/pagination and
  validation; analytics endpoints query ClickHouse and are cached in Redis (`X-Cache: HIT|MISS`,
  60 s TTL, falls back to ClickHouse if Redis is down). `pytest` suite uses SQLite and stubs analytics.
- `frontend/` – Vite + React 18 + TypeScript, TanStack Query; category chart with daily trend,
  campaign table (filter, paginate, change status, delete) and create form. Vitest + Testing Library.
- `clickhouse/` – `load_reviews.sql` (loads the Parquet file straight from S3), `reports.sql`
  (aggregations, window functions).
- `athena/` – the same reports on AWS Athena (external table over Parquet in S3).
- `docker-compose.yml` – Postgres 16, Redis 7, ClickHouse 24.8.

## Run
```bash
docker compose up -d
docker compose exec -T clickhouse clickhouse-client -u rm --password rm --multiquery < clickhouse/load_reviews.sql

cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python seed.py && .venv/bin/uvicorn app.main:app --port 8000   # API docs at /docs

cd frontend && npm install && npm run dev                              # http://localhost:5173
```
Tests: `cd backend && .venv/bin/pytest` and `cd frontend && npm test`.

## API
`GET/POST /campaigns`, `PATCH/DELETE /campaigns/{id}`, `GET /analytics/categories`,
`GET /analytics/categories/{category}/daily`, `GET /health`.
