import { type Desenho, PADRAO } from './projeto';

const cuba = (posicao: number) => ({ tipo: 'cuba' as const, formato: 'retangular' as const, ...PADRAO.cuba, posicao, supostos: ['largura', 'profundidade', 'posicao'] });
const cooktop = (posicao: number) => ({ tipo: 'cooktop' as const, formato: 'retangular' as const, ...PADRAO.cooktop, posicao, supostos: ['largura', 'profundidade', 'posicao'] });

/** "60×60 + 135×60 com churrasqueira aérea, verde escovado, R$ 2.000, Diogo" */
export const diogo: Desenho = {
  nome: 'Churrasqueira',
  lugar: 'fundo', ambiente: null,
  pedras: [{ nome: 'Verde', acabamento: 'escovado', supostos: [] }],
  alturaBancada: PADRAO.alturaBancada,
  supostos: ['alturaBancada'],
  pecas: [
    { tipo: 'churrasqueira', id: 'churrasqueira', pedra: 0, ...PADRAO.churrasqueira, posicao: { parede: 'fundo', distancia: 0 }, supostos: ['largura', 'profundidade', 'altura'] },
    { tipo: 'bancada', id: 'b60', pedra: 0, largura: 60, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 64 }, recortes: [], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b135', pedra: 0, largura: 135, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 124 }, recortes: [cuba(67.5)], supostos: ['altura'] },
    { tipo: 'saia', id: 'saia', pedra: 0, altura: PADRAO.saia, lados: ['frente', 'direita'], supostos: ['altura', 'lados'] },
  ],
};

/** "50 + 92 + 128 × 60, pia e cooktop, São Gabriel" */
export const saoGabriel: Desenho = {
  nome: 'Cozinha',
  lugar: 'fundo', ambiente: null,
  pedras: [{ nome: 'São Gabriel', acabamento: 'polido', supostos: ['acabamento'] }],
  alturaBancada: PADRAO.alturaBancada,
  supostos: ['alturaBancada'],
  pecas: [
    { tipo: 'bancada', id: 'b50', pedra: 0, largura: 50, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 0 }, recortes: [], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b92', pedra: 0, largura: 92, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 50 }, recortes: [cooktop(46)], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b128', pedra: 0, largura: 128, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 142 }, recortes: [cuba(64)], supostos: ['altura'] },
    { tipo: 'saia', id: 'saia', pedra: 0, altura: PADRAO.saia, lados: ['frente', 'esquerda', 'direita'], supostos: ['altura', 'lados'] },
  ],
};

/** Não é um pedido real: exercita L, rodabanca, duas cores e fechamentos. */
export const testeEmL: Desenho = {
  nome: 'Teste em L',
  lugar: 'fundo', ambiente: null,
  pedras: [{ nome: 'Branco Siena', acabamento: 'polido', supostos: [] }, { nome: 'Preto São Gabriel', acabamento: 'polido', supostos: [] }],
  alturaBancada: PADRAO.alturaBancada,
  supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'fundo', pedra: 0, largura: 200, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 0 }, recortes: [cuba(130)], supostos: [] },
    { tipo: 'bancada', id: 'lateral', pedra: 0, largura: 110, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'esquerda', distancia: 60 }, recortes: [cooktop(50)], supostos: [] },
    { tipo: 'saia', id: 'saia', pedra: 1, altura: 8, lados: ['frente', 'esquerda', 'direita'], supostos: [] },
    { tipo: 'rodabanca', id: 'rodabanca', pedra: 1, altura: 10, lados: [], supostos: [] },
    { tipo: 'fechamento', id: 'pe-fundo', bancada: 'fundo', sentido: 'lateral', posicao: 198, largura: 60, espessura: 2, pedra: 1, supostos: [] },
    { tipo: 'fechamento', id: 'pe-lateral', bancada: 'lateral', sentido: 'lateral', posicao: 0, largura: 60, espessura: 2, pedra: 1, supostos: [] },
  ],
};

const preto = { nome: 'Preto São Gabriel', acabamento: 'polido' as const, supostos: [] };
/** Segue a foto de um lavatório pronto da marmoraria. */
export const lavatorio: Desenho = {
  nome: 'Lavatório', lugar: 'esquerda', ambiente: null, pedras: [{ nome: 'Branco Itaúnas', acabamento: 'polido', supostos: [] }], alturaBancada: 85, supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'lav', pedra: 0, largura: 100, profundidade: 50, altura: 2, posicao: { parede: 'fundo', distancia: 0 }, recortes: [{ tipo: 'esculpido', formato: 'retangular', ...PADRAO.esculpido, posicao: 50, supostos: [] }], supostos: [] },
    { tipo: 'saia', id: 'borda', pedra: 0, altura: 16, lados: ['frente', 'direita'], supostos: [] },
    { tipo: 'rodabanca', id: 'roda', pedra: 0, altura: 15, lados: ['esquerda'], supostos: [] },
    { tipo: 'prateleira', id: 'prat', bancada: 'lav', pedra: 0, altura: 32, profundidade: 50, espessura: 8, supostos: [] },
  ],
};
export const ilha: Desenho = {
  nome: 'Ilha', lugar: 'ilha', ambiente: null, pedras: [preto], alturaBancada: 90, supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'ilha', pedra: 0, largura: 160, profundidade: 80, altura: 2, posicao: { parede: 'fundo', distancia: 0 }, recortes: [], supostos: [] },
    { tipo: 'fechamento', id: 'e', bancada: 'ilha', sentido: 'lateral', posicao: 0, largura: 80, espessura: 2, pedra: 0, supostos: [] },
    { tipo: 'fechamento', id: 'd', bancada: 'ilha', sentido: 'lateral', posicao: 158, largura: 80, espessura: 2, pedra: 0, supostos: [] },
  ],
};
export const tumulo: Desenho = {
  nome: 'Túmulo', lugar: 'fundo', ambiente: null, pedras: [preto], alturaBancada: 90, supostos: [],
  pecas: [{ tipo: 'tumulo', id: 't', pedra: 0, ...PADRAO.tumulo, cruz: true, posicao: { parede: 'fundo', distancia: 0 }, supostos: [] }],
};
export const soleiras: Desenho = {
  nome: 'Soleiras', lugar: 'fundo', ambiente: null, pedras: [{ nome: 'Verde Ubatuba', acabamento: 'polido', supostos: [] }], alturaBancada: 90, supostos: [],
  pecas: [
    { tipo: 'soleira', id: 's1', pedra: 0, largura: 80, profundidade: 15, altura: 2, posicao: { parede: 'fundo', distancia: 0 }, supostos: [] },
    { tipo: 'soleira', id: 's2', pedra: 0, largura: 120, profundidade: 20, altura: 2, posicao: { parede: 'fundo', distancia: 130 }, supostos: [] },
  ],
};
/** Balcão mais alto atrás da bancada da cuba, voltado para o outro lado. */
export const balcao: Desenho = {
  nome: 'Balcão', lugar: 'fundo', ambiente: { x: 0, z: -25, frente: 'tras' }, pedras: [{ nome: 'Branco Itaúnas', acabamento: 'polido', supostos: [] }], alturaBancada: 110, supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'balcao', pedra: 0, largura: 270, profundidade: 35, altura: 2, posicao: { parede: 'fundo', distancia: 0 }, recortes: [], supostos: [] },
    { tipo: 'fechamento', id: 'e', bancada: 'balcao', sentido: 'lateral', posicao: 0, largura: 35, espessura: 2, pedra: 0, supostos: [] },
    { tipo: 'fechamento', id: 'd', bancada: 'balcao', sentido: 'lateral', posicao: 268, largura: 35, espessura: 2, pedra: 0, supostos: [] },
  ],
};
