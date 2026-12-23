import type { Alteracao, AlteracaoGeral, Leitura } from '../compartilhado/leitura';
import type { Desenho, Projeto, ProjetoSalvo } from '../compartilhado/projeto';

export class SemSessao extends Error {}

async function chamar<T>(caminho: string, corpo?: unknown, method = 'POST'): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/${caminho}`, corpo === undefined ? undefined : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  } catch { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
  const dados = await r.json().catch(() => ({ erro: 'O servidor não respondeu direito. Tente de novo.' })) as T & { erro?: string };
  if (r.status === 401 && caminho !== 'entrar') throw new SemSessao(dados.erro);
  if (!r.ok || dados.erro) throw new Error(dados.erro ?? 'Algo deu errado. Tente de novo.');
  return dados;
}

const base64 = (dataUrl: string | null) => dataUrl?.split(',')[1] ?? null;

export const api = {
  sessao: () => chamar('sessao'),
  entrar: (senha: string) => chamar('entrar', { senha }),
  sair: () => chamar('sair', {}),
  ler: (foto: string | null, referencia: string | null, descricao: string, cor: string) => chamar<Leitura>('ler', { foto: base64(foto), referencia: base64(referencia), descricao, cor }),
  alterar: (desenho: Desenho, pedido: string, referencia: string | null) => chamar<Alteracao>('alterar', { desenho, pedido, referencia: base64(referencia) }),
  alterarTudo: (desenhos: Desenho[], pedido: string, referencia: string | null) => chamar<AlteracaoGeral>('alterar-tudo', { desenhos, pedido, referencia: base64(referencia) }),
  salvar: (id: string, projeto: Projeto) => chamar('projetos', { id, projeto }),
  listar: () => chamar<ProjetoSalvo[]>('projetos'),
  abrir: (id: string) => chamar<Projeto>(`ver/${encodeURIComponent(id)}`),
  apagar: (id: string) => chamar(`projetos/${id}`, {}, 'DELETE'),
};

/** Reduz a foto no aparelho: envia mais rápido e custa menos. Devolve um JPEG em data URL. */
export async function reduzirFoto(arquivo: File, maior = 1568): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, maior / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } catch { throw new Error('Não consegui abrir esta foto. Tente outra, em JPG ou PNG.'); } finally { URL.revokeObjectURL(url); }
}
