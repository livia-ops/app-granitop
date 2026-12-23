/** Login de uma pessoa só: uma senha, e um cookie assinado com ela. Trocar a senha encerra as sessões. */
const DIAS = 30, NOME = 'granitop';
const bytes = (s: string) => new TextEncoder().encode(s);

const chave = (senha: string) => crypto.subtle.importKey('raw', bytes(`granitop-sessao:${senha}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const deHex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map(x => parseInt(x, 16)));

const cookie = (valor: string, segundos: number, seguro: boolean) =>
  `${NOME}=${valor}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${segundos}${seguro ? '; Secure' : ''}`;

/** Compara os resumos assinados, para o tempo de resposta não revelar a senha. */
export async function senhaCerta(tentativa: string, senha: string) {
  const k = await chave(senha);
  return crypto.subtle.verify('HMAC', k, await crypto.subtle.sign('HMAC', k, bytes(senha)), bytes(tentativa));
}

export async function abrirSessao(senha: string, seguro: boolean) {
  const fim = String(Date.now() + DIAS * 864e5);
  return cookie(`${fim}.${hex(await crypto.subtle.sign('HMAC', await chave(senha), bytes(fim)))}`, DIAS * 86400, seguro);
}
export const fecharSessao = (seguro: boolean) => cookie('', 0, seguro);

export async function sessaoValida(req: Request, senha: string) {
  const valor = req.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(`${NOME}=`))?.slice(NOME.length + 1);
  const [fim, assinatura] = valor?.split('.') ?? [];
  if (!fim || !assinatura || !(Number(fim) > Date.now())) return false;
  return crypto.subtle.verify('HMAC', await chave(senha), deHex(assinatura), bytes(fim));
}
