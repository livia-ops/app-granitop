import { useEffect, useRef, useState } from 'react';
import { abrirVisor } from '../cena/visor';
import { volumes } from '../compartilhado/disposicao';
import type { Projeto } from '../compartilhado/projeto';
import { Logo } from './Logo';
import { reais } from '../compartilhado/valores';

function resumo(p: Projeto) {
  const nomes = [
    volumes(p).some(v => v.tipo === 'churrasqueira') && 'churrasqueira aérea',
    'bancada',
    ...['cuba', 'cooktop', 'tanque'].map(t => volumes(p).some(v => v.tipo === 'bancada' && v.recortes.some(r => r.tipo === t)) && (t === 'cuba' ? 'pia' : t)),
  ].filter(Boolean) as string[];
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
  return `${lista[0].toUpperCase()}${lista.slice(1)} em ${p.pedra} ${p.acabamento}`;
}

export function VerProjeto({ projeto }: { projeto: Projeto }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let fechar: (() => void) | undefined, saiu = false;
    // As cotas são desenhadas como imagem, então a fonte precisa estar pronta antes.
    document.fonts.load('600 48px Montserrat').catch(() => {}).then(() => {
      if (saiu || !caixa.current) return;
      try { fechar = abrirVisor(caixa.current, projeto); } catch (e) { console.error(e); setErro(true); }
    });
    return () => { saiu = true; fechar?.(); };
  }, [projeto]);

  return (
    <>
      <header>
        <Logo />
        <div className="ficha">
          <div>
            <h1>{projeto.cliente ? `Projeto de ${projeto.cliente}` : 'Projeto em 3D'}</h1>
            <p>{resumo(projeto)}</p>
          </div>
          <div className="valor"><small>Valor do orçamento</small>{projeto.valor === null ? 'A confirmar' : reais(projeto.valor)}</div>
        </div>
      </header>
      <div className="visor" ref={caixa} tabIndex={0} role="img" aria-label="Modelo 3D do projeto. Use as setas para girar.">
        {erro && <p className="erro">Não foi possível abrir o 3D neste navegador.</p>}
      </div>
      <footer><p>Arraste para girar, use dois dedos para aproximar. Imagem ilustrativa; a cor e o veio da pedra natural variam.</p></footer>
    </>
  );
}
