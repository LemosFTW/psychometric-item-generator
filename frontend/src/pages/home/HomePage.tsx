import { Link } from "react-router-dom";

import { Bubble, type BubbleMark } from "../../components/Bubble";

interface SampleItem {
  code: string;
  text: string;
  mark: BubbleMark;
  status: string;
  tag?: string;
}

/** A few items under review, as the program shows them: the opening illustration. */
const SAMPLE_ITEMS: SampleItem[] = [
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
];

const STAGES = [
  {
    title: "Defina",
    text: "Cadastre a escala e os construtos que ela mede, cada um com sua definição teórica, exemplos de referência e a quem os itens se referem.",
  },
  {
    title: "Gere",
    text: "Peça lotes de itens a um modelo de linguagem, comercial ou rodando no seu computador, escolhendo quantos itens, quantos invertidos e o formato de resposta.",
  },
  {
    title: "Revise e exporte",
    text: "Aprove, descarte, edite e marque duplicados; compare lotes lado a lado e exporte os itens aprovados para o painel de especialistas.",
  },
];

/** Início: what the program is for, how it works and what it does not do. */
export function HomePage() {
  return (
    <section className="page home" aria-labelledby="home-title">
      <div className="home-hero">
        <div className="home-intro">
          <h1 id="home-title" className="home-title">
            Itens candidatos para a sua escala, a partir da definição de cada construto
          </h1>
          <p className="home-lead">
            Este programa usa modelos de linguagem para propor itens de escalas psicométricas. Você
            descreve o que quer medir, o modelo escreve rascunhos e você decide quais seguem para o
            painel de especialistas, com o registro de como cada item foi gerado.
          </p>
          <div className="actions">
            <Link className="button button-primary" to="/escalas">
              Começar
            </Link>
            <Link className="button" to="/guia">
              Ler o guia
            </Link>
          </div>
        </div>

        <figure className="home-sheet">
          <div className="home-sheet-head">
            <span className="home-sheet-construct">PL – Autoeficácia no planejamento</span>
            <span className="home-sheet-definition">
              Crença do professor na própria capacidade de planejar aulas que combinem momentos
              presenciais e a distância.
            </span>
          </div>
          <ol className="home-sheet-items">
            {SAMPLE_ITEMS.map((item) => (
              <li key={item.code} data-status={item.mark}>
                <span className="item-code">{item.code}</span>
                <Bubble mark={item.mark} />
                <span className="home-sheet-text">
                  {item.text}
                  <span className="visually-hidden">, {item.status}</span>
                  {item.tag && <span className="home-sheet-tag">{item.tag}</span>}
                </span>
              </li>
            ))}
          </ol>
          <figcaption>Exemplo de itens gerados para um construto, durante a revisão.</figcaption>
        </figure>
      </div>

      <section className="page-section" aria-labelledby="stages-title">
        <h2 id="stages-title" className="page-section-title">
          Como funciona
        </h2>
        <ol className="home-stages">
          {STAGES.map((stage) => (
            <li key={stage.title}>
              <h3 className="home-stage-title">{stage.title}</h3>
              <p>{stage.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="home-columns">
        <section className="page-section" aria-labelledby="audience-title">
          <h2 id="audience-title" className="page-section-title">
            Para quem é
          </h2>
          <p>
            Para pesquisadores que estão construindo uma escala, em psicologia, educação, saúde ou
            administração, e precisam de um bom conjunto inicial de itens para levar à avaliação de
            especialistas. Não é preciso saber programar: tudo é feito pelo navegador, e o{" "}
            <Link to="/guia">Guia</Link> explica cada conceito.
          </p>
        </section>

        <section className="page-section" aria-labelledby="limits-title">
          <h2 id="limits-title" className="page-section-title">
            O que o programa não faz
          </h2>
          <ul className="home-limits">
            <li>
              Não substitui a definição teórica dos construtos, a sua revisão, a avaliação por
              especialistas nem as análises psicométricas: os itens são rascunhos.
            </li>
            <li>Não coleta respostas nem calcula a validade ou a precisão da escala.</li>
            <li>
              Não deve receber dados de participantes: com um provedor externo, as definições, os
              exemplos e as instruções são enviados a ele.
            </li>
          </ul>
        </section>
      </div>
    </section>
  );
}
