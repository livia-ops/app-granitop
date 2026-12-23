import type { Bancada, Churrasqueira, Desenho, Fechamento } from './projeto';

/** Contas de encaixe entre as peças, em cm e sem Three.js, para poderem ser testadas. */

export type Volume = Bancada | Churrasqueira;
export type Ret = { x0: number; x1: number; z0: number; z1: number };
export type Trecho = [number, number];

const FOLGA = 1;

export const volumes = (p: Desenho) => p.pecas.filter((q): q is Volume => q.tipo === 'bancada' || q.tipo === 'churrasqueira');
export const bancadas = (p: Desenho) => p.pecas.filter((q): q is Bancada => q.tipo === 'bancada');

export const fechamentos = (p: Desenho, b: Bancada) => p.pecas.filter((q): q is Fechamento => q.tipo === 'fechamento' && q.bancada === b.id);

/** Trecho da largura da bancada que a placa ocupa. */
export const trechoDaPlaca = (f: Fechamento): Trecho => [f.posicao, f.posicao + (f.sentido === 'lateral' ? f.espessura : f.largura)];

/** Largura da parede do fundo: é nela que a parede da direita encosta. */
export function larguraFundo(p: Desenho) {
  const fins = volumes(p).map(v => (v.posicao.parede === 'fundo' ? v.posicao.distancia + v.largura : v.profundidade));
  return Math.max(...fins);
}

/** Área ocupada vista de cima. x cresce para a direita, z cresce da parede do fundo para a frente. */
export function area(v: Volume, W: number): Ret {
  const a = v.posicao.distancia, b = a + v.largura, d = v.profundidade;
  if (v.posicao.parede === 'fundo') return { x0: a, x1: b, z0: 0, z1: d };
  if (v.posicao.parede === 'esquerda') return { x0: 0, x1: d, z0: a, z1: b };
  return { x0: W - d, x1: W, z0: a, z1: b };
}

/** Passa uma área para o sistema da peça: x da esquerda para a direita de quem a olha de frente, z da parede para fora. */
export function paraLocal(v: Volume, r: Ret, W: number): Ret {
  const a = v.posicao.distancia, b = a + v.largura;
  if (v.posicao.parede === 'fundo') return { x0: r.x0 - a, x1: r.x1 - a, z0: r.z0, z1: r.z1 };
  if (v.posicao.parede === 'esquerda') return { x0: b - r.z1, x1: b - r.z0, z0: r.x0, z1: r.x1 };
  return { x0: r.z0 - a, x1: r.z1 - a, z0: W - r.x1, z1: W - r.x0 };
}

export function subtrair(base: Trecho, cobertos: Trecho[]): Trecho[] {
  let livres: Trecho[] = [base];
  for (const [a, b] of cobertos)
    livres = livres.flatMap(([i, f]): Trecho[] => (b <= i || a >= f ? [[i, f]] : [[i, Math.max(i, a)], [Math.min(f, b), f]]));
  return livres.filter(([i, f]) => f - i > FOLGA);
}

const perto = (a: number, b: number) => Math.abs(a - b) <= FOLGA;

function vizinhas(p: Desenho, v: Volume) {
  const W = larguraFundo(p);
  return volumes(p).filter(o => o !== v).map(peca => ({ peca, r: paraLocal(v, area(peca, W), W) }));
}

/** Partes de cada borda da peça que não encostam em outra peça nem numa parede lateral. */
export function bordasLivres(p: Desenho, v: Volume) {
  const W = larguraFundo(p), viz = vizinhas(p, v), L = v.largura, D = v.profundidade;
  const lado = (toca: (r: Ret) => boolean) => viz.filter(o => toca(o.r)).map((o): Trecho => [o.r.z0, o.r.z1]);
  const encosta = paredesNasPontas(p, v, W);
  return {
    frente: subtrair([0, L], viz.filter(o => perto(o.r.z0, D)).map((o): Trecho => [o.r.x0, o.r.x1])),
    esquerda: encosta.esquerda ? [] : subtrair([0, D], lado(r => perto(r.x1, 0))),
    direita: encosta.direita ? [] : subtrair([0, D], lado(r => perto(r.x0, L))),
  };
}

/** Só há parede lateral no projeto quando alguma peça encosta nela. */
export function paredesNasPontas(p: Desenho, v: Volume, W = larguraFundo(p)) {
  const tem = (q: 'esquerda' | 'direita') => volumes(p).some(o => o.posicao.parede === q);
  const { parede, distancia } = v.posicao, fim = distancia + v.largura;
  if (parede === 'fundo') return { esquerda: tem('esquerda') && perto(distancia, 0), direita: tem('direita') && perto(fim, W) };
  const fundo = perto(distancia, 0);
  return parede === 'esquerda' ? { esquerda: false, direita: fundo } : { esquerda: fundo, direita: false };
}

/** A churrasqueira não tem parede do lado que encosta na bancada. */
export function ladosAbertos(p: Desenho, c: Churrasqueira) {
  const viz = vizinhas(p, c).filter(o => o.peca.tipo === 'bancada' && o.r.z0 < c.profundidade && o.r.z1 > 0);
  return { esquerda: viz.some(o => perto(o.r.x1, 0)), direita: viz.some(o => perto(o.r.x0, c.largura)) };
}

const nome = { cuba: 'A cuba', cooktop: 'O cooktop', tanque: 'O tanque' } as const;
const DISTANCIA_DO_CALOR = 40;

/** Problemas de medida que o 3D mostraria errado. */
export function conferir(p: Desenho): string[] {
  const avisos: string[] = [], W = larguraFundo(p), todos = volumes(p);
  todos.forEach((a, i) => todos.slice(i + 1).forEach(b => {
    const r = area(a, W), s = area(b, W);
    if (Math.min(r.x1, s.x1) - Math.max(r.x0, s.x0) > FOLGA && Math.min(r.z1, s.z1) - Math.max(r.z0, s.z0) > FOLGA)
      avisos.push(`Duas peças ocupam o mesmo lugar: ${a.tipo} de ${a.largura} cm e ${b.tipo} de ${b.largura} cm.`);
  }));
  for (const b of bancadas(p)) {
    if (fechamentos(p, b).some(f => trechoDaPlaca(f)[1] > b.largura + FOLGA || (f.sentido === 'lateral' && f.largura > b.profundidade + FOLGA)))
      avisos.push(`Um fechamento passa do tamanho da bancada de ${b.largura} cm.`);
    b.recortes.forEach((c, i) => {
      if (c.posicao - c.largura / 2 < 0 || c.posicao + c.largura / 2 > b.largura || c.profundidade > b.profundidade)
        avisos.push(`${nome[c.tipo]} não cabe na bancada de ${b.largura} cm.`);
      if (b.recortes.slice(i + 1).some(o => Math.abs(o.posicao - c.posicao) < (o.largura + c.largura) / 2))
        avisos.push(`Há recortes sobrepostos na bancada de ${b.largura} cm.`);
      if (c.tipo !== 'cuba') return;
      const meio = { x0: c.posicao - c.largura / 2, x1: c.posicao + c.largura / 2, z0: 0, z1: b.profundidade };
      for (const q of vizinhas(p, b)) {
        if (q.peca.tipo !== 'churrasqueira') continue;
        const dx = Math.max(q.r.x0 - meio.x1, meio.x0 - q.r.x1, 0), dz = Math.max(q.r.z0 - meio.z1, meio.z0 - q.r.z1, 0);
        if (Math.hypot(dx, dz) < DISTANCIA_DO_CALOR) avisos.push(`A cuba está a menos de ${DISTANCIA_DO_CALOR} cm da churrasqueira.`);
      }
    });
  }
  return avisos;
}
