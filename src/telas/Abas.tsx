import type { Projeto } from '../compartilhado/projeto';
import { nomes } from '../compartilhado/resumo';

/** Índice da aba que mostra todos os desenhos no mesmo ambiente. */
export const TUDO = -1;

/** Escolhe entre os desenhos do projeto. Com um só, não aparece. */
export function Abas({ projeto, aberto, abrir, comTudo }: { comTudo?: boolean; projeto: Projeto; aberto: number; abrir: (i: number) => void }) {
  if (projeto.desenhos.length < 2) return null;
  return (
    <nav className="abas" aria-label="Desenhos">
      {comTudo && <button type="button" aria-pressed={aberto === TUDO} onClick={() => abrir(TUDO)}>Tudo junto</button>}
      {nomes(projeto.desenhos).map((nome, i) => <button type="button" key={i} aria-pressed={i === aberto} onClick={() => abrir(i)}>{nome}</button>)}
    </nav>
  );
}
