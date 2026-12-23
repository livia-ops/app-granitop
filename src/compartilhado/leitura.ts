import { z } from 'zod';
import { Ambiente, Desenho } from './projeto';

/** A IA trata o lugar de cada desenho à parte, em uma lista só. */
export const DesenhoLido = Desenho.omit({ ambiente: true });
export type DesenhoLido = z.infer<typeof DesenhoLido>;
/** "desenho" é a posição na lista de desenhos, a partir de 0. */
const Lugares = z.array(Ambiente.extend({ desenho: z.number().int() }));
export type Lugares = z.infer<typeof Lugares>;

/** JPEG em base64, já reduzido no aparelho. */
const Foto = z.string().max(4_000_000).nullable().default(null);

/** O que a IA devolve. Cliente e valor vêm do formulário e nunca passam por ela. */
export const Leitura = z.object({
  /** Um por desenho da folha, na ordem em que aparecem. */
  desenhos: z.array(DesenhoLido).min(1),
  ambiente: Lugares,
  /** Dúvidas para a pessoa resolver na conferência. */
  duvidas: z.array(z.string()),
});
/** O que o app recebe, com o lugar já dentro de cada desenho. */
export type Leitura = { desenhos: Desenho[]; duvidas: string[] };

export const Alteracao = DesenhoLido.extend({
  /** Uma frase com o que mudou, ou por que não deu para mudar. */
  resposta: z.string(),
});
export type Alteracao = Desenho & { resposta: string };

/** Mudança no conjunto: só volta o que mudou, para gastar menos. */
export const AlteracaoGeral = z.object({
  /** Desenhos mudados, ou novos com numero -1. */
  mudados: z.array(z.object({ numero: z.number().int(), desenho: DesenhoLido })),
  removidos: z.array(z.number().int()),
  ambiente: Lugares,
  resposta: z.string(),
});
export type AlteracaoGeral = { desenhos: Desenho[]; resposta: string };
export const PedidoGeral = z.object({ desenhos: z.array(Desenho).min(1).max(30), pedido: z.string().trim().min(1).max(1000), referencia: Foto });

export const PedidoLeitura = z.object({
  /** O rascunho. */
  foto: Foto,
  /** Foto de um trabalho pronto, para copiar o estilo. */
  referencia: Foto,
  descricao: z.string().max(3000),
  /** Campo próprio do formulário. */
  cor: z.string().max(120).default(''),
}).refine(p => p.foto || p.descricao.trim(), 'Envie a foto ou descreva o projeto.');

export const PedidoAlteracao = z.object({ desenho: Desenho, pedido: z.string().trim().min(1).max(1000), referencia: Foto });
