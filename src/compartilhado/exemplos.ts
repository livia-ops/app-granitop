import { type Desenho, PADRAO } from './projeto';

const cuba = (posicao: number) => ({ tipo: 'cuba' as const, formato: 'retangular' as const, ...PADRAO.cuba, posicao, supostos: ['largura', 'profundidade', 'posicao'] });
const cooktop = (posicao: number) => ({ tipo: 'cooktop' as const, formato: 'retangular' as const, ...PADRAO.cooktop, posicao, supostos: ['largura', 'profundidade', 'posicao'] });

/** "60×60 + 135×60 com churrasqueira aérea, verde escovado, R$ 2.000, Diogo" */
export const diogo: Desenho = {
  nome: 'Churrasqueira',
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
  pedras: [{ nome: 'Branco Siena', acabamento: 'polido', supostos: [] }, { nome: 'Preto São Gabriel', acabamento: 'polido', supostos: [] }],
  alturaBancada: PADRAO.alturaBancada,
  supostos: [],
  pecas: [
    { tipo: 'bancada', id: 'fundo', pedra: 0, largura: 200, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'fundo', distancia: 0 }, recortes: [cuba(130)], supostos: [] },
    { tipo: 'bancada', id: 'lateral', pedra: 0, largura: 110, profundidade: 60, altura: PADRAO.espessura, posicao: { parede: 'esquerda', distancia: 60 }, recortes: [cooktop(50)], supostos: [] },
    { tipo: 'saia', id: 'saia', pedra: 1, altura: 8, lados: ['frente', 'esquerda', 'direita'], supostos: [] },
    { tipo: 'rodabanca', id: 'rodabanca', pedra: 1, altura: 10, supostos: [] },
    { tipo: 'fechamento', id: 'pe-fundo', bancada: 'fundo', sentido: 'lateral', posicao: 198, largura: 60, espessura: 2, pedra: 1, supostos: [] },
    { tipo: 'fechamento', id: 'pe-lateral', bancada: 'lateral', sentido: 'lateral', posicao: 0, largura: 60, espessura: 2, pedra: 1, supostos: [] },
  ],
};
