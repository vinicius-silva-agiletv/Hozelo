# Envio de e-mail pelo Gmail (Apps Script)

O Render gratuito bloqueia as portas de SMTP (25, 465 e 587), então a API publicada não consegue
falar com `smtp.gmail.com`. Em vez disso, ela chama por HTTPS um script publicado na conta Gmail do
Hozelo ([`Code.gs`](Code.gs)), e é o próprio Gmail que envia. Limite: ~100 e-mails por dia.

## Configurar (uma vez)

1. Logado **na conta Gmail do Hozelo**, abra <https://script.google.com> → **Novo projeto**.
2. Apague o conteúdo do editor, cole o conteúdo de [`Code.gs`](Code.gs) e salve (ícone de disquete).
   Dê um nome ao projeto, por exemplo `Hozelo e-mail`.
3. Gere um segredo longo e aleatório. No PowerShell:
   `$b = New-Object byte[] 36; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`
4. Em **Configurações do projeto** (engrenagem) → **Propriedades do script** → **Adicionar
   propriedade**: nome `HOZELO_SECRET`, valor = o segredo. Salve.
5. Volte ao editor, escolha a função `autorizar` no menu ao lado de **Executar** e clique em
   **Executar**. Autorize o acesso. Como o script é seu, o Google mostra "O Google não verificou este
   app": clique em **Avançado** → **Acessar Hozelo e-mail (não seguro)** → **Permitir**.
6. **Implantar** → **Nova implantação** → tipo **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   Clique em **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
7. Na API (Render → Environment), crie:
   - `Settings__Email__AppsScriptUrl` = a URL do passo 6
   - `Settings__Email__AppsScriptSecret` = o segredo do passo 3

   Localmente, o equivalente é `dotnet user-secrets set "Settings:Email:AppsScriptUrl" "..."` e
   `"Settings:Email:AppsScriptSecret"`.

Quando `AppsScriptUrl` e `AppsScriptSecret` estão preenchidos, a API usa o script; senão, usa SMTP
(`UserName`/`Password`), que funciona na máquina local mas não no Render gratuito.

"Qualquer pessoa" só permite chamar o endereço: sem o segredo o script não envia nada.

## Alterar o script depois

Editar o código não muda o que está publicado. Depois de salvar, vá em **Implantar** → **Gerenciar
implantações** → lápis → **Versão: Nova versão** → **Implantar**. A URL continua a mesma.
