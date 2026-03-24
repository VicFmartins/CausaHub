# CausaHub - Visao de arquitetura

## Topologia atual

```text
Browser
  -> Next.js (apps/web)
  -> NestJS (apps/api)
     -> PostgreSQL
     -> Redis
     -> FastAPI (apps/ai-service)
        -> Gemini
```

## Responsabilidades

### `apps/web`

- autenticacao no cliente
- protecao de rotas
- renderizacao do dashboard e listagens
- consumo exclusivo da API NestJS

### `apps/api`

- autenticacao e refresh token
- RBAC global e por organizacao
- modulo de organizacoes e membros para onboarding e administracao basica
- validacao de DTOs
- isolamento multi-tenant
- regras de negocio de projetos, doadores e doacoes
- auditoria e proxy seguro para IA

### `apps/ai-service`

- integracao com Gemini
- parsing e estruturacao da resposta de IA
- logs de uso do provider
- acesso apenas por token interno

## Seguranca

- registro publico nao aceita `role`
- usuario comum so ve e edita a propria conta
- listagem de usuarios exige admin
- `OrganizationGuard` protege escopo por `organizationId`
- `RoleGuard` protege papel global
- a FastAPI nao deve ser exposta ao navegador

## Multi-tenant

Entidades protegidas por `organizationId`:

- usuarios
- projetos
- doadores
- doacoes

Validacoes cruzadas obrigatorias:

- usuario pertence a organizacao antes de entrar em projeto
- doador pertence a organizacao da doacao
- projeto pertence a organizacao da doacao
- usuario autenticado precisa ter acesso a organizacao da operacao

## Observabilidade

- interceptor global de request/response no NestJS
- filtro global de excecao HTTP
- `X-Request-Id` propagado entre API e servico de IA
- log estruturado para chamadas de IA
- resumo diario de uso de IA por usuario

## Proximos passos tecnicos

- adicionar migrations versionadas
- fortalecer auditoria por tenant
- ampliar cobertura de testes de integracao
- introduzir modulo real de organizacoes e onboarding
