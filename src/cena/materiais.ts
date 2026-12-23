import * as THREE from 'three';
import type { Desenho } from '../compartilhado/projeto';

/** Cor de fundo, manchas, e tamanho dos grãos de cada pedra. */
type Pedra = { nomes: string[]; base: string; graos: string[]; tamanho: number };

const PEDRAS: Pedra[] = [
  { nomes: ['verde'], base: '#24392e', graos: ['#3d5747', '#132119', '#667a62', '#1b2c23'], tamanho: 4 },
  { nomes: ['sao gabriel'], base: '#1b1c1d', graos: ['#2b2d2f', '#0c0d0e', '#3d4043', '#232426'], tamanho: 3 },
  { nomes: ['preto', 'nero'], base: '#0f1011', graos: ['#17181a', '#0a0b0b', '#1d1f21', '#121314'], tamanho: 2 },
  { nomes: ['branco', 'itaunas', 'siena', 'dallas'], base: '#d9d6cf', graos: ['#c4c0b8', '#eceae5', '#8f8a84', '#cfcac1'], tamanho: 4 },
  { nomes: ['cinza', 'andorinha', 'corumba'], base: '#9a9b9a', graos: ['#7a7c7c', '#b9bab8', '#4e5051', '#8b8c8b'], tamanho: 5 },
  { nomes: ['amarelo', 'ornamental', 'icarai', 'bege'], base: '#c7a87a', graos: ['#b08d5c', '#dcc49c', '#7b5f41', '#c19d6a'], tamanho: 5 },
  { nomes: ['marrom', 'cafe', 'tabaco'], base: '#4a3329', graos: ['#33221b', '#664a3c', '#241712', '#553b2f'], tamanho: 5 },
  { nomes: ['vermelho', 'bordo', 'bordeaux'], base: '#6b2f2a', graos: ['#4a1f1c', '#8a463d', '#2f1412', '#7a3a33'], tamanho: 5 },
];
const NEUTRA: Pedra = { nomes: [], base: '#8d918e', graos: ['#7a7e7b', '#a3a7a4', '#6b6f6c', '#949895'], tamanho: 4 };

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const acharPedra = (nome: string) => PEDRAS.find(p => p.nomes.some(n => semAcento(nome).includes(n))) ?? NEUTRA;

/** Lado, em metros, do quadrado de pedra que a textura representa. */
export const LADO_TEXTURA = 0.8;

/** Aleatório com semente: a mesma pedra sai igual em todo aparelho. */
function sorteio(semente: number) {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tela(w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  pintar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaPedra(p: Pedra, escovado: boolean) {
  const n = 1024;
  const t = tela(n, n, g => {
    const r = sorteio(7);
    g.fillStyle = p.base; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) {
      g.globalAlpha = 0.35 + r() * 0.6;
      g.fillStyle = p.graos[i % p.graos.length];
      g.beginPath();
      g.ellipse(r() * n, r() * n, 1 + r() * p.tamanho, 1 + r() * p.tamanho * 0.6, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    if (!escovado) return;
    g.globalAlpha = 1;
    for (let y = 0; y < n; y += 4) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.06})`; g.fillRect(0, y, n, 1); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / LADO_TEXTURA, 1 / LADO_TEXTURA);
  t.anisotropy = 8;
  return t;
}

const fogo = () => tela(64, 128, g => {
  const d = g.createLinearGradient(0, 128, 0, 0);
  d.addColorStop(0, '#ffb54a'); d.addColorStop(0.3, '#e8772c'); d.addColorStop(0.7, '#a8431c'); d.addColorStop(1, '#4a1c0e');
  g.fillStyle = d; g.fillRect(0, 0, 64, 128);
});

export function criarMateriais(p: Desenho) {
  const M = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  const aspereza = { polido: 0.22, escovado: 0.55, levigado: 0.8, flameado: 0.95 };
  return {
    pedras: p.pedras.map(q => M(0xffffff, { map: texturaPedra(acharPedra(q.nome), q.acabamento === 'escovado'), roughness: aspereza[q.acabamento] })),
    inox: M(0xc3c9cc, { metalness: 0.75, roughness: 0.32 }),
    louca: M(0xf4f4f1, { roughness: 0.25, side: THREE.DoubleSide }),
    preto: M(0x0c0d0d),
    alvenaria: M(0xd9d9d9, { roughness: 1 }),
    vidro: M(0x08090a, { roughness: 0.08 }),
    aro: M(0x74787a, { roughness: 0.5 }),
    // A parede é invisível: só recebe a sombra, e o fundo de estúdio vem do CSS.
    parede: new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }),
    cabo: M(0x7a4a26),
    junta: M(0x9aa89f, { transparent: true, opacity: 0.55 }),
    emenda: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }),
    linha: new THREE.MeshBasicMaterial({ color: 0x2b2b2b, depthTest: false, transparent: true }),
    fogo: new THREE.MeshBasicMaterial({ map: fogo() }),
    brasa: new THREE.MeshBasicMaterial({ color: 0xff8a35 }),
    carvao: M(0x2a1710, { emissive: 0x7a2208 }),
  };
}
export type Materiais = ReturnType<typeof criarMateriais>;
