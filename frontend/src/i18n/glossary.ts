/**
 * The concepts the interface relies on, defined once: the Guia page lists them all and
 * each <Term> shows one next to where it is used.
 */
export interface GlossaryEntry {
  term: string;
  definition: string;
  example?: string;
}

export const GLOSSARY = {
  escala: {
    term: "Escala",
    definition:
      "Instrumento formado por um conjunto de itens que, respondidos juntos, medem uma ou mais características psicológicas que não podem ser observadas diretamente. Aqui, a escala reúne os construtos e os itens gerados para eles.",
    example: "Escala de autoeficácia docente no ensino híbrido.",
  },
  construto: {
    term: "Construto",
    definition:
      "A característica psicológica que a escala quer medir e que não se observa diretamente, só por meio das respostas aos itens. Uma escala pode medir um ou vários construtos, também chamados de dimensões ou fatores.",
    example: "Ansiedade, motivação, autoeficácia para planejar aulas.",
  },
  definicao: {
    term: "Definição do construto",
    definition:
      "A descrição teórica do que o construto é, e do que não é, apoiada na literatura. É a principal informação enviada ao modelo: quanto mais precisa, mais os itens ficam dentro do construto. Sem definição, o construto não recebe lotes.",
  },
  sigla: {
    term: "Sigla",
    definition:
      "Abreviação do construto, usada para numerar os itens. Depois que o construto tem lotes, a sigla não muda mais, para os códigos continuarem válidos.",
    example: "Sigla PL gera os códigos PL01, PL02, PL03…",
  },
  exemplos: {
    term: "Exemplos de referência",
    definition:
      "Itens de escalas publicadas, ou frases-modelo, que mostram ao modelo o tom, o tamanho e o estilo esperados. Servem de inspiração: o modelo não deve copiá-los.",
  },
  referente: {
    term: "Referente",
    definition:
      "A quem os itens se referem: ao próprio respondente (indivíduo), ao grupo de que ele faz parte ou à organização.",
    example: "Indivíduo: “Consigo planejar…”. Grupo: “Nossa equipe consegue planejar…”.",
  },
  item: {
    term: "Item",
    definition:
      "Cada afirmação a que o respondente reage, por exemplo concordando ou discordando. Os itens gerados aqui são rascunhos: ainda passam pela sua revisão, pelo painel de especialistas e pelas análises psicométricas.",
    example: "“Consigo planejar uma aula híbrida.”",
  },
  invertido: {
    term: "Item invertido",
    definition:
      "Item escrito no sentido oposto ao do construto: concordar com ele indica menos do construto, e sua pontuação é invertida na análise. Alguns itens invertidos ajudam a perceber quem responde no automático, concordando com tudo.",
    example: "Construto autoeficácia: “Tenho dificuldade para planejar aulas híbridas.”",
  },
  formato: {
    term: "Formato de resposta",
    definition:
      "Como o respondente vai responder aos itens. O programa escreve os itens como afirmações neutras, que servem para qualquer formato; você escolhe o formato ao montar o questionário.",
    example:
      "Likert de concordância (de “Discordo totalmente” a “Concordo totalmente”), frequência (de “Nunca” a “Sempre”).",
  },
  lote: {
    term: "Lote",
    definition:
      "Cada pedido de geração feito ao modelo para um construto. O lote guarda o modelo, os parâmetros, o prompt enviado e a resposta, para você comparar lotes e saber de onde veio cada item.",
  },
  conector: {
    term: "Conector",
    definition:
      "A ligação do programa com um modelo de linguagem: de um provedor comercial (Google Gemini, OpenAI, Anthropic) ou rodando no seu computador (Ollama, LM Studio). Guarda o endereço, o modelo e a chave de API.",
  },
  revisao: {
    term: "Revisão",
    definition:
      "Sua decisão sobre cada item: pendente (ainda não avaliado), aprovado (segue para o painel de especialistas) ou descartado (fica guardado, mas sai da exportação de aprovados).",
  },
  duplicado: {
    term: "Item duplicado",
    definition:
      "Item que repete o conteúdo de outro, mesmo com outras palavras. Ao marcá-lo, você indica qual é o original, e o registro fica guardado; depois, normalmente o duplicado é descartado.",
  },
  painel: {
    term: "Painel de especialistas",
    definition:
      "Etapa seguinte, feita fora do programa: especialistas no tema avaliam se cada item aprovado representa bem o construto (validade de conteúdo). A exportação em XLSX ou CSV serve para preparar esse material.",
  },
} as const satisfies Record<string, GlossaryEntry>;

export type TermId = keyof typeof GLOSSARY;
