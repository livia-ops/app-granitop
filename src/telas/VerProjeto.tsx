import { type ReactNode, useEffect, useRef, useState } from 'react';
import { abrirVisor, type Visor } from '../cena/visor';
import type { Projeto } from '../compartilhado/projeto';
import { Abas, TUDO } from './Abas';
import { Logo } from './Logo';
import { nomeDoValor, resumo, resumoDeTudo, titulo } from '../compartilhado/resumo';
import { reais } from '../compartilhado/valores';

type Props = { projeto: Projeto; aberto: number; abrir: (i: number) => void; visor?: { current: Visor | null }; topo?: ReactNode };

export function VerProjeto({ projeto, aberto, abrir, visor, topo }: Props) {
  const alvo = aberto === TUDO ? projeto.desenhos : projeto.desenhos[aberto];
  const caixa = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let v: Visor | undefined, saiu = false;
    // As cotas são desenhadas como imagem, então a fonte precisa estar pronta antes.
    document.fonts.load('600 48px Montserrat').catch(() => {}).then(() => {
      if (saiu || !caixa.current) return;
      setErro(false);
      try { v = abrirVisor(caixa.current, alvo); if (visor) visor.current = v; } catch (e) { console.error(e); setErro(true); }
    });
    return () => { saiu = true; if (visor) visor.current = null; v?.fechar(); };
  }, [alvo]);

  return (
    <>
      <header>
        <div className="topo"><Logo />{topo}</div>
        <div className="ficha">
          <div>
            <h1>{titulo(projeto)}</h1>
            <p>{Array.isArray(alvo) ? resumoDeTudo(projeto) : resumo(alvo)}</p>
          </div>
          <div className="valor"><small>{nomeDoValor(projeto)}</small>{projeto.valor === null ? 'A confirmar' : reais(projeto.valor)}</div>
        </div>
      </header>
      <Abas projeto={projeto} aberto={aberto} abrir={abrir} comTudo />
      <div className="visor" ref={caixa} tabIndex={0} role="img" aria-label="Modelo 3D do projeto. Use as setas para girar.">
        {erro && <p className="erro">Não foi possível abrir o 3D neste navegador.</p>}
      </div>
      <footer><p>Arraste para girar, use dois dedos para aproximar. Imagem ilustrativa; a cor e o veio da pedra natural variam.{aberto === TUDO && ' A posição entre as peças é aproximada.'}</p></footer>
    </>
  );
}
