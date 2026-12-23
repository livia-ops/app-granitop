import { describe, expect, it } from 'vitest';
import { distribuir, embolado, fixar, girarNaPlanta, planta, bancadas, bordasLivres, conferir, ladosAbertos, larguraFundo } from '../src/compartilhado/disposicao';
import { balcao, diogo, ilha, lavatorio, saoGabriel, soleiras, testeEmL, tumulo } from '../src/compartilhado/exemplos';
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
    for (const l of [[saoGabriel, lavatorio, ilha], [saoGabriel, { ...lavatorio, lugar: 'direita' as const }, { ...ilha, lugar: 'esquerda' as const }], [{ ...saoGabriel, lugar: 'ilha' as const }, lavatorio], [saoGabriel, { ...lavatorio, lugar: 'fundo' as const }]]) {
      const { itens } = planta(l);
      expect(itens.map(q => q.desenho)).toEqual(l);
      expect(embolado(itens)).toBe(false);
      expect(Math.min(...itens.map(q => q.x), ...itens.map(q => q.z))).toBe(0);
      // Fixar os lugares não muda nada na tela.
      expect(planta(fixar(itens)).itens.map(({ x, z, w, d }) => [x, z, w, d])).toEqual(itens.map(({ x, z, w, d }) => [x, z, w, d]));
    }
  });
  it('balcão mais alto pode avançar sobre a bancada, mas não da mesma altura', () => {
    const cozinha: Desenho = { ...saoGabriel, ambiente: { x: 0, z: 0, frente: 'frente' } };
    const { itens, paredes } = planta([balcao, cozinha]);
    expect(itens.map(q => q.z)).toEqual([0, 25]);
    expect(paredes.fundo).toBe(false);
    expect(embolado(itens)).toBe(false);
    expect(embolado(planta([{ ...balcao, alturaBancada: 90 }, cozinha]).itens)).toBe(true);
  });
  it('quatro giros voltam ao começo', () => {
    const [q] = planta([saoGabriel]).itens;
    expect(girarNaPlanta(q)).toMatchObject({ w: 60, d: 270, frente: 'esquerda' });
    expect([1, 2, 3, 4].reduce(girarNaPlanta, q)).toEqual(q);
  });
  it('rodabanca salva sem lados continua abrindo', () => {
    const antigo = { cliente: '', valor: null, desenhos: [{ ...testeEmL, pecas: testeEmL.pecas.map(q => { const { lados: _, ...o } = q as { lados?: unknown }; return q.tipo === 'rodabanca' ? o : q; }) }] };
    expect(Projeto.parse(antigo).desenhos).toEqual([testeEmL]);
  });
  it('projeto salvo antes de existir o lugar continua abrindo', () => {
    const antigo = { cliente: 'Ana', valor: 1, desenhos: [saoGabriel, lavatorio].map(({ lugar: _, ambiente: _a, ...d }) => d) };
    expect(Projeto.parse(antigo).desenhos.map(d => d.lugar)).toEqual(['fundo', 'esquerda']);
    expect(Projeto.safeParse({ desenhos: [null] }).success).toBe(false);
  });
});
