import { daBancada, ehVolume, volumes, type Volume } from './disposicao';
import { type Bancada, type Desenho, type Fechamento, PADRAO, type Peca, type Pedra, type Recorte } from './projeto';

/** Mudanças feitas na conferência. Nenhuma altera o projeto recebido. */

type Parede = Volume['posicao']['parede'];
const naParede = (p: Desenho, parede: Parede) =>
  volumes(p).filter(v => v.posicao.parede === parede).sort((a, b) => a.posicao.distancia - b.posicao.distancia);

function editar(p: Desenho, mudar: (c: Desenho) => void) {
  const c = structuredClone(p);
  mudar(c);
  return c;
}
const achar = (p: Desenho, id: string) => p.pecas.find(q => q.id === id)!;
const tirarSuposto = (o: { supostos: string[] }, campo: string) => { o.supostos = o.supostos.filter(s => s !== campo); };

/** Profundidade da peça do fundo que ocupa o canto daquela lateral. */
function canto(p: Desenho, parede: Parede) {
  const fundo = naParede(p, 'fundo');
  return (parede === 'fundo' ? 0 : (parede === 'esquerda' ? fundo[0] : fundo.at(-1))?.profundidade) ?? 0;
}
function fimDaParede(p: Desenho, parede: Parede) {
  const ultima = naParede(p, parede).at(-1);
  return ultima ? ultima.posicao.distancia + ultima.largura : canto(p, parede);
}
/** Empurra (ou puxa) as peças seguintes da mesma parede, para não sobrepor nem abrir vão. */
function empurrar(p: Desenho, parede: Parede, depoisDe: number, delta: number, menos?: string) {
  for (const v of naParede(p, parede)) if (v.id !== menos && v.posicao.distancia >= depoisDe - 0.01) v.posicao.distancia = Math.max(0, v.posicao.distancia + delta);
}
/** Se a profundidade do canto mudou, as laterais acompanham. */
function comCantos(p: Desenho, mudar: () => void) {
  const antes = { esquerda: canto(p, 'esquerda'), direita: canto(p, 'direita') };
  mudar();
  for (const lado of ['esquerda', 'direita'] as const) empurrar(p, lado, 0, canto(p, lado) - antes[lado]);
}

export const mudarMedida = (p: Desenho, id: string, campo: 'largura' | 'profundidade' | 'altura', valor: number) => editar(p, c => {
  const q = achar(c, id);
  if (daBancada(q)) return;
  tirarSuposto(q, campo);
  if (campo === 'altura') { q.altura = valor; return; }
  if (!ehVolume(q)) return;
  const placas = c.pecas.filter((o): o is Fechamento => o.tipo === 'fechamento' && o.bancada === id);
  if (campo === 'profundidade') {
    for (const f of placas) if (f.sentido === 'lateral' && f.largura === q.profundidade) f.largura = valor;
    for (const o of c.pecas) if (o.tipo === 'prateleira' && o.bancada === id && o.profundidade === q.profundidade) o.profundidade = valor;
    comCantos(c, () => { q.profundidade = valor; });
    return;
  }
  const antes = q.largura;
  empurrar(c, q.posicao.parede, q.posicao.distancia + antes, valor - antes, id);
  q.largura = valor;
  // A placa da ponta direita e a que cobre a frente toda acompanham a bancada.
  for (const f of placas) {
    if (f.sentido === 'frontal' && f.posicao === 0 && f.largura === antes) f.largura = valor;
    if (f.sentido === 'lateral' && Math.abs(f.posicao + f.espessura - antes) < 0.01) f.posicao = Math.max(0, valor - f.espessura);
  }
  // Recorte que estava no meio continua no meio.
  if (q.tipo === 'bancada') for (const r of q.recortes) if (Math.abs(r.posicao - antes / 2) < 1) r.posicao = valor / 2;
});

/** Troca a peça de lugar com a vizinha da mesma parede. */
export const trocarOrdem = (p: Desenho, id: string, passo: -1 | 1) => editar(p, c => {
  const q = volumes(c).find(v => v.id === id)!, fila = naParede(c, q.posicao.parede), i = fila.indexOf(q);
  const [a, b] = passo === 1 ? [q, fila[i + 1]] : [fila[i - 1], q];
  if (!a || !b) return;
  comCantos(c, () => {
    const inicio = a.posicao.distancia, vao = b.posicao.distancia - (inicio + a.largura);
    b.posicao.distancia = inicio;
    a.posicao.distancia = inicio + b.largura + vao;
  });
});

export const mudarParede = (p: Desenho, id: string, parede: Parede) => editar(p, c => {
  const q = volumes(c).find(v => v.id === id)!;
  if (q.posicao.parede === parede) return;
  tirarSuposto(q, 'posicao');
  comCantos(c, () => {
    empurrar(c, q.posicao.parede, q.posicao.distancia + q.largura, -q.largura, id);
    const resto = { ...c, pecas: c.pecas.filter(o => o !== q) };
    q.posicao = { parede, distancia: fimDaParede(resto, parede) };
  });
});

export const remover = (p: Desenho, id: string) => editar(p, c => {
  const q = achar(c, id);
  comCantos(c, () => {
    if (ehVolume(q)) empurrar(c, q.posicao.parede, q.posicao.distancia + q.largura, -q.largura, id);
    c.pecas = c.pecas.filter(o => o !== q && !(daBancada(o) && o.bancada === id));
  });
});

function idNovo(p: Desenho) {
  let n = p.pecas.length + 1;
  while (p.pecas.some(q => q.id === `p${n}`)) n++;
  return `p${n}`;
}

export const adicionar = (p: Desenho, tipo: Exclude<Peca['tipo'], 'fechamento' | 'prateleira'>) => editar(p, c => {
  const id = idNovo(c), pedra = 0, posicao = { parede: 'fundo' as const, distancia: fimDaParede(c, 'fundo') };
  comCantos(c, () => {
    if (tipo === 'bancada') c.pecas.push({ tipo, id, largura: 100, profundidade: PADRAO.profundidade, altura: PADRAO.espessura, posicao, recortes: [], pedra, supostos: ['largura', 'profundidade', 'altura'] });
    if (tipo === 'churrasqueira') c.pecas.push({ tipo, id, ...PADRAO.churrasqueira, posicao, pedra, supostos: ['largura', 'profundidade', 'altura'] });
    // Soltas no chão, com um vão entre elas.
    const solta = { parede: 'fundo' as const, distancia: posicao.distancia + (posicao.distancia ? 50 : 0) };
    if (tipo === 'soleira') c.pecas.push({ tipo, id, ...PADRAO.soleira, posicao: solta, pedra, supostos: ['largura', 'profundidade', 'altura'] });
    if (tipo === 'tumulo') c.pecas.push({ tipo, id, ...PADRAO.tumulo, cruz: false, posicao: solta, pedra, supostos: ['largura', 'profundidade', 'altura', 'cabeceira', 'cruz'] });
    if (tipo === 'saia') c.pecas.push({ tipo, id, altura: PADRAO.saia, lados: ['frente', 'esquerda', 'direita'], pedra, supostos: ['altura'] });
    if (tipo === 'rodabanca') c.pecas.push({ tipo, id, altura: PADRAO.rodabanca, lados: [], pedra, supostos: ['altura'] });
  });
});

const naBancada = (p: Desenho, id: string, mudar: (b: Bancada) => void) => editar(p, c => mudar(achar(c, id) as Bancada));

export const adicionarRecorte = (p: Desenho, id: string, tipo: Recorte['tipo']) => naBancada(p, id, b => {
  b.recortes.push({ tipo, formato: 'retangular', ...PADRAO[tipo], posicao: b.largura / 2, supostos: ['largura', 'profundidade', 'posicao'] });
});
export const removerRecorte = (p: Desenho, id: string, i: number) => naBancada(p, id, b => { b.recortes.splice(i, 1); });
export const mudarRecorte = (p: Desenho, id: string, i: number, m: Partial<Omit<Recorte, 'supostos'>>) => naBancada(p, id, b => {
  const r = b.recortes[i];
  // Trocar o tipo traz as medidas padrão do novo tipo, se ninguém tinha informado as antigas.
  if (m.tipo && m.tipo !== r.tipo && r.supostos.includes('largura')) Object.assign(r, PADRAO[m.tipo]);
  Object.assign(r, m);
  for (const campo of Object.keys(m)) tirarSuposto(r, campo);
});

/** "Está certo": a medida suposta passa a valer. */
export const confirmarTudo = (p: Desenho) => editar(p, c => {
  c.supostos = [];
  for (const q of c.pedras) q.supostos = [];
  for (const q of c.pecas) { q.supostos = []; if (q.tipo === 'bancada') for (const r of q.recortes) r.supostos = []; }
});
export const temSuposto = (p: Desenho) =>
  [p, ...p.pedras, ...p.pecas, ...p.pecas.flatMap(q => (q.tipo === 'bancada' ? q.recortes : []))].some(o => o.supostos.length > 0);

/** Muda campos simples de uma peça, sem mexer nas vizinhas. */
export const mudarPeca = (p: Desenho, id: string, m: { pedra?: number; cabeceira?: number; cruz?: boolean; altura?: number; profundidade?: number } & Partial<Pick<Fechamento, 'sentido' | 'posicao' | 'largura' | 'espessura'>> & { lados?: ('frente' | 'esquerda' | 'direita')[] }) => editar(p, c => {
  const q = achar(c, id);
  // Placa da ponta direita continua na ponta quando a espessura muda.
  if (q.tipo === 'fechamento' && m.espessura !== undefined && lugarDaPlaca(q, achar(c, q.bancada) as Bancada) === 'direita') q.posicao += q.espessura - m.espessura;
  Object.assign(q, m);
  for (const campo of Object.keys(m)) tirarSuposto(q, campo);
});

export type LugarPlaca = 'esquerda' | 'direita' | 'meio' | 'frente';
export const lugarDaPlaca = (f: Fechamento, b: Bancada): LugarPlaca =>
  f.sentido === 'frontal' ? 'frente' : f.posicao === 0 ? 'esquerda' : Math.abs(f.posicao + f.espessura - b.largura) < 0.01 ? 'direita' : 'meio';

function porPlaca(b: Bancada, lugar: LugarPlaca, espessura: number) {
  if (lugar === 'frente') return { sentido: 'frontal' as const, posicao: 0, largura: b.largura };
  const posicao = { esquerda: 0, direita: b.largura - espessura, meio: Math.round((b.largura - espessura) / 2) }[lugar];
  return { sentido: 'lateral' as const, posicao: Math.max(0, posicao), largura: b.profundidade };
}
export const moverPlaca = (p: Desenho, id: string, lugar: LugarPlaca) => editar(p, c => {
  const f = achar(c, id) as Fechamento;
  Object.assign(f, porPlaca(achar(c, f.bancada) as Bancada, lugar, f.espessura));
  tirarSuposto(f, 'posicao');
});
/** Põe a placa na primeira ponta livre da bancada. */
export const adicionarFechamento = (p: Desenho, bancada: string) => editar(p, c => {
  const b = achar(c, bancada) as Bancada;
  const usados = c.pecas.filter((q): q is Fechamento => q.tipo === 'fechamento' && q.bancada === bancada).map(f => lugarDaPlaca(f, b));
  const lugar = (['direita', 'esquerda', 'meio'] as const).find(l => !usados.includes(l)) ?? 'meio';
  c.pecas.push({ tipo: 'fechamento', id: idNovo(c), bancada, ...porPlaca(b, lugar, PADRAO.espessura), espessura: PADRAO.espessura, pedra: b.pedra, supostos: ['posicao', 'espessura'] });
});

/** Só uma por bancada. */
export const adicionarPrateleira = (p: Desenho, bancada: string) => editar(p, c => {
  const b = achar(c, bancada) as Bancada;
  c.pecas.push({ tipo: 'prateleira', id: idNovo(c), bancada, ...PADRAO.prateleira, profundidade: b.profundidade, pedra: b.pedra, supostos: ['altura', 'profundidade', 'espessura'] });
});

export const mudarPedra = (p: Desenho, i: number, m: Partial<Omit<Pedra, 'supostos'>>) => editar(p, c => {
  Object.assign(c.pedras[i], m);
  for (const campo of Object.keys(m)) tirarSuposto(c.pedras[i], campo);
});
export const adicionarPedra = (p: Desenho) => editar(p, c => { c.pedras.push({ nome: '', acabamento: 'polido', supostos: ['acabamento'] }); });
/** As peças da cor removida passam para a primeira cor. */
export const removerPedra = (p: Desenho, i: number) => editar(p, c => {
  c.pedras.splice(i, 1);
  for (const q of c.pecas) q.pedra = q.pedra === i ? 0 : q.pedra - (q.pedra > i ? 1 : 0);
});
