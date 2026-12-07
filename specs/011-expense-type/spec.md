# Feature Specification: Tipo de despesa (natureza do gasto)

**Feature Branch**: `011-expense-type`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Adicionar uma segunda classificação às despesas: o 'tipo de despesa' (natureza do gasto: carro, lazer, mercado, saúde...), independente da categoria atual (que a família usa como fonte/onde pagou: cartão Itaú, etc.). Reaproveitar a infraestrutura de categorias (novo tipo). Campo opcional. Aplica-se a despesas e contas fixas, não a receitas. Uma despesa tem no máximo um tipo. O resumo mensal e a lista de despesas devem permitir ver/filtrar/agrupar por tipo."

## Visão geral

Hoje cada despesa (e conta fixa) é classificada por **uma** categoria, que a família usa como
**fonte/forma de pagamento** (ex.: "cartão Itaú", "Nubank", "dinheiro"). Isso responde "onde/como
paguei", mas não "para quê gastei".

Esta feature adiciona uma **segunda classificação, independente e opcional**: o **tipo de despesa**,
que descreve a **natureza** do gasto (ex.: "carro", "lazer", "mercado", "saúde"). Os dois eixos são
complementares: a mesma despesa pode ser "cartão Itaú" (fonte) **e** "carro" (natureza), permitindo à
família responder tanto "quanto gastei no cartão Itaú" quanto "quanto gastei com carro".

Os tipos de despesa são **gerenciados pela mesma tela de categorias** que a família já usa, como uma
nova modalidade de categoria, com o mesmo comportamento (criar, editar, listar, remover; nome único
por família ignorando maiúsculas/minúsculas; sugestões).

## Clarifications

### Session 2026-12-06

- Q: Como rotular os dois eixos na interface, já que a "categoria" atual é usada como fonte? → A:
  Manter o nome "Categoria" no eixo atual (fonte/forma de pagamento) e chamar o novo eixo de "Tipo de
  despesa"; não renomear o que já existe.
- Q: Como mostrar o total gasto por tipo no resumo mensal? → A: Nova seção "Gastos por tipo" no resumo
  (cada tipo com seu total, mais um grupo "sem tipo") e filtro por tipo na lista de despesas.
- Q: O sistema deve oferecer sugestões de tipos ao criar? → A: Sim, com lista padrão (Carro, Casa,
  Mercado, Saúde, Lazer, Educação, Transporte, Vestuário, Assinaturas); a família escolhe quais criar.
- Q: O total "por tipo" inclui contas fixas ou só despesas avulsas/parceladas? → A: Inclui as duas —
  parcelas de despesas E contas fixas do mês que tenham o tipo entram no total por tipo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Classificar uma despesa por natureza (Priority: P1)

A família cadastra ou edita uma despesa (avulsa ou parcelada) e, opcionalmente, escolhe um **tipo de
despesa** (ex.: "carro") além da categoria/fonte. Despesas podem ficar sem tipo.

**Why this priority**: é o coração da feature — sem poder marcar a natureza de uma despesa, nenhum
dos relatórios por natureza existe. Entrega valor sozinha (a família já começa a organizar os gastos
por natureza).

**Independent Test**: criar uma despesa escolhendo um tipo e conferir que ele é salvo e exibido nos
detalhes; criar outra sem tipo e confirmar que é aceita.

**Acceptance Scenarios**:

1. **Given** a família tem o tipo "carro" cadastrado, **When** cria uma despesa escolhendo o tipo
   "carro", **Then** a despesa é salva com esse tipo e ele aparece nos detalhes da despesa.
2. **Given** uma despesa sem tipo, **When** a família a edita e seleciona um tipo, **Then** a despesa
   passa a ter esse tipo.
3. **Given** o cadastro de uma despesa, **When** a família não seleciona nenhum tipo, **Then** a
   despesa é criada normalmente, sem tipo.
4. **Given** uma despesa com tipo, **When** a família limpa o tipo e salva, **Then** a despesa fica
   sem tipo.

---

### User Story 2 - Gerenciar os tipos de despesa (Priority: P1)

A família cria, edita, lista e remove tipos de despesa na mesma tela onde já gerencia as categorias,
com as mesmas regras (nome único por família, sem distinção de maiúsculas/minúsculas).

**Why this priority**: sem poder criar os tipos, a Story 1 não tem o que selecionar. É pré-requisito
e reaproveita um fluxo que a família já conhece.

**Independent Test**: criar um tipo "lazer", renomeá-lo, tentar criar outro com o mesmo nome (deve
ser recusado) e removê-lo.

**Acceptance Scenarios**:

1. **Given** a tela de categorias, **When** a família cria um tipo de despesa "lazer", **Then** ele
   passa a aparecer na lista de tipos e fica disponível para seleção nas despesas.
2. **Given** o tipo "lazer" já existe, **When** a família tenta criar outro "Lazer", **Then** o
   sistema recusa com mensagem de nome já existente.
3. **Given** um tipo de despesa em uso por despesas, **When** a família o remove, **Then** a remoção
   é permitida e as despesas que o usavam ficam **sem tipo** (não são apagadas nem bloqueiam a
   remoção).

---

### User Story 3 - Ver e filtrar gastos por natureza (Priority: P2)

Na lista de despesas e no resumo mensal, a família consegue **filtrar por tipo** e ver o **total
gasto por tipo**, inclusive um grupo "sem tipo" para o que ainda não foi classificado.

**Why this priority**: é o retorno de valor da classificação (responder "quanto gastei com carro").
Depende das Stories 1 e 2, por isso P2.

**Independent Test**: com despesas de tipos diferentes num mês, filtrar por um tipo e conferir que só
as daquele tipo aparecem; conferir o total por tipo.

**Acceptance Scenarios**:

1. **Given** despesas de tipos diferentes num mês, **When** a família filtra pelo tipo "carro",
   **Then** só as despesas de "carro" são exibidas.
2. **Given** um mês com despesas classificadas e não classificadas, **When** a família vê o resumo
   por tipo, **Then** cada tipo mostra seu total e há um grupo "sem tipo" para as demais.
3. **Given** o filtro por tipo ativo, **When** a família limpa o filtro, **Then** todas as despesas
   do período voltam a aparecer.

---

### User Story 4 - Classificar contas fixas por natureza (Priority: P3)

Ao cadastrar ou editar uma conta fixa (despesa recorrente, ex.: internet, luz), a família também pode
escolher um tipo de despesa, opcional, com o mesmo comportamento das despesas avulsas.

**Why this priority**: amplia a classificação para os gastos recorrentes, mas as despesas avulsas já
entregam o valor principal; por isso vem depois.

**Independent Test**: cadastrar uma conta fixa com um tipo e conferir que ele é salvo e aparece onde
a conta fixa é exibida.

**Acceptance Scenarios**:

1. **Given** o cadastro de uma conta fixa, **When** a família escolhe o tipo "casa", **Then** a conta
   fixa é salva com esse tipo.
2. **Given** uma conta fixa sem tipo, **When** é editada e recebe um tipo, **Then** passa a ter esse
   tipo; contas fixas existentes continuam válidas sem tipo.

---

### Edge Cases

- **Tipo removido enquanto em uso**: a remoção é permitida; as despesas/contas fixas que o usavam
  ficam sem tipo (o histórico de valores não muda).
- **Selecionar como tipo uma categoria de fonte (ou vice-versa)**: não é possível — o seletor de tipo
  só oferece tipos de despesa, e o seletor de fonte só oferece categorias de fonte. Os dois eixos não
  se misturam.
- **Despesas e contas fixas já existentes**: permanecem válidas e simplesmente "sem tipo" até serem
  editadas.
- **Família sem nenhum tipo cadastrado**: o seletor de tipo aparece vazio/opcional e a despesa é
  criada sem tipo.
- **Receitas**: não possuem tipo de despesa (o conceito não se aplica).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que a família crie, edite, liste e remova **tipos de despesa**,
  com as mesmas regras das categorias existentes (nome obrigatório, sem espaços nas pontas, único por
  família ignorando maiúsculas/minúsculas).
- **FR-002**: O sistema MUST manter os tipos de despesa **isolados por família** (cada família só vê e
  usa os seus).
- **FR-003**: O sistema MUST permitir associar, de forma **opcional**, **no máximo um** tipo de
  despesa a cada despesa (avulsa ou parcelada), tanto no cadastro quanto na edição.
- **FR-004**: O sistema MUST permitir associar, de forma **opcional**, **no máximo um** tipo de
  despesa a cada conta fixa (despesa recorrente), no cadastro e na edição.
- **FR-005**: O sistema MUST NOT exigir tipo de despesa: despesas e contas fixas sem tipo são válidas,
  e as já existentes continuam válidas sem alteração.
- **FR-006**: O sistema MUST manter o tipo de despesa **independente** da categoria/fonte: as duas
  classificações coexistem numa mesma despesa sem uma substituir a outra.
- **FR-007**: O sistema MUST impedir misturar os eixos: um tipo de despesa MUST NOT poder ser usado
  onde se espera uma categoria de fonte, e vice-versa.
- **FR-008**: Ao remover um tipo de despesa em uso, o sistema MUST permitir a remoção e deixar as
  despesas/contas fixas associadas **sem tipo**, sem apagá-las nem alterar seus valores.
- **FR-009**: O sistema MUST permitir **filtrar** a lista de despesas por tipo de despesa, incluindo a
  opção de ver as despesas **sem tipo**.
- **FR-010**: O sistema MUST apresentar, no resumo mensal, uma seção **"Gastos por tipo"** com o
  **total gasto por tipo de despesa** no período, incluindo um agrupamento para as despesas **sem
  tipo**. O total de cada tipo MUST somar tanto as **parcelas de despesas** quanto as **contas fixas**
  do mês que tenham aquele tipo.
- **FR-011**: O sistema MUST exibir o tipo de despesa (quando houver) nos detalhes da despesa e da
  conta fixa.
- **FR-012**: O sistema MUST oferecer **sugestões** de tipos de despesa ao criar, de forma análoga às
  sugestões de categorias já existentes, com uma **lista padrão** (Carro, Casa, Mercado, Saúde, Lazer,
  Educação, Transporte, Vestuário, Assinaturas) da qual a família escolhe quais criar.
- **FR-013**: O sistema MUST manter o rótulo **"Categoria"** no eixo atual (fonte/forma de pagamento)
  e usar o rótulo **"Tipo de despesa"** para o novo eixo, sem renomear as categorias existentes.

### Key Entities *(include if feature involves data)*

- **Tipo de despesa**: uma modalidade de categoria que representa a **natureza** de um gasto (ex.:
  "carro", "lazer"). Pertence a uma família; tem um nome único por família. Reaproveita o conceito de
  categoria já existente, distinguindo-se das categorias de **fonte/forma de pagamento**.
- **Despesa**: ganha uma **referência opcional** a um tipo de despesa (além da categoria/fonte que já
  possui).
- **Conta fixa (despesa recorrente)**: ganha uma **referência opcional** a um tipo de despesa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A família consegue classificar uma despesa por natureza (escolher um tipo) em uma única
  tela, sem passos adicionais além de selecionar o tipo.
- **SC-002**: A partir do resumo mensal, a família consegue descobrir quanto gastou em cada natureza
  (ex.: total de "carro" no mês) sem somar manualmente.
- **SC-003**: 100% das despesas e contas fixas já existentes continuam funcionando após a mudança, sem
  necessidade de reclassificação.
- **SC-004**: Remover um tipo de despesa em uso nunca resulta em perda de despesas ou bloqueio: as
  despesas afetadas apenas passam a aparecer como "sem tipo".
- **SC-005**: A família consegue filtrar a lista de despesas do mês por um tipo e ver somente as
  despesas daquela natureza.

## Assumptions

- O "tipo de despesa" é uma nova modalidade dentro do conceito de categoria já existente (reaproveita
  CRUD, unicidade por família e sugestões), conforme decisão do usuário — não é uma entidade separada
  com tela própria.
- O tipo de despesa aplica-se a saídas de dinheiro (despesas e contas fixas); **receitas** ficam fora
  de escopo.
- Cada despesa/conta fixa tem no máximo um tipo (não há múltiplos tipos nem tags).
- As categorias que a família já usa continuam representando a **fonte/forma de pagamento**; esta
  feature não renomeia nem migra essas categorias.
- O filtro e o agrupamento por tipo reutilizam as telas existentes de lista de despesas e de resumo
  mensal, sem criar novas telas além do seletor de tipo e da gestão de tipos na tela de categorias.
