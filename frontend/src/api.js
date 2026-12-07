const BASE = "/api/favoritos";

async function requisicao(caminho = "", opcoes = {}) {
  let resp;
  try {
    resp = await fetch(BASE + caminho, { headers: { "Content-Type": "application/json" }, ...opcoes });
  } catch {
    throw new Error("Sem conexão com a API. O backend está rodando?");
  }
  if (resp.status === 204) return null;
  const dados = await resp.json().catch(() => null);
  if (!resp.ok) throw new Error(dados?.erro || `Erro ${resp.status} ao falar com a API.`);
  return dados;
}

export const listarFavoritos = () => requisicao();
export const adicionarFavorito = (url) => requisicao("", { method: "POST", body: JSON.stringify({ url }) });
export const adicionarLote = (urls) => requisicao("/lote", { method: "POST", body: JSON.stringify({ urls }) });
export const removerFavorito = (id) => requisicao(`/${id}`, { method: "DELETE" });
export const removerLote = (urls) => requisicao("/lote", { method: "DELETE", body: JSON.stringify({ urls }) });
export const removerTodos = () => requisicao("", { method: "DELETE" });
export const reordenarFavoritos = (ids) => requisicao("/ordem", { method: "PUT", body: JSON.stringify({ ids }) });
