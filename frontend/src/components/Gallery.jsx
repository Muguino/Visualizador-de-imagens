import { useState } from "react";
import { proxyUrl } from "../utils";

function Miniatura({ url, usarProxy, onClick }) {
  const [viaProxy, setViaProxy] = useState(false);
  return (
    <img
      src={viaProxy ? proxyUrl(url) : url}
      referrerPolicy="no-referrer"
      loading="lazy"
      alt=""
      onClick={onClick}
      onError={() => { if (usarProxy && !viaProxy) setViaProxy(true); }}
    />
  );
}

export default function Gallery({ favoritos, usarProxy, onAbrir, onRemover, onLimpar, onFechar }) {
  function limpar() {
    if (favoritos.length && window.confirm(`Remover todos os ${favoritos.length} favoritos salvos?`)) onLimpar();
  }

  return (
    <div className="galeria">
      <div className="row">
        <button onClick={onFechar}>Fechar</button>
        <button onClick={limpar}>Remover todos</button>
      </div>
      {favoritos.length === 0 ? (
        <p>Nenhum favorito ainda.</p>
      ) : (
        <div className="grade">
          {favoritos.map((f, k) => (
            <div className="item" key={f.id}>
              <Miniatura url={f.url} usarProxy={usarProxy} onClick={() => onAbrir(k)} />
              <button onClick={() => onRemover(f.id)} title="Remover dos favoritos">✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
