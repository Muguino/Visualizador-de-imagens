# Arquitetura

```
Navegador (React + Vite)  ──/api──▶  Express (routes → controllers)  ──Prisma──▶  PostgreSQL 16 (Docker)
```

## Responsabilidades

- **routes**: associam método e caminho HTTP a um controller.
- **controllers**: validam a entrada (URL http/https, tamanho, lote), chamam o Prisma e escolhem o status HTTP.
- **app.js**: middlewares (CORS, JSON) e tratamento central de erros, sem vazar detalhes internos.
- **frontend/api.js**: único ponto que fala com a API, com mensagem clara quando o backend está fora do ar.
- **frontend/hooks**: `useZoom` (zoom, pinça, arrastar, deslizar) e `useFullscreenLock` (cadeado, retorno à tela cheia, cursor ocioso).
- **frontend/components**: `Setup` (entrada de URLs), `Viewer` (visualizador) e `Gallery` (favoritos).

## Modelo de dados

`favoritos(id SERIAL PK, url TEXT UNIQUE, criado_em TIMESTAMP)`. A restrição `UNIQUE` impede favoritos duplicados, e o tamanho da URL é limitado a 2000 caracteres no backend por causa do limite do índice.

## Decisões

- O estado dos favoritos vive no banco, e o frontend recarrega a lista após cada alteração para nunca divergir.
- A preferência do proxy fica no `localStorage`, pois é uma configuração do navegador, não um dado do domínio.
- Prisma fixado na versão 6: a versão 7 exige configuração e adaptadores diferentes dos comandos do enunciado.
- Imagens são carregadas direto da URL de origem com `referrerPolicy="no-referrer"`. O arquivo da imagem nunca passa pelo nosso servidor.
