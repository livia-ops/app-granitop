import { z } from 'zod';

/** Todas as medidas são em centímetros. */
const cm = z.number().positive().max(1000);
const id = z.string().min(1);

/** Nomes dos campos que ninguém informou e que receberam um valor padrão. */
const supostos = z.array(z.string());

export const ACABAMENTOS = ['polido', 'escovado', 'levigado', 'flameado'] as const;

/** Uma cor de granito. O desenho pode ter mais de uma, e cada peça diz qual usa. */
export const Pedra = z.object({ nome: z.string(), acabamento: z.enum(ACABAMENTOS), supostos });

/** Posição da cor na lista "pedras" do desenho, a partir de 0. */
const pedra = z.number().int().min(0).max(9);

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
  pedra,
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
  pedra,
  supostos,
});

/** Acompanha as bordas livres de todas as bancadas, nos lados pedidos. */
export const Saia = z.object({
  tipo: z.literal('saia'),
  id,
  /** Altura vista de frente, já com a espessura do tampo. */
  altura: cm,
  lados: z.array(z.enum(['frente', 'esquerda', 'direita'])),
  pedra,
  supostos,
});

/** Acompanha a parede atrás de todas as bancadas. */
export const Rodabanca = z.object({
  tipo: z.literal('rodabanca'),
  id,
  altura: cm,
  pedra,
  supostos,
});

/** Placa em pé que desce do tampo de uma bancada até o chão. */
export const Fechamento = z.object({
  tipo: z.literal('fechamento'),
  id,
  /** id da bancada que ela fecha. */
  bancada: id,
  /** lateral: da parede para a frente, como um pé. frontal: paralela à parede, na borda da frente. */
  sentido: z.enum(['lateral', 'frontal']),
  /** Do lado esquerdo da bancada até o começo da placa. */
  posicao: z.number().min(0).max(1000),
  /** Comprimento da placa: na lateral, da parede para a frente; na frontal, ao longo da bancada. */
  largura: cm,
  espessura: cm,
  pedra,
  supostos,
});

export const Peca = z.discriminatedUnion('tipo', [Bancada, Churrasqueira, Saia, Rodabanca, Fechamento]);

/** Um dos desenhos da folha: um ambiente, com as suas peças. */
export const Desenho = z.object({
  /** Curto, como "Cozinha" ou "Tanque 200 × 60". */
  nome: z.string(),
  pedras: z.array(Pedra).min(1),
  /** Do chão até o topo da bancada. */
  alturaBancada: cm,
  pecas: z.array(Peca).min(1),
  supostos,
});

/** O pedido de um cliente: um valor só, com um ou mais desenhos. */
export const Projeto = z.object({
  cliente: z.string(),
  /** Em reais, digitado pela marmoraria. Nulo aparece como "A confirmar". */
  valor: z.number().nonnegative().nullable(),
  desenhos: z.array(Desenho).min(1),
});

export type Pedra = z.infer<typeof Pedra>;
export type Desenho = z.infer<typeof Desenho>;
export type Fechamento = z.infer<typeof Fechamento>;
export type Projeto = z.infer<typeof Projeto>;
export type Peca = z.infer<typeof Peca>;
export type Bancada = z.infer<typeof Bancada>;
export type Churrasqueira = z.infer<typeof Churrasqueira>;
export type Recorte = z.infer<typeof Recorte>;

/** Usados quando o rascunho e a descrição não dizem a medida. */
export const PADRAO = {
  alturaBancada: 90,
  profundidade: 60,
  espessura: 2,
  saia: 8,
  rodabanca: 10,
  cuba: { largura: 46, profundidade: 34 },
  cooktop: { largura: 58, profundidade: 50 },
  tanque: { largura: 55, profundidade: 45 },
  churrasqueira: { largura: 64, profundidade: 60, altura: 153 },
} as const;

/** Sugestões do campo "Cor do granito". Qualquer outro nome também é aceito. */
export const CORES = ['Preto São Gabriel', 'Preto Absoluto', 'Verde Ubatuba', 'Branco Itaúnas', 'Branco Siena', 'Branco Dallas', 'Cinza Andorinha', 'Cinza Corumbá', 'Amarelo Ornamental', 'Café Imperial', 'Marrom Tabaco', 'Vermelho Brasília'];

/** Identifica o projeto salvo e faz parte do link do cliente: 128 bits sorteados, impossível de adivinhar. */
export const Id = z.string().regex(/^[0-9a-f]{32}$/);
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

/** Uma linha da lista de projetos salvos. */
export type ProjetoSalvo = { id: string; cliente: string; valor: number | null; desenhos: string[]; alterado: number };
