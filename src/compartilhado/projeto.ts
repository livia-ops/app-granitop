import { z } from 'zod';

/** Todas as medidas são em centímetros. */
const cm = z.number().positive().max(1000);
const id = z.string().min(1);

/** Nomes dos campos que ninguém informou e que receberam um valor padrão. */
const supostos = z.array(z.string());

export const Recorte = z.object({
  tipo: z.enum(['cuba', 'cooktop', 'tanque']),
  /** Cubas de lavatório costumam ser ovais. */
  formato: z.enum(['retangular', 'oval']),
  largura: cm,
  profundidade: cm,
  /** Do lado esquerdo da peça (para quem olha de frente) até o centro do recorte. */
  posicao: z.number().min(0).max(1000),
  supostos,
});

/**
 * Parede em que a peça encosta e a que distância ela começa:
 * no fundo, conta da esquerda para a direita; nas laterais, conta da parede do fundo para a frente.
 */
export const Posicao = z.object({
  parede: z.enum(['fundo', 'esquerda', 'direita']),
  distancia: z.number().min(0).max(2000),
});

export const Bancada = z.object({
  tipo: z.literal('bancada'),
  id,
  largura: cm,
  profundidade: cm,
  /** Espessura da pedra. */
  altura: cm,
  posicao: Posicao,
  recortes: z.array(Recorte),
  supostos,
});

export const Churrasqueira = z.object({
  tipo: z.literal('churrasqueira'),
  id,
  largura: cm,
  profundidade: cm,
  /** Da base suspensa até o topo da coifa. */
  altura: cm,
  posicao: Posicao,
  supostos,
});

/** Acompanha as bordas livres de todas as bancadas, nos lados pedidos. */
export const Saia = z.object({
  tipo: z.literal('saia'),
  id,
  /** Altura vista de frente, já com a espessura do tampo. */
  altura: cm,
  lados: z.array(z.enum(['frente', 'esquerda', 'direita'])),
  supostos,
});

/** Acompanha a parede atrás de todas as bancadas. */
export const Rodabanca = z.object({
  tipo: z.literal('rodabanca'),
  id,
  altura: cm,
  supostos,
});

export const Peca = z.discriminatedUnion('tipo', [Bancada, Churrasqueira, Saia, Rodabanca]);

export const Projeto = z.object({
  cliente: z.string(),
  /** Em reais, digitado pela marmoraria. Nulo aparece como "A confirmar". */
  valor: z.number().nonnegative().nullable(),
  pedra: z.string(),
  acabamento: z.enum(['polido', 'escovado', 'levigado', 'flameado']),
  /** Do chão até o topo da bancada. */
  alturaBancada: cm,
  pecas: z.array(Peca).min(1),
  supostos,
});

export type Projeto = z.infer<typeof Projeto>;
export type Peca = z.infer<typeof Peca>;
export type Bancada = z.infer<typeof Bancada>;
export type Churrasqueira = z.infer<typeof Churrasqueira>;
export type Recorte = z.infer<typeof Recorte>;

/** Usados quando o rascunho e a descrição não dizem a medida. */
export const PADRAO = {
  alturaBancada: 90,
  profundidade: 60,
  espessura: 3,
  saia: 8,
  rodabanca: 10,
  cuba: { largura: 46, profundidade: 34 },
  cooktop: { largura: 58, profundidade: 50 },
  tanque: { largura: 55, profundidade: 45 },
  churrasqueira: { largura: 64, profundidade: 60, altura: 153 },
} as const;
