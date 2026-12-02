/**
 * The concepts the interface relies on, defined once per language: the Guia page lists
 * them all and each <Term> shows one next to where it is used.
 */
import type { Locale } from "./locale";

export interface GlossaryEntry {
  term: string;
  definition: string;
  example?: string;
}

const PT = {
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
} satisfies Record<string, GlossaryEntry>;

export type TermId = keyof typeof PT;

const EN: Record<TermId, GlossaryEntry> = {
  escala: {
    term: "Scale",
    definition:
      "An instrument made of a set of items that, answered together, measure one or more psychological characteristics that cannot be observed directly. Here, the scale gathers the constructs and the items generated for them.",
    example: "A scale of teacher self-efficacy in hybrid teaching.",
  },
  construto: {
    term: "Construct",
    definition:
      "The psychological characteristic the scale aims to measure, which cannot be observed directly, only through the answers to the items. A scale can measure one or several constructs, also called dimensions or factors.",
    example: "Anxiety, motivation, self-efficacy for lesson planning.",
  },
  definicao: {
    term: "Construct definition",
    definition:
      "The theoretical description of what the construct is, and what it is not, grounded in the literature. It is the main information sent to the model: the more precise it is, the more the items stay within the construct. Without a definition, the construct cannot get batches.",
  },
  sigla: {
    term: "Acronym",
    definition:
      "The construct's abbreviation, used to number the items. Once the construct has batches, the acronym no longer changes, so the codes stay valid.",
    example: "Acronym PL gives the codes PL01, PL02, PL03…",
  },
  exemplos: {
    term: "Reference examples",
    definition:
      "Items from published scales, or model sentences, that show the model the expected tone, length and style. They are inspiration: the model must not copy them.",
  },
  referente: {
    term: "Referent",
    definition:
      "Who the items refer to: the respondents themselves (individual), the group they belong to, or the organization.",
    example: "Individual: “I can plan…”. Group: “Our team can plan…”.",
  },
  item: {
    term: "Item",
    definition:
      "Each statement the respondent reacts to, for example by agreeing or disagreeing. The items generated here are drafts: they still go through your review, the expert panel and the psychometric analyses.",
    example: "“I can plan a hybrid lesson.”",
  },
  invertido: {
    term: "Reversed item",
    definition:
      "An item written in the opposite direction of the construct: agreeing with it indicates less of the construct, and its score is reversed in the analysis. A few reversed items help to spot people who answer on autopilot, agreeing with everything.",
    example: "Self-efficacy construct: “I find it hard to plan hybrid lessons.”",
  },
  formato: {
    term: "Response format",
    definition:
      "How the respondent answers the items. The program writes the items as neutral statements that fit any format; you choose the format when you build the questionnaire.",
    example:
      "Agreement Likert (from “Strongly disagree” to “Strongly agree”), frequency (from “Never” to “Always”).",
  },
  lote: {
    term: "Batch",
    definition:
      "Each generation request made to the model for a construct. The batch keeps the model, the parameters, the prompt sent and the answer, so you can compare batches and know where each item came from.",
  },
  conector: {
    term: "Connector",
    definition:
      "The link between the program and a language model: from a commercial provider (Google Gemini, OpenAI, Anthropic) or running on your computer (Ollama, LM Studio). It keeps the address, the model and the API key.",
  },
  revisao: {
    term: "Review",
    definition:
      "Your decision about each item: pending (not assessed yet), approved (goes on to the expert panel) or discarded (kept, but left out of the approved export).",
  },
  duplicado: {
    term: "Duplicate item",
    definition:
      "An item that repeats the content of another, even in other words. Marking it records which one is the original; afterwards, the duplicate is usually discarded.",
  },
  painel: {
    term: "Expert panel",
    definition:
      "The next step, done outside the program: experts in the field assess whether each approved item represents the construct well (content validity). The XLSX or CSV export prepares that material.",
  },
};

/** The glossary in each interface language. */
export const GLOSSARY: Record<Locale, Record<TermId, GlossaryEntry>> = { pt: PT, en: EN };

/** Every concept, in the order the Guia lists them. */
export const TERM_IDS = Object.keys(PT) as TermId[];
