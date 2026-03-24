# Local Development Architecture

This document describes the CausaHub local development environment in detail.

## Services Overview

```
causahub/
└── docker-compose.yml   ← single command: docker-compose up -d
```

| Container | Image | Port(s) | Purpose |
|-----------|-------|---------|---------|
| `causahub-postgres` | `postgres:16-alpine` | 5432 | Primary database |
| `causahub-redis` | `redis:7-alpine` | 6379 | Cache + session store |
| `causahub-minio` | `minio/minio:latest` | 9000, 9001 | Object storage (S3-compatible) |
| `causahub-minio-init` | `minio/mc` | — | One-shot bucket creator |
| `causahub-pgadmin` | `dpage/pgadmin4` | 5050 | PostgreSQL GUI |
| `causahub-mailhog` | `mailhog/mailhog` | 1025 (SMTP), 8025 (UI) | Local e-mail |

All containers share the `causahub-network` bridge network, so they resolve each other by container name (e.g., `postgres`, `redis`).

## Data Persistence

Docker named volumes persist data across restarts:

| Volume | Container | Path |
|--------|-----------|------|
| `postgres_data` | postgres | `/var/lib/postgresql/data` |
| `redis_data` | redis | `/data` |
| `minio_data` | minio | `/data` |
| `pgadmin_data` | pgadmin | `/var/lib/pgadmin` |

To reset all data:
```bash
docker-compose down -v   # removes volumes — DESTRUCTIVE
docker-compose up -d
```

## PostgreSQL Initialization

`infra/docker/postgres/init.sql` runs once on first container creation:
- Enables `uuid-ossp`, `pgcrypto`, `unaccent` extensions
- Creates the `causahub` schema

## MinIO Buckets

`infra/docker/minio/create-buckets.sh` runs after MinIO is healthy:
- Creates: `documents`, `avatars`, `reports`, `exports`
- Sets `avatars` to public-read (for profile photos)

## TypeORM `synchronize` Mode

In development (`NODE_ENV=development`), TypeORM automatically synchronizes the database schema with entity definitions. This is disabled in production — migrations must be run explicitly:

```bash
cd apps/api
npm run db:migrate
```

## Request Flow

```
Browser
  │
  ├── GET/POST /api/*  ──▶  NestJS :3001  ──▶  PostgreSQL :5432
  │                              │
  │                              └──▶  Redis :6379
  │
  └── POST /ai/*  ──────▶  FastAPI :8000  ──▶  Gemini API (internet)
                                   │
                                   └──▶  logs/ai_calls.jsonl
```

## Development Tips

### Hot reload
- **Next.js**: automatic HMR on file save
- **NestJS**: `nest start --watch` recompiles on change
- **FastAPI**: `uvicorn app.main:app --reload` reloads on change

### Accessing pgAdmin
1. Open http://localhost:5050
2. Login: `admin@causahub.com` / `pgadmin_secret`
3. Add server: host `postgres`, port `5432`, user `causahub`, password `causahub_secret`

### Checking Redis
```bash
docker exec -it causahub-redis redis-cli -a redis_secret ping
# PONG
```

### Viewing AI logs
```bash
cat causahub/apps/ai-service/logs/ai_calls.jsonl | python -m json.tool
```
Or via the API:
```bash
curl http://localhost:8000/ai/logs/summary
```
