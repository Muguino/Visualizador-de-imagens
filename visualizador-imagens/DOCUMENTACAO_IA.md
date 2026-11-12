# Documentação do uso de IA

**IA utilizada:** Claude (Anthropic), em conversa de chat.
**Grupo:** _Nome 1_ e _Nome 2_

## Como a IA foi usada

1. O protótipo foi construído em uma conversa, em HTML/CSS/JS puro, com ideias e funcionalidades pedidas aos poucos (linhas 1 a 8 da tabela).
2. Depois, o código foi adaptado à stack exigida no enunciado (linha 9): Express + Prisma + PostgreSQL em Docker + React.

## Critérios de aceitação (rascunho — o grupo deve revisar e ajustar)

- O código roda sem erros: banco via Docker, backend e frontend levantam localmente.
- Versões dentro dos limites do enunciado (Node 22–24, PostgreSQL 16).
- Validação de entrada no backend e status HTTP corretos.
- Nenhum segredo no repositório (`.env` fora do Git, só `.env.example`).
- Separação clara: rotas, controllers, API client, hooks e componentes.
- Cada trecho gerado foi lido e entendido por quem o aprovou.

## Tabela de interações

> As colunas **Prompts** e **Refinamento** registram o que de fato aconteceu na conversa. A coluna **Decisão de Engenharia** deve ser escrita pelo grupo, depois de ler, rodar e revisar o código. Perguntas-guia estão em cada célula.

| # | Problema / Requisito | Prompts utilizados | Refinamento (iterações) | Decisão de Engenharia |
|---|---|---|---|---|
| 1 | Visualizador de imagens no navegador com favoritos | "é basicamente um visualizador de imagens só que pro navegador, onde vc coloca a URL da imagem ou gif e ele abre um visualizador, onde vc pode passar pro lado e salvar em uma galeria de favoritos, os favoritos ficam salvos os que não forem favoritados somem" | A IA primeiro deu opinião e apontou riscos (links quebrados, bloqueio de hotlink, limitações de CORS). Só depois foi gerada a primeira versão. | _Preencher: por que guardar só a URL e não o arquivo? Quais riscos foram aceitos?_ |
| 2 | Colar várias URLs e navegar; modo cadeado em tela cheia | "colar várias e ir navegando entre elas, e ter a opção onde você trava a tela cheia e não pode sair dela ao menos que você destrave, tipo vai ser um cadeado que você aperta ele fecha e trava na tela cheia e quando vc aperta de novo ele destrava [...]" | A IA avisou que o navegador não consegue bloquear Alt+Tab nem o Esc em todos os navegadores. Usou a Keyboard Lock API (Chrome/Edge) e um aviso para voltar à tela cheia. | _Preencher: o que o grupo aceitou como limitação? Testaram em qual navegador?_ |
| 3 | Sites cujas imagens não abriam | "percebi que os sites que eu queria usar as imagens não abrem, sabe se tem um jeito de contornar isso?" | A IA reconheceu que a versão publicada no chat bloqueava imagens externas e entregou arquivo local. Adicionou `referrerpolicy="no-referrer"` e proxy opcional (wsrv.nl, desligado por padrão). | _Preencher: por que o proxy é opcional? (privacidade: a URL é enviada a um terceiro)_ |
| 4 | Exportar/importar favoritos | "pode fazer esses dois que você citou" | Gerou exportação e importação em JSON, com união sem duplicatas. | _Preencher._ |
| 5 | Zoom | "acho que um sistema de zoom seria bom" | Zoom por roda, pinça, botões e clique duplo; arrastar para mover. O deslize do celular só vale sem zoom, para não conflitar. | _Preencher._ |
| 6 | Colar e pular linha | "uma outra coisa que poderia ser adicionada é um botão que cola e já pula pra próxima linha"; depois: "quando eu uso o botão de colar e pular ele fica pedindo permissão toda hora, como faz pra ele pedir só uma vez e não perguntar mais?" | O botão usa a API de área de transferência, que pede permissão em `file://`. A IA explicou a causa e adicionou Ctrl+V, que não precisa de permissão. | _Preencher: por que a permissão se repetia?_ |
| 7 | Pular quebradas, pré-carregar, esconder cursor | "eu acho que a 1, 2, 6 são boas opções" | Implementou salto automático de links quebrados com contador de falhas, pré-carga das duas próximas imagens e cursor oculto após 3 s no modo cadeado. | _Preencher: por que essas três e não as outras?_ |
| 8 | Favoritar/desfavoritar tudo; atalho do cadeado | "outra coisa que poderia ser adicionada é um botão de favoritar tudo e desfavoritar tudo também"; "[...] um atalho pra entrar e sair do modo cadeado" | Ações em lote com confirmação nas destrutivas; tecla `L`; atalhos passaram a ignorar Ctrl/Cmd/Alt para não conflitar com o navegador. | _Preencher._ |
| 9 | Adaptar à stack do enunciado (Express, Prisma, PostgreSQL/Docker, React) | "consegue adaptar o código seguindo os requisitos desse pdf?" (com o PDF das diretrizes anexado) | Backend e frontend separados; favoritos migraram do `localStorage` para o PostgreSQL. A IA fixou o Prisma na versão 6 e escreveu a migração inicial à mão. Verificado pela IA: sintaxe do backend, `vite build` e rotas da API com banco simulado. **Não verificado:** Docker, Prisma e PostgreSQL reais. | _Preencher após rodar no computador: o que quebrou? O que o grupo corrigiu? Por que aprovaram a estrutura?_ |

## Pontos que o grupo deve revisar e testar

- `npx prisma migrate deploy` roda sem erro? Se preferirem, apaguem `backend/prisma/migrations` e gerem a sua com `npx prisma migrate dev --name init`.
- O Prisma foi fixado na versão 6. Entendam a diferença para a 7 antes de defender essa escolha.
- Testem com o backend desligado: o aviso de erro deve aparecer no topo.
- Registrem aqui qualquer bug encontrado e como foi resolvido, com os prompts usados.
