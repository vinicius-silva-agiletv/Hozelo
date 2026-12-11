# Quickstart: Login por código enviado por e-mail

## Pré-requisitos

- Conta Gmail do Hozelo com verificação em duas etapas e **senha de app** criada.
- Docker ligado para o Postgres local e para os testes `WebApi.Tests` (Testcontainers).

## Configurar os segredos (uma vez, feito pelo dono do projeto)

Local, na pasta da API (os valores **não** vão para o repositório):

```powershell
dotnet user-secrets set "Settings:Email:UserName" "<conta-do-hozelo>@gmail.com" --project backend/src/Backend/Hozelo.Api
```

```powershell
dotnet user-secrets set "Settings:Email:Password" "<senha de app sem espaços>" --project backend/src/Backend/Hozelo.Api
```

No Render (Environment do serviço da API): `Settings__Email__UserName` e `Settings__Email__Password`.

Sem esses valores a API sobe normalmente; em Development o código aparece no log em vez de ser
enviado (research §7).

## Testes automatizados

```powershell
dotnet test backend/tests/Validators.Tests
```

```powershell
dotnet test backend/tests/UseCases.Tests
```

```powershell
dotnet test backend/tests/WebApi.Tests
```

Frontend (em `frontend/`): `npm test`, `npm run lint`, `npm run build`.

## Validação manual (cenários da spec)

1. **US1**: na tela de login, aba "Código por e-mail" → informar o e-mail da conta → "Enviar código".
   O e-mail chega com o código; digitá-lo entra no app. Repetir o mesmo código → "Código inválido ou
   expirado. Peça um novo código.".
2. **US2**: após pedir, "Reenviar código" fica desabilitado com contagem de 60 s; ao reenviar, o
   código anterior deixa de valer.
3. **US3**: pedir para um e-mail sem conta → mesma tela e aviso, nenhum e-mail. Errar o código 5
   vezes → o código certo é recusado (e o bloqueio global de 15 min entra em ação).
4. **Regressão**: aba "Senha" entra como antes.
