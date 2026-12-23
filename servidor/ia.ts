import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { Alteracao, AlteracaoGeral, type DesenhoLido, Leitura, type Lugares } from '../src/compartilhado/leitura';
import type { Desenho, Peca } from '../src/compartilhado/projeto';
import { daBancada, distribuir, embolado, fixar, planta, temBancada } from '../src/compartilhado/disposicao';
import { ALTERAR, ALTERAR_TUDO, LER } from './instrucoes';

/** Erro com mensagem pronta para mostrar a quem usa o app. */
export class ErroAmigavel extends Error {}

type Conteudo = Anthropic.Beta.BetaContentBlockParam[];

async function pedir<T extends z.ZodType>(chave: string, schema: T, system: string, effort: 'low' | 'medium', content: Conteudo): Promise<z.infer<T>> {
  const cliente = new Anthropic({ apiKey: chave, timeout: 180_000, maxRetries: 1 });
  try {
    const r = await cliente.beta.messages.parse({
      model: 'claude-sonnet-5-6',
      max_tokens: 20_000,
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

const imagem = (data: string): Conteudo[number] => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
/** A foto de um trabalho pronto vai com o aviso, para não ser lida como rascunho. */
const comReferencia = (foto: string | null): Conteudo => (foto ? [{ type: 'text', text: 'A próxima imagem é a foto de referência, de um trabalho pronto. Não é o rascunho.' }, imagem(foto)] : []);

/** Ids previsíveis e referências sempre válidas, para a tela e o 3D nunca apontarem para o que não existe. */
export function arrumar<T extends DesenhoLido>(d: T): T {
  const novo = new Map<string, string>();
  d.pecas.forEach((q, i) => { if (!novo.has(q.id)) novo.set(q.id, `p${i + 1}`); });
  const pecas = d.pecas.map((q, i): Peca => {
    const base = { id: `p${i + 1}`, pedra: q.pedra < d.pedras.length ? q.pedra : 0 };
    return daBancada(q) ? { ...q, ...base, bancada: novo.get(q.bancada) ?? '' } : { ...q, ...base };
  });
  const bancadas = new Set(pecas.filter(q => q.tipo === 'bancada').map(q => q.id));
  return { ...d, supostos: temBancada(d) ? d.supostos : d.supostos.filter(s => s !== 'alturaBancada'), pecas: pecas.filter(q => !daBancada(q) || bancadas.has(q.bancada)) };
}

export async function ler(chave: string, { foto, referencia, descricao, cor }: { foto: string | null; referencia: string | null; descricao: string; cor: string }): Promise<{ desenhos: Desenho[]; duvidas: string[] }> {
  const content: Conteudo = [];
  if (foto) content.push(imagem(foto));
  content.push(...comReferencia(referencia));
  content.push({ type: 'text', text: `<cor_do_granito>${cor.trim() || '(não informada)'}</cor_do_granito>\n<descricao>\n${descricao.trim() || '(sem descrição)'}\n</descricao>` });
  const r = await pedir(chave, Leitura, LER, 'medium', content);
  const desenhos = r.desenhos.map((d): Desenho => ({ ...arrumar(d), ambiente: null })), comLugar = situar(desenhos, r.ambiente);
  // Só usa a arrumação da IA se ela pôs todos e nada ficou em cima de nada.
  const boa = desenhos.length > 1 && comLugar.every(d => d.ambiente) && !embolado(planta(comLugar).itens);
  return { duvidas: r.duvidas, desenhos: boa ? comLugar.map(d => ({ ...d, supostos: d.supostos.filter(s => s !== 'lugar') })) : distribuir(desenhos) };
}

function situar(desenhos: Desenho[], lugares: Lugares) {
  return desenhos.map((d, i) => { const l = lugares.find(q => q.desenho === i); return l ? { ...d, ambiente: { x: l.x, z: l.z, frente: l.frente } } : d; });
}

/** Envia só o desenho aberto: custa menos e não mexe nos outros. */
export async function alterar(chave: string, { ambiente, ...desenho }: Desenho, pedido: string, referencia: string | null): Promise<Desenho & { resposta: string }> {
  const text = `<desenho>\n${JSON.stringify(desenho)}\n</desenho>\n<alteracao>\n${pedido}\n</alteracao>`;
  return { ...arrumar(await pedir(chave, Alteracao, ALTERAR, referencia ? 'medium' : 'low', [...comReferencia(referencia), { type: 'text', text }])), ambiente };
}

/** Muda o conjunto: onde cada desenho fica, e também as peças, se o pedido falar delas. */
export async function alterarTudo(chave: string, recebidos: Desenho[], pedido: string, referencia: string | null): Promise<{ desenhos: Desenho[]; resposta: string }> {
  const { itens } = planta(recebidos), atuais = fixar(itens);
  const mapa = itens.map((q, i) => ({ desenho: i, nome: q.desenho.nome, x: Math.round(q.x), z: Math.round(q.z), ocupaEmX: q.w, ocupaEmZ: q.d, frente: q.frente, alturaBancada: q.desenho.alturaBancada }));
  const text = `<desenhos>\n${JSON.stringify(atuais.map(({ ambiente: _, ...d }, numero) => ({ numero, desenho: d })))}\n</desenhos>\n<ambiente_atual>\n${JSON.stringify(mapa)}\n</ambiente_atual>\n<alteracao>\n${pedido}\n</alteracao>`;
  const r = await pedir(chave, AlteracaoGeral, ALTERAR_TUDO, 'medium', [...comReferencia(referencia), { type: 'text', text }]);
  const novos = r.mudados.filter(m => m.numero < 0 || m.numero >= atuais.length).map((m): Desenho => ({ ...arrumar(m.desenho), ambiente: null }));
  const mudados = atuais.map((d, i) => { const m = r.mudados.find(q => q.numero === i); return m ? { ...arrumar(m.desenho), ambiente: d.ambiente } : d; });
  const desenhos = situar([...mudados, ...novos], r.ambiente).filter((_, i) => !r.removidos.includes(i));
  if (!desenhos.length) return { desenhos: recebidos, resposta: 'Não dá para tirar todos os desenhos do projeto.' };
  // Um desenho novo sem lugar aparece ao lado dos outros.
  return { desenhos: fixar(planta(desenhos).itens), resposta: r.resposta };
}
