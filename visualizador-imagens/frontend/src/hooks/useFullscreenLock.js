import { useCallback, useEffect, useRef, useState } from "react";

// Modo cadeado: tela cheia travada (segura o Esc no Chrome/Edge), com aviso de retorno
// e cursor escondido após 3 s parado.
export default function useFullscreenLock(raizRef) {
  const [locked, setLocked] = useState(false);
  const [perdeu, setPerdeu] = useState(false);
  const [ocioso, setOcioso] = useState(false);
  const timer = useRef();

  const entrar = useCallback(async () => {
    try { await raizRef.current.requestFullscreen(); } catch { /* o navegador pode negar */ }
    try { await navigator.keyboard?.lock(["Escape"]); } catch { /* só Chromium suporta */ }
  }, [raizRef]);

  const travar = useCallback(async () => {
    setLocked(true);
    setPerdeu(false);
    await entrar();
  }, [entrar]);

  const destravar = useCallback(() => {
    setLocked(false);
    setPerdeu(false);
    try { navigator.keyboard?.unlock(); } catch { /* ignorado */ }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const alternar = useCallback(() => (locked ? destravar() : travar()), [locked, travar, destravar]);

  const voltar = useCallback(async () => {
    await entrar();
    setPerdeu(false);
  }, [entrar]);

  useEffect(() => {
    const aoMudar = () => { if (locked && !document.fullscreenElement) setPerdeu(true); };
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, [locked]);

  const acordar = useCallback(() => {
    setOcioso(false);
    clearTimeout(timer.current);
    if (locked) timer.current = setTimeout(() => setOcioso(true), 3000);
  }, [locked]);

  useEffect(() => {
    acordar();
    return () => clearTimeout(timer.current);
  }, [acordar]);

  // Ao sair do visualizador, garante que a tela cheia e o bloqueio de teclado não fiquem presos.
  useEffect(() => () => {
    try { navigator.keyboard?.unlock(); } catch { /* ignorado */ }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  return { locked, perdeu, ocioso, alternar, voltar, acordar };
}
