// Proxy opcional para sites que bloqueiam o uso externo das imagens.
export const proxyUrl = (u) => "https://wsrv.nl/?n=-1&url=" + encodeURIComponent(u);
export const ehUrl = (u) => /^https?:\/\//i.test(u);
