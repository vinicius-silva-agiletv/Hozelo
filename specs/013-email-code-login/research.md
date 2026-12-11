# Research: Login por código enviado por e-mail

## 1. Biblioteca de envio de e-mail (SMTP do Gmail)

- **Decision**: usar o pacote NuGet **MailKit** na Infrastructure, conectando em `smtp.gmail.com:587`
  com STARTTLS e autenticando com o usuário e a senha de app da conta Gmail do Hozelo.
- **Rationale**: a própria documentação da Microsoft desaconselha `System.Net.Mail.SmtpClient` para
  código novo e indica MailKit. MailKit é assíncrono, aceita cancelamento, trata STARTTLS e monta
  mensagens com corpo HTML e texto (MimeKit). É a dependência nova desta feature (constituição:
  justificar dependências NuGet).
- **Alternatives considered**: `SmtpClient` nativo (obsoleto na prática, sem dependência nova, mas
  com suporte ruim a protocolos modernos); provedores por API HTTP (Resend, Brevo) — exigem domínio
  próprio ou cadastro extra, descartados pelo usuário em favor do Gmail.

## 2. Envio fora da requisição (fila em memória)

- **Decision**: o use case de pedir código não envia o e-mail diretamente; ele coloca a mensagem
  numa fila em memória (`IEmailQueue`, implementada com `System.Threading.Channels`) e um
  `BackgroundService` (`EmailDispatcher`) a consome e envia pelo `IEmailSender`. Falhas são
  registradas no log (sem código nem senha) e não voltam para a requisição.
- **Rationale**: enviar pelo Gmail leva de 1 a 3 segundos. Se o envio fosse feito na requisição, a
  resposta para um e-mail com conta demoraria visivelmente mais do que para um e-mail sem conta,
  revelando quais e-mails estão cadastrados (FR-005). Com a fila, as duas respostas levam o mesmo
  tempo e a falha de envio fica naturalmente invisível ao cliente (edge case da spec).
- **Alternatives considered**: envio síncrono com atraso artificial para e-mails sem conta (frágil e
  lento); tabela de "e-mails pendentes" no banco com job (durável, mas desproporcional para a
  escala; perder um e-mail em um restart só exige pedir de novo).

## 3. Guardar o código só como hash

- **Decision**: reaproveitar o `IPasswordEncripter` existente (BCrypt) para gerar e conferir o hash
  do código.
- **Rationale**: atende FR-006 sem segredo novo nem dependência nova; o custo do BCrypt (~100 ms)
  é aceitável num login e também serve para igualar o tempo de resposta quando o e-mail não existe
  (mesma técnica do `DoLoginUseCase`).
- **Alternatives considered**: SHA-256 puro (rápido demais: os 10⁶ códigos possíveis seriam
  testados em milissegundos se o banco vazasse); HMAC com chave dedicada (mais forte, porém exige
  mais um segredo a configurar — não justificado para a escala).

## 4. Um código vigente por conta

- **Decision**: tabela `login_codes` com **uma linha por usuário** (`user_id` único). Pedir um
  código novo sobrescreve a linha (upsert), o que invalida o anterior automaticamente (FR-007).
  O intervalo de 60 s é checado pelo `created_at_utc` da linha vigente (FR-008).
- **Rationale**: modelo mínimo; não acumula histórico de códigos e torna FR-007 impossível de
  violar.
- **Alternatives considered**: várias linhas com flag "invalidado" (mais estado para manter, sem
  ganho).

## 5. Uso único e tentativas sob concorrência

- **Decision**: o consumo do código e o incremento de tentativas erradas usam `UPDATE` atômicos no
  banco (`... SET consumed_at_utc = now WHERE user_id = @id AND consumed_at_utc IS NULL` e
  `failed_attempts = failed_attempts + 1`), no mesmo estilo do `LoginThrottleRepository`.
  O login só é concedido se o `UPDATE` de consumo afetar 1 linha.
- **Rationale**: duas requisições simultâneas com o mesmo código não podem entrar as duas
  (FR-010), e tentativas paralelas não podem passar de 5 (FR-011).

## 6. Bloqueio global de login

- **Decision**: o novo use case reutiliza o `ILoginThrottleRepository` e o `LoginLockoutSettings`:
  checa o bloqueio antes de tudo, registra falha a cada código errado (inclusive e-mail sem conta)
  e zera a contagem num login por código bem-sucedido (FR-013).
- **Rationale**: limita a adivinhação a 5 chutes a cada 15 minutos no sistema todo, o que torna
  inviável adivinhar um código de 6 dígitos, mesmo pedindo um novo a cada minuto.

## 7. Configuração e segredos

- **Decision**: duas seções novas:
  - `Settings:Email` → `Host` (padrão `smtp.gmail.com`), `Port` (587), `UserName`, `Password`,
    `FromAddress`, `FromName` (`Hozelo`). `UserName`/`Password` vêm de user-secrets (local) e de
    variáveis de ambiente no Render (`Settings__Email__UserName`, `Settings__Email__Password`).
  - `Settings:LoginCode` → `ExpirationMinutes` (10), `MaxFailedAttempts` (5),
    `ResendIntervalSeconds` (60).
- Quando `UserName`/`Password` estão vazios, o `IEmailSender` registrado é o
  `UnconfiguredEmailSender`, que apenas registra um aviso de "envio de e-mail não configurado"
  (sem o código). A aplicação sobe normalmente (edge case da spec). Em Development, para testar sem
  Gmail, o aviso inclui o destinatário e o código — **somente** quando `ASPNETCORE_ENVIRONMENT` é
  `Development`.

## 8. Frontend

- **Decision**: a página de login ganha abas (`Tabs` do shadcn, já no projeto): **Senha** (formulário
  atual, intacto) e **Código por e-mail** (novo componente `CodeLoginForm` com duas etapas: e-mail →
  código). O campo do código é um `Input` comum com `inputMode="numeric"`,
  `autoComplete="one-time-code"` e `maxLength={6}`. A contagem regressiva usa um hook
  `useCountdown` local da feature auth. "Manter conectado" também aparece no fluxo do código.
- **Rationale**: nenhuma dependência npm nova (um componente de OTP dedicado não se justifica);
  `one-time-code` permite o preenchimento automático no celular.
- **Alternatives considered**: link "Entrar com código" levando a outra rota (mais navegação e
  estado de URL sem ganho); componente `input-otp` (dependência nova).

## 9. Envio em produção: script do Gmail (adendo pós-deploy)

- **Problema**: em produção o envio deu `TimeoutException` ao conectar em `smtp.gmail.com:587`. Desde
  setembro de 2025 o Render bloqueia, no plano gratuito, a saída para as portas de SMTP (25, 465, 587).
- **Decision**: manter o SMTP para uso local e, em produção, enviar por um **Google Apps Script**
  publicado como app da web na conta Gmail do Hozelo (`backend/scripts/gmail-relay`). A API chama o
  script por HTTPS (porta 443) com um segredo compartilhado; o script envia com `MailApp`.
- **Rationale**: grátis, sem cadastro em outro serviço, e o e-mail continua saindo da conta Gmail do
  Hozelo (boa entrega). Limite de ~100 e-mails por dia em contas pessoais, muito acima do uso.
- **Alternatives considered**: Brevo (API HTTP, mais um cadastro e pior entrega sem domínio próprio);
  API do Gmail com OAuth (configuração bem mais trabalhosa); plano pago do Render (~US$ 7/mês).
