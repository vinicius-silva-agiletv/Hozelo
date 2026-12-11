# Data Model: Login por código enviado por e-mail

## LoginCode (nova entidade / tabela `login_codes`)

Código temporário para entrar numa conta. **Uma linha por usuário**: pedir um código novo
sobrescreve a linha existente.

| Campo | Tipo (C# / PostgreSQL) | Regras |
|---|---|---|
| `Id` | `long` / `bigint` identity | PK. |
| `UserId` | `long` / `bigint` | FK → `users(id)` `ON DELETE CASCADE`; **único** (`ux_login_codes_user_id`). |
| `CodeHash` | `string` / `varchar(100)` | Obrigatório. Hash BCrypt do código de 6 dígitos; o código em texto nunca é gravado (FR-006). |
| `CreatedAtUtc` | `DateTime` / `timestamp` (UTC) | Obrigatório. Momento do pedido; base do intervalo de reenvio (FR-008). |
| `ExpiresAtUtc` | `DateTime` / `timestamp` (UTC) | Obrigatório. `CreatedAtUtc + ExpirationMinutes` (10). |
| `FailedAttempts` | `int` / `integer` | Obrigatório, padrão 0, `>= 0`. Tentativas erradas deste código (FR-011). |
| `ConsumedAtUtc` | `DateTime?` / `timestamp NULL` (UTC) | Preenchido no login bem-sucedido; depois disso o código não vale mais (FR-010). |

### Regras de domínio (métodos da entidade)

- `IsUsable(now, maxFailedAttempts)` → `ConsumedAtUtc is null && now < ExpiresAtUtc && FailedAttempts < maxFailedAttempts`.
- `CanResend(now, resendIntervalSeconds)` → `now >= CreatedAtUtc + resendInterval`.

### Estados

```text
(sem linha) --pedido--> VIGENTE
VIGENTE --pedido após 60 s--> VIGENTE (novo hash, tentativas = 0, consumido = null)
VIGENTE --pedido antes de 60 s--> VIGENTE (inalterado)
VIGENTE --código certo--> CONSUMIDO
VIGENTE --código errado--> VIGENTE (tentativas + 1) | ESGOTADO (ao chegar a 5)
VIGENTE --passa ExpiresAtUtc--> EXPIRADO
CONSUMIDO | ESGOTADO | EXPIRADO --pedido--> VIGENTE (novo código)
```

### Operações do repositório (`ILoginCodeRepository`)

- `GetByUser(userId)` → linha atual ou `null`.
- `Save(userId, codeHash, createdAtUtc, expiresAtUtc)` → upsert (`INSERT ... ON CONFLICT (user_id) DO UPDATE`
  zerando `failed_attempts` e `consumed_at_utc`). Grava imediatamente.
- `RegisterFailure(userId)` → `UPDATE ... SET failed_attempts = failed_attempts + 1` atômico.
- `TryConsume(userId, now)` → `UPDATE ... SET consumed_at_utc = now WHERE user_id = ... AND consumed_at_utc IS NULL`;
  retorna `true` só se afetou 1 linha.

## LoginCodeSettings (configuração `Settings:LoginCode`)

| Campo | Padrão |
|---|---|
| `ExpirationMinutes` | 10 |
| `MaxFailedAttempts` | 5 |
| `ResendIntervalSeconds` | 60 |

## EmailSettings (configuração `Settings:Email`)

| Campo | Padrão | Observação |
|---|---|---|
| `Host` | `smtp.gmail.com` | |
| `Port` | 587 | STARTTLS |
| `UserName` | vazio | **segredo** (user-secrets / variável de ambiente) |
| `Password` | vazio | **segredo**: senha de app do Gmail |
| `FromAddress` | vazio → usa `UserName` | |
| `FromName` | `Hozelo` | |

| `AppsScriptUrl` | vazio | URL do script do Gmail publicado como app da web (segredo de configuração) |
| `AppsScriptSecret` | vazio | **segredo** compartilhado com o script |

Escolha do envio: `AppsScriptUrl` + `AppsScriptSecret` preenchidos → script do Gmail por HTTPS
(produção; o Render gratuito bloqueia SMTP, ver research.md §9); senão `UserName` + `Password` →
SMTP direto; senão, envio não configurado.

## EmailMessage (value object do Domain)

`To`, `Subject`, `HtmlBody`, `TextBody`. Montado pela Application (`LoginCodeEmail`) com o texto em
pt-BR: assunto "Seu código de acesso ao Hozelo"; corpo com o código em destaque, "Ele vale por 10
minutos." e "Se você não pediu este código, pode ignorar este e-mail.".

## Entidades existentes afetadas

- **User**: inalterada; `LoginCode.UserId` referencia `users.id`.
- **LoginThrottle**: inalterada; passa a receber falhas e resets também do login por código.
