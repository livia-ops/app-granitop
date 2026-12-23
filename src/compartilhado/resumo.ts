import { volumes } from './disposicao';
import type { Desenho, Projeto } from './projeto';

export const titulo = (p: Projeto) => (p.cliente ? `Projeto de ${p.cliente}` : 'Projeto em 3D');
/** Com vários desenhos, o valor é da soma deles. */
export const nomeDoValor = (p: Projeto) => (p.desenhos.length > 1 ? 'Valor total' : 'Valor do orçamento');

export function resumo(p: Desenho) {
  const nomes = [
    volumes(p).some(v => v.tipo === 'churrasqueira') && 'churrasqueira aérea',
    'bancada',
    ...['cuba', 'cooktop', 'tanque'].map(t => volumes(p).some(v => v.tipo === 'bancada' && v.recortes.some(r => r.tipo === t)) && t),
    p.pecas.some(q => q.tipo === 'fechamento') && 'fechamento',
  ].filter(Boolean) as string[];
  const juntar = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0]);
  const lista = juntar(nomes), pedras = p.pedras.filter((_, i) => p.pecas.some(q => q.pedra === i));
  return `${lista[0].toUpperCase()}${lista.slice(1)} em ${juntar(pedras.map(q => `${q.nome} ${q.acabamento}`))}`;
}
