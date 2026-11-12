import { useEffect, useRef, useState } from "react";
import Gallery from "./Gallery";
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
  onToggle, onFavTodas, onDesfavTodas, onRemoverFav, onLimparFavs, onAbrirFavoritos, onVoltar,
}) {
  const [i, setI] = useState(inicio);
  const [quebradas, setQuebradas] = useState(() => new Set());
  const [viaProxy, setViaProxy] = useState(() => new Set());
  const [galeria, setGaleria] = useState(false);
  const dir = useRef(1);
  const preCarga = useRef([]);
  const raiz = useRef(null);
  const palco = useRef(null);

  const total = lista.length;
  const url = lista[i];
  const todasQuebradas = quebradas.size >= total;
  const favorita = favUrls.has(url);

  function mover(d) {
    dir.current = d;
    setI(todasQuebradas ? (i + d + total) % total : proximoValido(i, d, quebradas, total));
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
        im.src = lista[j];
        return im;
      });
  }

  function desfavoritarTodas() {
    const n = lista.filter((u) => favUrls.has(u)).length;
    if (!n) return;
    if (window.confirm(`Desfavoritar as ${n} imagens favoritadas desta lista?`)) onDesfavTodas(lista);
  }

  // Atalhos: o listener é registrado uma vez e lê sempre as ações mais recentes.
  const acoes = useRef({});
  acoes.current = {
    galeriaAberta: galeria,
    mover,
    favoritar: () => onToggle(url),
    zoomAt: zoom.zoomAt,
    resetZoom: zoom.reset,
    alternarTrava: trava.alternar,
  };
  useEffect(() => {
    const aoTecla = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (["TEXTAREA", "INPUT"].includes(e.target.tagName)) return;
      const a = acoes.current;
      if (a.galeriaAberta) return;
      const k = e.key;
      if (k === "ArrowRight" || k === " ") { e.preventDefault(); a.mover(1); }
      else if (k === "ArrowLeft") a.mover(-1);
      else if (k === "f" || k === "F") a.favoritar();
      else if (k === "+" || k === "=") a.zoomAt(1.4);
      else if (k === "-") a.zoomAt(1 / 1.4);
      else if (k === "0") a.resetZoom();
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
        <button className={favorita ? "fav" : ""} onClick={() => onToggle(url)} title="F">{favorita ? "♥" : "♡"}</button>
        <button onClick={() => onFavTodas(lista.filter((_, k) => !quebradas.has(k)))} title="Favoritar todas desta lista">♥ Tudo</button>
        <button onClick={desfavoritarTodas} title="Desfavoritar todas desta lista">♡ Tudo</button>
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
          onAbrir={(k) => { setGaleria(false); onAbrirFavoritos(k); }}
          onRemover={onRemoverFav}
          onLimpar={onLimparFavs}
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
