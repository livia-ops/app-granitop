import { z } from 'zod';
import { Desenho } from './projeto';

/** O que a IA devolve. Cliente e valor vêm do formulário e nunca passam por ela. */
export const Leitura = z.object({
  /** Um por desenho da folha, na ordem em que aparecem. */
  desenhos: z.array(Desenho).min(1),
  /** Dúvidas para a pessoa resolver na conferência. */
  duvidas: z.array(z.string()),
});
export type Leitura = z.infer<typeof Leitura>;

export const Alteracao = Desenho.extend({
  /** Uma frase com o que mudou, ou por que não deu para mudar. */
  resposta: z.string(),
});
export type Alteracao = z.infer<typeof Alteracao>;

export const PedidoLeitura = z.object({
  /** JPEG em base64, já reduzido no aparelho. */
  foto: z.string().max(4_000_000).nullable(),
  descricao: z.string().max(3000),
  /** Campo próprio do formulário. */
  cor: z.string().max(120).default(''),
}).refine(p => p.foto || p.descricao.trim(), 'Envie a foto ou descreva o projeto.');

export const PedidoAlteracao = z.object({ desenho: Desenho, pedido: z.string().trim().min(1).max(1000) });
