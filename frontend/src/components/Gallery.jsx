import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import BotaoConfirma from "./BotaoConfirma";
import { infoUrl, proxyUrl } from "../utils";

const THUMB = 200;
const LIMITE = 4; // miniaturas carregando ao mesmo tempo

/* ---- Fila de carregamento: poucas por vez e só as que estão perto da tela ---- */
const fila = [];
let ativos = 0;

function bombear() {
  while (ativos < LIMITE && fila.length) {
    const t = fila.shift();
    if (t.cancelada || !t.visivel()) { t.largar(); continue; }
    ativos++;
    t.rodar(() => { ativos--; bombear(); });
  }
}

function desenhar(canvas, im) {
  try {
    const w = im.naturalWidth || im.width;
    const h = im.naturalHeight || im.height;
    const m = Math.min(w, h);
    if (!canvas || !m) return;
    canvas.getContext("2d").drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, THUMB, THUMB);
  } catch { /* imagem inválida: fica o quadro vazio */ }
}

// Carrega a imagem uma vez, desenha uma miniatura quadrada e descarta o original (GIFs ficam parados).
function carregarMiniatura(url, usarProxy, canvas, fim) {
  const im = new Image();
  let viaProxy = false;
  im.referrerPolicy = "no-referrer";
  im.decoding = "async";
  const encerrar = (ok) => { im.onload = im.onerror = null; im.src = ""; fim(ok); };
  im.onload = () => { desenhar(canvas, im); encerrar(true); };
  im.onerror = () => {
    if (usarProxy && !viaProxy) {
      viaProxy = true;
      im.src = `${proxyUrl(url)}&w=${THUMB}&h=${THUMB}&fit=cover`;
      return;
    }
    encerrar(false);
  };
  im.src = url;
}

const Miniatura = memo(function Miniatura({
  f, usarProxy, rootRef, arrastavel, estado, aoAbrir, aoRemover, aoIniciarArrasto, aoSobre, aoSoltar, aoFimArrasto,
}) {
  const caixa = useRef(null);
  const canvas = useRef(null);
  const feito = useRef(false);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let visivel = false;
    let tarefa = null;
    const io = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting;
      if (!visivel || feito.current || tarefa) return;
      tarefa = {
        cancelada: false,
        visivel: () => visivel,
        largar: () => { tarefa = null; },
        rodar: (fim) => carregarMiniatura(f.url, usarProxy, canvas.current, (ok) => {
          feito.current = true;
          if (!ok) setFalhou(true);
          fim();
        }),
      };
      fila.push(tarefa);
      bombear();
    }, { root: rootRef.current, rootMargin: "400px" });
    io.observe(caixa.current);
    return () => { io.disconnect(); if (tarefa) tarefa.cancelada = true; };
  }, [f.url, usarProxy, rootRef]);

  function aoComecar(e) {
    if (!arrastavel) { e.preventDefault(); return; }
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(f.id));
    aoIniciarArrasto(f.id);
  }

  return (
    <div
      ref={caixa}
      className={`item${falhou ? " falhou" : ""}${estado ? " " + estado : ""}`}
      title={f.url}
      draggable={arrastavel}
      onDragStart={aoComecar}
      onDragOver={(e) => { if (arrastavel) { e.preventDefault(); aoSobre(f.id); } }}
      onDrop={(e) => { e.preventDefault(); aoSoltar(f.id); }}
      onDragEnd={aoFimArrasto}
      onClick={() => aoAbrir(f.url)}
    >
      <canvas ref={canvas} width={THUMB} height={THUMB} />
      <button onClick={(e) => { e.stopPropagation(); aoRemover(f.id); }} title="Remover dos favoritos">✕</button>
    </div>
  );
});

/* ---- Ordenação ---- */
const col = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });
const data = (f) => new Date(f.criadoEm).getTime() || 0;
const comparadores = {
  recent: (a, b) => data(b) - data(a) || b.id - a.id,
  old: (a, b) => data(a) - data(b) || a.id - b.id,
  site: (a, b) => col.compare(infoUrl(a.url).host, infoUrl(b.url).host) || col.compare(infoUrl(a.url).nome, infoUrl(b.url).nome) || a.id - b.id,
  name: (a, b) => col.compare(infoUrl(a.url).nome, infoUrl(b.url).nome) || col.compare(infoUrl(a.url).host, infoUrl(b.url).host) || a.id - b.id,
};
const ordenar = (favs, modo) => (comparadores[modo] ? [...favs].sort(comparadores[modo]) : favs);

export default function Gallery({ favoritos, usarProxy, onAbrir, onRemover, onLimpar, onReordenar, onFechar }) {
  const raiz = useRef(null);
  const [modo, setModo] = useState("manual"); // "manual" = Minha ordem, salva no banco
  const [busca, setBusca] = useState("");
  const consulta = useDeferredValue(busca.trim().toLowerCase());
  const [arrastando, setArrastando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const dragRef = useRef(null);

  const ordenadas = useMemo(() => ordenar(favoritos, modo), [favoritos, modo]);
  const visiveis = useMemo(
    () => (consulta ? ordenadas.filter((f) => f.url.toLowerCase().includes(consulta)) : ordenadas),
    [ordenadas, consulta]
  );
  const podeArrastar = modo === "manual" && !busca.trim();

  // Guarda os valores mais recentes para os callbacks das miniaturas ficarem estáveis (memo).
  const atual = useRef({});
  atual.current = { favoritos, visiveis, onAbrir, onRemover, onReordenar };

  const aoAbrir = useCallback((url) => {
    const urls = atual.current.visiveis.map((f) => f.url); // abre na mesma ordem que a galeria mostra
    atual.current.onAbrir(urls, Math.max(0, urls.indexOf(url)));
  }, []);
  const aoRemover = useCallback((id) => atual.current.onRemover(id), []);
  const aoIniciarArrasto = useCallback((id) => { dragRef.current = id; setArrastando(id); }, []);
  const aoSobre = useCallback((id) => { if (dragRef.current !== null) setSobre((s) => (s === id ? s : id)); }, []);
  const aoFimArrasto = useCallback(() => { dragRef.current = null; setArrastando(null); setSobre(null); }, []);
  const aoSoltar = useCallback((alvo) => {
    const origem = dragRef.current;
    aoFimArrasto();
    if (origem === null || origem === alvo) return;
    const ids = atual.current.favoritos.map((f) => f.id);
    const de = ids.indexOf(origem);
    const para = ids.indexOf(alvo);
    if (de < 0 || para < 0) return;
    ids.splice(de, 1);
    ids.splice(para, 0, origem); // a imagem arrastada assume a posição do alvo
    atual.current.onReordenar(ids);
  }, [aoFimArrasto]);

  function usarOrdem() {
    onReordenar(ordenadas.map((f) => f.id));
    setModo("manual");
  }

  const n = favoritos.length;
  return (
    <div className="galeria" ref={raiz}>
      <div className="row bar">
        <button onClick={onFechar}>Fechar</button>
        <select value={modo} onChange={(e) => setModo(e.target.value)} title="Ordenar">
          <option value="manual">Minha ordem</option>
          <option value="recent">Mais recentes</option>
          <option value="old">Mais antigas</option>
          <option value="site">Site (A–Z)</option>
          <option value="name">Nome do arquivo (A–Z)</option>
        </select>
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no link" />
        {modo !== "manual" && (
          <BotaoConfirma rotulo="Usar esta ordem" pergunta="Salvar esta ordem? Clique de novo" aoConfirmar={usarOrdem} />
        )}
        <BotaoConfirma rotulo="Remover todos" pergunta={`Remover ${n}? Clique de novo`} aoConfirmar={onLimpar} disabled={!n} />
        <span className="info">{n ? (visiveis.length === n ? `${n} imagens` : `${visiveis.length} de ${n}`) : ""}</span>
      </div>
      <small className="dica">
        {podeArrastar ? "Arraste as imagens para reorganizar." : "Arrastar só funciona em Minha ordem, sem busca."}
      </small>
      {visiveis.length === 0 ? (
        <p>{n ? "Nada encontrado para essa busca." : "Nenhum favorito ainda."}</p>
      ) : (
        <div className={`grade${podeArrastar ? " dnd" : ""}`}>
          {visiveis.map((f) => (
            <Miniatura
              key={f.id}
              f={f}
              usarProxy={usarProxy}
              rootRef={raiz}
              arrastavel={podeArrastar}
              estado={arrastando === f.id ? "drag" : sobre === f.id ? "over" : ""}
              aoAbrir={aoAbrir}
              aoRemover={aoRemover}
              aoIniciarArrasto={aoIniciarArrasto}
              aoSobre={aoSobre}
              aoSoltar={aoSoltar}
              aoFimArrasto={aoFimArrasto}
            />
          ))}
        </div>
      )}
    </div>
  );
}
