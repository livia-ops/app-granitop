import type { Ambiente, Bancada, Churrasqueira, Desenho, Fechamento, Peca, Prateleira, Soleira, Tumulo } from './projeto';

/** Contas de encaixe entre as peças, em cm e sem Three.js, para poderem ser testadas. */

export type Volume = Bancada | Churrasqueira | Soleira | Tumulo;
export type Ret = { x0: number; x1: number; z0: number; z1: number };
export type Trecho = [number, number];

const FOLGA = 1;

/** Peças que ocupam lugar próprio. As outras acompanham uma bancada. */
export const ehVolume = (q: Peca): q is Volume => q.tipo === 'bancada' || q.tipo === 'churrasqueira' || q.tipo === 'soleira' || q.tipo === 'tumulo';
export const volumes = (p: Desenho) => p.pecas.filter(ehVolume);
/** Soleira e túmulo não usam a altura da bancada nem a parede de trás. */
export const temBancada = (p: Pick<Desenho, 'pecas'>) => p.pecas.some(q => q.tipo === 'bancada' || q.tipo === 'churrasqueira');
export const bancadas = (p: Desenho) => p.pecas.filter((q): q is Bancada => q.tipo === 'bancada');

export const fechamentos = (p: Desenho, b: Bancada) => p.pecas.filter((q): q is Fechamento => q.tipo === 'fechamento' && q.bancada === b.id);

export const prateleiras = (p: Desenho, b: Bancada) => p.pecas.filter((q): q is Prateleira => q.tipo === 'prateleira' && q.bancada === b.id);

/** Peças que só existem junto de uma bancada. */
export const daBancada = (q: Peca): q is Fechamento | Prateleira => q.tipo === 'fechamento' || q.tipo === 'prateleira';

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

const nome = { cuba: 'A cuba', cooktop: 'O cooktop', tanque: 'O tanque', esculpido: 'O lavatório esculpido' } as const;
const nomePeca = { bancada: 'bancada', churrasqueira: 'churrasqueira', soleira: 'soleira', tumulo: 'túmulo' } as const;
const DISTANCIA_DO_CALOR = 40;

/** Problemas de medida que o 3D mostraria errado. */
export function conferir(p: Desenho): string[] {
  const avisos: string[] = [], W = larguraFundo(p), todos = volumes(p);
  todos.forEach((a, i) => todos.slice(i + 1).forEach(b => {
    const r = area(a, W), s = area(b, W);
    if (Math.min(r.x1, s.x1) - Math.max(r.x0, s.x0) > FOLGA && Math.min(r.z1, s.z1) - Math.max(r.z0, s.z0) > FOLGA)
      avisos.push(`Duas peças ocupam o mesmo lugar: ${nomePeca[a.tipo]} de ${a.largura} cm e ${nomePeca[b.tipo]} de ${b.largura} cm.`);
  }));
  for (const b of bancadas(p)) {
    if (fechamentos(p, b).some(f => trechoDaPlaca(f)[1] > b.largura + FOLGA || (f.sentido === 'lateral' && f.largura > b.profundidade + FOLGA)))
      avisos.push(`Um fechamento passa do tamanho da bancada de ${b.largura} cm.`);
    if (prateleiras(p, b).some(q => q.altura >= p.alturaBancada - b.altura)) avisos.push(`Uma prateleira está mais alta que a bancada de ${b.largura} cm.`);
    b.recortes.forEach((c, i) => {
      if (c.posicao - c.largura / 2 < 0 || c.posicao + c.largura / 2 > b.largura || c.profundidade > b.profundidade)
        avisos.push(`${nome[c.tipo]} não cabe na bancada de ${b.largura} cm.`);
      if (b.recortes.slice(i + 1).some(o => Math.abs(o.posicao - c.posicao) < (o.largura + c.largura) / 2))
        avisos.push(`Há recortes sobrepostos na bancada de ${b.largura} cm.`);
      if (c.tipo !== 'cuba' && c.tipo !== 'esculpido') return;
      const meio = { x0: c.posicao - c.largura / 2, x1: c.posicao + c.largura / 2, z0: 0, z1: b.profundidade };
      for (const q of vizinhas(p, b)) {
        if (q.peca.tipo !== 'churrasqueira') continue;
        const dx = Math.max(q.r.x0 - meio.x1, meio.x0 - q.r.x1, 0), dz = Math.max(q.r.z0 - meio.z1, meio.z0 - q.r.z1, 0);
        if (Math.hypot(dx, dz) < DISTANCIA_DO_CALOR) avisos.push(`${nome[c.tipo]} está a menos de ${DISTANCIA_DO_CALOR} cm da churrasqueira.`);
      }
    });
  }
  return avisos;
}

/** Área total do desenho, vista de cima. */
const tamanho = (p: Desenho) => { const W = larguraFundo(p); return { w: W, d: Math.max(...volumes(p).map(v => area(v, W).z1)) }; };

/** Escolhe o lugar dos desenhos em que ninguém informou: o maior no fundo, depois as laterais. */
export function distribuir(desenhos: Desenho[]): Desenho[] {
  const semLugar = (d: Desenho) => ({ ...d, supostos: d.supostos.filter(s => s !== 'lugar') });
  if (desenhos.length < 2) return desenhos.map(semLugar);
  const livres = desenhos.filter(d => d.supostos.includes('lugar')), novo = new Map<Desenho, Desenho['lugar']>();
  const ocupado = new Set(desenhos.filter(d => !livres.includes(d)).map(d => d.lugar));
  // Um L ou U já traz as próprias laterais, e soleira e túmulo não são de parede.
  const retos = livres.filter(d => temBancada(d) && volumes(d).every(v => v.posicao.parede === 'fundo')).sort((a, b) => larguraFundo(b) - larguraFundo(a));
  for (const d of livres) if (!retos.includes(d)) { novo.set(d, 'fundo'); ocupado.add('fundo'); }
  for (const d of retos) { const l = (['fundo', 'esquerda', 'direita'] as const).find(x => !ocupado.has(x)) ?? 'fundo'; novo.set(d, l); ocupado.add(l); }
  return desenhos.map(d => (novo.has(d) ? { ...d, lugar: novo.get(d)! } : d));
}

const VAO = 40, CORREDOR = 100;
/** Área de um desenho no ambiente, em cm e já girada. */
export type NaPlanta = Ambiente & { desenho: Desenho; w: number; d: number };
type Frente = Ambiente['frente'];

const deLado = (f: Frente) => f === 'direita' || f === 'esquerda';
function naPlanta(desenho: Desenho, a: Ambiente): NaPlanta {
  const { w, d } = tamanho(desenho);
  return { ...a, desenho, w: deLado(a.frente) ? d : w, d: deLado(a.frente) ? w : d };
}

/** Encosta nas paredes os desenhos que não têm lugar exato. */
function encostar(desenhos: Desenho[]): NaPlanta[] {
  const de = (l: Desenho['lugar']) => desenhos.filter(d => d.lugar === l).map(desenho => ({ desenho, ...tamanho(desenho) }));
  const [fundo, esquerda, direita, ilha] = [de('fundo'), de('esquerda'), de('direita'), de('ilha')];
  const soma = (f: typeof fundo) => f.reduce((t, q) => t + q.w, 0) + VAO * Math.max(f.length - 1, 0), fim = (f: typeof fundo) => Math.max(0, ...f.map(q => q.d));
  const Pe = fim(esquerda), Pd = fim(direita), meio = Math.max(ilha.length ? soma(ilha) + (Pe && CORREDOR) + (Pd && CORREDOR) : 0, Pe && Pd ? CORREDOR : 0);
  const largura = Math.max(soma(fundo), Pe + meio + Pd), z0 = fundo.length ? fim(fundo) + VAO : 0, itens: NaPlanta[] = [];
  const por = (desenho: Desenho, x: number, z: number, frente: Frente) => itens.push(naPlanta(desenho, { x, z, frente }));
  let x = (largura - soma(fundo)) / 2, z = z0;
  for (const q of fundo) { por(q.desenho, x, 0, 'frente'); x += q.w + VAO; }
  for (const q of esquerda) { por(q.desenho, 0, z, 'direita'); z += q.w + VAO; }
  z = z0;
  for (const q of direita) { por(q.desenho, largura - q.d, z, 'esquerda'); z += q.w + VAO; }
  x = (Pe + largura - Pd - soma(ilha)) / 2; z = fundo.length ? fim(fundo) + CORREDOR : 0;
  for (const q of ilha) { por(q.desenho, x, z, 'frente'); x += q.w + VAO; }
  return itens;
}

/** Todos os desenhos no mesmo ambiente, na ordem recebida e com o canto em zero. */
export function planta(desenhos: Desenho[]) {
  const fixos = desenhos.filter(d => d.ambiente).map(d => naPlanta(d, d.ambiente!));
  const aoLado = fixos.length ? Math.max(...fixos.map(q => q.x + q.w)) + CORREDOR : 0;
  const todos = [...fixos, ...encostar(desenhos.filter(d => !d.ambiente)).map(q => ({ ...q, x: q.x + aoLado }))];
  const x0 = Math.min(...todos.map(q => q.x)), z0 = Math.min(...todos.map(q => q.z));
  const itens = desenhos.map(d => { const q = todos.find(o => o.desenho === d)!; return { ...q, x: q.x - x0, z: q.z - z0 }; });
  const tem = (l: Desenho['lugar']) => !fixos.length && desenhos.some(d => d.lugar === l);
  return {
    itens, largura: Math.max(...itens.map(q => q.x + q.w)), frente: Math.max(...itens.map(q => q.z + q.d)),
    // Com lugares exatos ninguém sabe onde estão as paredes.
    paredes: { fundo: tem('fundo'), esquerda: tem('esquerda'), direita: tem('direita') },
  };
}

export const fixar = (itens: NaPlanta[]): Desenho[] => itens.map(({ desenho, x, z, frente }) => ({ ...desenho, ambiente: { x, z, frente } }));

/** Gira um quarto de volta sem sair do lugar. */
export const girarNaPlanta = (q: NaPlanta): NaPlanta => ({
  ...q, x: q.x + (q.w - q.d) / 2, z: q.z + (q.d - q.w) / 2, w: q.d, d: q.w,
  frente: ({ frente: 'esquerda', esquerda: 'tras', tras: 'direita', direita: 'frente' } as const)[q.frente],
});

/** Dois desenhos da mesma altura no mesmo lugar. Um balcão mais alto pode avançar sobre a bancada. */
export function embolado(itens: NaPlanta[]) {
  return itens.some((a, i) => itens.slice(i + 1).some(b => {
    const comum = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z));
    const limite = Math.abs(a.desenho.alturaBancada - b.desenho.alturaBancada) >= 5 ? 0.6 : 0.1;
    return comum > limite * Math.min(a.w * a.d, b.w * b.d);
  }));
}
