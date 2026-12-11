# Hozelo

Controle financeiro da família: despesas, receitas, contas fixas e cobranças de terceiros.

- `backend/`: API .NET 10 (DDD em camadas, PostgreSQL, FluentMigrator)
- `frontend/`: React + Vite + Tailwind + shadcn/ui
- `specs/`: especificação de cada feature (Spec Kit)

> Para a arquitetura, a hospedagem em produção e o pipeline de CI/CD, veja
> [ARCHITECTURE.md](ARCHITECTURE.md).

## Rodando com Docker

Pré-requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/) aberto.

```bash
cp .env.example .env        # preencha POSTGRES_PASSWORD e JWT_SIGNING_KEY
docker compose up -d --build
```

| O quê | Onde |
|---|---|
| App | http://localhost:8080 |
| Health check | http://localhost:8080/api/health |

Três containers sobem, nesta ordem:

```
navegador ──► web (nginx :8080) ──/api/*──► api (.NET :8080) ──► db (PostgreSQL)
```

- **db**: PostgreSQL 17. Os dados ficam no volume `hozelo_db-data` e sobrevivem a `docker compose down`.
  A porta não é exposta na sua máquina.
- **api**: aplica as migrations ao iniciar, por isso espera o banco ficar saudável.
- **web**: serve o build do React e repassa `/api/*` para a API (mesma origem, sem CORS).

Comandos úteis:

```bash
docker compose logs -f api   # acompanhar os logs da API
docker compose down          # parar (mantém os dados)
docker compose down -v       # parar e APAGAR o banco
```

### Erro de certificado no build ("PartialChain")

Se um antivírus ou proxy inspeciona HTTPS na sua máquina (ex.: Avast Web Shield), o build não consegue
baixar pacotes do NuGet/npm. Exporte o certificado raiz dele em PEM para `.certs/extra-ca.pem` e copie
`docker-compose.override.example.yml` para `docker-compose.override.yml`. Os dois ficam fora do git, e o
certificado só é usado durante o build.

## Desenvolvimento sem Docker

- API: `ConnectionStrings:Connection` e `Settings:Jwt:SigningKey` via user-secrets; rode o perfil `http`
  ou `https` de `backend/src/Backend/Hozelo.Api`.
- Login por código: localmente, `Settings:Email:UserName` e `Settings:Email:Password` (senha de app do
  Gmail) via user-secrets. No Render, que bloqueia SMTP no plano gratuito, o envio é pelo script do
  Gmail: `Settings__Email__AppsScriptUrl` e `Settings__Email__AppsScriptSecret` (ver
  [backend/scripts/gmail-relay](backend/scripts/gmail-relay/README.md)). Sem nenhum deles a API sobe
  normalmente e, em Development, o código aparece no log em vez de ser enviado.
- Frontend: `cd frontend && npm install && npm run dev` (o Vite repassa `/api` para `http://localhost:5193`).
- Testes: `dotnet test backend/Hozelo.slnx` (precisa do Docker, por causa do Testcontainers) e
  `npm test` em `frontend/`.
