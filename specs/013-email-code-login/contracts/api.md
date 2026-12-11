# API Contract: Login por código enviado por e-mail

**Feature**: `013-email-code-login` | Base: `/` | JSON em `camelCase` | Rotas em minúsculas

Mesmo formato de erro das demais rotas: `{ "errors": ["mensagem em português"] }`.
Os dois endpoints são **públicos** (sem token), como `POST /login`. O `POST /login` atual não muda.

---

## POST `/login/code/request`: pedir um código

**Request** (`RequestLoginCodeJson`)

```json
{ "email": "familia@exemplo.com" }
```

**Responses**

| Status | Corpo | Quando |
|---|---|---|
| 204 No Content | — | **sempre** que o e-mail tem formato válido: conta existe ou não, pedido dentro do intervalo de 60 s, falha posterior no envio (FR-004, FR-005, FR-008) |
| 400 Bad Request | `["O e-mail informado é inválido."]` (ou `["O e-mail não pode estar vazio."]`) | e-mail vazio ou em formato inválido |

Efeitos (invisíveis na resposta): se a conta existe e o último código tem 60 s ou mais (ou não
existe), grava um novo código (hash) e coloca o e-mail na fila de envio.

---

## POST `/login/code`: entrar com o código

**Request** (`RequestLoginWithCodeJson`)

```json
{ "email": "familia@exemplo.com", "code": "482913" }
```

**Responses**

| Status | Corpo | Quando |
|---|---|---|
| 200 OK | `ResponseRegisteredUserJson` (mesmo do `POST /login`) | código certo, vigente, não usado, com menos de 5 erros |
| 400 Bad Request | `["O e-mail informado é inválido."]` / `["O código tem 6 números."]` | formato inválido (não conta como tentativa) |
| 401 Unauthorized | `["Código inválido ou expirado. Peça um novo código."]` | e-mail sem conta, sem código, código errado, expirado, já usado ou esgotado (mensagem idêntica — FR-012) |
| 429 Too Many Requests | `["Muitas tentativas de login. Tente novamente em alguns minutos."]` | bloqueio global ativo (FR-013) |

```json
// ResponseRegisteredUserJson
{ "name": "Família Silva", "tokens": { "accessToken": "eyJhbGciOi..." } }
```

Ordem de avaliação: validação (400) → bloqueio global (429) → conta + código (401 ou 200).
Cada 401 soma uma falha no bloqueio global e, se existir código vigente para a conta, uma tentativa
errada nele. Um 200 consome o código e zera o bloqueio global.

---

## Frontend (`features/auth/api.ts`)

```ts
requestLoginCode: (request: RequestLoginCode) => api.post<void>('/login/code/request', request)
loginWithCode: (request: RequestLoginWithCode) => api.post<ResponseRegisteredUser>('/login/code', request)
```
