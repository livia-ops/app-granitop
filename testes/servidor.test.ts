import { afterEach, describe, expect, it, vi } from 'vitest';
import servidor, { Acervo, type Ambiente } from '../servidor/index';
import { arrumar } from '../servidor/ia';
import { type Desenho, novoId } from '../src/compartilhado/projeto';
import { diogo, testeEmL, tumulo } from '../src/compartilhado/exemplos';

let livre = true;
const acervo = new Acervo(null, null);
const env: Ambiente = { ACERVO: { getByName: () => acervo }, SENHA: 'pedra-boa', ANTHROPIC_API_KEY: 'chave-secreta', TENTATIVAS: { limit: async () => ({ success: livre }) } };
const pedir = (rota: string, corpo?: unknown, cookie = '') => servidor.fetch(new Request(`https://app.test/api/${rota}`, corpo === undefined ? { headers: { cookie } }
  : { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(corpo) }), env);
const entrar = async () => (await pedir('entrar', { senha: 'pedra-boa' })).headers.get('set-cookie')!.split(';')[0];

const dados = { desenhos: [diogo, testeEmL], ambiente: [] as unknown[] };
function ia(texto: unknown, stop_reason = 'end_turn') {
  const f = vi.fn(async (_u: unknown, _o?: { body?: string }) => Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-6', stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(texto) }] }));
  vi.stubGlobal('fetch', f);
  return f;
}
vi.spyOn(console, 'log').mockImplementation(() => {});
vi.spyOn(console, 'error').mockImplementation(() => {});
afterEach(() => { livre = true; vi.unstubAllGlobals(); });

describe('acesso', () => {
  it('sem senha ninguém gasta créditos', async () => {
    const f = ia({ ...dados, duvidas: [] });
    expect((await pedir('ler', { foto: null, descricao: 'x' })).status).toBe(401);
    expect((await pedir('alterar', { desenho: diogo, pedido: 'x' }, `granitop=${Date.now() + 1e9}.abcd`)).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
  it('senha errada, excesso de tentativas e senha certa', async () => {
    expect((await pedir('entrar', { senha: 'errada' })).status).toBe(401);
    livre = false;
    expect((await pedir('entrar', { senha: 'pedra-boa' })).status).toBe(429);
    livre = true;
    const c = (await pedir('entrar', { senha: 'pedra-boa' })).headers.get('set-cookie')!;
    expect(c).toMatch(/HttpOnly; SameSite=Strict.*Secure/);
    expect((await pedir('sessao', undefined, c.split(';')[0])).status).toBe(200);
  });
  it('validade adulterada não passa', async () => {
    const [, assinatura] = (await entrar()).split('.');
    expect((await pedir('sessao', undefined, `granitop=${Date.now() + 9e12}.${assinatura}`)).status).toBe(401);
  });
});

describe('leitura', () => {
  it('envia a foto, devolve o projeto com ids novos e não vaza a chave', async () => {
    const f = ia({ ...dados, duvidas: ['Qual o lado da cuba?'] });
    const r = await pedir('ler', { foto: 'QUJD', descricao: 'escovado', cor: 'Verde Ubatuba' }, await entrar()), texto = await r.text();
    expect(r.status).toBe(200);
    expect(JSON.parse(texto).desenhos).toHaveLength(2);
    expect(JSON.parse(texto).desenhos[0].pecas.map((p: { id: string }) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(texto).not.toContain('chave-secreta');
    const corpo = JSON.parse(f.mock.calls[0][1]!.body!);
    expect(corpo.model).toBe('claude-sonnet-5-6');
    expect(corpo.messages[0].content[0].source).toEqual({ type: 'base64', media_type: 'image/jpeg', data: 'QUJD' });
    expect(corpo.messages[0].content[1].text).toContain('Verde Ubatuba');
    expect(corpo.system).not.toMatch(/undefined|NaN/);
  });
  it('a foto de referência vai avisada, na leitura e nas alterações', async () => {
    const c = await entrar(), conteudo = (f: ReturnType<typeof ia>) => JSON.parse(f.mock.calls[0][1]!.body!).messages[0].content as { type: string; text?: string; source?: { data: string } }[];
    const casos = [
      ['ler', { foto: 'QUJD', referencia: 'REVG', descricao: '' }, { ...dados, duvidas: [] }],
      ['alterar', { desenho: diogo, pedido: 'x', referencia: 'REVG' }, { ...diogo, resposta: 'Feito.' }],
      ['alterar-tudo', { desenhos: [diogo], pedido: 'x', referencia: 'REVG' }, { mudados: [], removidos: [], ambiente: [], resposta: 'Feito.' }],
    ] as const;
    for (const [rota, corpo, resposta] of casos) {
      const f = ia(resposta);
      expect((await pedir(rota, corpo, c)).status).toBe(200);
      const l = conteudo(f), i = l.findIndex(q => q.source?.data === 'REVG');
      expect(l[i - 1].text).toMatch(/referência/);
      expect(l.at(-1)!.type).toBe('text');
    }
  });
  it('não manda cliente nem valor para a IA', async () => {
    const f = ia({ ...diogo, resposta: 'Feito.' });
    expect((await pedir('alterar', { desenho: diogo, pedido: 'cuba à esquerda' }, await entrar())).status).toBe(200);
    expect(JSON.stringify(JSON.parse(f.mock.calls[0][1]!.body!).messages)).not.toMatch(/Diogo|2000|cliente|valor/);
  });
  it('resposta recusada, cortada ou fora do schema vira mensagem simples', async () => {
    const c = await entrar();
    for (const [t, fim] of [[{}, 'refusal'], [{ ...dados, duvidas: [] }, 'schema_enforcement_failed'], [{ pedra: 1 }, 'end_turn']] as const) {
      ia(t, fim);
      const r = await pedir('ler', { foto: null, descricao: 'x' }, c);
      expect(r.status).toBe(502);
      expect(((await r.json()) as { erro: string }).erro).toMatch(/Tente/);
    }
  });
  it('usa a arrumação da folha e descarta a que embola', async () => {
    const c = await entrar(), lugar = (desenho: number, x: number) => ({ desenho, x, z: 0, frente: 'frente' });
    const ler = async () => ((await (await pedir('ler', { foto: null, descricao: 'x' }, c)).json()) as { desenhos: { ambiente: unknown }[] }).desenhos.map(d => d.ambiente);
    ia({ ...dados, ambiente: [lugar(0, 0), lugar(1, 300)], duvidas: [] });
    expect(await ler()).toEqual([{ x: 0, z: 0, frente: 'frente' }, { x: 300, z: 0, frente: 'frente' }]);
    ia({ ...dados, ambiente: [lugar(0, 0), lugar(1, 10)], duvidas: [] });
    expect(await ler()).toEqual([null, null]);
  });
  it('altera o conjunto: move, muda, acrescenta e tira só o que veio', async () => {
    const c = await entrar(), alterar = async () => (await (await pedir('alterar-tudo', { desenhos: [diogo, testeEmL], pedido: 'x' }, c)).json()) as { desenhos: Desenho[]; resposta: string };
    ia({ mudados: [{ numero: 0, desenho: { ...diogo, alturaBancada: 110 } }, { numero: -1, desenho: tumulo }], removidos: [], ambiente: [{ desenho: 1, x: 0, z: 400, frente: 'tras' }], resposta: 'Feito.' });
    const r = await alterar();
    expect(r.desenhos.map(d => [d.nome, d.alturaBancada])).toEqual([['Churrasqueira', 110], ['Teste em L', 90], ['Túmulo', 90]]);
    expect(r.desenhos[1].ambiente).toMatchObject({ frente: 'tras' });
    expect(r.desenhos.every(d => d.ambiente)).toBe(true);
    ia({ mudados: [], removidos: [0], ambiente: [], resposta: 'Tirei.' });
    expect((await alterar()).desenhos.map(d => d.nome)).toEqual(['Teste em L']);
    ia({ mudados: [], removidos: [0, 1], ambiente: [], resposta: 'Tirei.' });
    expect((await alterar()).desenhos).toHaveLength(2);
    expect((await pedir('alterar-tudo', { desenhos: [diogo], pedido: 'x' })).status).toBe(401);
  });
  it('acerta referências: fechamento segue a bancada, órfão sai e cor inexistente vira a primeira', () => {
    const d = structuredClone(testeEmL);
    d.pecas[0].pedra = 7;
    for (const q of d.pecas) if (q.id === 'pe-lateral' && q.tipo === 'fechamento') q.bancada = 'nada';
    const r = arrumar(d), placas = r.pecas.filter(q => q.tipo === 'fechamento');
    expect(r.pecas[0].pedra).toBe(0);
    expect(placas.map(q => q.bancada)).toEqual([r.pecas.find(q => q.tipo === 'bancada')!.id]);
  });
  it('pedido vazio nem chega à IA', async () => {
    expect((await pedir('ler', { foto: null, descricao: ' ' }, await entrar())).status).toBe(400);
  });
});

describe('projetos salvos', () => {
  const projeto = { cliente: 'Diogo', valor: 2000, desenhos: [diogo, testeEmL] };
  const apagar = (id: string, cookie = '') => servidor.fetch(new Request(`https://app.test/api/projetos/${id}`, { method: 'DELETE', headers: { cookie } }), env);
  it('salva, abre sem senha pelo link, atualiza, lista e apaga', async () => {
    const c = await entrar(), id = novoId();
    expect((await pedir('projetos', { id, projeto }, c)).status).toBe(200);
    expect(await (await pedir(`ver/${id}`)).json()).toEqual(projeto);
    await pedir('projetos', { id, projeto: { ...projeto, valor: 2500 } }, c);
    expect(await (await pedir('projetos', undefined, c)).json()).toEqual([{ id, cliente: 'Diogo', valor: 2500, desenhos: ['Churrasqueira', 'Teste em L'], alterado: expect.any(Number) }]);
    expect((await apagar(id, c)).status).toBe(200);
    expect((await pedir(`ver/${id}`)).status).toBe(404);
  });
  it('sem senha não lista, não salva nem apaga', async () => {
    const id = novoId();
    await pedir('projetos', { id, projeto }, await entrar());
    expect((await pedir('projetos')).status).toBe(401);
    expect((await pedir('projetos', { id, projeto: { ...projeto, valor: 1 } })).status).toBe(401);
    expect((await apagar(id)).status).toBe(401);
    expect(await (await pedir(`ver/${id}`)).json()).toEqual(projeto);
  });
  it('recusa link inventado e projeto fora do formato', async () => {
    for (const id of ['', 'abc', '../sessao', novoId()]) expect((await pedir(`ver/${encodeURIComponent(id)}`)).status).toBe(404);
    expect((await pedir('projetos', { id: '1', projeto }, await entrar())).status).toBe(400);
    expect((await pedir('projetos', { id: novoId(), projeto: { cliente: 'x' } }, await entrar())).status).toBe(400);
  });
});
