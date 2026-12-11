# Feature Specification: Login por código enviado por e-mail

**Feature Branch**: `013-email-code-login`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "Login por código enviado por e-mail, como segunda forma de entrar no app, ao lado do login por e-mail e senha (que continua igual). Na tela de login a pessoa escolhe 'Entrar com código por e-mail': digita o e-mail e pede o código; o sistema gera um código numérico de 6 dígitos, válido por 10 minutos e de uso único, e envia por e-mail (remetente: uma conta Gmail dedicada ao Hozelo, enviando via SMTP com senha de app guardada em segredo de configuração, nunca no código). A pessoa digita o código e, se estiver certo, entra no app exatamente como no login por senha (mesmo token/sessão). Só funciona para contas que já existem (não cria conta). A resposta ao pedir código é sempre a mesma, exista a conta ou não, para não revelar quais e-mails estão cadastrados. Proteções: guardar só o hash do código; no máximo 5 tentativas erradas por código (depois o código é invalidado); pedir um novo código invalida o anterior; limite de 1 pedido a cada 60 segundos por e-mail (botão 'Reenviar código' liberado após 60s com contagem regressiva); código expirado/errado mostra mensagem clara. E-mail em português, com o código em destaque e aviso de validade e de que, se não foi a pessoa, pode ignorar. Fora de escopo: código por WhatsApp/SMS, cadastro por código, recuperação/troca de senha, link mágico, lembrar dispositivo."

## Visão geral

Hoje a família entra no Hozelo com **e-mail e senha**. Esta feature adiciona uma **segunda forma de
entrar**: a pessoa informa o e-mail da conta, recebe nesse e-mail um **código de 6 dígitos** e o
digita no app. Com o código certo, ela entra exatamente como se tivesse usado a senha.

O login por senha continua igual. O código serve para quem não lembra a senha naquele momento ou
prefere não digitá-la (por exemplo, no celular), sem criar conta nem trocar a senha.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entrar com um código recebido por e-mail (Priority: P1)

Na tela de login, a pessoa escolhe "Entrar com código por e-mail", digita o e-mail da conta e pede
o código. Ela recebe um e-mail do Hozelo com o código, digita no app e entra.

**Why this priority**: é a essência da feature; sozinha já entrega a nova forma de entrar.

**Independent Test**: pedir um código para o e-mail de uma conta existente, ler o código recebido,
digitá-lo e verificar que o app abre já autenticado, com acesso às mesmas telas do login por senha.

**Acceptance Scenarios**:

1. **Given** uma conta cadastrada com o e-mail `familia@exemplo.com`, **When** a pessoa escolhe
   "Entrar com código por e-mail", informa esse e-mail e pede o código, **Then** o app mostra a
   etapa de digitar o código com o aviso "Se o e-mail estiver cadastrado, você vai receber um
   código em instantes. Confira também a caixa de spam." e um e-mail com o código chega à caixa
   desse endereço.
2. **Given** a pessoa recebeu o código há menos de 10 minutos, **When** digita o código correto,
   **Then** ela entra no app e passa a ter a mesma sessão (mesma duração e mesmo acesso) que teria
   com o login por senha.
3. **Given** a pessoa entrou com um código, **When** tenta usar o mesmo código de novo, **Then** o
   sistema recusa com a mensagem "Código inválido ou expirado. Peça um novo código.".
4. **Given** a pessoa está na tela de login, **When** não escolhe a opção de código, **Then** o
   login por e-mail e senha funciona exatamente como antes.

---

### User Story 2 - Pedir um novo código (Priority: P2)

Se o e-mail não chegou, o código expirou ou foi digitado errado demais, a pessoa pede um novo
código pela mesma tela, depois de um pequeno intervalo.

**Why this priority**: sem reenvio, qualquer atraso ou erro obriga a recomeçar; é o complemento
natural da US1, mas a US1 já funciona sem ele.

**Independent Test**: pedir um código, esperar a contagem regressiva acabar, pedir outro e
verificar que só o código mais novo permite entrar.

**Acceptance Scenarios**:

1. **Given** a pessoa acabou de pedir um código, **When** olha a etapa de digitar o código,
   **Then** o botão "Reenviar código" aparece desabilitado com uma contagem regressiva de 60
   segundos ("Reenviar em 59s", "Reenviar em 58s"...).
2. **Given** a contagem chegou a zero, **When** a pessoa clica em "Reenviar código", **Then** um
   novo código é enviado, a contagem recomeça e aparece o aviso "Enviamos um novo código.".
3. **Given** a pessoa pediu um segundo código, **When** digita o primeiro código, **Then** o
   sistema recusa com "Código inválido ou expirado. Peça um novo código.", e o segundo código
   permite entrar.
4. **Given** a pessoa está na etapa de digitar o código, **When** escolhe "Usar outro e-mail",
   **Then** volta para a etapa de informar o e-mail, com o campo preenchido para edição.

---

### User Story 3 - Proteções contra uso indevido (Priority: P3)

O sistema impede que alguém descubra quais e-mails têm conta, adivinhe códigos por tentativa e erro
ou use códigos antigos.

**Why this priority**: é o que torna seguro oferecer uma segunda porta de entrada; as regras
básicas de validade e uso único já estão na US1, aqui ficam os limites contra abuso.

**Independent Test**: pedir código para um e-mail sem conta e comparar a resposta com a de um
e-mail com conta; errar o código 5 vezes e verificar que ele deixa de valer; deixar um código
passar de 10 minutos e verificar a recusa.

**Acceptance Scenarios**:

1. **Given** não existe conta com o e-mail `ninguem@exemplo.com`, **When** alguém pede um código
   para ele, **Then** o app mostra exatamente a mesma etapa e o mesmo aviso da US1-1, e nenhum
   e-mail é enviado.
2. **Given** um código válido, **When** a pessoa digita um código errado, **Then** o sistema recusa
   com "Código inválido ou expirado. Peça um novo código." e o campo é limpo para nova tentativa.
3. **Given** um código já recebeu 5 tentativas erradas, **When** a pessoa digita o código correto,
   **Then** o sistema recusa com "Código inválido ou expirado. Peça um novo código.".
4. **Given** um código pedido há mais de 10 minutos, **When** a pessoa o digita, **Then** o
   sistema recusa com "Código inválido ou expirado. Peça um novo código.".
5. **Given** a pessoa pediu um código há menos de 60 segundos, **When** um novo pedido para o
   mesmo e-mail chega ao sistema (por exemplo, por outra aba), **Then** nenhum novo código nem
   e-mail é gerado, o código anterior continua valendo e a resposta é a mesma de um pedido normal.
6. **Given** o login está bloqueado por excesso de tentativas erradas (regra já existente),
   **When** alguém digita um código, mesmo correto, **Then** o sistema recusa com "Muitas
   tentativas de login. Tente novamente em alguns minutos.".

---

### Edge Cases

- **E-mail com maiúsculas ou espaços**: o e-mail é normalizado (sem espaços nas pontas, em
  minúsculas) antes de procurar a conta, como no login por senha.
- **E-mail em formato inválido**: o app não envia o pedido e mostra, no campo, "Informe um e-mail
  válido.".
- **Código com formato inválido** (menos de 6 dígitos, letras): o app não envia a tentativa e
  mostra "O código tem 6 números.". Espaços colados junto com o código são ignorados.
- **Falha ao enviar o e-mail** (servidor de e-mail fora do ar ou credencial errada): a resposta ao
  pedido continua a mesma, para não revelar se a conta existe; a falha fica registrada para
  diagnóstico e a pessoa pode pedir de novo após a contagem regressiva.
- **Envio de e-mail não configurado** no ambiente: a aplicação continua funcionando; o login por
  senha não é afetado e o pedido de código segue a regra de falha de envio acima.
- **Página recarregada na etapa do código**: o app volta à etapa de informar o e-mail. Se a pessoa
  pedir de novo em menos de 60 segundos, nenhum código novo é gerado e o código já recebido
  continua valendo; depois disso, um novo pedido gera um novo código.
- **Dois códigos em sequência rápida**: só o último código gerado vale.
- **Tentativas erradas de código e o bloqueio existente**: cada código errado conta para o bloqueio
  global de login já existente (5 erros seguidos bloqueiam todo login por 15 minutos); um login
  bem-sucedido, por senha ou por código, zera a contagem.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A tela de login MUST oferecer, além do login por e-mail e senha, a opção "Entrar com
  código por e-mail"; o login por senha MUST continuar funcionando sem mudanças.
- **FR-002**: Ao pedir um código, a pessoa MUST informar apenas o e-mail; o sistema MUST normalizar
  o e-mail (sem espaços nas pontas, minúsculas) antes de procurar a conta.
- **FR-003**: Se existir conta com o e-mail, o sistema MUST gerar um código numérico aleatório de 6
  dígitos (de 000000 a 999999), válido por 10 minutos, e enviá-lo por e-mail para esse endereço.
- **FR-004**: Se não existir conta com o e-mail, o sistema MUST NOT enviar e-mail nem criar conta, e
  MUST responder exatamente como no caso em que a conta existe.
- **FR-005**: A resposta a um pedido de código MUST ser a mesma em todos os casos (conta existe ou
  não, pedido dentro do intervalo de 60 segundos, falha no envio), sem revelar se o e-mail está
  cadastrado.
- **FR-006**: O sistema MUST guardar o código apenas de forma irreversível (hash), nunca o código
  em texto legível.
- **FR-007**: Gerar um novo código para uma conta MUST invalidar qualquer código anterior dessa
  conta.
- **FR-008**: Para o mesmo e-mail, o sistema MUST gerar no máximo 1 código a cada 60 segundos;
  pedidos dentro desse intervalo MUST NOT gerar código nem e-mail e MUST NOT invalidar o código
  vigente.
- **FR-009**: Ao receber e-mail e código corretos, dentro da validade, o sistema MUST autenticar a
  pessoa com a mesma sessão do login por senha (mesmo tipo de credencial, mesma duração e mesmos
  dados da conta na resposta).
- **FR-010**: Um código MUST valer uma única vez; após um login bem-sucedido ele MUST deixar de
  valer.
- **FR-011**: Cada código MUST aceitar no máximo 5 tentativas erradas; ao atingir 5, ele MUST
  deixar de valer, mesmo que o código correto seja digitado depois.
- **FR-012**: Código errado, expirado, já usado, invalidado por novo pedido ou por excesso de
  tentativas, ou e-mail sem conta MUST ser recusado com a mesma mensagem: "Código inválido ou
  expirado. Peça um novo código.".
- **FR-013**: Cada tentativa de código errada MUST contar para o bloqueio global de login já
  existente (5 erros seguidos bloqueiam todo login por 15 minutos); durante o bloqueio, a entrada
  por código MUST ser recusada com "Muitas tentativas de login. Tente novamente em alguns
  minutos.", e um login por código bem-sucedido MUST zerar a contagem.
- **FR-014**: O e-mail enviado MUST estar em português e conter: o código em destaque, a validade
  de 10 minutos e o aviso de que, se a pessoa não pediu o código, pode ignorar a mensagem. O
  assunto MUST identificar o Hozelo (ex.: "Seu código de acesso ao Hozelo").
- **FR-015**: As credenciais da conta de e-mail remetente MUST ficar em configuração secreta do
  ambiente, nunca no código nem no repositório.
- **FR-016**: Falhas no envio do e-mail MUST ser registradas para diagnóstico, sem expor o código
  nem a senha do remetente no registro.
- **FR-017**: Na etapa de digitar o código, o app MUST mostrar o e-mail informado, um campo de 6
  números (adequado para teclado numérico e preenchimento automático no celular), o botão
  "Entrar", o botão "Reenviar código" (desabilitado com contagem regressiva de 60 segundos após
  cada pedido) e a opção "Usar outro e-mail".
- **FR-018**: O app MUST validar o formato do e-mail e do código antes de enviar, mostrando
  "Informe um e-mail válido." e "O código tem 6 números." respectivamente; erros vindos do sistema
  MUST ser exibidos como vieram.
- **FR-019**: A opção de código MUST seguir os padrões de acessibilidade do app (campos com
  rótulo, navegação por teclado, mensagens de erro associadas aos campos) e funcionar no celular.

### Key Entities *(include if feature involves data)*

- **Código de acesso**: código temporário para entrar em uma conta. Atributos: conta a que
  pertence, hash do código, momento de criação, momento de expiração (criação + 10 minutos),
  quantidade de tentativas erradas e se já foi usado ou invalidado. Uma conta tem no máximo um
  código vigente por vez.
- **Conta (existente)**: a conta da família, identificada pelo e-mail; não muda nesta feature.
- **Controle de tentativas de login (existente)**: passa a contar também as tentativas erradas de
  código.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pessoa consegue entrar no app pelo código em menos de 1 minuto, contando do pedido
  até a tela inicial, quando o e-mail chega normalmente.
- **SC-002**: Em 100% dos casos, o pedido de código para um e-mail sem conta produz a mesma
  resposta e o mesmo aviso que para um e-mail com conta.
- **SC-003**: 100% dos códigos são recusados após 10 minutos, após o primeiro uso, após 5
  tentativas erradas ou após um novo código ser gerado.
- **SC-004**: Nenhum código legível fica guardado: uma consulta aos dados armazenados não permite
  recuperar nenhum código enviado.
- **SC-005**: O login por senha continua com o mesmo comportamento de antes: todos os seus testes
  existentes continuam passando.
- **SC-006**: Nenhum segredo do envio de e-mail aparece no repositório.

## Assumptions

- Cada e-mail é uma conta (desde a permissão de múltiplas contas); o código entra na conta do
  e-mail informado, e não há convites nem membros envolvidos.
- O remetente é uma conta Gmail dedicada ao Hozelo, com verificação em duas etapas e senha de app
  já criada pelo dono do projeto; a cota gratuita de envio (centenas de e-mails por dia) é muito
  maior que o uso esperado.
- Pode acontecer de o primeiro e-mail cair no spam; o aviso na tela orienta conferir a caixa de
  spam. Domínio próprio e melhorias de entrega ficam fora de escopo.
- O limite de 60 segundos e a contagem de tentativas valem por conta/e-mail e são controlados pelo
  sistema, não apenas pela tela.
- Em ambientes de desenvolvimento e testes automatizados, o envio real de e-mail é substituído por
  um envio simulado, para não depender da conta Gmail.
- Fora de escopo: código por WhatsApp ou SMS, cadastro por código, recuperação ou troca de senha,
  link mágico (entrar clicando em link do e-mail), lembrar dispositivo, escolher o login por
  código como padrão.
