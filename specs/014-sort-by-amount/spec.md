# Feature Specification: Ordenar as listas por valor

**Feature Branch**: `014-sort-by-amount`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Gostaria de conseguir filtrar tudo do maior para o menor e vice-versa". Cada lista de lançamentos ganha um controle "Ordenar" com três opções: Data (padrão, a ordem atual), Maior valor (maior → menor) e Menor valor (menor → maior). Listas: Despesas aba Mês (parcelas + contas fixas), Despesas aba Todas (despesas e a seção Contas fixas), Receitas do mês, Resumo do mês (Entradas e Saídas) e o extrato da pessoa (cobranças e pagamentos). A escolha fica no endereço (parâmetro `ordem`, ausente = data), é acessível (rótulo, teclado) e responsiva, textos em pt-BR. Ordenar não muda totais nem filtros; só a ordem de exibição, a partir dos valores que a API já devolve.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver as maiores despesas do mês primeiro (Priority: P1)

Na aba "Mês" de Despesas, a pessoa escolhe "Maior valor" em "Ordenar" e a lista do mês (parcelas e contas fixas juntas) passa a mostrar a despesa mais cara no topo. Escolhendo "Menor valor", a mais barata fica no topo; "Data" volta à ordem de sempre (por data e nome).

**Why this priority**: é o pedido direto ("do maior para o menor") na lista mais usada do app, a que mostra para onde vai o dinheiro do mês.

**Independent Test**: abrir Despesas › Mês com lançamentos de valores diferentes, trocar "Ordenar" entre as três opções e conferir a ordem das linhas e que o total do mês não muda.

**Acceptance Scenarios**:

1. **Given** um mês com parcela de R$ 50, conta fixa de R$ 300 e parcela de R$ 120, **When** a pessoa escolhe "Maior valor", **Then** a lista fica R$ 300, R$ 120, R$ 50 e o "Total do mês" continua o mesmo.
2. **Given** a mesma lista, **When** a pessoa escolhe "Menor valor", **Then** a lista fica R$ 50, R$ 120, R$ 300.
3. **Given** a lista em "Maior valor", **When** a pessoa troca o mês, a categoria ou o tipo, **Then** a nova lista também vem do maior para o menor.
4. **Given** a lista em "Maior valor", **When** a pessoa copia o endereço e o abre de novo (ou recarrega a página), **Then** a lista continua do maior para o menor.

---

### User Story 2 - Ordenar Receitas e o Resumo do mês (Priority: P2)

Em Receitas e no Resumo do mês (Entradas e Saídas), a pessoa também escolhe "Ordenar" por Data, Maior valor ou Menor valor.

**Why this priority**: completa o "tudo" do pedido nas outras listas do mês; menos usado que Despesas.

**Independent Test**: abrir Receitas e o Resumo com lançamentos de valores diferentes, trocar a ordem e conferir as linhas.

**Acceptance Scenarios**:

1. **Given** receitas de R$ 5.000, R$ 200 e R$ 1.300 no mês, **When** a pessoa escolhe "Maior valor" em Receitas, **Then** elas aparecem R$ 5.000, R$ 1.300, R$ 200.
2. **Given** o Resumo em "Menor valor", **When** a pessoa alterna entre Entradas e Saídas, **Then** as duas listas aparecem do menor para o maior.
3. **Given** uma receita recebida em parte (R$ 800 de R$ 1.000), **When** a ordem é por valor, **Then** ela é posicionada pelo valor exibido em destaque na linha (R$ 800).

---

### User Story 3 - Ordenar a visão "Todas" e o extrato da pessoa (Priority: P3)

Na aba "Todas" de Despesas, a ordem escolhida vale para a lista de despesas (pelo valor total de cada uma) e para a seção "Contas fixas" (pelo valor por mês). No extrato de uma pessoa, vale para "Cobranças do mês" e "Pagamentos do mês".

**Why this priority**: listas consultadas com menos frequência, mas onde achar o maior compromisso ou a maior cobrança também ajuda.

**Independent Test**: abrir Despesas › Todas e o extrato de uma pessoa, trocar a ordem e conferir cada lista.

**Acceptance Scenarios**:

1. **Given** despesas de total R$ 1.200, R$ 90 e R$ 450, **When** a pessoa escolhe "Maior valor" em Todas, **Then** elas aparecem R$ 1.200, R$ 450, R$ 90, e as contas fixas da seção abaixo também ficam da maior para a menor por valor mensal.
2. **Given** o extrato de uma pessoa com cobranças de R$ 30 e R$ 250, **When** a pessoa escolhe "Maior valor", **Then** a de R$ 250 vem primeiro; os saldos e totais do extrato não mudam.

---

### Edge Cases

- Dois lançamentos com o mesmo valor: ficam pela ordem de data e, na mesma data, pelo nome (ordem estável e previsível).
- Lista vazia ou com um só item: o controle continua disponível e nada quebra.
- Endereço com valor de ordem desconhecido (ex.: `ordem=xyz`): vale a ordem por data, sem erro.
- Conta fixa pulada no mês: aparece riscada como hoje e é posicionada pelo valor mostrado na linha.
- Parcela paga com valor diferente do previsto: posicionada pelo valor mostrado na linha.
- Na tela estreita (celular), o controle cabe junto dos demais filtros, quebrando linha se precisar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: As listas Despesas › Mês, Despesas › Todas (despesas e contas fixas), Receitas do mês, Resumo do mês (Entradas e Saídas) e o extrato da pessoa (cobranças e pagamentos) MUST oferecer um controle "Ordenar" com as opções "Data", "Maior valor" e "Menor valor".
- **FR-002**: "Data" MUST ser a opção padrão e manter exatamente a ordem que cada lista tem hoje.
- **FR-003**: "Maior valor" MUST ordenar do maior para o menor valor e "Menor valor" do menor para o maior, usando o valor que a própria linha mostra em destaque.
- **FR-004**: Itens com o mesmo valor MUST manter entre si a ordem por data (e nome), a mesma da opção "Data".
- **FR-005**: A ordem escolhida MUST ficar no endereço da página (ausente quando "Data"), sobreviver a recarregar/compartilhar o link e não criar entradas novas no histórico do navegador.
- **FR-006**: A ordem MUST se manter ao trocar mês, categoria, tipo ou aba dentro da mesma página.
- **FR-007**: Ordenar MUST NOT alterar totais, saldos, filtros nem quais itens aparecem; só a sequência de exibição.
- **FR-008**: Um valor de ordem inválido no endereço MUST ser tratado como "Data".
- **FR-009**: O controle MUST ter rótulo visível "Ordenar", funcionar só com teclado e ser anunciado por leitores de tela; textos em pt-BR.
- **FR-010**: O controle MUST caber em telas de celular sem rolagem horizontal, junto dos outros filtros.

### Key Entities

- **Ordem da lista**: escolha de exibição com três valores (Data, Maior valor, Menor valor); não é guardada no servidor, vive no endereço da página.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em qualquer uma das listas cobertas, a pessoa chega ao lançamento de maior valor do mês com no máximo 2 interações (abrir o controle e escolher "Maior valor").
- **SC-002**: Em 100% das listas cobertas, os totais exibidos são idênticos antes e depois de trocar a ordem.
- **SC-003**: Um link copiado com a ordem escolhida abre a mesma lista na mesma ordem em 100% das vezes.
- **SC-004**: O controle é operável só pelo teclado e tem nome acessível em todas as telas cobertas.

## Assumptions

- A ordenação é só de exibição e usa os valores que o app já recebe; não há mudança nas regras financeiras nem nos totais.
- Uma única escolha de ordem por página vale para todas as listas da página (ex.: Mês e Todas em Despesas; Entradas e Saídas no Resumo; cobranças e pagamentos no extrato).
- Fora do escopo: lista de Pessoas (nomes e saldos, não lançamentos), "Resumo geral" da pessoa, gastos por tipo do Resumo (já agregados) e categorias em Configurações.
- O parâmetro no endereço usa palavras em pt-BR (`ordem=maior` / `ordem=menor`), como os outros filtros do app.
