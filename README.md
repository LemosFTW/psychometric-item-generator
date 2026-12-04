# Gerador de Itens para Construção de Escalas Psicométricas

Aplicação web que usa modelos de linguagem (LLMs) para apoiar a geração de itens de escalas
psicométricas. O pesquisador cadastra a escala e os construtos, com suas definições, e o
programa propõe itens candidatos para cada construto. Os itens são revisados (aprovados,
editados, descartados, marcados como duplicados ou movidos de construto) e exportados em XLSX
ou CSV para o painel de especialistas.

O acesso aos LLMs é feito por conectores: APIs compatíveis com a da OpenAI (o que inclui
modelos locais servidos por Ollama, LM Studio ou vLLM), Anthropic e Google Gemini.

> Os itens gerados são rascunhos. Eles não substituem a definição teórica dos construtos, a
> revisão do pesquisador, a avaliação por especialistas nem as análises psicométricas. Ao usar
> um provedor externo, a definição dos construtos, os exemplos e as instruções do pedido são
> enviados a ele: não inclua dados de participantes da pesquisa.

## Instalação com Docker (recomendada)

Requisitos: [Docker](https://docs.docker.com/get-docker/) com o Docker Compose.

1. Baixe o repositório e abra a pasta dele num terminal:

   ```sh
   git clone https://github.com/LemosFTW/psychometric-item-generator.git
   cd psychometric-item-generator
   ```

2. Crie o arquivo de configuração a partir do exemplo:

   ```sh
   cp .env.example .env
   ```

3. Gere uma chave secreta e cole-a em `SECRET_KEY=` no arquivo `.env`. Se quiser, troque a
   porta em `PORT=` (padrão: 8000).

   ```sh
   python3 -c "import base64, os; print(base64.urlsafe_b64encode(os.urandom(32)).decode())"
   ```

   A chave criptografa as chaves de API dos conectores. Guarde-a: se ela for trocada ou
   perdida, as chaves de API salvas precisam ser cadastradas de novo (escalas, lotes e itens
   não são afetados).

4. Suba o programa:

   ```sh
   docker compose up -d
   ```

   Na primeira vez as imagens são construídas, o que leva alguns minutos. O banco de dados é
   criado e atualizado sozinho a cada início.

5. Abra <http://localhost:8000> no navegador (ou a porta escolhida em `PORT`).

### Escala de exemplo

Para experimentar o programa com uma escala já cadastrada (autoeficácia docente no ensino
híbrido, com dois construtos), execute:

```sh
docker compose exec backend python -m app.seeds
```

O comando pode ser repetido: se a escala de exemplo já existir, nada é alterado.

### Usar um modelo local

No cadastro do conector, escolha **Compatível com OpenAI** e informe o endereço do servidor
do modelo. Como o programa roda dentro do Docker, `localhost` aponta para o próprio container:
para um modelo no seu computador, use `host.docker.internal`. Para o Ollama:

```
http://host.docker.internal:11434/v1
```

### Parar, atualizar e fazer cópia de segurança

```sh
docker compose down               # para o programa (os dados continuam em data/)
git pull && docker compose up -d --build   # atualiza para a versão mais nova
```

Os dados ficam na pasta `data/` do projeto, no arquivo `data/app.db` (SQLite). Para fazer
uma cópia de segurança, copie esse arquivo com o programa parado. Para usar PostgreSQL,
preencha `DATABASE_URL` no `.env` (o formato está no próprio arquivo).

### Problemas comuns

- **A página não abre e a porta já está em uso:** troque `PORT` no `.env` e execute
  `docker compose up -d` de novo.
- **O programa não sobe:** veja o registro com `docker compose logs backend`. Se aparecer
  `SECRET_KEY is missing`, preencha a chave no `.env` e reinicie com `docker compose up -d`.
- **O teste de conexão com um modelo local falha:** confira se o servidor do modelo está
  ligado e se o endereço usa `host.docker.internal`, e não `localhost`.

## Instalação manual (sem Docker)

Requisitos: Python 3.12 com [uv](https://docs.astral.sh/uv/) e Node.js 20 ou mais novo.

1. Faça os passos 1 a 3 da instalação com Docker (repositório e arquivo `.env`).
2. Construa a interface:

   ```sh
   cd frontend
   npm ci
   npm run build
   cd ..
   ```

3. Instale o servidor e inicie o programa:

   ```sh
   cd backend
   uv sync --no-dev
   uv run --no-dev python -m app
   ```

   O comando atualiza o banco de dados e serve a interface e a API em
   <http://localhost:8000> (ou na `PORT` do `.env`). Para aceitar acessos de outros
   computadores, como num servidor institucional, acrescente `HOST=0.0.0.0` ao `.env`.
   Para PostgreSQL, use `uv sync --no-dev --extra postgres`.

A escala de exemplo é carregada com `uv run --no-dev python -m app.seeds`, na pasta `backend`.

## Desenvolvimento

Servidor (pasta `backend`):

```sh
uv sync                                   # dependências, incluindo as de desenvolvimento
uv run alembic upgrade head               # banco de dados
uv run uvicorn app.main:create_app --factory --reload
uv run pytest                             # testes
uv run pytest --cov=app                   # testes com cobertura
uv run ruff check . && uv run ruff format --check . && uv run mypy
uv run alembic revision --autogenerate -m "descrição"   # nova migração após mudar os modelos
```

Cliente (pasta `frontend`), com o servidor rodando na porta 8000:

```sh
npm install
npm run dev            # http://localhost:5173; /api é encaminhado ao servidor
npm test               # testes (Vitest e Testing Library)
npm run lint && npm run typecheck && npm run format:check
npm run api:types      # regenera os tipos da API depois de mudar o servidor
```

Se o servidor estiver em outra porta, use `BACKEND_URL=http://localhost:<porta> npm run dev`.

Os testes seguem o modelo Given-When-Then, e nenhum deles chama um provedor de LLM real: as
respostas dos provedores são simuladas.

## Estrutura

```
backend/                  servidor (Python 3.12, FastAPI, SQLAlchemy, Alembic)
  app/api/                rotas da API REST
  app/services/           regras do programa
  app/repositories/       acesso ao banco de dados
  app/connectors/         conectores de LLM (um por provedor)
  app/generation/         montagem do prompt, validação da resposta e códigos dos itens
  app/prompts/            textos dos prompts, versionados
  app/exporters/          exportação em XLSX e CSV
  alembic/                migrações do banco de dados
frontend/                 cliente web (React, TypeScript, Vite)
  src/api/                cliente da API e tipos gerados
  src/hooks/              acesso aos dados da API
  src/pages/              telas
data/                     banco de dados SQLite (criado no primeiro início)
docs/                     documentação de arquitetura e casos de uso
docker-compose.yml        sobe o servidor e o cliente
```

Documentação: [`docs/arquitetura.md`](docs/arquitetura.md) (módulos, classes e dados) e
[`docs/casos-de-uso.md`](docs/casos-de-uso.md).
