import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { Alteracao, Leitura } from '../src/compartilhado/leitura';
import type { Projeto } from '../src/compartilhado/projeto';
import { ALTERAR, LER } from './instrucoes';

/** Erro com mensagem pronta para mostrar a quem usa o app. */
export class ErroAmigavel extends Error {}

type Conteudo = Anthropic.Beta.BetaContentBlockParam[];

async function pedir<T extends z.ZodType>(chave: string, schema: T, system: string, effort: 'low' | 'medium', content: Conteudo): Promise<z.infer<T>> {
  const cliente = new Anthropic({ apiKey: chave, timeout: 90_000, maxRetries: 1 });
  try {
    const r = await cliente.beta.messages.parse({
      model: 'claude-sonnet-5-6',
      max_tokens: 12_000,
      system,
      messages: [{ role: 'user', content }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
      // Se um filtro recusar o pedido por engano, outro modelo responde na mesma chamada.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    console.log(JSON.stringify({ uso: { entrada: r.usage.input_tokens, saida: r.usage.output_tokens }, fim: r.stop_reason }));
    if (r.stop_reason !== 'end_turn' || !r.parsed_output) throw new ErroAmigavel('Não consegui entender este projeto. Tente uma foto mais nítida ou descreva com mais detalhes.');
    return r.parsed_output as z.infer<T>;
  } catch (e) {
    if (e instanceof ErroAmigavel) throw e;
    console.error(e);
    if (e instanceof Anthropic.AuthenticationError) throw new ErroAmigavel('A chave da API não foi aceita. Confira a configuração.');
    if (e instanceof Anthropic.RateLimitError) throw new ErroAmigavel('Muitos pedidos ao mesmo tempo. Espere um minuto e tente de novo.');
    if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) throw new ErroAmigavel('Os créditos da API acabaram. Recarregue no console da Anthropic.');
    if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) throw new ErroAmigavel('O serviço de leitura está fora do ar. Tente de novo em instantes.');
    throw new ErroAmigavel('A leitura falhou. Tente de novo.');
  }
}

/** Ids previsíveis, para a tela nunca receber dois iguais. */
const numerar = <T extends { pecas: { id: string }[] }>(p: T): T => ({ ...p, pecas: p.pecas.map((q, i) => ({ ...q, id: `p${i + 1}` })) });

export async function ler(chave: string, foto: string | null, descricao: string): Promise<Leitura> {
  const content: Conteudo = [];
  if (foto) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: foto } });
  content.push({ type: 'text', text: `<descricao>\n${descricao.trim() || '(sem descrição)'}\n</descricao>` });
  return numerar(await pedir(chave, Leitura, LER, 'medium', content));
}

export async function alterar(chave: string, { cliente: _c, valor: _v, ...projeto }: Projeto, pedido: string): Promise<Alteracao> {
  const text = `<projeto>\n${JSON.stringify(projeto)}\n</projeto>\n<alteracao>\n${pedido}\n</alteracao>`;
  return numerar(await pedir(chave, Alteracao, ALTERAR, 'low', [{ type: 'text', text }]));
}
