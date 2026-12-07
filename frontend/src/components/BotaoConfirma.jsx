import { useEffect, useRef, useState } from "react";

// Botão que pede confirmação dentro da página: 1º clique muda o texto, 2º clique (em até 3 s) executa.
// Não depende das caixas de diálogo do navegador, que alguns navegadores bloqueiam.
export default function BotaoConfirma({ rotulo, pergunta, aoConfirmar, ...resto }) {
  const [armado, setArmado] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  function clicar() {
    if (armado) {
      clearTimeout(timer.current);
      setArmado(false);
      aoConfirmar();
      return;
    }
    setArmado(true);
    timer.current = setTimeout(() => setArmado(false), 3000);
  }

  return <button onClick={clicar} {...resto}>{armado ? pergunta : rotulo}</button>;
}
