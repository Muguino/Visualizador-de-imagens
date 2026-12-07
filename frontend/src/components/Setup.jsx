import { useEffect, useRef, useState } from "react";
import BotaoConfirma from "./BotaoConfirma";
import { ehUrl } from "../utils";

export default function Setup({ favoritos, carregando, usarProxy, setUsarProxy, onAbrir, onAbrirFavoritos, onImportar }) {
  const [texto, setTexto] = useState("");
  const arquivoRef = useRef(null);

  const adicionarLinha = (t) =>
    setTexto((atual) => (atual && !atual.endsWith("\n") ? atual + "\n" : atual) + t + "\n");

  // Ctrl+V em qualquer ponto da tela inicial cola a URL e já pula a linha (sem pedir permissão).
  useEffect(() => {
    const aoColar = (e) => {
      const t = (e.clipboardData?.getData("text") || "").trim();
      if (!t) return;
      e.preventDefault();
      adicionarLinha(t);
    };
    document.addEventListener("paste", aoColar);
    return () => document.removeEventListener("paste", aoColar);
  }, []);

  async function colarBotao() {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (t) adicionarLinha(t);
    } catch {
      alert("Não consegui ler a área de transferência. Permita o acesso quando o navegador pedir, ou use Ctrl+V.");
    }
  }

  function abrir() {
    const urls = texto.split(/\s+/).filter(ehUrl);
    if (!urls.length) return alert("Cole pelo menos uma URL começando com http");
    onAbrir(urls);
  }

  function exportar() {
    if (!favoritos.length) return alert("Nenhum favorito para exportar");
    const blob = new Blob([JSON.stringify(favoritos.map((f) => f.url), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "favoritos.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importar(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    try {
      const dados = JSON.parse(await arquivo.text());
      const urls = dados.map((d) => (typeof d === "string" ? d : d?.url)).filter((u) => typeof u === "string" && ehUrl(u));
      const novos = await onImportar(urls);
      alert(`${novos} favoritos novos importados`);
    } catch {
      alert("Arquivo inválido ou API indisponível.");
    }
    e.target.value = "";
  }

  return (
    <div className="setup">
      <h2>Visualizador de imagens</h2>
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Cole as URLs de imagens ou GIFs, uma por linha"
      />
      <div className="row">
        <button onClick={colarBotao}>Colar e pular linha</button>
        <button onClick={abrir}>Abrir visualizador</button>
        <BotaoConfirma
          rotulo="Limpar URLs"
          pergunta="Apagar tudo? Clique de novo"
          aoConfirmar={() => setTexto("")}
          disabled={!texto.trim()}
        />
        <button onClick={onAbrirFavoritos} disabled={carregando}>Favoritos ({favoritos.length})</button>
        <button onClick={exportar}>Exportar favoritos</button>
        <button onClick={() => arquivoRef.current.click()}>Importar favoritos</button>
        <input ref={arquivoRef} type="file" accept=".json,application/json" hidden onChange={importar} />
      </div>
      <label>
        <input type="checkbox" checked={usarProxy} onChange={(e) => setUsarProxy(e.target.checked)} /> Se a imagem não
        abrir, tentar por um proxy (wsrv.nl). A URL é enviada a esse serviço.
      </label>
      {carregando && <p>Carregando favoritos…</p>}
    </div>
  );
}
