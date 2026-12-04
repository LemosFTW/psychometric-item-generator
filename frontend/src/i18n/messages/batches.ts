/** Texts of the batch screens: history, generation, batch page and comparison (Tarefa 5, 7). */
const pt = {
  loadingList: "Carregando lotes…",
  loading: "Carregando lote…",
  emptyList: "Nenhum lote ainda. Use Gerar itens para pedir o primeiro lote deste construto.",
  listTitle: "Lotes",
  listLabel: "Lotes do construto",
  compareHint: "Marque dois lotes concluídos para comparar.",
  compare: "Comparar",
  compareBatch: (id: number) => `Comparar lote ${id}`,
  batch: (id: number) => `Lote ${id}`,
  summary: (date: string, model: string, count: number) =>
    `${date}, modelo ${model}, ${count} itens pedidos`,
  completedCount: (count: number) => `, ${count} itens`,
  pendingReview: (count: number) =>
    count === 1 ? "1 item pendente de revisão" : `${count} itens pendentes de revisão`,
  allReviewed: "Todos os itens revisados",
  reviewPending: "Revisar pendentes",
  reviewPendingLabel: (id: number) => `Revisar pendentes do lote ${id}`,
  backToBatches: "Voltar para os lotes",
  shortfall: (count: number, requested: number) =>
    `O modelo devolveu ${count} dos ${requested} itens pedidos. Gere outro lote para completar.`,
  parameters: {
    date: "Data",
    connectorAndModel: "Conector e modelo",
    deletedConnector: "Conector excluído",
    model: (model: string) => `modelo ${model}`,
    temperature: (value: number) => `, temperatura ${value}`,
    request: "Pedido",
    requestValue: (count: number, percent: string) => `${count} itens, ${percent} invertidos`,
    instructions: "Instruções adicionais",
  },
  generate: {
    title: "Gerar itens",
    lead: "Para modelos locais ou definições longas, prefira lotes de dez a vinte itens: as respostas falham menos e a revisão fica mais fácil.",
    loadingConnectors: "Carregando conectores…",
    noConnectors:
      "Nenhum conector cadastrado. Cadastre um conector em Conectores antes de gerar itens.",
    count: "Quantidade de itens",
    countHint: "De 1 a 100.",
    reversed: "Itens invertidos (%)",
    reversedHint: "Por exemplo, 20 para cerca de um quinto.",
    connector: "Conector",
    defaultSuffix: ", padrão",
    instructions: "Instruções adicionais",
    instructionsHint:
      "Opcional. Por exemplo: público-alvo, tamanho máximo do item, termos a evitar.",
    submit: "Gerar",
    warningTitle: "Enviar os dados a um provedor externo?",
    warningConfirm: "Enviar e gerar",
    warningSends: (provider: string) =>
      `Para gerar os itens, o programa envia a ${provider} a definição do construto, os exemplos de referência e as instruções deste pedido.`,
    thisProvider: "este provedor",
    warningNoParticipants: "Não inclua dados de participantes da pesquisa em nenhum desses campos.",
  },
  page: {
    reviewItems: "Revisar itens deste lote",
    backToBatch: (id: number) => `Voltar para o lote ${id}`,
    running:
      "O modelo está gerando os itens. Você pode continuar usando o programa; esta página se atualiza sozinha.",
    prompt: "Prompt enviado",
    rawResponse: "Resposta bruta do modelo",
    items: "Itens do lote",
  },
  comparison: {
    title: "Comparar lotes",
    choose: (code: string) => ({
      before: "Escolha na outra coluna o item que ",
      after: " repete.",
      code,
    }),
    pairs: (count: number) =>
      count === 0
        ? "Nenhum item marcado como duplicado entre os dois lotes."
        : count === 1
          ? "1 item marcado como duplicado entre os dois lotes."
          : `${count} itens marcados como duplicados entre os dois lotes.`,
    isOriginalOf: (code: string) => `É o original de ${code}`,
    repeatedIn: (codes: string) => `Repetido em ${codes}`,
  },
};

const en: typeof pt = {
  loadingList: "Loading batches…",
  loading: "Loading batch…",
  emptyList: "No batches yet. Use Generate items to request this construct's first batch.",
  listTitle: "Batches",
  listLabel: "Batches of the construct",
  compareHint: "Select two completed batches to compare.",
  compare: "Compare",
  compareBatch: (id: number) => `Compare batch ${id}`,
  batch: (id: number) => `Batch ${id}`,
  summary: (date: string, model: string, count: number) =>
    `${date}, model ${model}, ${count} items requested`,
  completedCount: (count: number) => `, ${count} items`,
  pendingReview: (count: number) =>
    count === 1 ? "1 item awaiting review" : `${count} items awaiting review`,
  allReviewed: "All items reviewed",
  reviewPending: "Review pending",
  reviewPendingLabel: (id: number) => `Review pending items of batch ${id}`,
  backToBatches: "Back to the batches",
  shortfall: (count: number, requested: number) =>
    `The model returned ${count} of the ${requested} items requested. Generate another batch to complete them.`,
  parameters: {
    date: "Date",
    connectorAndModel: "Connector and model",
    deletedConnector: "Deleted connector",
    model: (model: string) => `model ${model}`,
    temperature: (value: number) => `, temperature ${value}`,
    request: "Request",
    requestValue: (count: number, percent: string) => `${count} items, ${percent} reversed`,
    instructions: "Additional instructions",
  },
  generate: {
    title: "Generate items",
    lead: "For local models or long definitions, prefer batches of ten to twenty items: answers fail less and the review is easier.",
    loadingConnectors: "Loading connectors…",
    noConnectors: "No connectors yet. Add a connector under Connectors before generating items.",
    count: "Number of items",
    countHint: "From 1 to 100.",
    reversed: "Reversed items (%)",
    reversedHint: "For example, 20 for about one fifth.",
    connector: "Connector",
    defaultSuffix: ", default",
    instructions: "Additional instructions",
    instructionsHint:
      "Optional. For example: target audience, maximum item length, terms to avoid.",
    submit: "Generate",
    warningTitle: "Send the data to an external provider?",
    warningConfirm: "Send and generate",
    warningSends: (provider: string) =>
      `To generate the items, the program sends ${provider} the construct's definition, the reference examples and this request's instructions.`,
    thisProvider: "this provider",
    warningNoParticipants: "Do not include research participants' data in any of these fields.",
  },
  page: {
    reviewItems: "Review this batch's items",
    backToBatch: (id: number) => `Back to batch ${id}`,
    running:
      "The model is generating the items. You can keep using the program; this page updates on its own.",
    prompt: "Prompt sent",
    rawResponse: "Model's raw answer",
    items: "Items of the batch",
  },
  comparison: {
    title: "Compare batches",
    choose: (code: string) => ({
      before: "Choose, in the other column, the item that ",
      after: " repeats.",
      code,
    }),
    pairs: (count: number) =>
      count === 0
        ? "No items marked as duplicates between the two batches."
        : count === 1
          ? "1 item marked as a duplicate between the two batches."
          : `${count} items marked as duplicates between the two batches.`,
    isOriginalOf: (code: string) => `Original of ${code}`,
    repeatedIn: (codes: string) => `Repeated in ${codes}`,
  },
};

export const batches = { pt, en };
