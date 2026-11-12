import { useCallback, useEffect, useRef, useState } from "react";

const MAX = 10;
const INICIAL = { s: 1, x: 0, y: 0 };

// Zoom (roda, pinça, botões), arrastar com a imagem ampliada e deslize para trocar de imagem.
export default function useZoom(palcoRef, aoDeslizar) {
  const [z, setZ] = useState(INICIAL);
  const zRef = useRef(z);
  zRef.current = z;
  const ponteiros = useRef(new Map());
  const pinca = useRef(null);
  const inicioX = useRef(null);

  // Posição relativa ao centro do palco, que é a origem da transformação.
  const rel = useCallback(
    (px, py) => {
      const r = palcoRef.current.getBoundingClientRect();
      return [px - r.left - r.width / 2, py - r.top - r.height / 2];
    },
    [palcoRef]
  );

  const zoomAt = useCallback((fator, cx = 0, cy = 0) => {
    setZ((a) => {
      const s = Math.min(MAX, Math.max(1, a.s * fator));
      if (s === 1) return INICIAL;
      const r = s / a.s;
      return { s, x: cx - (cx - a.x) * r, y: cy - (cy - a.y) * r };
    });
  }, []);

  const reset = useCallback(() => setZ(INICIAL), []);

  // A roda precisa de listener nativo não passivo para poder usar preventDefault.
  useEffect(() => {
    const el = palcoRef.current;
    const aoRolar = (e) => {
      e.preventDefault();
      const [cx, cy] = rel(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, cx, cy);
    };
    el.addEventListener("wheel", aoRolar, { passive: false });
    return () => el.removeEventListener("wheel", aoRolar);
  }, [palcoRef, rel, zoomAt]);

  const onDoubleClick = (e) => {
    if (zRef.current.s > 1) return reset();
    const [cx, cy] = rel(e.clientX, e.clientY);
    zoomAt(2.5, cx, cy);
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ponteiros.current.size === 1) inicioX.current = e.pointerType === "touch" ? e.clientX : null;
    if (ponteiros.current.size === 2) {
      inicioX.current = null;
      const [a, b] = [...ponteiros.current.values()];
      pinca.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (e) => {
    const p = ponteiros.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (ponteiros.current.size === 2) {
      const [a, b] = [...ponteiros.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinca.current) {
        const [cx, cy] = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(d / pinca.current, cx, cy);
      }
      pinca.current = d;
      return;
    }
    setZ((a) => (a.s > 1 ? { ...a, x: a.x + dx, y: a.y + dy } : a));
  };

  const fim = (e) => {
    if (!ponteiros.current.has(e.pointerId)) return;
    ponteiros.current.delete(e.pointerId);
    if (ponteiros.current.size < 2) pinca.current = null;
    const deslizou = inicioX.current !== null && zRef.current.s === 1 && ponteiros.current.size === 0 && e.type === "pointerup";
    if (deslizou) {
      const dx = e.clientX - inicioX.current;
      if (Math.abs(dx) > 50) aoDeslizar(dx < 0 ? 1 : -1);
    }
    if (ponteiros.current.size === 0) inicioX.current = null;
  };

  return {
    z,
    zoomAt,
    reset,
    handlers: { onDoubleClick, onPointerDown, onPointerMove, onPointerUp: fim, onPointerCancel: fim },
  };
}
