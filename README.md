# Visualizador de imagens

Aplicação web para colar várias URLs de imagens ou GIFs e navegar entre elas em um visualizador, com zoom, favoritos salvos em banco de dados e um modo "cadeado" que trava a tela cheia.

**Trabalho de Laboratório de Programação — UNIFACVEST** · Grupo: Gabriel R. e Wesley Morch

## Funcionalidades

- Cole várias URLs (uma por linha) e navegue com botões, setas ← →, espaço ou deslize no celular.
- Botão **Colar e pular linha** e **Ctrl+V** na tela inicial (cola e já abre uma nova linha).
- **Favoritos** salvos no PostgreSQL: favoritar uma, favoritar/desfavoritar todas da lista, remover pela galeria, exportar e importar em JSON.
- **Zoom** com roda do mouse, pinça, botões e clique duplo; arrastar para mover quando ampliada.
- **Modo cadeado** (tecla `L`): trava em tela cheia, esconde a interface e o cursor. Destrava com `L` ou pelo cadeado.
- Imagens quebradas são puladas sozinhas, e a próxima imagem é pré-carregada.
- Opção de proxy (wsrv.nl) para sites que bloqueiam o uso externo das imagens.

Atalhos: `←` `→` navegar · `F` favoritar · `+` `-` `0` zoom · `L` cadeado.

## Stack

| Camada | Tecnologia |
|---|---|
| Backend | Node.js 22–24 + Express 4 + nodemon |
| Banco | PostgreSQL 16 (Docker Compose) |
| ORM | Prisma 6 |
| Frontend | React 18 + Vite 6 |

## Como rodar

Pré-requisitos: Node.js 22.x–24.x, Docker com Docker Compose e Git.

```bash
# 1. Banco de dados
docker compose up -d

# 2. Backend (terminal 2)
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev            # API em http://localhost:3000

# 3. Frontend (terminal 3)
cd frontend
npm install
npm run dev            # App em http://localhost:5173
```

Abra **http://localhost:5173**. O Vite encaminha `/api` para o backend.

Se a porta 5432 já estiver em uso por outro PostgreSQL, pare o outro serviço ou troque a porta em `docker-compose.yml` e no `DATABASE_URL`.

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/favoritos` | Lista os favoritos |
| POST | `/api/favoritos` | Adiciona um favorito `{ "url": "..." }` |
| POST | `/api/favoritos/lote` | Adiciona vários `{ "urls": [...] }` |
| DELETE | `/api/favoritos/:id` | Remove um favorito |
| DELETE | `/api/favoritos/lote` | Remove vários `{ "urls": [...] }` |
| DELETE | `/api/favoritos` | Remove todos |
| GET | `/api/saude` | Verificação de saúde |

## Estrutura

```
├── backend/        API (src/routes, src/controllers, prisma/)
├── frontend/       React + Vite (components, hooks, api.js)
├── docs/           arquitetura.md e prints do Kanban
├── docker-compose.yml
├── README.md
└── DOCUMENTACAO_IA.md
```
