// Proxy opcional para sites que bloqueiam o uso externo das imagens.
export const proxyUrl = (u) => "https://wsrv.nl/?n=-1&url=" + encodeURIComponent(u);
export const ehUrl = (u) => /^https?:\/\//i.test(u);

// Site e nome do arquivo de uma URL (usados na ordenação da galeria), com cache.
const cacheInfo = new Map();
export function infoUrl(u) {
  let r = cacheInfo.get(u);
  if (r) return r;
  try {
    const x = new URL(u);
    let nome = "";
    try { nome = decodeURIComponent(x.pathname.split("/").filter(Boolean).pop() || ""); } catch { /* mantém vazio */ }
    r = { host: x.hostname.replace(/^www\./, "").toLowerCase(), nome: nome.toLowerCase() || u };
  } catch {
    r = { host: u, nome: u };
  }
  cacheInfo.set(u, r);
  return r;
}
