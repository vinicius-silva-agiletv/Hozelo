# Arquitetura do Hozelo

Visão geral de como o Hozelo é construído, como está hospedado em produção e como
funciona o pipeline de CI/CD. Para rodar o projeto localmente, veja o [README](README.md).

## Visão geral

O Hozelo é um app de controle financeiro da família, dividido em dois grandes blocos:

- **Backend** — API REST em .NET 10, organizada em camadas (DDD).
- **Frontend** — SPA em React + Vite.

Em produção, cada peça roda num provedor especializado, todos em **tier gratuito**.

```mermaid
flowchart LR
    U["Usuário<br/>(navegador)"] -->|HTTPS| CF["Cloudflare Workers<br/>Frontend (React/Vite)"]
    CF -->|"chamadas à API (CORS)"| API["Render<br/>API .NET 10"]
    API -->|Npgsql / SSL| DB[("Neon<br/>PostgreSQL")]
```

### Onde cada coisa está hospedada

| Peça | Hospedagem | Como | Endereço |
|---|---|---|---|
| **Frontend** | Cloudflare Workers | arquivos estáticos (build do Vite) servidos como *static assets* na borda global | `hozelo.vinicius-xavier-silva.workers.dev` |
| **API** | Render (Web Service, runtime Docker) | container .NET 10 atrás do proxy do Render | `hozelo-api.onrender.com` |
| **Banco** | Neon (Postgres serverless) | acessado apenas pela API | — |

### Fluxo de uma requisição

1. O navegador baixa o app (HTML/JS/CSS) da Cloudflare.
2. O app chama a API em `https://hozelo-api.onrender.com/...` (cross-origin, liberado por CORS).
3. A API valida o JWT, executa a regra de negócio e fala com o PostgreSQL no Neon.
4. A resposta volta pelo mesmo caminho.

> O plano gratuito do Render "dorme" após ~15 min de inatividade; a primeira requisição
> seguinte acorda o serviço e leva alguns segundos a mais.

## Backend (.NET 10, DDD em camadas)

A solução (`backend/Hozelo.slnx`) separa responsabilidades em projetos, com as dependências
apontando sempre "pra dentro" (as camadas externas conhecem as internas, nunca o contrário).

```mermaid
flowchart TD
    API["Hozelo.Api<br/>Controllers, JWT, CORS, health, Swagger"]
    APP["Hozelo.Application<br/>Casos de uso + validadores"]
    DOM["Hozelo.Domain<br/>Entidades, regras, interfaces"]
    INFRA["Hozelo.Infrastructure<br/>EF Core/Npgsql, FluentMigrator, BCrypt, JWT"]
    COMM["Hozelo.Communication<br/>DTOs (request/response)"]
    EXC["Hozelo.Exception<br/>erros e mensagens (pt-BR)"]

    API --> APP
    API --> INFRA
    APP --> DOM
    INFRA --> DOM
    APP --> COMM
    API --> COMM
    DOM --- EXC
```

| Projeto | Responsabilidade |
|---|---|
| **`Hozelo.Api`** | Camada de entrada: controllers REST, filtros (ex.: `ExceptionFilter`), autenticação JWT, Swagger, health check (`/health`), CORS e ForwardedHeaders. É o executável que vira a imagem Docker. |
| **`Hozelo.Application`** | Casos de uso (use cases) e validadores. Orquestra a regra de negócio sem saber de banco nem de HTTP. |
| **`Hozelo.Domain`** | O núcleo: entidades, regras de negócio, interfaces de repositório e de serviços. Não depende de nada externo. |
| **`Hozelo.Infrastructure`** | Implementa o que o Domain define: EF Core + Npgsql, FluentMigrator (migrations rodam no **startup**), BCrypt (senhas), geração/validação de JWT. |
| **`Hozelo.Communication`** (shared) | DTOs de request/response da API. |
| **`Hozelo.Exception`** (shared) | Exceções e mensagens de erro, em pt-BR. |

**Testes** (`backend/tests/`): `Domain.Tests`, `Validators.Tests`, `UseCases.Tests` e
`WebApi.Tests` (integração com [Testcontainers](https://testcontainers.com/), que sobe um
PostgreSQL real). São esses os testes que rodam no CI.

### Configuração sensível (produção)

Tudo via variável de ambiente (nunca commitado):

- `ConnectionStrings__Connection` — string do Neon no **formato key-value do Npgsql**
  (`Host=...;Database=...;Username=...;Password=...;SSL Mode=Require;Trust Server Certificate=true`),
  **não** o formato URL `postgresql://...`.
- `Settings__Jwt__SigningKey` — chave de assinatura do JWT (≥ 32 caracteres).
- `Settings__Cors__AllowedOrigins__0` — origem do frontend liberada no CORS.
- `PORT` — porta que o container escuta (8080).

## Frontend (React + Vite)

- **Stack:** React 19 + TypeScript, Vite 8, Tailwind 4 + shadcn/ui, TanStack Query
  (estado de servidor/cache), react-router (rotas no cliente), Zod + react-hook-form
  (formulários/validação), Vitest (testes).
- **Organização por features** (`frontend/src/features/`): cada domínio (expenses, incomes,
  categories, people, recurrences, summary, auth…) tem seus próprios `api.ts`, `hooks.ts`,
  `components/` e `schemas.ts`.
- **Cliente HTTP** (`frontend/src/lib/api.ts`): centraliza as chamadas, injeta o token JWT
  no header e lê a URL da API de `VITE_API_URL`. Em dev usa o proxy do Vite (mesma origem,
  sem CORS); em produção, a URL do Render é **inlinada no build**.

## CI/CD (GitHub Actions)

São 4 workflows, todos com *path filtering* (só rodam o que mudou) e *concurrency*
(cancelam execuções antigas do mesmo PR). Os deploys são automáticos a cada push na `main`.

```mermaid
flowchart TD
    PR["PR / push"] --> BE["Backend CI<br/>build + testes (xUnit)"]
    PR --> FE["Frontend CI<br/>lint + Vitest + build"]
    PR --> CQ["CodeQL<br/>análise de segurança"]

    M["Merge na main"] --> GHCR["GHCR<br/>publica imagens Docker"]
    M --> RND["Render<br/>redeploy da API"]
    M --> CDN["Cloudflare<br/>redeploy do frontend"]
```

| Workflow | Quando | O que faz |
|---|---|---|
| **Backend CI** (`.github/workflows/backend.yml`) | PR/push em `backend/**` | `restore` → `build` Release → testes (xUnit + Testcontainers). Cache de NuGet. |
| **Frontend CI** (`.github/workflows/frontend.yml`) | PR/push em `frontend/**` | `npm ci` → lint (ESLint) → testes (Vitest) → build. Node 24, cache de npm. |
| **CodeQL** (`.github/workflows/codeql.yml`) | PR/push + agendado | análise de segurança de código (C# e JS/TS). |
| **Publicar imagens** (`.github/workflows/publish-images.yml`) | push na `main` | builda e publica as imagens Docker no GHCR. |

Além disso, o **Dependabot** abre PRs automáticos de atualização de dependências.

## Docker

Dois Dockerfiles multi-stage (compilam numa imagem grande, entregam numa pequena e segura):

- **`backend/Dockerfile`** — stage de build com o SDK .NET 10 → imagem final **chiseled**
  (`aspnet:10.0-noble-chiseled-extra`: Ubuntu mínimo, sem shell, usuário sem privilégios, porta 8080).
- **`frontend/Dockerfile`** — stage Node 24 gera o `dist/` → imagem final
  **nginx-unprivileged** servindo os estáticos (porta 8080).

### Imagens publicadas (GHCR)

A cada merge na `main`, as imagens são publicadas no GitHub Container Registry:

- `ghcr.io/vinicius-silva-agiletv/hozelo-api`
- `ghcr.io/vinicius-silva-agiletv/hozelo-web`

Tags: `latest` + `sha-<commit>` (para rastrear qual commit gerou cada imagem).

> **Nota:** hoje o **Render builda a imagem direto do repositório** (a partir do
> `backend/Dockerfile`); ele **não puxa** a imagem do GHCR. As imagens no GHCR servem como
> artefato versionado/portável. O frontend na Cloudflare não usa Docker — são só os estáticos.

### Rodando tudo localmente

O `docker-compose.yml` sobe a stack completa (banco `postgres:17-alpine` + API + frontend)
com um comando. Veja o [README](README.md#rodando-com-docker) para os detalhes.
