import { temBancada, volumes } from './disposicao';
import type { Desenho, Projeto } from './projeto';

export const titulo = (p: Projeto) => (p.cliente ? `Projeto de ${p.cliente}` : 'Projeto em 3D');
/** Com vários desenhos, o valor é da soma deles. */
export const nomeDoValor = (p: Projeto) => (p.desenhos.length > 1 ? 'Valor total' : 'Valor do orçamento');

const juntar = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0]);
/** "Preto e Branco polidos" quando o acabamento é um só. */
function cores(desenhos: Desenho[]) {
  const usadas = desenhos.flatMap(p => p.pedras.filter((_, i) => p.pecas.some(q => q.pedra === i)));
  const nomes = [...new Set(usadas.map(q => q.nome))], tipos = new Set(usadas.map(q => q.acabamento));
  if (tipos.size === 1) return `${juntar(nomes)} ${usadas[0].acabamento}${nomes.length > 1 ? 's' : ''}`;
  return juntar([...new Set(usadas.map(q => `${q.nome} ${q.acabamento}`))]);
}
const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);

export function resumo(p: Desenho) {
  const quantos = (tipo: 'soleira' | 'tumulo', um: string) => { const n = p.pecas.filter(q => q.tipo === tipo).length; return n > 1 ? `${n} ${um}s` : n === 1 && um; };
  const nomes = [
    p.pecas.some(q => q.tipo === 'churrasqueira') && 'churrasqueira aérea',
    temBancada(p) && 'bancada',
    ...(['cuba', 'esculpido', 'cooktop', 'tanque'] as const).map(t => volumes(p).some(v => v.tipo === 'bancada' && v.recortes.some(r => r.tipo === t)) && (t === 'esculpido' ? 'lavatório esculpido' : t)),
    p.pecas.some(q => q.tipo === 'fechamento') && 'fechamento',
    quantos('soleira', 'soleira'), quantos('tumulo', 'túmulo'),
  ].filter(Boolean) as string[];
  return `${maiuscula(juntar(nomes))} em ${cores([p])}`;
}

/** Todos os desenhos em uma frase. */
export const resumoDeTudo = (p: Projeto) =>
  `${maiuscula(juntar(p.desenhos.map((d, i) => d.nome || `desenho ${i + 1}`)))} em ${cores(p.desenhos)}`;
