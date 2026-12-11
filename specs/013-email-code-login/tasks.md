---
description: "Task list — Login por código enviado por e-mail"
---

# Tasks: Login por código enviado por e-mail

**Input**: Design documents from `/specs/013-email-code-login/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: incluídos — a constitution (Princípio III) exige testes para toda feature.

**Organization**: tarefas agrupadas por história de usuário para entrega incremental.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: US1–US3 (ver spec.md)

## Path Conventions

- Backend: `backend/src/Backend/`, `backend/src/Shared/`, `backend/tests/`
- Frontend: `frontend/src/`

---

## Phase 1: Setup

**Purpose**: dependência nova e baseline.

- [X] T001 Conferir que a branch `013-email-code-login` está em dia com `main` e que `dotnet build backend/Hozelo.slnx` passa antes de começar.
- [X] T002 Adicionar o pacote NuGet `MailKit` (versão estável mais recente) em `backend/src/Backend/Hozelo.Infrastructure/Hozelo.Infrastructure.csproj` (justificativa em research.md §1).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: entidade, tabela, repositório, configuração, envio de e-mail, contratos e mensagens usados por todas as histórias.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

### Domain

- [X] T003 [P] Criar a entidade `LoginCode` em `backend/src/Backend/Hozelo.Domain/Entities/LoginCode.cs` com os campos de data-model.md `LoginCode.Id`, `LoginCode.UserId`, `LoginCode.CodeHash`, `LoginCode.CreatedAtUtc`, `LoginCode.ExpiresAtUtc`, `LoginCode.FailedAttempts`, `LoginCode.ConsumedAtUtc` e os métodos `IsUsable(now, maxFailedAttempts)` e `CanResend(now, resendIntervalSeconds)` (data-model.md § Regras de domínio).
- [X] T004 [P] Criar `ILoginCodeRepository` em `backend/src/Backend/Hozelo.Domain/Repositories/LoginCode/ILoginCodeRepository.cs` com `GetByUser`, `Save` (upsert), `RegisterFailure` e `TryConsume` (data-model.md § Operações do repositório).
- [X] T005 [P] Criar `EmailMessage` (record: `To`, `Subject`, `HtmlBody`, `TextBody` — data-model.md § EmailMessage), `IEmailSender` (`Task Send(EmailMessage, CancellationToken)`) e `IEmailQueue` (`void Enqueue(EmailMessage)`) em `backend/src/Backend/Hozelo.Domain/Services/Email/`.

### Infrastructure — dados

- [X] T006 Criar a migration `backend/src/Backend/Hozelo.Infrastructure/Migrations/Versions/Version0000016.cs` e a constante `CreateTableLoginCodes = 16` em `.../Migrations/DatabaseVersions.cs`: tabela `login_codes` conforme data-model.md `LoginCode.UserId` (FK `users(id)` `ON DELETE CASCADE`, índice único `ux_login_codes_user_id`), `LoginCode.CodeHash` (`varchar(100) NOT NULL`), `LoginCode.CreatedAtUtc`, `LoginCode.ExpiresAtUtc` (UTC, `NOT NULL`), `LoginCode.FailedAttempts` (`integer NOT NULL DEFAULT 0`, `CHECK >= 0`), `LoginCode.ConsumedAtUtc` (nulo).
- [X] T007 [P] Mapear `LoginCode` em `backend/src/Backend/Hozelo.Infrastructure/DataAccess/Configurations/LoginCodeConfiguration.cs` (tabela/colunas snake_case como as demais configurações).
- [X] T008 Implementar `LoginCodeRepository` em `backend/src/Backend/Hozelo.Infrastructure/DataAccess/Repositories/LoginCodeRepository.cs` com SQL atômico: `Save` via `INSERT ... ON CONFLICT (user_id) DO UPDATE` zerando data-model.md `LoginCode.FailedAttempts` e `LoginCode.ConsumedAtUtc`; `RegisterFailure` com `failed_attempts = failed_attempts + 1`; `TryConsume` com `WHERE consumed_at_utc IS NULL` retornando `true` só se afetou 1 linha (research.md §5). Registrar em `AddRepositories` de `backend/src/Backend/Hozelo.Infrastructure/DependencyInjectionExtension.cs`.

### Infrastructure — e-mail

- [X] T009 [P] Criar `EmailSettings` em `backend/src/Backend/Hozelo.Infrastructure/Services/Email/EmailSettings.cs` (seção `Settings:Email`) com data-model.md `EmailSettings.Host`, `EmailSettings.Port`, `EmailSettings.UserName`, `EmailSettings.Password`, `EmailSettings.FromAddress`, `EmailSettings.FromName` e a propriedade `IsConfigured` (UserName e Password preenchidos).
- [X] T010 [P] Implementar `SmtpEmailSender` (MailKit, STARTTLS, corpo HTML + texto) em `backend/src/Backend/Hozelo.Infrastructure/Services/Email/SmtpEmailSender.cs`.
- [X] T011 [P] Implementar `UnconfiguredEmailSender` em `backend/src/Backend/Hozelo.Infrastructure/Services/Email/UnconfiguredEmailSender.cs`: registra aviso "envio de e-mail não configurado"; só em `Development` inclui destinatário e corpo de texto (research.md §7).
- [X] T012 [P] Implementar `ChannelEmailQueue` (`Channel<EmailMessage>` sem limite, singleton) e `EmailDispatcher` (`BackgroundService` que lê a fila e chama `IEmailSender`, registrando falhas sem código nem senha — FR-016) em `backend/src/Backend/Hozelo.Infrastructure/Services/Email/`.
- [X] T013 Registrar no `backend/src/Backend/Hozelo.Infrastructure/DependencyInjectionExtension.cs` um método `AddEmail`: `EmailSettings` como singleton, `IEmailSender` = `SmtpEmailSender` se `IsConfigured` senão `UnconfiguredEmailSender`, `IEmailQueue` = `ChannelEmailQueue` e `AddHostedService<EmailDispatcher>()`.
- [X] T014 [P] Adicionar `Settings:Email` (`Host`, `Port`, `FromName`, sem `UserName`/`Password`) e `Settings:LoginCode` em `backend/src/Backend/Hozelo.Api/appsettings.json`.

### Application / Shared

- [X] T015 [P] Criar `LoginCodeSettings` (seção `Settings:LoginCode`) em `backend/src/Backend/Hozelo.Application/Settings/LoginCodeSettings.cs` com data-model.md `LoginCodeSettings.ExpirationMinutes`, `LoginCodeSettings.MaxFailedAttempts`, `LoginCodeSettings.ResendIntervalSeconds`, e registrá-lo em `AddSettings` de `backend/src/Backend/Hozelo.Application/DependencyInjectionExtension.cs`.
- [X] T016 [P] Criar `RequestLoginCodeJson` (`Email`) e `RequestLoginWithCodeJson` (`Email`, `Code`) em `backend/src/Shared/Hozelo.Communication/Requests/`.
- [X] T017 [P] Adicionar mensagens em `backend/src/Shared/Hozelo.Exception/ResourceMessagesException.resx` (+ Designer): `LOGIN_CODE_INVALID` = "Código inválido ou expirado. Peça um novo código.", `LOGIN_CODE_FORMAT` = "O código tem 6 números." (reusar as de e-mail existentes), e criar `InvalidLoginCodeException` (401) em `backend/src/Shared/Hozelo.Exception/ExceptionsBase/`, tratada pelo filtro global como as demais.

### Testes — utilitários

- [X] T018 [P] Em `backend/tests/CommonTestUtilities/`: `LoginCodeRepositoryBuilder` (fake em memória com as mesmas regras do repositório real, cobrindo expirado/consumido/esgotado) e `FakeEmailQueue` (guarda as mensagens e extrai o último código enviado). Os requests são montados direto nos testes (dois campos).
- [X] T019 Em `backend/tests/WebApi.Tests/HozeloWebApplicationFactory.cs`: substituir `IEmailQueue` por um `FakeEmailQueue` exposto pela factory, para os testes lerem o código enviado.

### Frontend — base

- [X] T020 [P] Adicionar `RequestLoginCode` e `RequestLoginWithCode` em `frontend/src/types/api.ts` e `requestLoginCode`/`loginWithCode` em `frontend/src/features/auth/api.ts` (contracts/api.md § Frontend).
- [X] T021 [P] Simular `POST /login/code/request` e `POST /login/code` com as rotas do `mockApi` (`frontend/src/test/mock-api.ts`) nos testes da auth (204, 200, 401 e 429 com as mensagens do contrato).

**Checkpoint**: base pronta — histórias podem começar.

---

## Phase 3: User Story 1 - Entrar com um código recebido por e-mail (Priority: P1) 🎯 MVP

**Goal**: pedir o código, recebê-lo por e-mail e entrar com a mesma sessão do login por senha; código de uso único e com validade.

**Independent Test**: pedir código para uma conta existente, ler o código enviado, entrar; reutilizar o código → 401.

### Tests for User Story 1

- [X] T022 [P] [US1] Validators.Tests em `backend/tests/Validators.Tests/Login/`: `RequestLoginCodeValidator` (e-mail vazio/inválido) e `LoginWithCodeValidator` (e-mail inválido; código vazio, com letras, com 5 ou 7 dígitos; aceita código com espaços nas pontas).
- [X] T023 [P] [US1] UseCases.Tests em `backend/tests/UseCases.Tests/Login/RequestCode/`: conta existente sem código → grava hash (nunca o código) com expiração de data-model.md `LoginCodeSettings.ExpirationMinutes` e enfileira 1 e-mail para o endereço normalizado contendo o código, assunto "Seu código de acesso ao Hozelo" e os avisos de FR-014.
- [X] T024 [P] [US1] UseCases.Tests em `backend/tests/UseCases.Tests/Login/DoLoginWithCode/`: código certo → token e nome da conta, `TryConsume` chamado e throttle zerado; código já consumido (`TryConsume` = false) → `InvalidLoginCodeException`; código expirado → `InvalidLoginCodeException`.
- [X] T025 [P] [US1] WebApi.Tests em `backend/tests/WebApi.Tests/Login/LoginCode/LoginCodeTest.cs`: pedir (204) → ler o código no `FakeEmailQueue` → `POST /login/code` (200, token aceito em `GET /users`) → repetir o código (401 com a mensagem do contrato).

### Implementation for User Story 1

- [X] T026 [P] [US1] `RequestLoginCodeValidator` e `LoginWithCodeValidator` (FluentValidation, mensagens do resx) em `backend/src/Backend/Hozelo.Application/UseCases/Login/RequestCode/` e `.../Login/DoLoginWithCode/`.
- [X] T027 [P] [US1] `LoginCodeEmail.Build(to, code, expirationMinutes)` em `backend/src/Backend/Hozelo.Application/UseCases/Login/RequestCode/LoginCodeEmail.cs`: monta o `EmailMessage` em pt-BR (HTML com o código em destaque + texto puro) — data-model.md § EmailMessage.
- [X] T028 [US1] `IRequestLoginCodeUseCase`/`RequestLoginCodeUseCase` em `backend/src/Backend/Hozelo.Application/UseCases/Login/RequestCode/`: valida, normaliza o e-mail, busca a conta ativa; se existir, gera código com `RandomNumberGenerator.GetInt32(0, 1_000_000)` formatado com 6 dígitos, grava o hash via `IPasswordEncripter` + `ILoginCodeRepository.Save` (data-model.md `LoginCode.CodeHash`, `LoginCode.ExpiresAtUtc`) e enfileira o e-mail; sem conta, não faz nada. Nunca lança erro além de validação.
- [X] T029 [US1] `IDoLoginWithCodeUseCase`/`DoLoginWithCodeUseCase` em `backend/src/Backend/Hozelo.Application/UseCases/Login/DoLoginWithCode/`: valida, normaliza, busca conta e código, confere com `IPasswordEncripter.IsValid` e `LoginCode.IsUsable`; sucesso só se `TryConsume` retornar `true`; responde `ResponseRegisteredUserJson` igual ao `DoLoginUseCase`. Registrar os dois use cases em `AddUseCases`.
- [X] T030 [US1] Endpoints `POST /login/code/request` (204) e `POST /login/code` (200/401/429) em `backend/src/Backend/Hozelo.Api/Controllers/LoginController.cs`, com `ProducesResponseType` como o login atual (contracts/api.md).
- [X] T031 [P] [US1] Schemas Zod `codeRequestSchema` (e-mail) e `codeLoginSchema` (código: remove espaços, exatamente 6 dígitos, "O código tem 6 números."; `keepSignedIn`) em `frontend/src/features/auth/schemas.ts` e hooks `useRequestLoginCode`/`useLoginWithCode` em `frontend/src/features/auth/hooks.ts`.
- [X] T032 [US1] `CodeLoginForm` em `frontend/src/features/auth/components/code-login-form.tsx`: etapa 1 (e-mail → "Enviar código"); etapa 2 (aviso "Se o e-mail estiver cadastrado, você vai receber um código em instantes. Confira também a caixa de spam.", e-mail informado, campo do código com `inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`, "Manter conectado", botão "Entrar"); erro da API via `ApiErrorAlert` e campo limpo após 401; sucesso chama `signIn` como o login por senha.
- [X] T033 [US1] Abas "Senha" | "Código por e-mail" em `frontend/src/features/auth/pages/login-page.tsx` (shadcn `Tabs`), mantendo o formulário de senha e o aviso de sessão expirada intactos.
- [X] T034 [P] [US1] Testes Vitest em `frontend/src/features/auth/components/code-login-form.test.tsx` e ajuste de `frontend/src/features/auth/pages/login-page.test.tsx`: fluxo completo entra no app; código errado mostra a mensagem da API e limpa o campo; validação de formato; aba Senha continua funcionando.

**Checkpoint**: login por código funcionando ponta a ponta (MVP).

---

## Phase 4: User Story 2 - Pedir um novo código (Priority: P2)

**Goal**: reenviar após 60 s com contagem regressiva; só o último código vale; trocar de e-mail.

**Independent Test**: pedir, esperar a contagem, reenviar e verificar que só o código novo entra.

### Tests for User Story 2

- [X] T035 [P] [US2] UseCases.Tests em `backend/tests/UseCases.Tests/Login/RequestCode/`: com código vigente criado há ≥ data-model.md `LoginCodeSettings.ResendIntervalSeconds` → grava novo hash (zera tentativas/consumo) e enfileira novo e-mail.
- [X] T036 [P] [US2] WebApi.Tests em `backend/tests/WebApi.Tests/Login/LoginCode/LoginCodeTest.cs`: pedir, avançar o `TimeProvider` 60 s, pedir de novo → o primeiro código dá 401 e o segundo dá 200.
- [X] T037 [P] [US2] Testes Vitest em `frontend/src/features/auth/use-countdown.test.ts` e `code-login-form.test.tsx` (com timers falsos): "Reenviar código" desabilitado com "Reenviar em 60s…", habilitado ao zerar, novo pedido mostra "Enviamos um novo código." e reinicia a contagem; "Usar outro e-mail" volta à etapa 1 com o e-mail preenchido.

### Implementation for User Story 2

- [X] T038 [P] [US2] Hook `useCountdown(seconds)` (`remaining`, `restart`) em `frontend/src/features/auth/use-countdown.ts`.
- [X] T039 [US2] Em `frontend/src/features/auth/components/code-login-form.tsx`: botão "Reenviar código" com contagem ("Reenviar em {n}s"), toast/aviso "Enviamos um novo código." e ação "Usar outro e-mail".

**Checkpoint**: US1 + US2 funcionando.

---

## Phase 5: User Story 3 - Proteções contra uso indevido (Priority: P3)

**Goal**: resposta neutra, limite de 60 s no servidor, 5 tentativas por código e bloqueio global.

**Independent Test**: e-mail sem conta → mesma resposta e nenhum e-mail; 5 erros invalidam o código; bloqueio global recusa com 429.

### Tests for User Story 3

- [X] T040 [P] [US3] UseCases.Tests em `backend/tests/UseCases.Tests/Login/RequestCode/`: e-mail sem conta → nada gravado nem enfileirado e sem exceção; pedido antes de data-model.md `LoginCodeSettings.ResendIntervalSeconds` → nada gravado nem enfileirado, código vigente preservado.
- [X] T041 [P] [US3] UseCases.Tests em `backend/tests/UseCases.Tests/Login/DoLoginWithCode/`: código errado → `RegisterFailure` no código e no throttle; data-model.md `LoginCode.FailedAttempts` = `LoginCodeSettings.MaxFailedAttempts` → código certo recusado; e-mail sem conta → `InvalidLoginCodeException`, falha no throttle e hash calculado mesmo assim (tempo igual); throttle bloqueado → `TooManyLoginAttemptsException` antes de consultar a conta.
- [X] T042 [P] [US3] WebApi.Tests em `backend/tests/WebApi.Tests/Login/LoginCode/LoginCodeTest.cs`: e-mail sem conta → 204 e fila vazia; segundo pedido em < 60 s → 204 e só 1 e-mail; 5 códigos errados → 429 no seguinte; após o bloqueio expirar o código antigo está esgotado (401); e-mail/código inválidos → 400.

### Implementation for User Story 3

- [X] T043 [US3] Em `RequestLoginCodeUseCase`: respeitar `LoginCode.CanResend` (data-model.md `LoginCode.CreatedAtUtc`) e não gravar/enfileirar dentro do intervalo.
- [X] T044 [US3] Em `DoLoginWithCodeUseCase`: checar `ILoginThrottleRepository` antes de tudo (429); em qualquer falha registrar `ILoginThrottleRepository.RegisterFailure` (com `LoginLockoutSettings`) e, havendo código, `ILoginCodeRepository.RegisterFailure` (data-model.md `LoginCode.FailedAttempts`); sem conta, calcular um hash descartável para igualar o tempo; sucesso zera o throttle (FR-013).

**Checkpoint**: todas as histórias funcionando.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T045 [P] Atualizar `README`/documentação de deploy (se houver seção de configuração) com `Settings:Email` e as variáveis do Render, sem valores reais.
- [X] T046 Rodar backend: `dotnet build` e `dotnet test` (Validators, UseCases; WebApi no CI se o Docker local estiver desligado).
- [X] T047 Rodar frontend: testes, lint, typecheck e build.
- [ ] T048 Validar manualmente o quickstart.md com a conta Gmail real (depois de o dono configurar os segredos). Tela no celular (viewport mobile) já conferida no navegador com o pedido simulado; falta o envio real.
- [X] T049 Marcar as tarefas concluídas e conferir que nenhum segredo entrou no diff (`git diff` sem senha/usuário do Gmail).

---

## Dependencies & Execution Order

- **Setup (T001–T002)** → **Foundational (T003–T021)** → histórias.
- **US1 (T022–T034)**: depende só da Foundational. É o MVP.
- **US2 (T035–T039)**: depende de US1 (estende o use case de pedido e o `CodeLoginForm`).
- **US3 (T040–T044)**: depende de US1 (estende os dois use cases); independe de US2 no backend.
- **Polish (T045–T049)**: ao final.

Dentro da Foundational: T003–T005 antes de T006–T013; T013 depois de T009–T012; T019 depois de T018.
Dentro de cada história: testes primeiro (devem falhar), depois a implementação.

## Parallel Opportunities

- Foundational: T003, T004, T005 juntos; depois T007, T009, T010, T011, T012, T014, T015, T016, T017, T018, T020, T021 em paralelo.
- US1: T022–T025 em paralelo; T026, T027 e T031 em paralelo; backend (T028–T030) e frontend (T032–T034) em paralelo entre si.
- US3 backend pode andar em paralelo com US2 frontend.

### Parallel Example: User Story 1

```text
Task: "T022 Validators.Tests de RequestLoginCode/LoginWithCode"
Task: "T023 UseCases.Tests do RequestLoginCodeUseCase"
Task: "T024 UseCases.Tests do DoLoginWithCodeUseCase"
Task: "T025 WebApi.Tests do fluxo pedir → entrar"
```

## Implementation Strategy

1. **MVP**: Setup + Foundational + US1 → já dá para entrar com código (com proteções básicas de validade e uso único).
2. **Incremento 2**: US2 (reenvio e troca de e-mail).
3. **Incremento 3**: US3 (limites contra abuso). Como protege a nova porta de entrada, **US3 precisa estar pronta antes do deploy em produção**, mesmo que US1 seja demonstrável antes.
4. Polish e validação com o Gmail real.
