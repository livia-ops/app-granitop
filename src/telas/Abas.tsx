import type { Projeto } from '../compartilhado/projeto';

/** Escolhe entre os desenhos do projeto. Com um só, não aparece. */
export function Abas({ projeto, aberto, abrir }: { projeto: Projeto; aberto: number; abrir: (i: number) => void }) {
  if (projeto.desenhos.length < 2) return null;
  return (
    <nav className="abas" aria-label="Desenhos">
      {projeto.desenhos.map((d, i) => <button type="button" key={i} aria-pressed={i === aberto} onClick={() => abrir(i)}>{d.nome || `Desenho ${i + 1}`}</button>)}
    </nav>
  );
}
