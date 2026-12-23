import { describe, expect, it } from 'vitest';
import { bancadas, bordasLivres, conferir, ladosAbertos, larguraFundo } from '../src/compartilhado/disposicao';
import { diogo, saoGabriel, testeEmL } from '../src/compartilhado/exemplos';
import { type Churrasqueira, Desenho } from '../src/compartilhado/projeto';

const copia = (p: Desenho): Desenho => structuredClone(p);

describe('exemplos', () => {
  it.each([['Diogo', diogo], ['São Gabriel', saoGabriel], ['L', testeEmL]])('%s segue o schema e não tem avisos', (_, p) => {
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
