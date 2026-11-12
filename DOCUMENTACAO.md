# Documentação do uso de IA

**Projeto:** Visualizador de imagens
**Grupo:** Wesley e Gabriel
**Disciplina:** Laboratório de Programação (UNIFACVEST), Prof. Willen Leolatto Carneiro
**IA utilizada:** Claude (Anthropic), em conversa de chat

> **Nota de autoria.** Este documento foi redigido com apoio da IA a partir da leitura do código e do histórico das conversas. As decisões de engenharia descrevem o que o código faz e por que a escolha é defensável, mas **o grupo deve ler, rodar e confirmar cada uma antes de assinar embaixo**. O que ainda não foi verificado está marcado como **[a confirmar]**.

## 1. Como a IA foi usada

1. **Protótipo:** o visualizador foi construído em conversa, em HTML/CSS/JS puro, com ideias e funcionalidades pedidas aos poucos (linhas 1 a 8 da tabela).
2. **Adaptação à stack do enunciado:** o código foi migrado para Express + Prisma + PostgreSQL (Docker) + React, passando o PDF das diretrizes à IA (linha 9).
3. **Execução no computador do grupo:** a IA ajudou a diagnosticar problemas reais de ambiente, como conflito de porta, pasta no OneDrive e falha de virtualização do Docker (linhas 10 a 12).

## 2. Critérios de aceitação adotados para o código gerado

| Critério | Situação |
|---|---|
| Versões dentro do limite do enunciado (Node 22 a 24, PostgreSQL 15 a 16) | Node 22.15.0 instalado; PostgreSQL 16 no `docker-compose.yml` |
| Validação de entrada no backend e status HTTP corretos (400, 404, 201, 204) | Presente no controller; **[a confirmar]** testando com o backend rodando |
| Nenhum segredo no repositório (`.env` no `.gitignore`, só `.env.example`) | Atendido |
| Separação de responsabilidades (rotas, controllers, cliente da API, hooks, componentes) | Atendido (ver seção 4) |
| Banco, backend e frontend sobem localmente | **[a confirmar]**: ver linha 10 sobre o Docker |
| Cada trecho gerado foi lido e entendido por quem o aprovou | O grupo deve conferir ao revisar este documento |

## 3. Tabela de interações

| # | Problema / Requisito | Prompts utilizados | Refinamento (iterações) | Decisão de Engenharia |
|---|---|---|---|---|
| 1 | Visualizador de imagens no navegador com favoritos | "é basicamente um visualizador de imagens só que pro navegador, onde vc coloca a URL da imagem ou gif e ele abre um visualizador, onde vc pode passar pro lado e salvar em uma galeria de favoritos, os favoritos ficam salvos os que não forem favoritados somem" | A IA primeiro deu opinião e apontou riscos (links quebrados, bloqueio de hotlink, limitações de CORS). Só depois gerou a primeira versão. | Guardar **só a URL**, e não o arquivo da imagem: o banco fica leve, não há problema de armazenamento nem de direitos sobre o arquivo, e o servidor nunca baixa conteúdo de terceiros. Riscos aceitos: a imagem some se o site de origem a remover, e alguns sites bloqueiam o uso externo. Mitigação: o visualizador pula imagens quebradas. |
| 2 | Colar várias URLs e navegar; modo cadeado em tela cheia | "colar várias e ir navegando entre elas, e ter a opção onde você trava a tela cheia e não pode sair dela ao menos que você destrave, tipo vai ser um cadeado que você aperta ele fecha e trava na tela cheia e quando vc aperta de novo ele destrava [...]" | A IA avisou que o navegador não consegue bloquear Alt+Tab nem o Esc em todos os navegadores. Usou a Keyboard Lock API (só Chrome e Edge) e um aviso para voltar à tela cheia. | Aceitar a limitação em vez de prometer um bloqueio impossível. O cadeado usa `requestFullscreen` e `navigator.keyboard.lock(["Escape"])`, com tratamento de erro caso o navegador negue, e um botão para retornar. Testar em Chrome ou Edge **[a confirmar]**. |
| 3 | Sites cujas imagens não abriam | "percebi que os sites que eu queria usar as imagens não abrem, sabe se tem um jeito de contornar isso?" | A IA reconheceu que a versão publicada no chat bloqueava imagens externas e entregou arquivo local. Adicionou `referrerpolicy="no-referrer"` e um proxy opcional (wsrv.nl), desligado por padrão. | O proxy é **opcional e desligado por padrão** por privacidade: quando ligado, a URL é enviada a um serviço de terceiro. O `no-referrer` resolve boa parte dos bloqueios sem expor nada. |
| 4 | Exportar e importar favoritos | "pode fazer esses dois que você citou" | Gerou exportação e importação em JSON, com união sem duplicatas. | JSON é um formato simples, legível e fácil de conferir. A deduplicação fica no banco (`@unique` na URL e `skipDuplicates`), e não no frontend, para valer para qualquer cliente da API. |
| 5 | Zoom | "acho que um sistema de zoom seria bom" | Zoom por roda, pinça, botões e clique duplo; arrastar para mover. O deslize do celular só vale sem zoom, para não conflitar com o arrastar. | Lógica isolada no hook `useZoom`, fora do componente, para o visualizador não virar um arquivo gigante. Zoom limitado a 10x e centrado no ponteiro, para o ponto sob o cursor não "fugir". |
| 6 | Colar e pular linha | "uma outra coisa que poderia ser adicionada é um botão que cola e já pula pra próxima linha"; depois: "quando eu uso o botão de colar e pular ele fica pedindo permissão toda hora, como faz pra ele pedir só uma vez e não perguntar mais?" | O botão usa a API de área de transferência, que pede permissão em `file://`. A IA explicou a causa e adicionou o atalho Ctrl+V, que não precisa de permissão. | Manter o botão, mas oferecer o Ctrl+V como caminho sem permissão. A permissão se repetia porque a página era aberta como arquivo local, sem origem estável. |
| 7 | Pular quebradas, pré-carregar, esconder cursor | "eu acho que a 1, 2, 6 são boas opções" | Implementou salto automático de links quebrados, com contador de falhas, pré-carga das duas próximas imagens e cursor oculto após 3 s no modo cadeado. | Escolhidas por melhorarem a experiência sem exigir infraestrutura nova. O salto automático evita travar a navegação em links mortos, e a pré-carga deixa a troca instantânea. |
| 8 | Favoritar e desfavoritar tudo; atalho do cadeado | "outra coisa que poderia ser adicionada é um botão de favoritar tudo e desfavoritar tudo também"; "[...] um atalho pra entrar e sair do modo cadeado" | Ações em lote com confirmação nas destrutivas; tecla `L`; atalhos passaram a ignorar Ctrl, Cmd e Alt para não conflitar com o navegador. | Confirmação (`window.confirm`) antes de qualquer ação que apaga em lote. Os atalhos são ignorados quando o foco está em um campo de texto, para não atrapalhar quem digita uma URL. |
| 9 | Adaptar à stack do enunciado (Express, Prisma, PostgreSQL em Docker, React) | "consegue adaptar o código seguindo os requisitos desse pdf?" (com o PDF das diretrizes anexado) | Backend e frontend separados; favoritos migraram do `localStorage` para o PostgreSQL. A IA fixou o Prisma na versão 6 e escreveu a migração inicial à mão. Verificado pela IA: sintaxe do backend, `vite build` e rotas da API com banco simulado. **Não verificado:** Docker, Prisma e PostgreSQL reais. | Migrar o estado para o banco, e não manter no navegador, porque o favorito passa a sobreviver a trocas de navegador e de computador. Prisma **6** porque a versão 7 exige configuração e adaptadores diferentes dos comandos do enunciado. Arquitetura em camadas (rotas, controllers, Prisma), como o enunciado pede. |
| 10 | O Docker Desktop não iniciava no notebook do Wesley | Print do Docker Desktop com "Virtualization support not detected"; saídas de `wsl --status`, `bcdedit`, `Get-WindowsOptionalFeature` e `Get-Service vmcompute, hns` coladas na conversa | A IA conduziu o diagnóstico: BIOS (SVM Mode já ativo), recursos `VirtualMachinePlatform` e `Microsoft-Windows-Subsystem-Linux` (`Enabled`), `wsl --update`, reinstalação do recurso com `dism`. Os serviços `vmcompute` e `hns` não existem na máquina, o que indica instalação de virtualização incompleta no Windows 11 Home. **Status: [pendente]**. Próximos passos: `DISM /RestoreHealth` e `sfc /scannow`, ou rodar na máquina do Gabriel. | O Docker é requisito do enunciado, então o problema é tratado como bloqueio de ambiente, e não contornado trocando o banco. Registrar aqui o que falhou também faz parte da documentação analítica. Decidir (e anotar) em qual máquina será a apresentação. |
| 11 | Conflito de porta com o PostgreSQL já instalado | Saída de `Get-NetTCPConnection -State Listen`, que mostrou a porta 5432 em uso (PID 6128) | A IA apontou que o `docker-compose.yml` mapeava a 5432 e entraria em conflito. Mudou o mapeamento para `5433:5432` e o `DATABASE_URL` para `localhost:5433`. | Mapear a porta do host (5433) sem mexer na porta interna do contêiner (5432). O PostgreSQL local do notebook continua intacto e o projeto não depende dele. |
| 12 | Projeto dentro do OneDrive | "está em Documentos C:\Users\wesle\OneDrive\Documentos\visualizador-imagens" | A IA recomendou copiar para `C:\projetos\visualizador-imagens`. | O `npm install` cria milhares de arquivos em `node_modules`, e o OneDrive tenta sincronizar todos, causando lentidão e travamentos. O repositório Git passa a ser o backup do projeto. |

## 4. Partes mais importantes do código

### 4.1 Banco de dados (tabela `favoritos`)

| Coluna | Tipo | Para que serve | Por que foi escolhida |
|---|---|---|---|
| `id` | `SERIAL` (chave primária) | Identifica cada favorito; é usado na rota `DELETE /api/favoritos/:id` | Chave numérica simples e automática; o frontend remove pelo `id`, sem precisar enviar a URL longa na rota |
| `url` | `TEXT`, **`UNIQUE`** | Endereço da imagem ou GIF | A restrição `UNIQUE` impede o mesmo favorito duas vezes no próprio banco, mesmo que o cliente envie repetido. O tamanho é limitado a 2000 caracteres no backend, porque o índice único do PostgreSQL tem limite por linha |
| `criado_em` | `TIMESTAMP`, padrão `now()` | Data em que o favorito foi salvo | Registro de auditoria sem custo; permite ordenar ou filtrar por data no futuro. No código Prisma o campo se chama `criadoEm` (`@map("criado_em")`) |

Arquivo: `backend/prisma/schema.prisma` e a migração em `backend/prisma/migrations/`.

### 4.2 Backend

| Arquivo / trecho | Para que serve | Por que foi escolhido |
|---|---|---|
| `docker-compose.yml` | Sobe o PostgreSQL 16 em contêiner, com usuário, senha e banco por variável de ambiente, **volume nomeado** (`pgdata`) e **healthcheck** (`pg_isready`) | O enunciado exige Docker. O volume mantém os dados ao recriar o contêiner. O healthcheck mostra quando o banco está realmente pronto. Porta 5433 no host por causa do conflito (linha 11) |
| `routes/favoritoRoutes.js` | Associa método e caminho HTTP a um controller | Mantém as rotas separadas da lógica. A ordem importa: `/lote` vem antes de `/:id`, senão "lote" seria lido como um id |
| `controllers/favoritoController.js`, função `urlValida` | Aceita só texto, não vazio, até 2000 caracteres e com protocolo `http` ou `https` | Validar **no servidor**, e não só no frontend, é segurança: qualquer cliente pode chamar a API. Bloqueia protocolos como `javascript:` |
| `criar` com `upsert` | Salva o favorito; se a URL já existe, não duplica e não dá erro | Torna a operação **idempotente**: clicar duas vezes não quebra nada |
| `criarLote` com `createMany` e `skipDuplicates` | Importa várias URLs em uma só consulta, ignorando as repetidas | Uma consulta em vez de centenas. O limite `MAX_LOTE = 1000` evita requisições gigantes |
| `remover` com `deleteMany` e `count` | Remove por id e responde 404 se não existir | O `delete` do Prisma lança exceção quando não acha o registro; com `deleteMany` dá para devolver o status HTTP correto (204 ou 404) sem tratar exceção |
| `app.js`, middleware de erros | Captura qualquer erro e responde com mensagem genérica para erros 500, registrando o detalhe só no log | Não vaza detalhes internos (SQL, caminhos) ao cliente |
| `prisma.js` | Cria uma única instância do `PrismaClient` | Várias instâncias abririam várias conexões com o banco |
| `server.js`, `SIGINT` e `SIGTERM` | Fecha o servidor e desconecta do banco ao encerrar | Encerramento limpo, sem conexões penduradas |
| `nodemon.json` | Reinicia o servidor ao salvar arquivos em `src` | Exigido pelo enunciado para o desenvolvimento local |
| `.env` e `.env.example` | Configuração (porta e URL do banco) fora do código | O `.env` fica no `.gitignore`; só o exemplo vai ao repositório, para não expor senhas |

### 4.3 Frontend

| Arquivo / trecho | Para que serve | Por que foi escolhido |
|---|---|---|
| `vite.config.js`, `proxy` | Repassa `/api` para `localhost:3000` | Evita problemas de CORS em desenvolvimento e deixa o frontend chamar `/api/...` sem URL fixa |
| `api.js` | Único ponto que fala com a API; traduz falhas em mensagens claras | Se o backend cair, o usuário vê "Sem conexão com a API", e não um erro técnico. Trocar a URL base exige mexer num só lugar |
| `App.jsx`, `executar` e `recarregar` | Faz a operação na API e depois **recarrega a lista do banco** | O banco é a fonte da verdade: a tela nunca fica diferente dele. Custa uma requisição a mais, o que é aceitável para este volume |
| `Viewer.jsx`, `proximoValido` e `aoFalhar` | Pula imagens que falharam ao carregar e tenta o proxy antes, se estiver ligado | Links quebrados são o principal risco (linha 1); a navegação não pode travar por causa deles |
| `Viewer.jsx`, `preCarregar` | Baixa antecipadamente as duas próximas imagens na direção da navegação | A troca de imagem fica instantânea |
| `hooks/useZoom.js` | Zoom por roda, pinça e botões, arrastar e deslizar | Lógica complexa isolada em um hook, o que deixa o componente legível e a lógica reutilizável |
| `hooks/useFullscreenLock.js` | Tela cheia travada, aviso de retorno e cursor oculto | Isola as APIs do navegador, com tratamento de erro quando elas não existem |
| `Gallery.jsx` | Lista os favoritos em miniaturas, com remoção individual e em lote | `loading="lazy"` evita baixar centenas de imagens de uma vez |
| `referrerPolicy="no-referrer"` | Não envia ao site de origem a página de onde o pedido sai | Muitos sites bloqueiam imagens quando o referer é externo; evita o bloqueio sem proxy |
| `utils.js`, `proxyUrl` e `ehUrl` | Monta a URL do proxy e valida o formato da URL | Funções pequenas e reutilizadas pelos componentes |

## 5. Limitações conhecidas

- **Uma única entidade e sem edição.** Existem criar, listar e remover, mas não há operação de **atualizar** nem relacionamento entre tabelas. Uma evolução natural é uma entidade `Colecao` (1:N com `Favorito`) e uma rota `PATCH`.
- **Sem autenticação.** Qualquer pessoa com acesso à API vê e remove todos os favoritos. O CORS está aberto (`cors()`), aceitável só em ambiente local.
- **Sem testes automatizados.** A verificação foi manual e por simulação.
- **Dependência de terceiros.** A imagem some se o site de origem a remover, e o proxy opcional (wsrv.nl) é um serviço externo.
- **Compatibilidade do cadeado.** O bloqueio do Esc só funciona em navegadores Chromium.
- **Docker ainda sem execução confirmada** (linha 10).