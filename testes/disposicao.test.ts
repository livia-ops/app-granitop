import { describe, expect, it } from 'vitest';
import { distribuir, planta, bancadas, bordasLivres, conferir, ladosAbertos, larguraFundo } from '../src/compartilhado/disposicao';
import { diogo, ilha, lavatorio, saoGabriel, soleiras, testeEmL, tumulo } from '../src/compartilhado/exemplos';
import { type Churrasqueira, Desenho, Projeto } from '../src/compartilhado/projeto';

const copia = (p: Desenho): Desenho => structuredClone(p);

describe('exemplos', () => {
  it.each([['Diogo', diogo], ['São Gabriel', saoGabriel], ['L', testeEmL], ['Lavatório', lavatorio], ['Ilha', ilha], ['Túmulo', tumulo], ['Soleiras', soleiras]])('%s segue o schema e não tem avisos', (_, p) => {
    expect(Desenho.parse(p)).toEqual(p);
    expect(conferir(p)).toEqual([]);
  });

  it('Diogo: 195 cm de bancada ao lado da churrasqueira', () => {
    expect(bancadas(diogo).map(b => b.largura)).toEqual([60, 135]);
    expect(larguraFundo(diogo)).toBe(64 + 195);
    expect(ladosAbertos(diogo, diogo.pecas[0] as Churrasqueira)).toEqual({ esquerda: false, direita: true });
  });

  it('São Gabriel: reto, 270 cm', () => {
    expect(larguraFundo(saoGabriel)).toBe(270);
    expect(bancadas(saoGabriel).every(b => b.posicao.parede === 'fundo')).toBe(true);
  });
});

describe('bordas livres', () => {
  it('não põe saia entre bancadas vizinhas', () => {
    const [a, b, c] = bancadas(saoGabriel).map(x => bordasLivres(saoGabriel, x));
    expect([a.esquerda, a.direita]).toEqual([[[0, 60]], []]);
    expect([b.esquerda, b.direita]).toEqual([[], []]);
    expect([c.esquerda, c.direita]).toEqual([[], [[0, 60]]]);
  });

  it('no L, a frente do fundo começa depois da peça lateral', () => {
    const [fundo, lateral] = bancadas(testeEmL).map(x => bordasLivres(testeEmL, x));
    expect(fundo.frente).toEqual([[60, 200]]);
    expect(fundo.esquerda).toEqual([]);
    expect(lateral.frente).toEqual([[0, 110]]);
    expect(lateral.esquerda).toEqual([[0, 60]]);
    expect(lateral.direita).toEqual([]);
  });

  it('o L para a direita é o espelho do L para a esquerda', () => {
    const p = copia(testeEmL);
    bancadas(p)[1].posicao.parede = 'direita';
    const [fundo, lateral] = bancadas(p).map(x => bordasLivres(p, x));
    expect(fundo.frente).toEqual([[0, 140]]);
    expect(fundo.direita).toEqual([]);
    expect(lateral.esquerda).toEqual([]);
    expect(lateral.direita).toEqual([[0, 60]]);
  });
});

describe('avisos', () => {
  it('fechamento fora da bancada', () => {
    const p = copia(testeEmL);
    for (const q of p.pecas) if (q.id === 'pe-fundo' && q.tipo === 'fechamento') q.posicao = 210;
    expect(conferir(p)).toEqual(['Um fechamento passa do tamanho da bancada de 200 cm.']);
  });
  it('cuba perto do calor', () => {
    const p = copia(diogo);
    bancadas(p)[1].recortes = [];
    bancadas(p)[0].recortes = [{ tipo: 'cuba', formato: 'retangular', largura: 46, profundidade: 34, posicao: 30, supostos: [] }];
    expect(conferir(p)).toEqual(['A cuba está a menos de 40 cm da churrasqueira.']);
  });
  it('recorte maior que a peça e peças sobrepostas', () => {
    const p = copia(saoGabriel);
    bancadas(p)[1].recortes[0].posicao = 10;
    bancadas(p)[2].posicao.distancia = 100;
    expect(conferir(p)).toHaveLength(2);
  });
});

describe('tudo junto', () => {
  const semLugar = (d: Desenho): Desenho => ({ ...d, lugar: 'fundo', supostos: ['lugar'] });
  it('distribui só o que ninguém informou, com o maior no fundo', () => {
    const lugares = (l: Desenho[]) => distribuir(l).map(d => d.lugar);
    expect(lugares([lavatorio, saoGabriel, ilha].map(semLugar))).toEqual(['direita', 'fundo', 'esquerda']);
    expect(lugares([semLugar(lavatorio), ilha, { ...saoGabriel, lugar: 'direita' }])).toEqual(['fundo', 'ilha', 'direita']);
    expect(distribuir([semLugar(lavatorio)])[0].supostos).toEqual([]);
  });
  it('nenhum desenho fica em cima do outro', () => {
    const tamanho = { [saoGabriel.nome]: [270, 60], [lavatorio.nome]: [140, 50], [ilha.nome]: [160, 80] } as Record<string, number[]>;
    for (const l of [[saoGabriel, lavatorio, ilha], [saoGabriel, { ...lavatorio, lugar: 'direita' as const }, { ...ilha, lugar: 'esquerda' as const }], [{ ...saoGabriel, lugar: 'ilha' as const }, lavatorio], [saoGabriel, { ...lavatorio, lugar: 'fundo' as const }]]) {
      const { itens, largura } = planta(l);
      const areas = itens.map(({ desenho, x, z, giro }) => { const [w, d] = tamanho[desenho.nome]; return giro === 0 ? [x, x + w, z, z + d] : giro === 1 ? [x, x + d, z - w, z] : [x - d, x, z, z + w]; });
      areas.forEach((a, i) => { expect(a[0]).toBeGreaterThanOrEqual(0); expect(a[1]).toBeLessThanOrEqual(largura); areas.slice(i + 1).forEach(b => expect(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]).toBe(true)); });
    }
  });
  it('projeto salvo antes de existir o lugar continua abrindo', () => {
    const antigo = { cliente: 'Ana', valor: 1, desenhos: [saoGabriel, lavatorio].map(({ lugar: _, ...d }) => d) };
    expect(Projeto.parse(antigo).desenhos.map(d => d.lugar)).toEqual(['fundo', 'esquerda']);
    expect(Projeto.safeParse({ desenhos: [null] }).success).toBe(false);
  });
});
