import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { fixar, girarNaPlanta, type NaPlanta, planta } from '../compartilhado/disposicao';
import type { Desenho } from '../compartilhado/projeto';

const IMA = 12; // cm: perto disso, a peça encosta sozinha na vizinha
const inteiro = (n: number) => String(Math.round(n));

function enquadrar(itens: NaPlanta[]) {
  const x0 = Math.min(...itens.map(q => q.x)) - 80, x1 = Math.max(...itens.map(q => q.x + q.w)) + 80;
  const z0 = Math.min(...itens.map(q => q.z)) - 80, z1 = Math.max(...itens.map(q => q.z + q.d)) + 80;
  const lado = Math.max(x1 - x0, z1 - z0);
  return { x: (x0 + x1 - lado) / 2, z: (z0 + z1 - lado) / 2, lado };
}

/** Menor ajuste que alinha alguma borda da peça com alguma borda de outra. */
function ima(ini: number, tam: number, outras: [number, number][]) {
  const ajustes = outras.flatMap(([a, b]) => [a - ini, b - ini, a - ini - tam, b - ini - tam]).filter(d => Math.abs(d) <= IMA);
  return ini + (ajustes.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0);
}

/** O ambiente visto de cima, para arrastar e girar as peças. Não usa a IA. */
export function Planta({ desenhos, pronto, fechar }: { desenhos: Desenho[]; pronto: (d: Desenho[]) => void; fechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null), svg = useRef<SVGSVGElement>(null);
  const [itens, setItens] = useState(() => planta(desenhos).itens), [vista, setVista] = useState(() => enquadrar(itens)), [sel, setSel] = useState(0);
  const pega = useRef<{ i: number; dx: number; dz: number } | null>(null);
  useEffect(() => { janela.current?.showModal(); }, []);

  const mudar = (i: number, f: (q: NaPlanta, outras: NaPlanta[]) => NaPlanta) => setItens(l => l.map((q, n) => (n === i ? f(q, l.filter(o => o !== q)) : q)));
  const emCm = (e: PointerEvent) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return { x: p.x, z: p.y }; };
  const soltar = () => { if (pega.current) { pega.current = null; setVista(enquadrar(itens)); } };
  const letra = vista.lado / 26;
  // As mais altas por cima, como na vida real
  const ordem = itens.map((_, i) => i).sort((a, b) => itens[a].desenho.alturaBancada - itens[b].desenho.alturaBancada);
  return (
    <dialog ref={janela} onClose={fechar} aria-label="Arrastar peças">
      <h2>Vista de cima</h2>
      <p>Arraste cada peça para o lugar dela. A linha grossa é a frente.</p>
      <svg ref={svg} className="planta" viewBox={`${vista.x} ${vista.z} ${vista.lado} ${vista.lado}`}
        onPointerMove={e => {
          const g = pega.current;
          if (!g) return;
          const p = emCm(e);
          mudar(g.i, (q, outras) => ({ ...q, x: ima(p.x - g.dx, q.w, outras.map(o => [o.x, o.x + o.w])), z: ima(p.z - g.dz, q.d, outras.map(o => [o.z, o.z + o.d])) }));
        }} onPointerUp={soltar} onPointerCancel={soltar}>
        {ordem.map(i => {
          const q = itens[i], { x, z, w, d } = q, nome = q.desenho.nome || `Desenho ${i + 1}`;
          const frente = { frente: [x, z + d, x + w, z + d], tras: [x, z, x + w, z], direita: [x + w, z, x + w, z + d], esquerda: [x, z, x, z + d] }[q.frente];
          return (
            <g key={i} role="button" tabIndex={0} aria-pressed={i === sel} aria-label={`${nome}. Use as setas para mover.`} className={i === sel ? 'escolhida' : undefined} onFocus={() => setSel(i)}
              onPointerDown={e => { const p = emCm(e); setSel(i); pega.current = { i, dx: p.x - x, dz: p.z - z }; svg.current!.setPointerCapture(e.pointerId); }}
              onKeyDown={e => {
                const passo = ({ ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] } as Record<string, [number, number]>)[e.key];
                if (passo) { e.preventDefault(); mudar(i, o => ({ ...o, x: o.x + passo[0], z: o.z + passo[1] })); }
              }}>
              <rect x={x} y={z} width={w} height={d} rx={3} />
              <line x1={frente[0]} y1={frente[1]} x2={frente[2]} y2={frente[3]} strokeWidth={vista.lado / 90} />
              <text x={x + w / 2} y={z + d / 2} fontSize={letra} strokeWidth={letra / 4}>{nome}</text>
            </g>
          );
        })}
      </svg>
      <p role="status">{itens[sel].desenho.nome}: {inteiro(itens[sel].w)} × {inteiro(itens[sel].d)} cm, a {inteiro(itens[sel].desenho.alturaBancada)} cm do chão</p>
      <div className="acoes">
        <button type="button" onClick={() => mudar(sel, girarNaPlanta)}>Girar</button>
        <button type="button" className="principal" onClick={() => { pronto(fixar(itens)); janela.current?.close(); }}>Pronto</button>
        <button type="button" onClick={() => janela.current?.close()}>Cancelar</button>
      </div>
    </dialog>
  );
}
