import { paths } from "../../app/paths";

/** Texts of the Início and Guia pages. */
interface Step {
  title: string;
  text: string;
  link?: { to: string; label: string };
}
interface SampleItem {
  code: string;
  text: string;
  mark: "empty" | "filled" | "struck";
  status: string;
  tag?: string;
}

const pt = {
  home: {
    title: "Itens candidatos para a sua escala, a partir da definição de cada construto",
    lead: "Este programa usa modelos de linguagem para propor itens de escalas psicométricas. Você descreve o que quer medir, o modelo escreve rascunhos e você decide quais seguem para o painel de especialistas, com o registro de como cada item foi gerado.",
    start: "Começar",
    readGuide: "Ler o guia",
    sampleConstruct: "PL – Autoeficácia no planejamento",
    sampleDefinition:
      "Crença do professor na própria capacidade de planejar aulas que combinem momentos presenciais e a distância.",
    sampleItems: [
      {
        code: "PL01",
        text: "Consigo planejar uma aula que combine atividades presenciais e on-line.",
        mark: "filled",
        status: "Aprovado",
      },
      {
        code: "PL02",
        text: "Sei escolher recursos digitais adequados aos objetivos de cada aula.",
        mark: "empty",
        status: "Pendente",
      },
      {
        code: "PL03",
        text: "Tenho dificuldade para prever quanto tempo as atividades on-line vão levar.",
        mark: "empty",
        status: "Pendente",
        tag: "Invertido",
      },
      {
        code: "PL04",
        text: "Planejar aulas híbridas é fácil para mim.",
        mark: "struck",
        status: "Descartado",
      },
    ] as SampleItem[],
    sampleCaption: "Exemplo de itens gerados para um construto, durante a revisão.",
    howItWorks: "Como funciona",
    stages: [
      {
        title: "Defina",
        text: "Cadastre a escala e os construtos que ela mede, cada um com sua definição teórica, exemplos de referência e a quem os itens se referem.",
      },
      {
        title: "Gere",
        text: "Peça lotes de itens a um modelo de linguagem, comercial ou rodando no seu computador, escolhendo quantos itens e quantos invertidos.",
      },
      {
        title: "Revise e exporte",
        text: "Aprove, descarte, edite e marque duplicados; compare lotes lado a lado e exporte os itens aprovados para o painel de especialistas.",
      },
    ],
    audienceTitle: "Para quem é",
    audienceBefore:
      "Para pesquisadores que estão construindo uma escala, em psicologia, educação, saúde ou administração, e precisam de um bom conjunto inicial de itens para levar à avaliação de especialistas. Não é preciso saber programar: tudo é feito pelo navegador, e o ",
    audienceLink: "Guia",
    audienceAfter: " explica cada conceito.",
    limitsTitle: "O que o programa não faz",
    limits: [
      "Não substitui a definição teórica dos construtos, a sua revisão, a avaliação por especialistas nem as análises psicométricas: os itens são rascunhos.",
      "Não coleta respostas nem calcula a validade ou a precisão da escala.",
      "Não deve receber dados de participantes: com um provedor externo, as definições, os exemplos e as instruções são enviados a ele.",
    ],
  },
  guide: {
    title: "Guia",
    lead: "Como o programa ajuda a escrever os itens de uma escala, do primeiro conector até o material para o painel de especialistas.",
    stepsTitle: "Passo a passo",
    steps: [
      {
        title: "Cadastre um conector",
        text: "Escolha o provedor do modelo de linguagem, informe o modelo e, se ele pedir, a chave de API. Use Testar conexão para conferir antes de gerar.",
        link: { to: paths.newConnector, label: "Novo conector" },
      },
      {
        title: "Crie a escala",
        text: "Dê um nome, descreva o objetivo e escolha o idioma em que os itens serão escritos.",
        link: { to: paths.newScale, label: "Nova escala" },
      },
      {
        title: "Cadastre os construtos, com suas definições",
        text: "Para cada construto da escala, informe o nome, a sigla e a definição teórica. Exemplos de referência e o referente são opcionais, mas ajudam o modelo a acertar o tom.",
      },
      {
        title: "Gere lotes de itens",
        text: "Na página do construto, use Gerar itens: escolha quantos itens quer e quantos invertidos. Lotes de 10 a 20 itens costumam funcionar melhor.",
      },
      {
        title: "Revise os itens",
        text: "Na aba Itens da escala, aprove, descarte, edite, marque duplicados ou mova itens de construto. Pelo teclado a revisão fica rápida: ↑ e ↓ andam entre os itens, A aprova e D descarta.",
      },
      {
        title: "Compare lotes, se quiser",
        text: "Na aba Lotes do construto, marque dois lotes para vê-los lado a lado, por exemplo para comparar modelos ou temperaturas, e marcar itens que se repetem entre eles.",
      },
      {
        title: "Exporte para o painel de especialistas",
        text: "Na página da escala, use Exportar para baixar os itens aprovados (ou todos) em XLSX ou CSV.",
      },
    ] as Step[],
    disclaimer:
      "Os itens gerados são rascunhos. Eles não substituem a definição teórica dos construtos, a sua revisão, a avaliação por especialistas nem as análises psicométricas. Ao usar um provedor externo, não inclua dados de participantes da pesquisa.",
    glossaryTitle: "Glossário",
  },
};

const en: typeof pt = {
  home: {
    title: "Candidate items for your scale, from the definition of each construct",
    lead: "This program uses language models to propose items for psychometric scales. You describe what you want to measure, the model writes drafts, and you decide which ones go on to the expert panel, with a record of how each item was generated.",
    start: "Get started",
    readGuide: "Read the guide",
    sampleConstruct: "PL – Self-efficacy in lesson planning",
    sampleDefinition:
      "A teacher's belief in their own ability to plan lessons that combine in-person and remote moments.",
    sampleItems: [
      {
        code: "PL01",
        text: "I can plan a lesson that combines in-person and online activities.",
        mark: "filled",
        status: "Approved",
      },
      {
        code: "PL02",
        text: "I know how to choose digital resources suited to each lesson's goals.",
        mark: "empty",
        status: "Pending",
      },
      {
        code: "PL03",
        text: "I find it hard to predict how long online activities will take.",
        mark: "empty",
        status: "Pending",
        tag: "Reversed",
      },
      {
        code: "PL04",
        text: "Planning hybrid lessons is easy for me.",
        mark: "struck",
        status: "Discarded",
      },
    ],
    sampleCaption: "Example of items generated for a construct, during review.",
    howItWorks: "How it works",
    stages: [
      {
        title: "Define",
        text: "Add the scale and the constructs it measures, each with its theoretical definition, reference examples and who the items refer to.",
      },
      {
        title: "Generate",
        text: "Request batches of items from a language model, commercial or running on your computer, choosing how many items and how many reversed.",
      },
      {
        title: "Review and export",
        text: "Approve, discard, edit and mark duplicates; compare batches side by side and export the approved items for the expert panel.",
      },
    ],
    audienceTitle: "Who it is for",
    audienceBefore:
      "For researchers building a scale, in psychology, education, health or management, who need a good initial set of items to take to expert assessment. No programming needed: everything happens in the browser, and the ",
    audienceLink: "Guide",
    audienceAfter: " explains each concept.",
    limitsTitle: "What the program does not do",
    limits: [
      "It does not replace the constructs' theoretical definition, your review, the expert assessment or the psychometric analyses: the items are drafts.",
      "It does not collect answers or compute the scale's validity or reliability.",
      "It must not receive participants' data: with an external provider, the definitions, examples and instructions are sent to it.",
    ],
  },
  guide: {
    title: "Guide",
    lead: "How the program helps you write a scale's items, from the first connector to the material for the expert panel.",
    stepsTitle: "Step by step",
    steps: [
      {
        title: "Add a connector",
        text: "Choose the language model's provider, enter the model and, if it asks for one, the API key. Use Test connection to check before generating.",
        link: { to: paths.newConnector, label: "New connector" },
      },
      {
        title: "Create the scale",
        text: "Give it a name, describe its objective and choose the language the items will be written in.",
        link: { to: paths.newScale, label: "New scale" },
      },
      {
        title: "Add the constructs, with their definitions",
        text: "For each construct of the scale, enter the name, the acronym and the theoretical definition. Reference examples and the referent are optional, but they help the model get the tone right.",
      },
      {
        title: "Generate batches of items",
        text: "On the construct's page, use Generate items: choose how many items you want and how many reversed. Batches of 10 to 20 items usually work best.",
      },
      {
        title: "Review the items",
        text: "In the scale's Items tab, approve, discard, edit, mark duplicates or move items between constructs. The keyboard makes it quick: ↑ and ↓ move between items, A approves and D discards.",
      },
      {
        title: "Compare batches, if you want",
        text: "In the construct's Batches tab, select two batches to see them side by side, for example to compare models or temperatures, and mark items repeated between them.",
      },
      {
        title: "Export for the expert panel",
        text: "On the scale's page, use Export to download the approved items (or all of them) as XLSX or CSV.",
      },
    ],
    disclaimer:
      "The generated items are drafts. They do not replace the constructs' theoretical definition, your review, the expert assessment or the psychometric analyses. When using an external provider, do not include research participants' data.",
    glossaryTitle: "Glossary",
  },
};

export const guide = { pt, en };
