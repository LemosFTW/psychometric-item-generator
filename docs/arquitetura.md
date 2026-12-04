# Arquitetura

## Visão geral

```mermaid
flowchart LR
    user["Pesquisador<br/>(navegador)"] --> web["Cliente React<br/>frontend/"]
    web -- "JSON /api" --> api["Rotas FastAPI<br/>app/api"]
    api --> services["Serviços<br/>app/services"]
    services --> repos["Repositórios<br/>app/repositories"] --> db[("SQLite ou<br/>PostgreSQL")]
    services --> generation["Prompt, validação,<br/>códigos<br/>app/generation"]
    services --> exporters["CSV / XLSX<br/>app/exporters"]
    api -- "lote em<br/>segundo plano" --> runner["BatchRunner"]
    runner --> connectors["Conectores<br/>app/connectors"] -- "HTTP" --> llm["Provedor de LLM<br/>(comercial ou local)"]
    runner --> repos
```

O pedido de um lote volta na hora, com o lote "em andamento"; o modelo é chamado depois, em
segundo plano, e o cliente consulta o lote a cada 2 segundos até ele terminar.

## Módulos

| Módulo | Responsabilidade |
|---|---|
| `backend/app/api` | Rotas finas: validam a entrada, chamam um serviço, devolvem o schema. `dependencies.py` monta os serviços; `batch_jobs.py` roda os lotes depois da resposta. |
| `backend/app/services` | Regras de cada caso de uso (`ScaleService`, `ConstructService`, `ConnectorService`, `BatchService`, `BatchRunner`, `ItemService`, `ExportService`). Dependem de `Protocol`s (`stores.py`), não de classes concretas. |
| `backend/app/generation` | `PromptBuilder` (textos em `app/prompts/v1.toml`), `ResponseValidator` (confere o JSON do modelo) e `ItemCodeGenerator` (códigos AE01, AE02…). |
| `backend/app/connectors` | `LLMConnector` e um conector por provedor (compatível com OpenAI, Anthropic, Gemini); `registry.py` lista os provedores. |
| `backend/app/exporters` | `CsvExporter` e `XlsxExporter`, atrás de `Exporter`. |
| `backend/app/repositories` | Única camada que monta consultas ao banco. |
| `backend/app/models`, `schemas` | Entidades do banco e modelos de entrada e saída da API. |
| `backend/app/core` | Configuração (`.env`), criptografia das chaves de API, banco. |
| `frontend/src/pages` | Telas, uma pasta por recurso. |
| `frontend/src/hooks`, `api` | Acesso à API com TanStack Query; tipos gerados do OpenAPI do servidor. |
| `frontend/src/i18n` | Textos da interface em português e inglês. |
| `frontend/src/app/paths.ts` | Endereços das telas, conferidos contra as rotas por teste. |

## Classes principais

```mermaid
classDiagram
    direction LR
    class BatchService {
        +start_batch(scale_id, construct_id, data) Batch
        +list_batches(scale_id, construct_id)
        +compare_batches(scale_id, construct_id, first, second)
    }
    class BatchRunner {
        +run_batch(batch_id)
        +fail_interrupted_batches() int
    }
    class PromptBuilder {
        +build(spec) str
    }
    class ResponseValidator {
        +validate(raw, requested) ValidatedAnswer
    }
    class ItemCodeGenerator {
        +next_codes(construct, count) list~str~
    }
    class LLMConnector {
        <<abstract>>
        +generate(request) str
        +test_connection()
        #_build_call(request)* HttpCall
        #_extract_text(payload)* str
    }
    class OpenAICompatibleConnector
    class AnthropicConnector
    class GeminiConnector
    class ConnectorRegistry {
        +create(provider_type, config) LLMConnector
    }

    BatchService --> PromptBuilder
    BatchRunner --> ResponseValidator
    BatchRunner --> ItemCodeGenerator
    BatchRunner ..> LLMConnector : usa
    ConnectorRegistry ..> LLMConnector : cria
    LLMConnector <|-- OpenAICompatibleConnector
    LLMConnector <|-- AnthropicConnector
    LLMConnector <|-- GeminiConnector
```

`LLMConnector` envia o pedido e traduz falhas de rede e HTTP em `ConnectorError` com um
código; cada provedor só monta o pedido e extrai o texto. Um provedor novo é uma subclasse e
uma linha em `CONNECTOR_CLASSES` (RNF01).

## Dados

```mermaid
erDiagram
    SCALE ||--o{ CONSTRUCT : tem
    CONSTRUCT ||--o{ BATCH : recebe
    BATCH ||--o{ ITEM : gerou
    CONSTRUCT ||--o{ ITEM : "contém hoje"
    CONNECTOR |o--o{ BATCH : "usado em"
    ITEM |o--o{ ITEM : "duplicado de"
```

- **Escala:** nome, descrição, objetivo, idioma dos itens.
- **Construto:** nome, sigla (única na escala), definição (vazia = rascunho), exemplos de
  referência, referente, último número de código usado.
- **Conector:** provedor, endereço, modelo, chave de API cifrada, temperatura, tempo limite,
  padrão.
- **Lote:** pedido (quantidade, proporção de invertidos, instruções), prompt final, resposta
  bruta, situação (`running`, `completed`, `failed`), erro ou aviso. Guarda uma cópia do nome
  do conector, do modelo e da temperatura, para o histórico sobreviver à edição ou exclusão
  do conector (RNF04).
- **Item:** código, texto original e atual, invertido, situação (`pending`, `approved`,
  `discarded`), lote de origem, construto atual, original de que é duplicado.

Excluir uma escala apaga construtos, lotes e itens; excluir um conector mantém os lotes.

## Correspondência com os requisitos

| Requisito | Código |
|---|---|
| RF01, RF02: escalas e construtos | `services/scales.py`, `services/constructs.py` |
| RF03: conectores, teste de conexão | `services/connectors.py`, `connectors/` |
| RF04, RF05: gerar lote com instruções | `BatchService.start_batch`, `PromptBuilder` |
| RF06: validar a resposta | `ResponseValidator`, `BatchRunner.run_batch` |
| RF07: revisão de itens | `ItemService.update_item`; telas `pages/items/`, `pages/batches/ComparePage.tsx` |
| RF08: códigos dos itens | `ItemCodeGenerator` |
| RF09: histórico e comparação | `BatchService.list_batches`, `compare_batches` |
| RF10: exportação | `ExportService`, `exporters/` |
| RNF02: chave de API protegida | `core/crypto.py` (Fernet); a API nunca devolve a chave |
| RNF03: aviso de provedor externo | `frontend/src/lib/externalProviders.ts` |
| RNF05: interface em português e inglês | `frontend/src/i18n/` |
| RNF06: geração em segundo plano | `api/batch_jobs.py`, `BatchRunner` |

## Sobre o código

- Python 3.12 (FastAPI, SQLAlchemy, Alembic, Pydantic, httpx) e TypeScript (React 18, Vite,
  TanStack Query, axios).
- Identificadores, mensagens da API e prompts em inglês; textos da interface em português e
  inglês. Cada erro da API tem um `code` estável, que o cliente traduz.
- Os algoritmos com vários passos trazem a lista numerada na docstring e um marcador `# N.`
  no código; um teste confere que coincidem.
- Testes no formato Given-When-Then: pytest no servidor (com conectores falsos, sem rede) e
  Vitest com Testing Library e MSW no cliente. Verificação de estilo com ruff, mypy,
  ESLint e Prettier.
