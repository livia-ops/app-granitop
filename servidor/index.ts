import { z } from 'zod';
import { PedidoAlteracao, PedidoGeral, PedidoLeitura } from '../src/compartilhado/leitura';
import { Id, Projeto } from '../src/compartilhado/projeto';
import type { Acervo } from './acervo';
import { alterar, alterarTudo, ErroAmigavel, ler } from './ia';
import { abrirSessao, fecharSessao, senhaCerta, sessaoValida } from './sessao';

export { Acervo } from './acervo';

export type Ambiente = {
  ACERVO: { getByName(nome: string): Pick<Acervo, 'salvar' | 'abrir' | 'listar' | 'apagar'> };
  ANTHROPIC_API_KEY: string;
  SENHA: string;
  TENTATIVAS: { limit(o: { key: string }): Promise<{ success: boolean }> };
};

const json = (corpo: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(corpo, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function rotas(req: Request, env: Ambiente): Promise<Response> {
  const url = new URL(req.url), rota = `${req.method} ${url.pathname}`, seguro = url.protocol === 'https:';
  const acervo = () => env.ACERVO.getByName('projetos');

  // A única leitura sem senha: quem tem o link vê só aquele projeto.
  if (rota.startsWith('GET /api/ver/')) {
    const id = Id.safeParse(url.pathname.slice('/api/ver/'.length)), projeto = id.success && await acervo().abrir(id.data);
    return projeto ? json(projeto) : json({ erro: 'Este projeto não existe mais. Peça um link novo à marmoraria.' }, 404);
  }

  if (!env.SENHA || !env.ANTHROPIC_API_KEY) throw new ErroAmigavel('Falta configurar a senha ou a chave da API no servidor.');
  // Só aceita JSON: um formulário de outro site não consegue enviar esse tipo.
  if (req.method === 'POST' && !req.headers.get('content-type')?.startsWith('application/json')) return json({ erro: 'Pedido inválido.' }, 415);

  if (rota === 'POST /api/entrar') {
    const { success } = await env.TENTATIVAS.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return json({ erro: 'Muitas tentativas. Espere um minuto.' }, 429);
    const { senha } = z.object({ senha: z.string().max(200) }).parse(await req.json());
    if (!(await senhaCerta(senha, env.SENHA))) return json({ erro: 'Senha incorreta.' }, 401);
    return json({ ok: true }, 200, { 'set-cookie': await abrirSessao(env.SENHA, seguro) });
  }
  if (rota === 'POST /api/sair') return json({ ok: true }, 200, { 'set-cookie': fecharSessao(seguro) });

  if (!(await sessaoValida(req, env.SENHA))) return json({ erro: 'Entre com a senha.' }, 401);
  if (rota === 'GET /api/sessao') return json({ ok: true });
  if (rota === 'POST /api/ler') {
    return json(await ler(env.ANTHROPIC_API_KEY, PedidoLeitura.parse(await req.json())));
  }
  if (rota === 'POST /api/alterar') {
    const { desenho, pedido, referencia } = PedidoAlteracao.parse(await req.json());
    return json(await alterar(env.ANTHROPIC_API_KEY, desenho, pedido, referencia));
  }
  if (rota === 'POST /api/alterar-tudo') {
    const { desenhos, pedido, referencia } = PedidoGeral.parse(await req.json());
    return json(await alterarTudo(env.ANTHROPIC_API_KEY, desenhos, pedido, referencia));
  }
  if (rota === 'GET /api/projetos') return json(await acervo().listar());
  if (rota === 'POST /api/projetos') {
    const texto = await req.text();
    if (texto.length > 500_000) return json({ erro: 'Projeto grande demais.' }, 413);
    const { id, projeto } = z.object({ id: Id, projeto: Projeto }).parse(JSON.parse(texto));
    await acervo().salvar(id, projeto);
    return json({ ok: true });
  }
  if (rota.startsWith('DELETE /api/projetos/')) {
    await acervo().apagar(Id.parse(url.pathname.slice('/api/projetos/'.length)));
    return json({ ok: true });
  }
  return json({ erro: 'Não encontrado.' }, 404);
}

export default {
  async fetch(req: Request, env: Ambiente) {
    try {
      return await rotas(req, env);
    } catch (e) {
      if (e instanceof ErroAmigavel) return json({ erro: e.message }, 502);
      if (e instanceof z.ZodError || e instanceof SyntaxError) return json({ erro: 'Algum dado do pedido está inválido.' }, 400);
      console.error(e);
      return json({ erro: 'Algo deu errado. Tente de novo.' }, 500);
    }
  },
};
