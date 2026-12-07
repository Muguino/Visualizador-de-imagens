import { useEffect, useRef, useState } from "react";
import Gallery from "./Gallery";
import BotaoConfirma from "./BotaoConfirma";
import useZoom from "../hooks/useZoom";
import useFullscreenLock from "../hooks/useFullscreenLock";
import { proxyUrl } from "../utils";

// Próximo índice que não está marcado como quebrado (só chamar se nem todos estão quebrados).
function proximoValido(de, dir, quebradas, total) {
  let j = de;
  do { j = (j + dir + total) % total; } while (quebradas.has(j));
  return j;
}

export default function Viewer({
  lista, inicio, favoritos, favUrls, usarProxy,
  onToggle, onFavTodas, onDesfavTodas, onRemoverFav, onLimparFavs, onReordenar, onAbrirLista, onVoltar,
}) {
  const [itens, setItens] = useState(lista); // lista em exibição (pode estar embaralhada)
  const [embaralhada, setEmbaralhada] = useState(false);
  const [i, setI] = useState(inicio);
  const [quebradas, setQuebradas] = useState(() => new Set());
  const [viaProxy, setViaProxy] = useState(() => new Set());
  const [galeria, setGaleria] = useState(false);
  const original = useRef(lista);
  const refazerPre = useRef(false);
  const dir = useRef(1);
  const preCarga = useRef([]);
  const raiz = useRef(null);
  const palco = useRef(null);

  const total = itens.length;
  const url = itens[i];
  const todasQuebradas = quebradas.size >= total;
  const favorita = favUrls.has(url);
  const qtdFavoritadas = itens.filter((u) => favUrls.has(u)).length;

  function mover(d) {
    dir.current = d;
    setI(todasQuebradas ? (i + d + total) % total : proximoValido(i, d, quebradas, total));
  }

  // Mistura a lista mantendo a imagem atual em 1º; apertando de novo, volta à ordem original.
  function embaralhar() {
    if (total < 2) return;
    const atual = itens[i];
    const ruins = new Set([...quebradas].map((k) => itens[k]));
    const proxies = new Set([...viaProxy].map((k) => itens[k]));
    let novos;
    if (!embaralhada) {
      original.current = itens;
      const resto = itens.filter((_, k) => k !== i);
      for (let k = resto.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [resto[k], resto[j]] = [resto[j], resto[k]];
      }
      novos = [atual, ...resto];
      setI(0);
    } else {
      novos = original.current;
      setI(Math.max(0, novos.indexOf(atual)));
    }
    // quebradas e proxy são guardados por posição, então são recalculados para a nova ordem
    setQuebradas(new Set(novos.flatMap((u, k) => (ruins.has(u) ? [k] : []))));
    setViaProxy(new Set(novos.flatMap((u, k) => (proxies.has(u) ? [k] : []))));
    setItens(novos);
    setEmbaralhada(!embaralhada);
    dir.current = 1;
    refazerPre.current = true;
  }

  const zoom = useZoom(palco, mover);
  const trava = useFullscreenLock(raiz);

  useEffect(() => { zoom.reset(); }, [i, zoom.reset]);

  // Falha de carregamento: tenta o proxy (se ligado) e, se ainda falhar, pula para a próxima imagem.
  function aoFalhar() {
    if (usarProxy && !viaProxy.has(i)) {
      setViaProxy((p) => new Set(p).add(i));
      return;
    }
    const novas = new Set(quebradas).add(i);
    setQuebradas(novas);
    if (novas.size < total) setI(proximoValido(i, dir.current, novas, total));
  }

  // Com a imagem atual carregada, baixa as duas seguintes na direção de navegação.
  function preCarregar() {
    preCarga.current = [1, 2]
      .map((k) => (i + dir.current * k + total * 2) % total)
      .filter((j) => j !== i && !quebradas.has(j))
      .map((j) => {
        const im = new Image();
        im.referrerPolicy = "no-referrer";
        im.src = itens[j];
        return im;
      });
  }

  // Depois de embaralhar a imagem atual não recarrega, então a pré-carga é refeita aqui.
  useEffect(() => {
    if (refazerPre.current) { refazerPre.current = false; preCarregar(); }
  }, [itens]); // eslint-disable-line react-hooks/exhaustive-deps

  // Atalhos: o listener é registrado uma vez e lê sempre as ações mais recentes.
  const acoes = useRef({});
  acoes.current = {
    galeriaAberta: galeria,
    mover,
    embaralhar,
    favoritar: () => onToggle(url),
    zoomAt: zoom.zoomAt,
    resetZoom: zoom.reset,
    alternarTrava: trava.alternar,
  };
  useEffect(() => {
    const aoTecla = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (["TEXTAREA", "INPUT", "SELECT"].includes(e.target.tagName)) return;
      const a = acoes.current;
      if (a.galeriaAberta) return;
      const k = e.key;
      if (k === "ArrowRight" || k === " ") { e.preventDefault(); a.mover(1); }
      else if (k === "ArrowLeft") a.mover(-1);
      else if (k === "f" || k === "F") a.favoritar();
      else if (k === "+" || k === "=") a.zoomAt(1.4);
      else if (k === "-") a.zoomAt(1 / 1.4);
      else if (k === "0") a.resetZoom();
      else if ((k === "s" || k === "S") && !e.repeat) a.embaralhar();
      else if ((k === "l" || k === "L") && !e.repeat) { e.preventDefault(); a.alternarTrava(); }
    };
    document.addEventListener("keydown", aoTecla);
    return () => document.removeEventListener("keydown", aoTecla);
  }, []);

  const src = viaProxy.has(i) ? proxyUrl(url) : url;
  const classe = `viewer${trava.locked ? " locked" : ""}${trava.ocioso ? " idle" : ""}`;

  return (
    <div ref={raiz} className={classe} onMouseMove={trava.acordar} onPointerDown={trava.acordar}>
      <div ref={palco} className="stage" {...zoom.handlers}>
        {todasQuebradas ? (
          <div className="erro-img">
            Não consegui carregar nenhuma imagem.<br />
            Os links podem estar quebrados ou os sites bloqueiam uso externo.
          </div>
        ) : (
          <img
            src={src}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            style={{
              transform: `translate(${zoom.z.x}px, ${zoom.z.y}px) scale(${zoom.z.s})`,
              cursor: zoom.z.s > 1 ? "grab" : undefined,
            }}
            onLoad={preCarregar}
            onError={aoFalhar}
          />
        )}
      </div>

      <div className="hud">
        <button onClick={() => mover(-1)} title="←">◀</button>
        <span className="contador">
          {i + 1} / {total}{quebradas.size ? ` · ${quebradas.size} falhou` : ""}
        </span>
        <button onClick={() => mover(1)} title="→">▶</button>
        <button onClick={() => zoom.zoomAt(1 / 1.4)} title="Diminuir (-)">−</button>
        <button onClick={() => zoom.zoomAt(1.4)} title="Aumentar (+)">+</button>
        <button className={embaralhada ? "on" : ""} onClick={embaralhar} title="Embaralhar / voltar à ordem (S)">🔀</button>
        <button className={favorita ? "fav" : ""} onClick={() => onToggle(url)} title="F">{favorita ? "♥" : "♡"}</button>
        <button onClick={() => onFavTodas(itens.filter((_, k) => !quebradas.has(k)))} title="Favoritar todas desta lista">♥ Tudo</button>
        <BotaoConfirma
          rotulo="♡ Tudo"
          pergunta={`Desfavoritar ${qtdFavoritadas}? Clique de novo`}
          aoConfirmar={() => onDesfavTodas(itens)}
          disabled={!qtdFavoritadas}
          title="Desfavoritar todas desta lista"
        />
        <button onClick={() => setGaleria(true)}>Favoritos ({favoritos.length})</button>
        <button onClick={onVoltar}>Novas URLs</button>
        <button className="btn-lock" onClick={trava.alternar} title="Travar em tela cheia (L)">
          {trava.locked ? "🔒" : "🔓"}
        </button>
      </div>

      {galeria && (
        <Gallery
          favoritos={favoritos}
          usarProxy={usarProxy}
          onAbrir={(urls, k) => { setGaleria(false); onAbrirLista(urls, k); }}
          onRemover={onRemoverFav}
          onLimpar={onLimparFavs}
          onReordenar={onReordenar}
          onFechar={() => setGaleria(false)}
        />
      )}

      {trava.perdeu && (
        <div className="voltar" onClick={trava.voltar}>
          <div>Tela cheia travada.<br />Clique aqui para voltar.</div>
        </div>
      )}
    </div>
  );
}
