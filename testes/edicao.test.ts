import { describe, expect, it } from 'vitest';
import { bancadas, conferir } from '../src/compartilhado/disposicao';
import * as ed from '../src/compartilhado/edicao';
import { diogo, saoGabriel, testeEmL } from '../src/compartilhado/exemplos';
import type { Projeto } from '../src/compartilhado/projeto';
import { lerCm, lerReais } from '../src/compartilhado/valores';

const lugares = (p: Projeto) => bancadas(p).map(b => [b.largura, b.posicao.distancia]);

describe('conferência', () => {
  it('mudar a largura empurra as seguintes e mantém o cooktop no meio', () => {
    const p = ed.mudarMedida(saoGabriel, 'b92', 'largura', 100);
    expect(lugares(p)).toEqual([[50, 0], [100, 50], [128, 150]]);
    expect(bancadas(p)[1].recortes[0].posicao).toBe(50);
    expect(conferir(p)).toEqual([]);
    expect(lugares(saoGabriel)).toEqual([[50, 0], [92, 50], [128, 142]]);
  });
  it('troca de lugar com a vizinha e ignora as pontas', () => {
    expect(lugares(ed.trocarOrdem(saoGabriel, 'b50', 1))).toEqual([[50, 92], [92, 0], [128, 142]]);
    expect(ed.trocarOrdem(saoGabriel, 'b50', -1)).toEqual(saoGabriel);
  });
  it('churrasqueira passa para a direita', () => {
    let p: Projeto = diogo;
    p = ed.trocarOrdem(ed.trocarOrdem(p, 'churrasqueira', 1), 'churrasqueira', 1);
    expect(lugares(p)).toEqual([[60, 0], [135, 60]]);
    expect(conferir(p)).toEqual([]);
  });
  it('profundidade do canto move a lateral do L', () => {
    const p = ed.mudarMedida(testeEmL, 'fundo', 'profundidade', 55);
    expect(bancadas(p)[1].posicao.distancia).toBe(55);
  });
  it('remover fecha o vão; adicionar vai para o fim', () => {
    expect(lugares(ed.remover(saoGabriel, 'b92'))).toEqual([[50, 0], [128, 50]]);
    expect(lugares(ed.adicionar(saoGabriel, 'bancada')).at(-1)).toEqual([100, 270]);
  });
  it('mudar de parede transforma o reto em L sem sobrepor', () => {
    const p = ed.mudarParede(saoGabriel, 'b50', 'direita');
    expect(lugares(p)).toEqual([[50, 60], [92, 0], [128, 92]]);
    expect(conferir(p)).toEqual([]);
  });
  it('confirmar tira os supostos', () => {
    expect(ed.temSuposto(saoGabriel)).toBe(true);
    expect(ed.temSuposto(ed.confirmarTudo(saoGabriel))).toBe(false);
  });
});

it.each([['2000', 2000], ['2.000', 2000], ['R$ 2.000,50', 2000.5], ['10,600', 10600], ['1800.5', 1800.5], ['1.234.567,89', 1234567.89], ['', null], ['a combinar', null]])('valor %s', (t, v) => {
  expect(lerReais(t)).toBe(v);
});
it.each([['17,5', 17.5], ['60', 60], ['', null], ['abc', null], ['-3', null]])('medida %s', (t, v) => { expect(lerCm(t)).toBe(v); });
