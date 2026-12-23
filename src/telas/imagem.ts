import type { Visor } from '../cena/visor';
import type { Projeto } from '../compartilhado/projeto';
import { nomeDoValor, resumo, titulo } from '../compartilhado/resumo';
import { reais } from '../compartilhado/valores';
import { ATRAS, FRENTE, PERNA } from './Logo';

const L = 1080, A = 1920, MARGEM = 56;
// O WhatsApp e o Instagram cobrem o alto e o pé da tela do status.
const TOPO = 150, PE = 1730;
const GRAFITE = '#2b2b2b', CINZA = '#666';

/** Escreve centralizado com espaço entre letras, que nem todo navegador sabe fazer sozinho. */
function espacado(g: CanvasRenderingContext2D, texto: string, y: number, espaco: number) {
  const larguras = [...texto].map(c => g.measureText(c).width + espaco);
  let x = (L - larguras.reduce((a, b) => a + b, -espaco)) / 2;
  g.textAlign = 'left';
  [...texto].forEach((c, i) => { g.fillText(c, x, y); x += larguras[i]; });
  g.textAlign = 'center';
}

function linhas(g: CanvasRenderingContext2D, texto: string, maximo: number) {
  const saida: string[] = [];
  for (const palavra of texto.split(/\s+/)) {
    const junto = saida.length ? `${saida.at(-1)} ${palavra}` : palavra;
    if (saida.length && g.measureText(junto).width <= maximo) saida[saida.length - 1] = junto; else saida.push(palavra);
  }
  return saida;
}

/** Texto em várias linhas, com letra menor se passar do limite. Devolve onde ele termina. */
function paragrafo(g: CanvasRenderingContext2D, texto: string, y: number, peso: number, corpo: number, limite: number) {
  let l: string[];
  for (;; corpo -= 2) {
    g.font = `${peso} ${corpo}px Montserrat`;
    l = linhas(g, texto, L - 2 * MARGEM);
    if (corpo <= 24 || (l.length <= limite && l.every(t => g.measureText(t).width <= L - 2 * MARGEM))) break;
  }
  for (const t of l) { y += corpo * 1.3; g.fillText(t, L / 2, y, L - 2 * MARGEM); }
  return y;
}

/** Imagem 1080 × 1920 do desenho aberto, no ângulo que está na tela. */
export async function criarImagem(projeto: Projeto, aberto: number, visor: Visor, comValor: boolean): Promise<File> {
  await Promise.all(['900 60px Montserrat', '600 48px Montserrat', '400 36px Montserrat', '300 60px Antonio'].map(f => document.fonts.load(f)));
  const c = document.createElement('canvas'), g = c.getContext('2d')!, varios = projeto.desenhos.length > 1, desenho = projeto.desenhos[aberto];
  c.width = L; c.height = A;
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, L, A);

  // Logo
  g.save();
  g.translate(L / 2 - (560 / 2) * 0.38, TOPO); g.scale(0.38, 0.38); g.translate(-29, -20);
  const perna = new Path2D(PERNA);
  g.fillStyle = '#868686'; g.fill(new Path2D(FRENTE));
  g.fillStyle = '#747474'; g.fill(new Path2D(ATRAS));
  g.save(); g.clip(new Path2D(ATRAS)); g.strokeStyle = '#4f4f4f'; g.lineWidth = 18; g.stroke(perna); g.restore();
  g.fillStyle = '#868686'; g.fill(perna);
  g.restore();
  g.fillStyle = GRAFITE; g.textAlign = 'center';
  g.font = '900 58px Montserrat'; espacado(g, 'MARMORARIA', TOPO + 200, -4);
  g.font = '300 44px Antonio'; espacado(g, 'GRANITOP', TOPO + 262, 9);

  // Cliente e pedra
  let y = paragrafo(g, titulo(projeto), TOPO + 290, 600, 54, 2) + 10;
  g.fillStyle = CINZA;
  y = paragrafo(g, `${varios && desenho.nome ? `${desenho.nome}: ` : ''}${resumo(desenho)}`, y, 400, 34, 3) + 36;

  // 3D
  const fundo = PE - (comValor ? 210 : 60), w = L - 2 * MARGEM, h = Math.round(fundo - y);
  const luz = g.createRadialGradient(L / 2, y + h * 0.35, 0, L / 2, y + h * 0.35, h * 0.75);
  luz.addColorStop(0, '#fafafa'); luz.addColorStop(1, '#d6d6d6');
  g.save(); g.beginPath(); g.roundRect(MARGEM, y, w, h, 48); g.clip();
  g.fillStyle = luz; g.fillRect(MARGEM, y, w, h);
  g.drawImage(visor.fotografar(w, h), MARGEM, y);
  g.restore();

  if (comValor) {
    g.fillStyle = GRAFITE; g.beginPath(); g.roundRect(MARGEM, fundo + 24, w, 118, 36); g.fill();
    g.fillStyle = '#fff'; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.font = '400 34px Montserrat'; g.fillText(nomeDoValor(projeto), MARGEM + 40, fundo + 85);
    g.textAlign = 'right'; g.font = '600 54px Montserrat'; g.fillText(projeto.valor === null ? 'A confirmar' : reais(projeto.valor), L - MARGEM - 40, fundo + 85);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  }
  g.fillStyle = CINZA; g.font = '400 25px Montserrat';
  g.fillText('Imagem ilustrativa. A cor e o veio da pedra natural variam.', L / 2, PE);

  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não foi possível criar a imagem neste aparelho.');
  const nome = [projeto.cliente, varios && desenho.nome].filter(Boolean).join(' ').normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  return new File([blob], `projeto${nome && `-${nome}`}.png`, { type: 'image/png' });
}
