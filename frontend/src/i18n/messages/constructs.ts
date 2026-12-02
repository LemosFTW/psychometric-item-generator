/** Texts of the construct screens: form, page, list and definition tab (RF02, Tarefa 4). */
const pt = {
  newConstruct: "Novo construto",
  editConstruct: "Editar construto",
  deleteConstruct: "Excluir construto",
  generateItems: "Gerar itens",
  loading: "Carregando construto…",
  loadingList: "Carregando construtos…",
  listTitle: "Construtos",
  listLabel: "Construtos da escala",
  emptyList:
    "Nenhum construto ainda. Cadastre cada construto que a escala mede, com sua definição.",
  withoutDefinition: "Sem definição: preencha a definição para poder gerar itens.",
  noDefinitionLead:
    "Este construto ainda não tem definição. Edite o construto e preencha a definição para poder gerar itens.",
  sections: "Seções do construto",
  tabBatches: "Lotes",
  tabDefinition: "Definição",
  deleteTitle: "Excluir este construto?",
  deleteText: (name: string) =>
    `Todos os lotes e itens de “${name}” também serão excluídos. Se quiser guardar os itens, exporte-os antes.`,
  form: {
    saveNew: "Salvar construto",
    saveChanges: "Salvar alterações",
    name: "Nome",
    acronym: "Sigla",
    acronymHint: "Letras e números. Forma os códigos dos itens, como AE01.",
    definition: "Definição",
    definitionHint: "Sem definição o construto é salvo, mas ainda não pode receber lotes.",
    examples: "Exemplos de referência",
    examplesHint:
      "Opcional. Um por linha: itens de escalas publicadas ou frases-modelo que mostram o tom e o tamanho esperados.",
    referent: "A quem os itens se referem",
    referentHint: "Opcional.",
    notInformed: "Não informado",
    other: "Outro",
    otherReferent: "Outro referente",
  },
  definitionTab: {
    loading: "Carregando definição…",
    definition: "Definição",
    notFilled: "Ainda não preenchida.",
    examples: "Exemplos de referência",
    none: "Nenhum.",
    referent: "A quem os itens se referem",
    notInformed: "Não informado.",
  },
};

const en: typeof pt = {
  newConstruct: "New construct",
  editConstruct: "Edit construct",
  deleteConstruct: "Delete construct",
  generateItems: "Generate items",
  loading: "Loading construct…",
  loadingList: "Loading constructs…",
  listTitle: "Constructs",
  listLabel: "Constructs of the scale",
  emptyList: "No constructs yet. Add each construct the scale measures, with its definition.",
  withoutDefinition: "No definition: fill in the definition to generate items.",
  noDefinitionLead:
    "This construct has no definition yet. Edit the construct and fill in the definition to generate items.",
  sections: "Construct sections",
  tabBatches: "Batches",
  tabDefinition: "Definition",
  deleteTitle: "Delete this construct?",
  deleteText: (name: string) =>
    `Every batch and item of “${name}” will be deleted too. To keep the items, export them first.`,
  form: {
    saveNew: "Save construct",
    saveChanges: "Save changes",
    name: "Name",
    acronym: "Acronym",
    acronymHint: "Letters and numbers. It forms the item codes, such as AE01.",
    definition: "Definition",
    definitionHint: "Without a definition the construct is saved, but it cannot get batches yet.",
    examples: "Reference examples",
    examplesHint:
      "Optional. One per line: items from published scales or model sentences that show the expected tone and length.",
    referent: "Who the items refer to",
    referentHint: "Optional.",
    notInformed: "Not informed",
    other: "Other",
    otherReferent: "Other referent",
  },
  definitionTab: {
    loading: "Loading definition…",
    definition: "Definition",
    notFilled: "Not filled in yet.",
    examples: "Reference examples",
    none: "None.",
    referent: "Who the items refer to",
    notInformed: "Not informed.",
  },
};

export const constructs = { pt, en };
