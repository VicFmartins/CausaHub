# CausaHub

> ERP inteligente para ONGs com arquitetura multi-tenant, RBAC, observabilidade e camada de IA protegida via backend.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10-e0234e?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-dc382d?logo=redis&logoColor=white)](https://redis.io/)

---

## Visao geral

O **CausaHub** e uma plataforma SaaS criada para ajudar organizacoes do terceiro setor a operar com mais estrutura, transparencia e inteligencia.

O produto centraliza quatro frentes criticas para ONGs:

- **gestao operacional** de organizacoes e membros
- **gestao de projetos** com status, equipe e acompanhamento
- **captacao e CRM de doadores** com historico de doacoes
- **analise de editais com IA** sem expor o provedor ao frontend

O objetivo do projeto nao e ser apenas um dashboard bonito. A proposta e entregar uma base de ERP real, com foco em:

- seguranca
- isolamento multi-tenant
- arquitetura preparada para crescimento
- experiencia de uso forte para demo, portfolio e evolucao de produto

---

## Problema que o CausaHub resolve

Muitas ONGs operam com ferramentas espalhadas:

- planilhas para doadores
- documentos soltos para editais
- controles manuais de projetos
- pouca visibilidade operacional

O CausaHub organiza isso em uma unica plataforma, permitindo:

- acompanhar **projetos ativos**
- consolidar **base de doadores e historico de captacao**
- operar com **times e organizacoes diferentes de forma isolada**
- analisar oportunidades de financiamento com apoio de **IA**

---

## Principais features

### 1. Autenticacao e seguranca

- login com JWT
- refresh token
- guards de autenticacao e autorizacao
- RBAC por papel
- isolamento por `organizationId`
- camada de IA acessivel apenas via backend

### 2. Multi-tenant real

- cada organizacao possui escopo proprio
- usuarios, projetos, doadores e doacoes respeitam tenant ativo
- acesso cruzado entre organizacoes e bloqueado no backend

### 3. Gestao de organizacoes

- criacao e edicao de organizacoes
- selecao de workspace ativo
- gestao de membros
- alteracao de papel por organizacao
- convite de membros por e-mail para usuarios ja existentes na plataforma

### 4. Gestao de projetos

- CRUD de projetos
- detalhe completo do projeto
- atualizacao de status
- controle de membros por projeto
- acompanhamento de budget e valor captado

### 5. CRM de doadores

- CRUD de doadores
- detalhe completo do doador
- historico de doacoes
- total doado e ultima movimentacao

### 6. Dashboard operacional

- KPIs reais
- grafico de arrecadacao
- feed de atividade recente
- bloco de insight baseado nos dados disponiveis

### 7. IA para analise de editais

- entrada por texto ou URL publica de PDF
- analise com Gemini via FastAPI
- fluxo protegido: `web -> api -> ai-service`
- score de aderencia
- criterios, documentos, resumo e proximas acoes
- logs de prompt, resposta e latencia no backend

---

## Arquitetura

O projeto esta organizado em tres aplicacoes principais:

```text
apps/
├── web         -> Next.js + TypeScript + Tailwind
├── api         -> NestJS + TypeORM + PostgreSQL + Redis
└── ai-service  -> FastAPI + Gemini

packages/
└── shared-types -> contratos compartilhados entre frontend e backend
```

### Fluxo principal

```text
Usuario
  -> Frontend (Next.js)
  -> API principal (NestJS)
  -> AI Service (FastAPI)
  -> Gemini
  -> resposta volta pela API
```

### Decisoes tecnicas importantes

- o frontend **nao chama a IA diretamente**
- o backend NestJS e a **fonte de verdade**
- contratos entre frontend e backend ficam em `packages/shared-types`
- o tenant ativo e controlado pelo frontend, mas o **enforcement real** acontece no backend
- a arquitetura separa interface, regras de negocio e servico de IA sem complicar demais

---

## Stack

### Frontend

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- TanStack Query
- Zustand
- Radix UI
- Axios

### Backend

- NestJS 10
- TypeORM
- PostgreSQL
- Redis
- JWT
- class-validator
- Swagger

### IA

- FastAPI
- Pydantic
- Gemini

### Monorepo

- npm workspaces
- Turborepo

---

## Estrutura do frontend

```text
apps/web/src/
├── app/           -> rotas do App Router
├── components/    -> UI compartilhada + componentes por feature
├── hooks/         -> hooks reutilizaveis
├── lib/           -> api client, utils e helpers
├── providers/     -> providers globais
└── store/         -> estado global com Zustand
```

O frontend foi organizado para manter:

- reuso de componentes
- separacao entre UI e integracao
- tipagem forte
- escalabilidade sem virar arquivo gigante

---

## Estrutura do backend

```text
apps/api/src/
├── auth/
├── common/
├── config/
├── database/
├── entities/
├── organizations/
├── projects/
├── donors/
├── users/
└── ai/
```

No backend, os pontos mais importantes sao:

- guards e decorators reutilizaveis
- regras de acesso centralizadas
- validacao de DTOs
- persistencia via TypeORM
- logs estruturados e observabilidade minima

---

## Seguranca e governanca

O projeto foi desenhado com foco forte em seguranca e previsibilidade operacional.

### O que esta protegido

- cadastro publico sem elevacao de privilegio
- usuarios comuns nao alteram `role` nem `isActive`
- endpoints sensiveis protegidos por guardas e escopo organizacional
- queries filtradas por tenant
- fastapi protegida por token interno
- trilha de uso da IA registrada no backend

### Conceitos aplicados

- **RBAC**
- **multi-tenant isolation**
- **least privilege**
- **backend as source of truth**
- **AI gateway pattern**

---

## Como rodar o projeto localmente

### Requisitos

- Node.js 20+
- npm 10+
- Python 3.11+
- Docker e Docker Compose

### 1. Instalar dependencias

```bash
npm install
```

### 2. Subir infraestrutura

```bash
docker-compose up -d
```

### 3. Configurar variaveis de ambiente

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/ai-service/.env.example apps/ai-service/.env
```

Preencha principalmente:

- conexao com PostgreSQL
- segredos JWT
- URL da API
- URL do AI service
- token interno entre API e FastAPI
- `GEMINI_API_KEY`

### 4. Rodar as aplicacoes

Frontend:

```bash
npm run web
```

Backend NestJS:

```bash
npm run api
```

AI service:

```bash
cd apps/ai-service
python -m uvicorn app.main:app --reload --port 8000
```

### 5. Enderecos locais

- frontend: `http://localhost:3000`
- api: `http://localhost:3001`
- swagger: `http://localhost:3001/api/docs`
- ai-service: `http://localhost:8000`

---

## Scripts principais

Na raiz do monorepo:

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run test
```

Apps isolados:

```bash
npm run web
npm run api
```

---

## Qualidade tecnica

O projeto possui:

- build validado
- lint configurado
- typecheck estrito
- testes no backend
- contratos compartilhados
- design system aplicado
- UX de produto, nao apenas telas estaticas

---

## Posicionamento do produto

O CausaHub foi pensado para atacar dores reais do terceiro setor:

- **gestao de ONG**
- **transparencia operacional**
- **captacao de recursos**
- **organizacao de times e projetos**
- **apoio inteligente a editais**

Isso faz do projeto uma base forte tanto para:

- evolucao real de produto
- demonstracao tecnica
- portfolio de engenharia full-stack

---

## Roadmap sugerido

Proximas evolucoes naturais:

- onboarding mais completo de organizacao
- notificacoes e convites por e-mail reais
- anexos e documentos
- relatórios exportaveis
- analytics mais avancado
- automacoes com IA orientadas a captacao

---

## Licenca

MIT. Veja [LICENSE](LICENSE).
