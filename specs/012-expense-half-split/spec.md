# Feature Specification: Atalho "Metade (50%)" no rateio de despesa

**Feature Branch**: `012-expense-half-split`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Ao dividir uma despesa com uma pessoa, ter uma terceira opção que já seleciona metade do valor (50%) automaticamente, sem precisar escolher Percentual e digitar 50. Só para despesas; rótulo 'Metade (50%)'; ao editar uma despesa com 50% exato a opção aparece pré-selecionada."

## Visão geral

No cadastro/edição de uma **despesa**, a família pode ligar **"Dividir com uma pessoa"** e definir a
**parte da pessoa** de duas formas: **Integral** (a pessoa fica com 100%) ou **Percentual** (digitar
um valor de 1 a 100). Dividir meio a meio — o caso mais comum — exige hoje escolher "Percentual" e
digitar "50".

Esta feature adiciona uma terceira opção, **"Metade (50%)"**, que define 50% automaticamente, sem
digitação. É um atalho de conveniência: por baixo, a parte da pessoa continua sendo 50%, exatamente
como se tivesse sido digitada em "Percentual".

## Clarifications

### Session 2026-12-08

- Q: A opção "Metade (50%)" vale para despesas e contas fixas? → A: Apenas despesas; contas fixas
  seguem só com Integral/Percentual.
- Q: Ao editar uma despesa cuja parte da pessoa já é exatamente 50%, como exibir? → A: A opção
  "Metade (50%)" aparece pré-selecionada.
- Q: Rótulo e ordem das opções? → A: "Metade (50%)", na ordem Integral | Metade (50%) | Percentual.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dividir uma despesa meio a meio em um clique (Priority: P1)

Ao cadastrar uma despesa dividida com uma pessoa, a família escolhe "Metade (50%)" e a parte da pessoa
fica em 50% sem digitar nada.

**Why this priority**: é a essência da feature e o caso de divisão mais comum; entrega valor sozinha.

**Independent Test**: cadastrar uma despesa com pessoa e opção "Metade (50%)" e conferir que a parte da
pessoa salva é 50%.

**Acceptance Scenarios**:

1. **Given** "Dividir com uma pessoa" ligado e uma pessoa escolhida, **When** a família seleciona
   "Metade (50%)", **Then** a parte da pessoa passa a ser 50% sem exibir/necessitar o campo de
   percentual.
2. **Given** a opção "Metade (50%)" selecionada, **When** a família salva a despesa, **Then** a parte
   da pessoa é gravada como 50%.
3. **Given** a opção "Metade (50%)" selecionada, **When** a família vê a prévia da parte da pessoa,
   **Then** o valor mostrado corresponde a 50% do valor do período.

---

### User Story 2 - Editar uma despesa 50/50 mostra "Metade" pré-selecionada (Priority: P2)

Ao abrir para edição uma despesa cuja parte da pessoa é exatamente 50%, a opção "Metade (50%)" já vem
marcada.

**Why this priority**: evita que uma despesa criada como 50% volte como "Percentual 50" na edição,
mantendo a experiência coerente. Depende da US1.

**Independent Test**: criar uma despesa com parte da pessoa 50%, reabrir para edição e conferir que
"Metade (50%)" está marcada.

**Acceptance Scenarios**:

1. **Given** uma despesa com pessoa e parte 50%, **When** a família abre a edição, **Then** a opção
   "Metade (50%)" está pré-selecionada.
2. **Given** uma despesa com pessoa e parte diferente de 50% e de 100% (ex.: 30%), **When** a família
   abre a edição, **Then** a opção "Percentual" está selecionada com o valor correspondente.
3. **Given** uma despesa com pessoa e parte 100%, **When** a família abre a edição, **Then** a opção
   "Integral" está selecionada.

---

### Edge Cases

- **Contas fixas**: a opção "Metade (50%)" não aparece no formulário de conta fixa; permanecem apenas
  Integral e Percentual.
- **Trocar de opção**: ao sair de "Metade (50%)" para "Percentual", a família pode digitar outro valor
  normalmente; ao voltar para "Metade (50%)", volta a 50%.
- **Sem pessoa / divisão desligada**: as opções de parte da pessoa (incluindo "Metade") não se aplicam.
- **Conta fixa com parte 50%**: como "Metade" não existe lá, continua exibida como "Percentual" 50.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: No cadastro de uma **despesa** com divisão por pessoa, o sistema MUST oferecer três
  opções de parte da pessoa: **Integral**, **Metade (50%)** e **Percentual**, nessa ordem.
- **FR-002**: Ao selecionar **"Metade (50%)"**, o sistema MUST definir a parte da pessoa como **50%**
  automaticamente, sem exigir digitação de percentual.
- **FR-003**: Com "Metade (50%)" selecionada, o sistema MUST NOT exibir nem exigir o campo de
  percentual, e MUST gravar a parte da pessoa como 50%.
- **FR-004**: A opção "Metade (50%)" MUST aparecer **apenas** no formulário de despesa; o formulário de
  conta fixa permanece com Integral e Percentual.
- **FR-005**: Ao **editar** uma despesa cuja parte da pessoa é exatamente **50%**, o sistema MUST
  pré-selecionar "Metade (50%)".
- **FR-006**: Ao editar uma despesa com parte da pessoa de 100%, o sistema MUST pré-selecionar
  "Integral"; com valor entre 1% e 99% diferente de 50%, MUST pré-selecionar "Percentual" com o valor.
- **FR-007**: A prévia da "parte da pessoa" MUST refletir 50% do valor do período quando "Metade (50%)"
  estiver selecionada.

### Key Entities *(include if feature involves data)*

- **Rateio da despesa com pessoa**: a parte da pessoa, já existente, expressa de 1% a 100%. Esta
  feature não muda o dado armazenado; apenas adiciona uma forma de informá-lo (50% em um clique) e de
  reconhecê-lo na edição.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A família consegue dividir uma despesa meio a meio escolhendo uma única opção, sem digitar
  nenhum número de percentual.
- **SC-002**: Uma despesa criada com "Metade (50%)" é gravada com a parte da pessoa igual a 50%.
- **SC-003**: Reabrir para edição uma despesa 50/50 mostra "Metade (50%)" pré-selecionada em 100% dos
  casos.
- **SC-004**: Despesas e contas fixas existentes continuam funcionando sem alteração de comportamento
  (Integral e Percentual inalterados; contas fixas sem a nova opção).

## Assumptions

- A mudança é apenas de interface/experiência; a parte da pessoa continua sendo um percentual de 1 a
  100 já aceito pelo sistema (50% para "Metade"). Não há mudança de dados, de contrato de API nem de
  regras do servidor.
- O rateio "Dividir com uma pessoa" é compartilhado entre despesa e conta fixa; a nova opção é
  habilitada só na despesa por um controle do próprio formulário.
- "Metade" significa exatamente 50% (não há divisão por número de pessoas, pois o rateio é com uma
  única pessoa).
