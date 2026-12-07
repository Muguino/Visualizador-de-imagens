const prisma = require("../prisma");

const MAX_URL = 2000; // índice único do PostgreSQL tem limite de tamanho por linha
const MAX_LOTE = 1000;
const MAX_ID = 2147483647; // limite do tipo INT
const MAX_ORDEM = 3000;

function urlValida(valor) {
  if (typeof valor !== "string") return false;
  const url = valor.trim();
  if (!url || url.length > MAX_URL) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function extrairUrls(body) {
  const urls = Array.isArray(body?.urls) ? body.urls : [];
  return [...new Set(urls.filter(urlValida).map((u) => u.trim()))].slice(0, MAX_LOTE);
}

// Próxima posição livre no fim da ordem personalizada ("Minha ordem").
async function proximaPosicao() {
  const { _max } = await prisma.favorito.aggregate({ _max: { posicao: true } });
  return (_max.posicao ?? 0) + 1;
}

async function listar(req, res, next) {
  try {
    res.json(await prisma.favorito.findMany({ orderBy: [{ posicao: "asc" }, { id: "asc" }] }));
  } catch (err) {
    next(err);
  }
}

async function criar(req, res, next) {
  try {
    const url = req.body?.url;
    if (!urlValida(url)) {
      return res.status(400).json({ erro: `Informe uma URL http(s) válida (máx. ${MAX_URL} caracteres).` });
    }
    const limpa = url.trim();
    const favorito = await prisma.favorito.upsert({
      where: { url: limpa },
      update: {},
      create: { url: limpa, posicao: await proximaPosicao() },
    });
    res.status(201).json(favorito);
  } catch (err) {
    next(err);
  }
}

async function criarLote(req, res, next) {
  try {
    const urls = extrairUrls(req.body);
    if (!urls.length) return res.status(400).json({ erro: "Envie 'urls' com ao menos uma URL válida." });
    const base = await proximaPosicao();
    const resultado = await prisma.favorito.createMany({
      data: urls.map((url, k) => ({ url, posicao: base + k })),
      skipDuplicates: true,
    });
    res.status(201).json({ adicionados: resultado.count });
  } catch (err) {
    next(err);
  }
}

async function remover(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) return res.status(400).json({ erro: "ID inválido." });
    const resultado = await prisma.favorito.deleteMany({ where: { id } });
    if (resultado.count === 0) return res.status(404).json({ erro: "Favorito não encontrado." });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function removerLote(req, res, next) {
  try {
    const urls = extrairUrls(req.body);
    if (!urls.length) return res.status(400).json({ erro: "Envie 'urls' com ao menos uma URL válida." });
    const resultado = await prisma.favorito.deleteMany({ where: { url: { in: urls } } });
    res.json({ removidos: resultado.count });
  } catch (err) {
    next(err);
  }
}

async function removerTodos(req, res, next) {
  try {
    const resultado = await prisma.favorito.deleteMany();
    res.json({ removidos: resultado.count });
  } catch (err) {
    next(err);
  }
}

// Salva a ordem personalizada: recebe TODOS os ids, na ordem desejada.
async function reordenar(req, res, next) {
  try {
    const ids = req.body?.ids;
    const validos = Array.isArray(ids) && ids.every((id) => Number.isInteger(id) && id >= 1 && id <= MAX_ID);
    if (!validos || new Set(ids).size !== ids.length || ids.length > MAX_ORDEM) {
      return res.status(400).json({ erro: "Envie 'ids' com números inteiros, sem repetição." });
    }
    const [total, existentes] = await Promise.all([
      prisma.favorito.count(),
      prisma.favorito.count({ where: { id: { in: ids } } }),
    ]);
    if (ids.length !== total || existentes !== total) {
      return res.status(409).json({ erro: "A lista está desatualizada. Recarregue a página." });
    }
    await prisma.$transaction(
      ids.map((id, k) => prisma.favorito.updateMany({ where: { id }, data: { posicao: k + 1 } }))
    );
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { listar, criar, criarLote, remover, removerLote, removerTodos, reordenar };
