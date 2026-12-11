# Implementation Plan: Login por código enviado por e-mail

**Branch**: `013-email-code-login` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/013-email-code-login/spec.md`

## Summary

Adicionar uma segunda forma de entrar: a pessoa informa o e-mail, recebe um código de 6 dígitos
(válido por 10 min, uso único, no máximo 5 tentativas erradas) e entra com a mesma sessão do login
por senha. No backend: tabela `login_codes` (um código vigente por conta, só o hash BCrypt), dois
endpoints públicos (`POST /login/code/request` e `POST /login/code`), envio pelo SMTP do Gmail com
MailKit através de uma fila em memória (para o tempo de resposta não revelar se o e-mail tem conta)
e reaproveitamento do bloqueio global de login. No frontend: abas "Senha" / "Código por e-mail" na
página de login, com fluxo em duas etapas e reenvio com contagem regressiva.

## Technical Context

**Language/Version**: C# / .NET 10 (backend); React 19 + TypeScript (frontend).

**Primary Dependencies**: ASP.NET Core, EF Core + Npgsql, FluentMigrator, FluentValidation,
BCrypt.Net-Next (já existentes); **MailKit** (novo, ver research §1). Frontend: React Hook Form +
Zod, TanStack Query, shadcn/ui (`Tabs` já existe) — nenhuma dependência npm nova.

**Storage**: PostgreSQL — nova tabela `login_codes` (migration `Version0000016`).

**Testing**: xUnit + Shouldly + Moq (Validators/UseCases/WebApi com Testcontainers); Vitest +
Testing Library no frontend.

**Target Platform**: API no Render (Linux), SPA no Cloudflare Workers.

**Project Type**: Web (backend DDD em camadas + frontend por features).

**Performance Goals**: pedido de código responde no mesmo tempo com ou sem conta (envio fora da
requisição); e-mail chega em segundos (SC-001).

**Constraints**: segredos do Gmail só em user-secrets/variáveis de ambiente; cota gratuita do Gmail
(~500 e-mails/dia) muito acima do uso.

**Scale/Scope**: uso familiar; poucas contas.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Conformidade |
|---|---|
| I. DDD / camadas | ✅ Entidade `LoginCode` e interfaces (`ILoginCodeRepository`, `IEmailSender`, `IEmailQueue`) no Domain; use cases `RequestLoginCode` e `DoLoginWithCode` na Application; MailKit, fila e repositório na Infrastructure; controller só delega. Frontend: tudo na feature `auth`, sem `fetch` direto. |
| II. Idioma | ✅ Código em inglês; mensagens de erro em `ResourceMessagesException.resx` (pt-BR); texto do e-mail e da UI em pt-BR. |
| III. Testes | ✅ Validators.Tests (e-mail e código), UseCases.Tests (sucesso, conta inexistente, intervalo de 60 s, expirado, uso único, 5 tentativas, bloqueio global), WebApi.Tests (endpoints com sender falso), Vitest (fluxo em duas etapas, contagem regressiva, erros da API, abas). |
| IV. Segurança | ✅ Endpoints públicos só os de login (como o atual); código guardado como hash; resposta e tempo iguais com ou sem conta; uso único atômico; bloqueio global reaproveitado; segredos fora do repositório; datas em UTC; nada de código ou senha em log (exceto aviso em Development quando o envio não está configurado). |
| V. Simplicidade | ✅ Uma tabela com uma linha por conta; fila em memória em vez de tabela/job; reaproveita BCrypt e o throttle. Única dependência nova (MailKit) justificada em research §1. |

**Resultado**: PASS — sem violações. Re-checado após a Fase 1: continua PASS.

## Project Structure

### Documentation (this feature)

```text
specs/013-email-code-login/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
backend/src/
├── Backend/Hozelo.Domain/
│   ├── Entities/LoginCode.cs                         # novo
│   ├── Repositories/LoginCode/ILoginCodeRepository.cs # novo
│   └── Services/Email/{EmailMessage,IEmailSender,IEmailQueue}.cs # novos
├── Backend/Hozelo.Application/
│   ├── Settings/LoginCodeSettings.cs                 # novo
│   ├── UseCases/Login/RequestCode/                   # novo: use case + validator + LoginCodeEmail (texto do e-mail)
│   ├── UseCases/Login/DoLoginWithCode/               # novo: use case + validator
│   └── DependencyInjectionExtension.cs               # registra settings e use cases
├── Backend/Hozelo.Infrastructure/
│   ├── Migrations/Versions/Version0000016.cs         # tabela login_codes
│   ├── DataAccess/Configurations/LoginCodeConfiguration.cs
│   ├── DataAccess/Repositories/LoginCodeRepository.cs
│   ├── Services/Email/{EmailSettings,SmtpEmailSender,UnconfiguredEmailSender,ChannelEmailQueue,EmailDispatcher}.cs
│   └── DependencyInjectionExtension.cs               # registra repositório, sender, fila e hosted service
├── Backend/Hozelo.Api/
│   ├── Controllers/LoginController.cs                # + POST /login/code/request e POST /login/code
│   └── appsettings.json                              # Settings:Email (sem segredos) e Settings:LoginCode
├── Shared/Hozelo.Communication/Requests/{RequestLoginCodeJson,RequestLoginWithCodeJson}.cs
└── Shared/Hozelo.Exception/                          # InvalidLoginCodeException + mensagens no resx

backend/tests/
├── CommonTestUtilities/ (LoginCodeBuilder, FakeEmailQueue, LoginCodeRepositoryBuilder)
├── Validators.Tests/Login/ ...
├── UseCases.Tests/Login/RequestCode, DoLoginWithCode
└── WebApi.Tests/Login/LoginCode/ (factory troca IEmailQueue por fila falsa que captura mensagens)

frontend/src/
├── features/auth/
│   ├── api.ts, hooks.ts, schemas.ts                  # requestCode / loginWithCode
│   ├── use-countdown.ts                              # contagem regressiva do reenvio
│   ├── components/code-login-form.tsx                # etapas e-mail → código
│   └── pages/login-page.tsx                          # abas Senha | Código por e-mail
├── types/api.ts                                      # RequestLoginCode, RequestLoginWithCode
└── test/                                             # rotas simuladas dos novos endpoints
```

**Structure Decision**: segue a estrutura existente; nenhuma pasta de projeto nova. O formulário de
senha atual é extraído para um componente da própria página só se necessário para as abas.

## Complexity Tracking

> Não se aplica — Constitution Check passou sem violações.
