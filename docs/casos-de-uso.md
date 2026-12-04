# Casos de uso

```mermaid
flowchart LR
    tech["👤<br/>Responsável<br/>técnico"]
    researcher["👤<br/>Pesquisador"]
    llm["🖥️<br/>Provedor<br/>de LLM"]

    subgraph system["Gerador de Itens"]
        direction TB
        uc1(["UC1 Instalar o programa"])
        uc2(["UC2 Configurar conector"])
        uc3(["UC3 Montar a escala"])
        uc4(["UC4 Gerar lote de itens"])
        uc5(["UC5 Revisar itens"])
        uc6(["UC6 Comparar lotes"])
        uc7(["UC7 Exportar itens"])
    end

    tech --- uc1
    tech --- uc2
    researcher --- uc2
    researcher --- uc3
    researcher --- uc4
    researcher --- uc5
    researcher --- uc6
    researcher --- uc7
    uc2 --- llm
    uc4 --- llm
```

| Caso de uso | Ator | Descrição | Função / requisitos |
|---|---|---|---|
| UC1 Instalar o programa | Responsável técnico | Configura o `.env` com a `SECRET_KEY` e sobe o programa com Docker Compose ou manualmente. | Tarefa 1 |
| UC2 Configurar conector | Responsável técnico ou pesquisador | Cadastra provedor, endereço, modelo e chave; testa a conexão e escolhe o conector padrão. | F1; RF03 |
| UC3 Montar a escala | Pesquisador | Cria a escala e seus construtos, com sigla e definição. Um construto sem definição ainda não pode receber lotes. | F2; RF01, RF02 |
| UC4 Gerar lote de itens | Pesquisador | Pede itens para um construto (quantidade, invertidos, conector, instruções). O modelo responde em segundo plano; os itens válidos são gravados como pendentes, com código. Se a resposta não puder ser lida, o lote fica como falho e o motivo aparece no histórico. | F3; RF04–RF06, RF08 |
| UC5 Revisar itens | Pesquisador | Filtra os itens e aprova, descarta, edita, marca como duplicado ou move de construto, também pelo teclado. | F4; RF07 |
| UC6 Comparar lotes | Pesquisador | Abre dois lotes concluídos do mesmo construto lado a lado e marca os itens que se repetem. | F5; RF09 |
| UC7 Exportar itens | Pesquisador | Baixa os itens aprovados, ou todos, em CSV ou XLSX. | F6; RF10 |

Os passos de cada caso, com alternativas e problemas previstos, estão no manual do usuário
(Tarefas 1 a 8).
