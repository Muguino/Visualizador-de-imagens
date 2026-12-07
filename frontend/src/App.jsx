import { useCallback, useEffect, useMemo, useState } from "react";
import * as api from "./api";
import Setup from "./components/Setup";
import Viewer from "./components/Viewer";

export default function App() {
  const [tela, setTela] = useState("setup");
  const [lista, setLista] = useState([]);
  const [inicio, setInicio] = useState(0);
  const [sessao, setSessao] = useState(0); // muda a cada abertura para reiniciar o Viewer
  const [favoritos, setFavoritos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [usarProxy, setUsarProxy] = useState(() => localStorage.getItem("proxy") === "1");

  const recarregar = useCallback(async () => {
    try {
      setFavoritos(await api.listarFavoritos());
      setErro("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);
  useEffect(() => { localStorage.setItem("proxy", usarProxy ? "1" : "0"); }, [usarProxy]);

  const favUrls = useMemo(() => new Set(favoritos.map((f) => f.url)), [favoritos]);

  // Executa uma operação na API e sincroniza a lista local com o banco.
  async function executar(acao) {
    try {
      const resultado = await acao();
      await recarregar();
      return resultado;
    } catch (e) {
      setErro(e.message);
    }
  }

  function abrir(urls, start = 0) {
    setLista(urls);
    setInicio(start);
    setSessao((s) => s + 1);
    setTela("viewer");
  }

  function abrirFavoritos(start = 0) {
    if (!favoritos.length) return alert("Nenhum favorito ainda");
    abrir(favoritos.map((f) => f.url), start);
  }

  function alternarFavorito(url) {
    const existente = favoritos.find((f) => f.url === url);
    return executar(() => (existente ? api.removerFavorito(existente.id) : api.adicionarFavorito(url)));
  }

  async function importar(urls) {
    const r = await api.adicionarLote(urls);
    await recarregar();
    return r.adicionados;
  }

  // Atualiza a tela na hora e confirma no servidor; se falhar, volta ao que está salvo.
  async function reordenar(ids) {
    const porId = new Map(favoritos.map((f) => [f.id, f]));
    setFavoritos(ids.map((id) => porId.get(id)).filter(Boolean));
    try {
      await api.reordenarFavoritos(ids);
    } catch (e) {
      setErro(e.message);
      await recarregar();
    }
  }

  return (
    <>
      {erro && (
        <div className="aviso">
          ⚠ {erro}
          <button onClick={recarregar}>Tentar de novo</button>
        </div>
      )}
      {tela === "setup" ? (
        <Setup
          favoritos={favoritos}
          carregando={carregando}
          usarProxy={usarProxy}
          setUsarProxy={setUsarProxy}
          onAbrir={abrir}
          onAbrirFavoritos={() => abrirFavoritos()}
          onImportar={importar}
        />
      ) : (
        <Viewer
          key={sessao}
          lista={lista}
          inicio={inicio}
          favoritos={favoritos}
          favUrls={favUrls}
          usarProxy={usarProxy}
          onToggle={alternarFavorito}
          onFavTodas={(urls) => executar(() => api.adicionarLote(urls))}
          onDesfavTodas={(urls) => executar(() => api.removerLote(urls))}
          onRemoverFav={(id) => executar(() => api.removerFavorito(id))}
          onLimparFavs={() => executar(() => api.removerTodos())}
          onReordenar={reordenar}
          onAbrirLista={abrir}
          onVoltar={() => setTela("setup")}
        />
      )}
    </>
  );
}
