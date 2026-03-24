# AWS Production Architecture

This document describes the target AWS production architecture for CausaHub.

## High-Level Overview

```
Internet
    │
    ▼
Route 53 (DNS)
    │
    ▼
CloudFront (CDN + WAF + SSL termination)
    │
    ├── /           → Vercel (Next.js — edge-rendered)
    │
    └── /api/*      → ALB (Application Load Balancer)
    └── /ai/*       → ALB (Application Load Balancer)
         │                   │
         ▼                   ▼
    ECS Fargate         ECS Fargate
    (NestJS)            (FastAPI)
         │
         ├── RDS Aurora PostgreSQL (Multi-AZ)
         ├── ElastiCache Redis (Cluster)
         └── S3 (object storage)
```

## Services Mapping

| Local (Dev) | AWS (Prod) | Notes |
|-------------|-----------|-------|
| PostgreSQL (Docker) | **Amazon RDS Aurora PostgreSQL** | Multi-AZ, automated backups, point-in-time recovery |
| Redis (Docker) | **Amazon ElastiCache Redis** | Cluster mode, auto-failover |
| MinIO | **Amazon S3** | Separate buckets per env (dev/staging/prod) |
| MailHog | **Amazon SES** | Verified domain, DKIM, bounce handling |
| Next.js (local) | **Vercel** or **AWS Amplify** | Edge runtime, global CDN |
| NestJS API (local) | **AWS ECS Fargate + ALB** | Auto-scaling, health checks |
| FastAPI AI (local) | **AWS ECS Fargate + ALB** | Can use GPU instances in Phase 3 |
| pgAdmin | — | Not deployed to production |

## Networking

```
VPC (10.0.0.0/16)
├── Public Subnets (10.0.1.0/24, 10.0.2.0/24)  ← ALB, NAT Gateway
└── Private Subnets (10.0.3.0/24, 10.0.4.0/24) ← ECS tasks, RDS, ElastiCache
```

All ECS tasks run in private subnets. Internet access via NAT Gateway (for Gemini API calls from FastAPI).

## IAM Roles

| Service | Permissions |
|---------|-------------|
| ECS Task (NestJS) | `s3:PutObject`, `s3:GetObject`, `ses:SendEmail`, `secretsmanager:GetSecretValue` |
| ECS Task (FastAPI) | `secretsmanager:GetSecretValue` (Gemini key), `s3:PutObject` (AI logs) |

## Secrets Management

All secrets stored in **AWS Secrets Manager** (not SSM Parameter Store, for rotation support):
- `causahub/prod/database` — RDS credentials
- `causahub/prod/jwt` — JWT secrets
- `causahub/prod/gemini` — Gemini API key
- `causahub/prod/redis` — ElastiCache auth token

## CI/CD Pipeline

```
GitHub PR → GitHub Actions
    │
    ├── Lint + type-check
    ├── Unit tests
    ├── Build Docker image
    ├── Push to ECR (Elastic Container Registry)
    └── ECS Blue/Green deployment (via CodeDeploy)
         └── Health check → automatic rollback on failure
```

## Observability Stack

| Tool | Purpose |
|------|---------|
| **CloudWatch Logs** | ECS container logs, RDS slow query log |
| **CloudWatch Metrics** | CPU, memory, ALB latency, RDS connections |
| **AWS X-Ray** | Distributed tracing across NestJS ↔ FastAPI |
| **CloudWatch Alarms** | P95 latency > 2s, error rate > 1%, CPU > 80% |
| **Grafana** (optional) | Richer dashboards on top of CloudWatch |

## Cost Estimate (Phase 2 baseline)

| Service | Size | Est. Monthly |
|---------|------|-------------|
| RDS Aurora (db.t4g.medium) | 2 vCPU, 4 GB | ~$60 |
| ECS Fargate (NestJS, 0.5 vCPU × 2 tasks) | — | ~$30 |
| ECS Fargate (FastAPI, 0.5 vCPU × 1 task) | — | ~$15 |
| ElastiCache (cache.t4g.micro) | 0.5 GB | ~$15 |
| ALB | — | ~$20 |
| S3 + CloudFront | ~50 GB | ~$10 |
| **Total** | | **~$150/mo** |

_Vercel (Next.js) uses the free hobby plan or Pro ($20/mo) depending on traffic._

## Infrastructure as Code

All AWS resources are managed with **Terraform** (planned for Phase 3):

```
infra/
  terraform/
    modules/
      vpc/
      ecs/
      rds/
      elasticache/
      s3/
      iam/
    environments/
      staging/
      production/
```
