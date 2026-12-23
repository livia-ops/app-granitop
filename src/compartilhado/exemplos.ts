import { PADRAO, type Projeto } from './projeto';

const cuba = (posicao: number) => ({ tipo: 'cuba' as const, formato: 'retangular' as const, ...PADRAO.cuba, posicao, supostos: ['largura', 'profundidade', 'posicao'] });
const cooktop = (posicao: number) => ({ tipo: 'cooktop' as const, formato: 'retangular' as const, ...PADRAO.cooktop, posicao, supostos: ['largura', 'profundidade', 'posicao'] });

/** "60×60 + 135×60 com churrasqueira aérea, verde escovado, R$ 2.000, Diogo" */
export const diogo: Projeto = {
  cliente: 'Diogo',
  valor: 2000,
  pedra: 'Verde',
  acabamento: 'escovado',
  alturaBancada: PADRAO.alturaBancada,
  supostos: ['alturaBancada'],
  pecas: [
    { tipo: 'churrasqueira', id: 'churrasqueira', ...PADRAO.churrasqueira, posicao: { parede: 'fundo', distancia: 0 }, supostos: ['largura', 'profundidade', 'altura'] },
    { tipo: 'bancada', id: 'b60', largura: 60, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 64 }, recortes: [], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b135', largura: 135, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 124 }, recortes: [cuba(67.5)], supostos: ['altura'] },
    { tipo: 'saia', id: 'saia', altura: PADRAO.saia, lados: ['frente', 'direita'], supostos: ['altura', 'lados'] },
  ],
};

/** "50 + 92 + 128 × 60, pia e cooktop, São Gabriel" */
export const saoGabriel: Projeto = {
  cliente: '',
  valor: null,
  pedra: 'São Gabriel',
  acabamento: 'polido',
  alturaBancada: PADRAO.alturaBancada,
  supostos: ['acabamento', 'alturaBancada'],
  pecas: [
    { tipo: 'bancada', id: 'b50', largura: 50, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 0 }, recortes: [], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b92', largura: 92, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 50 }, recortes: [cooktop(46)], supostos: ['altura'] },
    { tipo: 'bancada', id: 'b128', largura: 128, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 142 }, recortes: [cuba(64)], supostos: ['altura'] },
    { tipo: 'saia', id: 'saia', altura: PADRAO.saia, lados: ['frente', 'esquerda', 'direita'], supostos: ['altura', 'lados'] },
  ],
};

/** Não é um pedido real: exercita o L e a rodabanca, que os outros dois não usam. */
export const testeEmL: Projeto = {
  cliente: '',
  valor: null,
  pedra: 'Branco Siena',
  acabamento: 'polido',
  alturaBancada: PADRAO.alturaBancada,
  supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'fundo', largura: 200, profundidade: 60, altura: 3, posicao: { parede: 'fundo', distancia: 0 }, recortes: [cuba(130)], supostos: [] },
    { tipo: 'bancada', id: 'lateral', largura: 110, profundidade: 60, altura: 3, posicao: { parede: 'esquerda', distancia: 60 }, recortes: [cooktop(50)], supostos: [] },
    { tipo: 'saia', id: 'saia', altura: 8, lados: ['frente', 'esquerda', 'direita'], supostos: [] },
    { tipo: 'rodabanca', id: 'rodabanca', altura: 10, supostos: [] },
  ],
};
