import * as THREE from 'three';
import { area, bancadas, bordasLivres, fechamentos, ladosAbertos, larguraFundo, paredesNasPontas, planta, prateleiras, subtrair, temBancada, trechoDaPlaca, volumes, type Volume } from '../compartilhado/disposicao';
import type { Bancada, Churrasqueira, Desenho, Recorte, Soleira, Tumulo } from '../compartilhado/projeto';
import { criarMateriais, type Materiais } from './materiais';

const M = 0.01; // cm para metros

/** Caixa em cm, posicionada pelo canto esquerdo, de baixo e de trás. */
function caixa(g: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const geo = new THREE.BoxGeometry(w * M, h * M, d * M);
  // A textura segue o tamanho real da pedra, sem esticar.
  const uv = geo.attributes.uv, medidas = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = medidas[i >> 2];
    uv.setXY(i, uv.getX(i) * u * M, uv.getY(i) * v * M);
  }
  const o = new THREE.Mesh(geo, mat);
  o.position.set((x + w / 2) * M, (y + h / 2) * M, (z + d / 2) * M);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}

function cilindro(g: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, raio: number, h: number) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(raio * M, raio * M, h * M, 32), mat);
  o.position.set(x * M, (y + h / 2) * M, z * M);
  o.castShadow = true;
  g.add(o);
}

/** Cuba ou tanque, com torneira. */
function cuba(g: THREE.Object3D, m: Materiais, r: Recorte, topo: number, D: number) {
  const { largura: w, profundidade: d } = r, x = r.posicao - w / 2, z = (D - d) / 2, fundo = r.tipo === 'tanque' ? 30 : 18;
  if (r.formato === 'oval') {
    const bojo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.louca);
    bojo.scale.set((w / 2 + 0.4) * M, (fundo - 2) * M, (d / 2 + 0.4) * M); // embutida por baixo da pedra
    bojo.position.set(r.posicao * M, (topo - 2) * M, (D / 2) * M);
    bojo.receiveShadow = true;
    g.add(bojo);
  } else {
    caixa(g, m.inox, x, topo - fundo, z, w, 1, d);
    for (const zz of [z, z + d - 0.6]) caixa(g, m.inox, x, topo - fundo, zz, w, fundo - 0.4, 0.6);
    for (const xx of [x, x + w - 0.6]) caixa(g, m.inox, xx, topo - fundo, z, 0.6, fundo - 0.4, d);
  }
  cilindro(g, m.aro, r.posicao, topo - fundo + 1, D / 2, r.formato === 'oval' ? 2 : 3.5, 0.3);
  torneira(g, m, r, topo, z);
}

/** Lavatório da própria pedra: fundo, de paredes retas, com caimento dos quatro lados para o ralo. */
function esculpido(g: THREE.Object3D, m: Materiais, pedra: THREE.Material, r: Recorte, topo: number, D: number, E: number) {
  const { largura: w, profundidade: d } = r, x = r.posicao - w / 2, z = (D - d) / 2, beira = 11, ralo = 12.5, e = 2, h = ralo + e - E;
  for (const zz of [z - e, z + d]) caixa(g, pedra, x - e, topo - E - h, zz, w + 2 * e, h, e);
  for (const xx of [x - e, x + w]) caixa(g, pedra, xx, topo - E - h, z, e, h, d);
  caixa(g, pedra, x, topo - ralo - e, z, w, e, d);
  // Quatro planos que se encontram no ralo
  const cantos = [[x, z], [x, z + d], [x + w, z + d], [x + w, z]], cx = x + w / 2, cz = z + d / 2, pos: number[] = [], uv: number[] = [];
  cantos.forEach((a, i) => {
    const b = cantos[(i + 1) % 4];
    for (const [px, py, pz] of [[a[0], topo - beira, a[1]], [b[0], topo - beira, b[1]], [cx, topo - ralo, cz]]) { pos.push(px * M, py * M, pz * M); uv.push(px * M, -pz * M); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const fundo = new THREE.Mesh(geo, pedra);
  fundo.receiveShadow = true;
  g.add(fundo);
  for (const [px, pz] of cantos) traco(g, m.vinco, [px, topo - beira + 0.05, pz], [cx, topo - ralo + 0.05, cz]);
  cilindro(g, m.louca, cx, topo - ralo - 0.2, cz, 3.4, 0.8);
  cilindro(g, m.preto, cx, topo - ralo - 0.2, cz, 2, 0.9);
  torneira(g, m, r, topo, z);
}

/** Linha fina entre dois pontos, em cm. */
function traco(g: THREE.Object3D, mat: THREE.Material, de: number[], ate: number[]) {
  const a = new THREE.Vector3(...de).multiplyScalar(M), b = new THREE.Vector3(...ate).multiplyScalar(M);
  const o = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0005, a.distanceTo(b)), mat);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  g.add(o);
  o.lookAt(g.localToWorld(b.clone()));
}

function torneira(g: THREE.Object3D, m: Materiais, r: Recorte, topo: number, z: number) {
  const zt = Math.max(z - 5, 3);
  cilindro(g, m.inox, r.posicao, topo, zt, 1.5, 28);
  caixa(g, m.inox, r.posicao - 1.2, topo + 25.5, zt, 2.4, 2.4, 18);
  caixa(g, m.inox, r.posicao - 1.2, topo + 22.5, zt + 15.6, 2.4, 3, 2.4);
}

function cooktop(g: THREE.Object3D, m: Materiais, r: Recorte, topo: number, D: number) {
  const { largura: w, profundidade: d } = r, x = r.posicao - w / 2, z = (D - d) / 2;
  caixa(g, m.vidro, x, topo, z, w, 0.8, d);
  const bocas: [number, number, number][] = [[0.26, 0.28, 0.15], [0.74, 0.28, 0.12], [0.26, 0.7, 0.12], [0.74, 0.7, 0.15]];
  for (const [fx, fz, fr] of bocas) {
    const o = new THREE.Mesh(new THREE.RingGeometry(fr * d * M - 0.006, fr * d * M, 48), m.aro);
    o.rotation.x = -Math.PI / 2;
    o.position.set((x + fx * w) * M, (topo + 0.85) * M, (z + fz * d) * M);
    g.add(o);
  }
}

function montarBancada(g: THREE.Group, m: Materiais, p: Desenho, b: Bancada) {
  const { largura: L, profundidade: D, altura: E } = b, topo = p.alturaBancada, placas = fechamentos(p, b);
  const ret = <T extends THREE.Path>(s: T, x: number, z: number, w: number, d: number) => {
    s.moveTo(x * M, -z * M); s.lineTo((x + w) * M, -z * M); s.lineTo((x + w) * M, -(z + d) * M); s.lineTo(x * M, -(z + d) * M); s.closePath();
    return s;
  };
  const forma = ret(new THREE.Shape(), 0, 0, L, D);
  for (const r of b.recortes) {
    if (r.tipo === 'cooktop') continue; // o vidro só apoia sobre a pedra
    forma.holes.push(r.formato === 'oval'
      ? new THREE.Path().absellipse(r.posicao * M, (-D / 2) * M, (r.largura / 2) * M, (r.profundidade / 2) * M, 0, Math.PI * 2)
      : ret(new THREE.Path(), r.posicao - r.largura / 2, (D - r.profundidade) / 2, r.largura, r.profundidade));
  }
  const tampo = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: E * M, bevelEnabled: false, curveSegments: 40 }), m.pedras[b.pedra]);
  tampo.rotation.x = -Math.PI / 2;
  tampo.position.y = (topo - E) * M;
  tampo.castShadow = tampo.receiveShadow = true;
  g.add(tampo);
  for (const r of b.recortes) {
    if (r.tipo === 'esculpido') esculpido(g, m, m.pedras[b.pedra], r, topo, D, E);
    else (r.tipo === 'cooktop' ? cooktop : cuba)(g, m, r, topo, D);
  }

  const livres = bordasLivres(p, b), pontas = paredesNasPontas(p, b);
  let queda: number = E;
  for (const s of p.pecas) {
    if (s.tipo === 'saia' && s.altura > E) {
      queda = Math.max(queda, s.altura);
      const h = s.altura - E, y = topo - s.altura, e = 2, mat = m.pedras[s.pedra];
      // Onde desce uma placa até o chão, ela toma o lugar da saia.
      const naPonta = (x: number) => placas.some(f => f.sentido === 'lateral' && Math.abs(x - (x ? f.posicao + f.espessura : f.posicao)) < 1);
      if (s.lados.includes('frente')) for (const [i, f] of livres.frente.flatMap(t => subtrair(t, placas.map(trechoDaPlaca)))) caixa(g, mat, i, y, D - e, f - i, h, e);
      if (s.lados.includes('esquerda') && !naPonta(0)) for (const [i, f] of livres.esquerda) caixa(g, mat, 0, y, i, e, h, f - i);
      if (s.lados.includes('direita') && !naPonta(L)) for (const [i, f] of livres.direita) caixa(g, mat, L - e, y, i, e, h, f - i);
    }
    if (s.tipo === 'rodabanca') {
      caixa(g, m.pedras[s.pedra], 0, topo, 0, L, s.altura, 2);
      if (b.posicao.parede !== 'fundo') continue; // o canto já é fechado pela peça do fundo
      if (pontas.esquerda || (s.lados.includes('esquerda') && b.posicao.distancia < 1)) caixa(g, m.pedras[s.pedra], 0, topo, 2, 2, s.altura, D - 2);
      if (pontas.direita || (s.lados.includes('direita') && b.posicao.distancia + L > larguraFundo(p) - 1)) caixa(g, m.pedras[s.pedra], L - 2, topo, 2, 2, s.altura, D - 2);
    }
  }
  // Placas que descem até o chão
  const frontais = placas.filter(f => f.sentido === 'frontal');
  for (const f of placas) {
    const alto = topo - E, mat = m.pedras[f.pedra];
    if (f.sentido === 'frontal') { caixa(g, mat, f.posicao, 0, D - f.espessura, f.largura, alto, f.espessura); continue; }
    // A lateral para atrás da frontal, quando as duas se encontram.
    const atras = frontais.filter(o => f.posicao < o.posicao + o.largura && f.posicao + f.espessura > o.posicao).map(o => D - o.espessura);
    caixa(g, mat, f.posicao, 0, 0, f.espessura, alto, Math.min(f.largura, ...atras));
  }
  for (const q of prateleiras(p, b)) {
    // Encaixa entre as placas das pontas e atrás das da frente.
    const [[x0, x1] = [0, L]] = subtrair([0, L], placas.filter(f => f.sentido === 'lateral' && (f.posicao < 1 || f.posicao + f.espessura > L - 1)).map(trechoDaPlaca));
    caixa(g, m.pedras[q.pedra], x0, Math.max(0, q.altura - q.espessura), 0, x1 - x0, Math.min(q.espessura, q.altura), Math.min(q.profundidade, ...frontais.map(f => D - f.espessura), placas.length ? D - 0.3 : D));
  }
  // Emenda com a bancada vizinha.
  const temBancadaAntes = bancadas(p).some(o => o !== b && o.posicao.parede === b.posicao.parede && Math.abs(o.posicao.distancia + o.largura - b.posicao.distancia) <= 1);
  if (temBancadaAntes) {
    const x = b.posicao.parede === 'esquerda' ? L : 0;
    caixa(g, m.emenda, x - 0.15, topo, 0, 0.3, 0.06, D).castShadow = false;
    caixa(g, m.emenda, x - 0.15, topo - queda, D, 0.3, queda, 0.06).castShadow = false;
  }
}

function montarChurrasqueira(g: THREE.Group, m: Materiais, p: Desenho, c: Churrasqueira) {
  const { largura: L, profundidade: D } = c, pedra = m.pedras[c.pedra], boca = p.alturaBancada; // a bancada fica na altura da boca
  const base = 34, soleira = 4, vao = 46, verga = 7, lateral = 8;
  const y0 = boca - soleira - base, topo = y0 + c.altura, yv = boca + vao, coifa = Math.max(topo - yv - verga, 10);
  const aberto = ladosAbertos(p, c), e = aberto.esquerda ? 0 : lateral, d = aberto.direita ? 0 : lateral;

  caixa(g, pedra, 0, y0, 0, L, base, D);
  caixa(g, pedra, aberto.esquerda ? 0 : -2, boca - soleira, 0, L + (aberto.esquerda ? 0 : 2) + (aberto.direita ? 0 : 2), soleira, D + 4);
  if (e) caixa(g, pedra, 0, boca, 0, e, vao, D);
  if (d) caixa(g, pedra, L - d, boca, 0, d, vao, D);

  // Boca acesa
  caixa(g, m.fogo, e, boca, 0, L - e - d, vao, 2).castShadow = false;
  caixa(g, m.preto, e, boca, 2, L - e - d, 1.5, D - 8);
  const larg = L - e - d - 10;
  for (let i = 0; i < 46; i++) {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry((1.6 + (i % 4) * 0.5) * M, 0), i % 3 ? m.carvao : m.brasa);
    o.position.set((e + 5 + ((i * 0.618) % 1) * larg) * M, (boca + 2.6 + (i % 3) * 0.7) * M, (7 + ((i * 0.377) % 1) * (D - 24)) * M);
    o.rotation.set(i, i * 2, 0);
    g.add(o);
  }
  const luz = new THREE.PointLight(0xff7a2a, 0.35, 0.75, 2);
  luz.position.set(((e + L - d) / 2) * M, (boca + 18) * M, D * 0.45 * M);
  g.add(luz);

  // Espetos em duas alturas, com cabo de madeira
  const espeto = (x: number, y: number) => { caixa(g, m.inox, x - 0.6, y, 4, 1.2, 1.2, D + 2); caixa(g, m.cabo, x - 1.4, y - 0.5, D + 6, 2.8, 2.2, 10); };
  const util = L - e - d;
  for (const f of [0.14, 0.38, 0.62, 0.86]) espeto(e + util * f, boca + 12);
  for (const f of [0.26, 0.74]) espeto(e + util * f, boca + 24);

  // Verga e coifa reta, em blocos
  caixa(g, pedra, -2, yv, 0, L + 4, verga, D + 3);
  caixa(g, pedra, -1, yv + verga, 0, L + 2, coifa, D);
  const fiadas = Math.max(Math.round(coifa / 16), 1), h = coifa / fiadas;
  for (let i = 0; i < fiadas; i++) {
    const y = yv + verga + i * h;
    if (i) caixa(g, m.junta, -1.2, y, 0, L + 2.4, 0.4, D + 0.2).castShadow = false;
    caixa(g, m.junta, L * [0.32, 0.72, 0.42, 0.62][i % 4], y, D, 0.4, h, 0.2).castShadow = false;
  }
}

/** A soleira aparece no vão, entre dois pedaços de parede cortados. */
function montarSoleira(g: THREE.Group, m: Materiais, s: Soleira) {
  const { largura: L, profundidade: D, altura: E } = s;
  caixa(g, m.pedras[s.pedra], 0, 0, 0, L, E, D);
  for (const x of [-15, L]) caixa(g, m.alvenaria, x, 0, 0.5, 15, 40, Math.max(D - 1, 1));
}

function montarTumulo(g: THREE.Group, m: Materiais, t: Tumulo) {
  const { largura: L, profundidade: D, altura: A, cabeceira: C } = t, pedra = m.pedras[t.pedra], tampo = Math.min(4, A / 3), pe = Math.min(8, A / 4), r = 3;
  caixa(g, pedra, 0, 0, 0, L, pe, D);
  caixa(g, pedra, r, pe, r, L - 2 * r, A - pe - tampo, D - 2 * r);
  caixa(g, pedra, 0, A - tampo, 0, L, tampo, D);
  const w = L * 0.72, x = (L - w) / 2;
  if (C > 0) {
    const base = Math.min(6, C / 3);
    caixa(g, pedra, x - 4, A, 4, w + 8, base, 16);
    caixa(g, pedra, x, A + base, 8, w, C - base, 6);
  }
  if (t.cruz) {
    caixa(g, pedra, L / 2 - 2.5, A + C, 8.5, 5, CRUZ, 5);
    caixa(g, pedra, L / 2 - 13, A + C + CRUZ * 0.58, 8.5, 26, 5, 5);
  }
}
const CRUZ = 40;

function posicionar(g: THREE.Group, v: Volume, W: number) {
  const { parede, distancia: a } = v.posicao;
  if (parede === 'fundo') g.position.set(a * M, 0, 0);
  if (parede === 'esquerda') { g.position.set(0, 0, (a + v.largura) * M); g.rotation.y = Math.PI / 2; }
  if (parede === 'direita') { g.position.set(W * M, 0, a * M); g.rotation.y = -Math.PI / 2; }
  g.updateMatrixWorld();
}

type Opcoes = {
  /** No ambiente completo, as paredes são uma só para todos. */
  noAmbiente?: boolean;
};

/** Monta um desenho. Devolve também os pontos que precisam caber na tela. */
export function montar(p: Desenho, { noAmbiente = false }: Opcoes = {}) {
  const raiz = new THREE.Group(), m = criarMateriais(p), W = larguraFundo(p);
  const pontos: THREE.Vector3[] = [];
  let frente = 0, alto = 0;

  for (const v of volumes(p)) {
    const g = new THREE.Group();
    raiz.add(g);
    posicionar(g, v, W);
    if (v.tipo === 'bancada') montarBancada(g, m, p, v);
    else if (v.tipo === 'churrasqueira') montarChurrasqueira(g, m, p, v);
    else if (v.tipo === 'soleira') montarSoleira(g, m, v);
    else montarTumulo(g, m, v);
    const r = area(v, W), t = p.alturaBancada;
    const [y0, y1] = v.tipo === 'bancada' ? [fechamentos(p, v).length || prateleiras(p, v).length ? 0 : t - 18, t + 28] : v.tipo === 'churrasqueira' ? [t - 38, t - 38 + v.altura]
      : v.tipo === 'soleira' ? [0, 40] : [0, v.altura + v.cabeceira + (v.tipo === 'tumulo' && v.cruz ? CRUZ : 0)];
    // Os pedaços de parede da soleira passam das pontas dela
    const px = v.tipo === 'soleira' && v.posicao.parede === 'fundo' ? 15 : 0, pz = v.tipo === 'soleira' && !px ? 15 : 0;
    for (const x of [r.x0 - px, r.x1 + px]) for (const y of [y0, y1]) for (const z of [r.z0 - pz, r.z1 + pz + (v.tipo === 'churrasqueira' ? 16 : 0)]) pontos.push(new THREE.Vector3(x * M, y * M, z * M));
    frente = Math.max(frente, r.z1); alto = Math.max(alto, y1);
  }

  const centro = new THREE.Box3().setFromPoints(pontos).getCenter(new THREE.Vector3());
  if (noAmbiente) return { raiz, pontos, centro };

  // Paredes vistas só por dentro, para nunca tapar o projeto
  const plano = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.parede);
    o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; o.renderOrder = -1;
    raiz.add(o);
  };
  const tem = (q: string) => volumes(p).some(v => v.posicao.parede === q);
  const temPlaca = p.pecas.some(q => q.tipo === 'fechamento' || q.tipo === 'prateleira' || q.tipo === 'soleira' || q.tipo === 'tumulo'), sobra = 2, xe = tem('esquerda') ? 0 : -sobra, xd = W * M + (tem('direita') ? 0 : sobra), ya = temPlaca ? 0 : -1, yb = Math.max(alto * M + 0.6, 2.1), zf = frente * M + sobra;
  if (temBancada(p)) plano(xd - xe, yb - ya, (xe + xd) / 2, (ya + yb) / 2, -0.002, 0);
  if (tem('esquerda')) plano(zf, yb - ya, -0.002, (ya + yb) / 2, zf / 2, Math.PI / 2);
  if (tem('direita')) plano(zf, yb - ya, W * M + 0.002, (ya + yb) / 2, zf / 2, -Math.PI / 2);

  // Com peças que chegam ao chão, o chão também recebe sombra
  if (temPlaca) {
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(xd - xe, zf), m.parede);
    chao.rotation.x = -Math.PI / 2;
    chao.position.set((xe + xd) / 2, -0.002, zf / 2);
    chao.receiveShadow = true; chao.renderOrder = -1;
    raiz.add(chao);
  }

  return { raiz, pontos, centro };
}

/** Todos os desenhos no mesmo ambiente. */
export function montarTudo(desenhos: Desenho[]): ReturnType<typeof montar> {
  const { itens, largura, frente, paredes } = planta(desenhos), raiz = new THREE.Group(), pontos: THREE.Vector3[] = [];
  for (const { desenho, x, z, w, d, frente: lado } of itens) {
    const o = montar(desenho, { noAmbiente: true });
    // Canto da área ocupada que coincide com a origem do desenho depois de girar
    const [ox, oz, giro] = { frente: [0, 0, 0], direita: [0, d, 1], tras: [w, d, 2], esquerda: [w, 0, -1] }[lado];
    o.raiz.position.set((x + ox) * M, 0, (z + oz) * M);
    o.raiz.rotation.y = (giro * Math.PI) / 2;
    o.raiz.updateMatrix();
    for (const v of o.pontos) v.applyMatrix4(o.raiz.matrix);
    raiz.add(o.raiz); pontos.push(...o.pontos);
  }
  for (const x of [0, largura]) pontos.push(new THREE.Vector3(x * M, 0, 0));

  const sombra = new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }), W = largura * M, F = frente * M, sobra = 2, alto = 2.6;
  const plano = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sombra);
    o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; o.renderOrder = -1;
    raiz.add(o);
  };
  const xe = paredes.esquerda ? 0 : -sobra, xd = W + (paredes.direita ? 0 : sobra), zt = paredes.fundo ? 0 : -sobra, zf = F + sobra;
  plano(xd - xe, zf - zt, (xe + xd) / 2, -0.002, (zt + zf) / 2, -Math.PI / 2, 0);
  if (paredes.fundo) plano(xd - xe, alto, (xe + xd) / 2, alto / 2, -0.002, 0, 0);
  if (paredes.esquerda) plano(zf - zt, alto, -0.002, alto / 2, (zt + zf) / 2, 0, Math.PI / 2);
  if (paredes.direita) plano(zf - zt, alto, W + 0.002, alto / 2, (zt + zf) / 2, 0, -Math.PI / 2);
  return { raiz, pontos, centro: new THREE.Box3().setFromPoints(pontos).getCenter(new THREE.Vector3()) };
}
