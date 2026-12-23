import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Desenho } from '../compartilhado/projeto';
import { montar, montarTudo } from './montar';

const limitar = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ALTURA = 20; // da etiqueta, em px na tela
const FOLGA = { x: 40, y: 22 };

function etiqueta(texto: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, k = 4, fonte = '600 48px Montserrat, sans-serif';
  g.font = fonte;
  const largura = Math.ceil(g.measureText(texto).width / k) + 12;
  c.width = largura * k; c.height = ALTURA * k;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 6 * k); g.fill();
  g.fillStyle = '#2b2b2b'; g.font = fonte; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(texto, c.width / 2, c.height / 2 + 4);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }));
  s.renderOrder = 10;
  return { s, largura };
}

export type Visor = {
  /** Desenha o ângulo que está na tela, com todas as cotas dentro, em um canvas de fundo transparente. */
  fotografar: (largura: number, altura: number) => HTMLCanvasElement;
  fechar: () => void;
};

/** Abre em 3D, dentro de `caixa`, um desenho ou o ambiente com todos. */
export function abrirVisor(caixa: HTMLElement, alvo: Desenho | Desenho[]): Visor {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFShadowMap;
  caixa.prepend(R.domElement);

  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  const pmrem = new THREE.PMREMGenerator(R), ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04);
  cena.environment = ambiente.texture;
  cena.environmentIntensity = 0.3;

  const { raiz, cotas, pontos, centro } = Array.isArray(alvo) ? montarTudo(alvo) : montar(alvo);
  // A luz cobre o projeto inteiro, até em um ambiente grande.
  const raio = Math.max(3, ...pontos.map(q => q.distanceTo(centro) + 0.3)), k = raio / 3;
  cena.add(raiz, new THREE.HemisphereLight(0xffffff, 0x707070, 1.05));
  const sol = new THREE.DirectionalLight(0xffffff, 1.45);
  sol.position.copy(centro).add(new THREE.Vector3(1.2, 3, 3).multiplyScalar(k));
  sol.target.position.copy(centro);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.01; sol.shadow.radius = 5;
  Object.assign(sol.shadow.camera, { left: -raio, right: raio, top: raio, bottom: -raio, near: 0.5, far: 9 * k });
  cena.add(sol, sol.target);

  const marcas = cotas.map(c => { const e = etiqueta(c.texto); e.s.position.copy(c.meio); cena.add(e.s); return e; });

  // Em tela em pé, uma vista mais de cima separa melhor as cotas
  const emPe = caixa.clientHeight > caixa.clientWidth;
  let az = emPe ? 0.22 : 0.3, el = Array.isArray(alvo) ? 0.62 : emPe ? 0.5 : 0.3, zoom = 1, pedido = 0;
  const v = new THREE.Vector3();

  function desenhar() {
    pedido = 0;
    const w = caixa.clientWidth, h = caixa.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h);
    enquadrar(w, h, zoom);
  }

  /** Renderiza em w × h pontos de tela. */
  function enquadrar(w: number, h: number, zoom: number) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    // Folga nas bordas para as etiquetas
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tx = tan * camera.aspect * (1 - (2 * FOLGA.x) / w), ty = tan * (1 - (2 * FOLGA.y) / h);
    const olhar = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const lado = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), cima = new THREE.Vector3().crossVectors(olhar, lado);
    // O alvo da câmera vai para o meio do que aparece, e a distância é a menor em que tudo cabe
    const mira = centro.clone();
    let dist = 0;
    for (let volta = 0; volta < 6; volta++) {
      dist = 0;
      for (const q of pontos) {
        v.copy(q).sub(mira);
        dist = Math.max(dist, v.dot(olhar) + Math.max(Math.abs(v.dot(lado)) / tx, Math.abs(v.dot(cima)) / ty));
      }
      if (volta === 5) break;
      const x = [Infinity, -Infinity], y = [Infinity, -Infinity];
      for (const q of pontos) {
        v.copy(q).sub(mira);
        const longe = dist - v.dot(olhar), a = v.dot(lado) / longe, b = v.dot(cima) / longe;
        x[0] = Math.min(x[0], a); x[1] = Math.max(x[1], a); y[0] = Math.min(y[0], b); y[1] = Math.max(y[1], b);
      }
      mira.addScaledVector(lado, ((x[0] + x[1]) / 2) * dist).addScaledVector(cima, ((y[0] + y[1]) / 2) * dist);
    }
    camera.position.copy(mira).addScaledVector(olhar, dist / zoom);
    camera.lookAt(mira);

    // Etiquetas com tamanho fixo na tela
    for (const { s, largura } of marcas) {
      const px = (2 * tan * v.copy(camera.position).sub(s.position).dot(olhar)) / h;
      s.scale.set(largura * px, ALTURA * px, 1);
    }
    R.render(cena, camera);
  }
  const redesenhar = () => { pedido ||= requestAnimationFrame(desenhar); };
  const girar = (dx: number, dy: number) => { az -= dx * 0.008; if (!Array.isArray(alvo)) az = limitar(az, -1.4, 1.4); el = limitar(el + dy * 0.008, 0, 1.4); redesenhar(); };
  const aproximar = (f: number) => { zoom = limitar(zoom * f, 1, 3); redesenhar(); };

  // Um dedo gira, dois dedos aproximam
  const fim = new AbortController(), ouvir = { signal: fim.signal }, dedos = new Map<number, { x: number; y: number }>();
  const abertura = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  caixa.addEventListener('pointerdown', e => { caixa.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, ouvir);
  caixa.addEventListener('pointermove', e => {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    const agora = { x: e.clientX, y: e.clientY };
    if (dedos.size === 1) girar(agora.x - antes.x, agora.y - antes.y);
    const a = dedos.size === 2 ? abertura() : 0;
    dedos.set(e.pointerId, agora);
    if (a) aproximar(abertura() / a);
  }, ouvir);
  for (const t of ['pointerup', 'pointercancel'] as const) caixa.addEventListener(t, e => dedos.delete(e.pointerId), ouvir);
  caixa.addEventListener('wheel', e => { e.preventDefault(); aproximar(Math.exp(-e.deltaY * 0.001)); }, { signal: fim.signal, passive: false });
  caixa.addEventListener('keydown', e => {
    const passo = ({ ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 15], ArrowDown: [0, -15] } as Record<string, [number, number]>)[e.key];
    if (passo) { e.preventDefault(); girar(...passo); }
  }, ouvir);
  const tamanho = new ResizeObserver(redesenhar);
  tamanho.observe(caixa);
  desenhar();

  const fotografar = (largura: number, altura: number) => {
    const densidade = R.getPixelRatio(), k = 2.6, c = document.createElement('canvas'); // k: etiquetas legíveis na imagem
    c.width = largura; c.height = altura;
    R.setPixelRatio(1); R.setSize(largura, altura, false);
    enquadrar(largura / k, altura / k, 1);
    c.getContext('2d')!.drawImage(R.domElement, 0, 0);
    R.setPixelRatio(densidade);
    desenhar();
    return c;
  };

  return { fotografar, fechar: () => {
    fim.abort(); tamanho.disconnect(); cancelAnimationFrame(pedido);
    cena.traverse(o => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      if (o instanceof THREE.Mesh) o.geometry.dispose();
      const mat = o.material as THREE.MeshStandardMaterial;
      mat.map?.dispose(); mat.dispose();
    });
    sol.dispose(); ambiente.dispose(); pmrem.dispose(); R.dispose(); R.domElement.remove();
  } };
}
