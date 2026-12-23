import { volumes, type Volume } from './disposicao';
import { type Bancada, PADRAO, type Peca, type Projeto, type Recorte } from './projeto';

/** Mudanças feitas na conferência. Nenhuma altera o projeto recebido. */

type Parede = Volume['posicao']['parede'];
const naParede = (p: Projeto, parede: Parede) =>
  volumes(p).filter(v => v.posicao.parede === parede).sort((a, b) => a.posicao.distancia - b.posicao.distancia);

function editar(p: Projeto, mudar: (c: Projeto) => void) {
  const c = structuredClone(p);
  mudar(c);
  return c;
}
const achar = (p: Projeto, id: string) => p.pecas.find(q => q.id === id)!;
const tirarSuposto = (o: { supostos: string[] }, campo: string) => { o.supostos = o.supostos.filter(s => s !== campo); };

/** Profundidade da peça do fundo que ocupa o canto daquela lateral. */
function canto(p: Projeto, parede: Parede) {
  const fundo = naParede(p, 'fundo');
  return (parede === 'fundo' ? 0 : (parede === 'esquerda' ? fundo[0] : fundo.at(-1))?.profundidade) ?? 0;
}
function fimDaParede(p: Projeto, parede: Parede) {
  const ultima = naParede(p, parede).at(-1);
  return ultima ? ultima.posicao.distancia + ultima.largura : canto(p, parede);
}
/** Empurra (ou puxa) as peças seguintes da mesma parede, para não sobrepor nem abrir vão. */
function empurrar(p: Projeto, parede: Parede, depoisDe: number, delta: number, menos?: string) {
  for (const v of naParede(p, parede)) if (v.id !== menos && v.posicao.distancia >= depoisDe - 0.01) v.posicao.distancia = Math.max(0, v.posicao.distancia + delta);
}
/** Se a profundidade do canto mudou, as laterais acompanham. */
function comCantos(p: Projeto, mudar: () => void) {
  const antes = { esquerda: canto(p, 'esquerda'), direita: canto(p, 'direita') };
  mudar();
  for (const lado of ['esquerda', 'direita'] as const) empurrar(p, lado, 0, canto(p, lado) - antes[lado]);
}

export const mudarMedida = (p: Projeto, id: string, campo: 'largura' | 'profundidade' | 'altura', valor: number) => editar(p, c => {
  const q = achar(c, id);
  tirarSuposto(q, campo);
  if (campo === 'altura') { q.altura = valor; return; }
  if (q.tipo !== 'bancada' && q.tipo !== 'churrasqueira') return;
  if (campo === 'profundidade') { comCantos(c, () => { q.profundidade = valor; }); return; }
  const antes = q.largura;
  empurrar(c, q.posicao.parede, q.posicao.distancia + antes, valor - antes, id);
  q.largura = valor;
  // Recorte que estava no meio continua no meio.
  if (q.tipo === 'bancada') for (const r of q.recortes) if (Math.abs(r.posicao - antes / 2) < 1) r.posicao = valor / 2;
});

/** Troca a peça de lugar com a vizinha da mesma parede. */
export const trocarOrdem = (p: Projeto, id: string, passo: -1 | 1) => editar(p, c => {
  const q = volumes(c).find(v => v.id === id)!, fila = naParede(c, q.posicao.parede), i = fila.indexOf(q);
  const [a, b] = passo === 1 ? [q, fila[i + 1]] : [fila[i - 1], q];
  if (!a || !b) return;
  comCantos(c, () => {
    const inicio = a.posicao.distancia, vao = b.posicao.distancia - (inicio + a.largura);
    b.posicao.distancia = inicio;
    a.posicao.distancia = inicio + b.largura + vao;
  });
});

export const mudarParede = (p: Projeto, id: string, parede: Parede) => editar(p, c => {
  const q = volumes(c).find(v => v.id === id)!;
  if (q.posicao.parede === parede) return;
  tirarSuposto(q, 'posicao');
  comCantos(c, () => {
    empurrar(c, q.posicao.parede, q.posicao.distancia + q.largura, -q.largura, id);
    const resto = { ...c, pecas: c.pecas.filter(o => o !== q) };
    q.posicao = { parede, distancia: fimDaParede(resto, parede) };
  });
});

export const remover = (p: Projeto, id: string) => editar(p, c => {
  const q = achar(c, id);
  comCantos(c, () => {
    if (q.tipo === 'bancada' || q.tipo === 'churrasqueira') empurrar(c, q.posicao.parede, q.posicao.distancia + q.largura, -q.largura, id);
    c.pecas = c.pecas.filter(o => o !== q);
  });
});

export const adicionar = (p: Projeto, tipo: Peca['tipo']) => editar(p, c => {
  let n = c.pecas.length + 1;
  while (c.pecas.some(q => q.id === `p${n}`)) n++;
  const id = `p${n}`, posicao = { parede: 'fundo' as const, distancia: fimDaParede(c, 'fundo') };
  comCantos(c, () => {
    if (tipo === 'bancada') c.pecas.push({ tipo, id, largura: 100, profundidade: PADRAO.profundidade, altura: PADRAO.espessura, posicao, recortes: [], supostos: ['largura', 'profundidade', 'altura'] });
    if (tipo === 'churrasqueira') c.pecas.push({ tipo, id, ...PADRAO.churrasqueira, posicao, supostos: ['largura', 'profundidade', 'altura'] });
    if (tipo === 'saia') c.pecas.push({ tipo, id, altura: PADRAO.saia, lados: ['frente', 'esquerda', 'direita'], supostos: ['altura'] });
    if (tipo === 'rodabanca') c.pecas.push({ tipo, id, altura: PADRAO.rodabanca, supostos: ['altura'] });
  });
});

const naBancada = (p: Projeto, id: string, mudar: (b: Bancada) => void) => editar(p, c => mudar(achar(c, id) as Bancada));

export const adicionarRecorte = (p: Projeto, id: string, tipo: Recorte['tipo']) => naBancada(p, id, b => {
  b.recortes.push({ tipo, formato: 'retangular', ...PADRAO[tipo], posicao: b.largura / 2, supostos: ['largura', 'profundidade', 'posicao'] });
});
export const removerRecorte = (p: Projeto, id: string, i: number) => naBancada(p, id, b => { b.recortes.splice(i, 1); });
export const mudarRecorte = (p: Projeto, id: string, i: number, m: Partial<Omit<Recorte, 'supostos'>>) => naBancada(p, id, b => {
  const r = b.recortes[i];
  // Trocar o tipo traz as medidas padrão do novo tipo, se ninguém tinha informado as antigas.
  if (m.tipo && m.tipo !== r.tipo && r.supostos.includes('largura')) Object.assign(r, PADRAO[m.tipo]);
  Object.assign(r, m);
  for (const campo of Object.keys(m)) tirarSuposto(r, campo);
});

/** "Está certo": a medida suposta passa a valer, e a cota aparece no 3D. */
export const confirmarTudo = (p: Projeto) => editar(p, c => {
  c.supostos = [];
  for (const q of c.pecas) { q.supostos = []; if (q.tipo === 'bancada') for (const r of q.recortes) r.supostos = []; }
});
export const temSuposto = (p: Projeto) =>
  [p, ...p.pecas, ...p.pecas.flatMap(q => (q.tipo === 'bancada' ? q.recortes : []))].some(o => o.supostos.length > 0);
