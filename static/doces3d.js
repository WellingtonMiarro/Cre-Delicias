// Doces em 3D da Crê Delícias. Cada produto do cardápio tem um campo "m" que diz qual modelo usar.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
let semente = 7;
const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);

// ---------- cores e materiais ----------
export const SABORES = {
  choco: { nome: 'Brigadeiro 50% cacau', cor: '#5a2814', r: .32, cc: .7 },
  ninho: { nome: 'Brigadeiro de ninho', cor: '#ffdf9e', r: .45, cc: .35 },
  brownie: { nome: 'Brownie da Crê', cor: '#341509', r: .92, cc: 0, aspero: 1 },
  morango: { nome: 'Morango', cor: '#d8192f', r: .28, cc: .8 },
  maracuja: { nome: 'Mousse de maracujá', cor: '#fbae10', r: .4, cc: .4 },
  abacaxi: { nome: 'Doce de abacaxi', cor: '#f7b91d', r: .3, cc: .7 },
  uva: { nome: 'Uva verde', cor: '#93bd2c', r: .22, cc: .9 },
  avela: { nome: 'Creme de avelã', cor: '#693419', r: .2, cc: 1 },
  leite: { nome: 'Doce de leite', cor: '#b9692a', r: .25, cc: .9 },
  coco: { nome: 'Beijinho de coco', cor: '#fffaf0', r: .75, cc: .1, aspero: .6 },
};
const EXTRA = {
  branca: { cor: '#e8b05c', r: .9, cc: 0, aspero: 1 }, massa: { cor: '#3a190c', r: .92, cc: 0, aspero: 1 },
  chocotone: { cor: '#d99a4e', r: .85, cc: 0, aspero: .8 }, crosta: { cor: '#8b4a1c', r: .6, cc: .2, aspero: .5 },
  mousseChoco: { cor: '#7d4a31', r: .55, cc: .2 }, chantilly: { cor: '#ffecc8', r: .5, cc: .25 },
  suspiro: { cor: '#ffeedd', r: .7, cc: .1 }, biscoito: { cor: '#ecc583', r: .85, cc: 0, aspero: .4 },
  ganache: { cor: '#2f1309', r: .14, cc: 1 }, mel: { cor: '#7a3b17', r: .85, cc: 0, aspero: .8 },
  folha: { cor: '#3f8a35', r: .5, cc: .3 }, semente: { cor: '#f6d774', r: .4, cc: .3 },
  papel: { cor: '#f3a9bb', r: .7, cc: 0 }, papelao: { cor: '#ee9fb2', r: .8, cc: 0 }, creme: { cor: '#fff1e3', r: .8, cc: 0 },
  fita: { cor: '#f07f9a', r: .35, cc: .5 }, dourado: { cor: '#d9a441', r: .3, cc: .4, metal: .85 },
  amendoim: { cor: '#d8a35c', r: .7, cc: .1 }, banana: { cor: '#ffd35e', r: .5, cc: .3 },
  prato: { cor: '#ffffff', r: .15, cc: 1 }, vermelho: { cor: '#c4161c', r: .25, cc: .8, metal: .35 },
  preto: { cor: '#1b1718', r: .25, cc: .8, metal: .35 }, verde: { cor: '#137a3a', r: .25, cc: .8, metal: .35 },
  aluminio: { cor: '#d5d8dc', r: .25, cc: .2, metal: .9 }, azul: { cor: '#2f7fd0', r: .4, cc: .4 },
  rotulo: { cor: '#ffb9c8', r: .6, cc: .2 }, chama: { cor: '#ffb02e', r: .5, cc: 0 }, borracha: { cor: '#2a0f07', r: .5, cc: .3 },
};
let texRuido;
function ruido() {
  if (texRuido) return texRuido;
  const n = 128, d = new Uint8Array(n * n * 4); const s = semente;
  for (let i = 0; i < n * n; i++) { const v = 90 + rnd() * 165 * (rnd() > .18 ? 1 : .25); d.set([v, v, v, 255], i * 4); }
  semente = s;
  texRuido = new THREE.DataTexture(d, n, n); texRuido.wrapS = texRuido.wrapT = THREE.RepeatWrapping;
  texRuido.repeat.set(1.6, 1.6); texRuido.magFilter = THREE.LinearFilter; texRuido.minFilter = THREE.LinearMipmapLinearFilter;
  texRuido.generateMipmaps = true; texRuido.needsUpdate = true; return texRuido;
}
const mats = {};
export function mat(k) {
  if (mats[k]) return mats[k];
  const d = SABORES[k] || EXTRA[k];
  const m = new THREE.MeshPhysicalMaterial({ color: d.cor, roughness: d.r, clearcoat: d.cc, clearcoatRoughness: .22, metalness: d.metal || 0 });
  if (d.aspero) { m.bumpMap = ruido(); m.bumpScale = 2.2 * d.aspero; }
  return (mats[k] = m);
}
const vidro = (o = .13) => mats['v' + o] ||= new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, envMapIntensity: 1.7 });

// ---------- peças ----------
const M = (g, k, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, typeof k === 'string' ? mat(k) : k); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const G = (...f) => { const g = new THREE.Group(); f.flat(9).forEach(o => o && g.add(o)); return g; };
const pos = (o, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
const caixa = (w, h, d, k, r = .08) => M(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, h / 2.01, w / 2.01, d / 2.01)), k);

// disco com borda macia; onda deixa o topo irregular como creme
function disco(r1, r2, h, k, onda = 0, b = .05) {
  b = Math.min(b, h / 2.2);
  const p = [[0, 0], [r1 - b, 0], [r1, b], [r2, h - b], [r2 - b, h], [r2 * .55, h + onda * .3], [0, h + onda * .4]].map(a => new THREE.Vector2(...a));
  const g = new THREE.LatheGeometry(p, 56);
  if (onda) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = a.getY(i); if (y > h * .5) a.setY(i, y + Math.sin(Math.atan2(z, x) * 5 + r1 * 9) * onda * .35 * Math.hypot(x, z) / r2); } g.computeVertexNormals(); }
  return M(g, k);
}
// bico de confeitar: espiral que afina
function bico(R, alt, k, voltas = 3.2, grosso = .3, estrias = 7) {
  const N = 190, C = 28, P = [], I = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * voltas * TAU, rr = R * Math.pow(1 - t, .85), e = grosso * (1 - t * .72) * Math.min(1, (1 - t) * 7 + .02) * Math.min(1, t * 14 + .25);
    const c = V(Math.cos(a) * rr, grosso * .55 + t * alt, Math.sin(a) * rr), n = V(Math.cos(a), 0, Math.sin(a)), u = V(0, 1, 0);
    for (let j = 0; j <= C; j++) { const b = j / C * TAU, q = e * (1 + .13 * Math.cos(b * estrias)); P.push(...c.clone().addScaledVector(n, Math.cos(b) * q).addScaledVector(u, Math.sin(b) * q).toArray()); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return M(g, k);
}
function espalha(n, geo, k, lugar) {
  const im = new THREE.InstancedMesh(geo, typeof k === 'string' ? mat(k) : k, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { lugar(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = true; return im;
}
const granGeo = new THREE.CapsuleGeometry(.018, .085, 3, 6);
function granulado(r, k, n = 170) {
  return espalha(n, granGeo, k, (o, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = V(Math.cos(a) * s, y, Math.sin(a) * s); o.position.copy(d).multiplyScalar(r); o.quaternion.setFromUnitVectors(V(0, 1, 0), V(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize()); });
}
export function brigadeiro(k = 'choco', r = .3, forma = true) {
  const g = G(M(new THREE.SphereGeometry(r, 32, 24), k), granulado(r * 1.02, k === 'ninho' ? 'chantilly' : k === 'coco' ? 'coco' : 'ganache', 190));
  if (forma) { const f = []; for (let i = 0; i <= 96; i++) f.push(i); const P = [], I = []; f.forEach(i => { const a = i / 96 * TAU, z = i % 2 ? .05 : -.02; P.push(Math.cos(a) * r * .68, -r, Math.sin(a) * r * .68, Math.cos(a) * r * (1.13 + z), -r * .28, Math.sin(a) * r * (1.13 + z)); }); for (let i = 0; i < 96; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); const m = mat('papel'); m.side = THREE.DoubleSide; g.add(M(b, m)); }
  return g;
}
export function morango(s = 1) {
  const p = [[0, 0], [.09, .03], [.2, .16], [.285, .34], [.29, .47], [.2, .57], [0, .59]].map(a => new THREE.Vector2(...a));
  const c = new THREE.SplineCurve(p).getPoints(26); c[0].x = c[26].x = 0;
  const raio = y => { for (let i = 1; i < c.length; i++) if (c[i].y >= y) return c[i].x; return .1; };
  const g = G(M(new THREE.LatheGeometry(c, 32), 'morango'), espalha(58, new THREE.SphereGeometry(.013, 6, 5), 'semente', (o, i) => { const y = .06 + .46 * (i + .5) / 58, a = i * 2.4; o.position.set(Math.cos(a) * raio(y) * 1.0, y, Math.sin(a) * raio(y) * 1.0); o.scale.set(1, 1.7, 1); }));
  for (let i = 0; i < 7; i++) { const f = M(new THREE.SphereGeometry(.12, 10, 6), 'folha'); f.scale.set(1.15, .14, .42); const h = G(f); f.position.x = .12; h.position.y = .585; h.rotation.set(0, i / 7 * TAU, -.32); g.add(h); }
  g.add(M(new THREE.CylinderGeometry(.018, .024, .1, 8), 'folha', 0, .63)); g.scale.setScalar(s); return g;
}
const meioMorango = (s = 1) => { const g = G(M(new THREE.SphereGeometry(.24, 24, 12, 0, TAU, 0, Math.PI / 2), 'morango')); const f = M(new THREE.CircleGeometry(.235, 24), new THREE.MeshPhysicalMaterial({ color: '#ff8d8d', roughness: .4, clearcoat: .6 })); f.rotation.x = Math.PI / 2; const c = M(new THREE.CircleGeometry(.12, 20), new THREE.MeshPhysicalMaterial({ color: '#ffe1dc', roughness: .5 })); c.rotation.x = Math.PI / 2; c.position.y = -.003; g.add(f, c); g.scale.set(s, s, s * 1.25); return g; };
const uva = (s = 1) => { const m = M(new THREE.SphereGeometry(.17, 24, 18), 'uva'); m.scale.set(s, s * 1.2, s); return m; };
const rodelaBanana = () => G(M(new THREE.CylinderGeometry(.24, .24, .08, 28), 'banana'), espalha(6, new THREE.SphereGeometry(.018, 6, 5), 'leite', (o, i) => o.position.set(Math.cos(i / 6 * TAU) * .07, .042, Math.sin(i / 6 * TAU) * .07)));
const bombomRocher = (r = .24, meio) => { const g = G(M(new THREE.SphereGeometry(r, 24, 18, 0, TAU, 0, meio ? Math.PI / 2 : Math.PI), 'avela'), espalha(80, new THREE.DodecahedronGeometry(.032), 'amendoim', (o, i) => { const y = meio ? 1 - (i + .5) / 80 : 1 - 2 * (i + .5) / 80, a = i * 2.4, s = Math.sqrt(1 - y * y); o.position.set(Math.cos(a) * s * r, y * r, Math.sin(a) * s * r); o.scale.setScalar(.6 + rnd() * .8); })); if (meio) { const f = M(new THREE.CircleGeometry(r, 24), 'leite'); f.rotation.x = Math.PI / 2; g.add(f); } return g; };
const brancoBola = (r = .2) => M(new THREE.SphereGeometry(r, 28, 20), 'chantilly');
const waffer = (k = 'choco') => { const g = G(caixa(.13, .1, .75, k, .03), caixa(.13, .1, .75, k, .03), caixa(.28, .05, .75, k, .02)); g.children[0].position.x = -.075; g.children[1].position.x = .075; g.children[2].position.y = -.045; return g; };
const farelo = (n, R, y, k, s = 1, quad) => espalha(n, new THREE.DodecahedronGeometry(.036 * s), k, o => { const a = rnd() * TAU, r = Math.sqrt(rnd()) * R; quad ? o.position.set((rnd() - .5) * quad[0], y + rnd() * .03, (rnd() - .5) * quad[1]) : o.position.set(Math.cos(a) * r, y + rnd() * .04, Math.sin(a) * r); o.rotation.set(rnd() * 6, rnd() * 6, 0); o.scale.set(.6 + rnd(), .5 + rnd() * .6, .6 + rnd()); });
const raspas = (n, R, y, k = 'choco', quad) => espalha(n, new THREE.BoxGeometry(.17, .012, .05), k, o => { const a = rnd() * TAU, r = Math.sqrt(rnd()) * R; quad ? o.position.set((rnd() - .5) * quad[0], y + rnd() * .07, (rnd() - .5) * quad[1]) : o.position.set(Math.cos(a) * r, y + rnd() * .08, Math.sin(a) * r); o.rotation.set((rnd() - .5) * 1.2, rnd() * 6, (rnd() - .5) * 1.2); });
const respingo = (R, k, n = 9) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * .3, h = .18 + rnd() * .42; const c = M(new THREE.CapsuleGeometry(.085, h, 6, 12), k, Math.cos(a) * R, -h / 2, Math.sin(a) * R); g.add(c); } return g; };
function selo(r = .3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#fff1e6'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = '#d99aa6'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  x.fillStyle = '#4a2114'; x.textAlign = 'center'; x.font = '84px Vibes, cursive'; x.fillText('Crê', 112, 118); x.font = '64px Vibes, cursive'; x.fillText('Delícias', 134, 178);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { t, r };
}
let seloMat;
const adesivo = (R, y, h = .62, ang = .55) => { if (!seloMat) seloMat = new THREE.MeshPhysicalMaterial({ map: selo().t, roughness: .6, transparent: true, alphaTest: .4 }); const g = new THREE.CylinderGeometry(R, R, h, 20, 1, true, -ang / 1, ang * 2); return M(g, seloMat, 0, y, 0); };

// ---------- doces ----------
const COPO = { r0: .62, r1: .86, h: 2.2 };
const raioCopo = y => COPO.r0 + (COPO.r1 - COPO.r0) * y / COPO.h;
export function camadaCopo(k, y, h) {
  const g = G(disco(raioCopo(y) - .035, raioCopo(y + h) - .035, h, k, .06, .06));
  if (k === 'morango') { g.clear(); g.add(disco(raioCopo(y) - .05, raioCopo(y + h) - .05, h, 'ninho', .03)); for (let i = 0; i < 9; i++) { const m = meioMorango(.95), a = i / 9 * TAU; m.position.set(Math.cos(a) * (raioCopo(y + h / 2) - .2), h / 2, Math.sin(a) * (raioCopo(y + h / 2) - .2)); m.rotation.set(0, -a + Math.PI / 2, 0); m.rotateX(-Math.PI / 2); m.rotateX(Math.PI); g.add(m); } }
  if (k === 'uva') { g.clear(); g.add(disco(raioCopo(y) - .05, raioCopo(y + h) - .05, h, 'ninho', .03)); for (let i = 0; i < 11; i++) { const m = uva(.95), a = i / 11 * TAU; m.position.set(Math.cos(a) * (raioCopo(y + h / 2) - .17), h / 2, Math.sin(a) * (raioCopo(y + h / 2) - .17)); g.add(m); } }
  if (k === 'brownie') for (let i = 0; i < 14; i++) { const c = caixa(.3, .24, .3, 'brownie', .04), a = i / 14 * TAU; c.position.set(Math.cos(a) * (raioCopo(y + h / 2) - .17), h * (.3 + (i % 3) * .2), Math.sin(a) * (raioCopo(y + h / 2) - .17)); c.rotation.set(rnd(), a, rnd() * .5); g.add(c); }
  if (k === 'abacaxi') for (let i = 0; i < 16; i++) { const c = caixa(.2, .15, .16, 'abacaxi', .03), a = i / 16 * TAU; c.position.set(Math.cos(a) * (raioCopo(y + h / 2) - .1), h * (.3 + (i % 2) * .4), Math.sin(a) * (raioCopo(y + h / 2) - .1)); c.rotation.set(rnd(), a, rnd()); g.add(c); }
  g.position.y = y; g.userData.y = y; g.userData.k = k; return g;
}
export const TOPOS = {
  chantilly: 'Chantilly com morango', brigadeiro: 'Brigadeiro', rocher: 'Bombom de avelã', brownie: 'Pedaço de brownie', raspas: 'Raspas de chocolate',
};
export function topoCopo(t) {
  const y = COPO.h - .04, g = new THREE.Group();
  const b = (k = 'chantilly') => bico(.52, .85, k, 3.1, .31);
  if (t === 'chantilly') { const m = morango(1.05); m.position.set(.1, .9, .02); m.rotation.set(Math.PI - .35, 0, .2); m.position.y = 1.55; const br = caixa(.34, .26, .34, 'brownie', .05); br.position.set(-.4, .72, .3); br.rotation.set(.3, .5, .4); g.add(b('ninho'), m, br); }
  if (t === 'brigadeiro') g.add(b('ninho'), pos(brigadeiro('choco', .3, false), .02, 1.12, 0));
  if (t === 'rocher') g.add(b('mousseChoco'), pos(bombomRocher(.3), .02, 1.12, 0), farelo(40, .7, .3, 'amendoim'));
  if (t === 'brownie') { const c = caixa(.62, .42, .62, 'brownie', .07); c.position.y = 1.05; c.rotation.set(.25, .6, .15); g.add(b('ninho'), c); }
  if (t === 'raspas') g.add(b('ninho'), espalha(60, new THREE.BoxGeometry(.2, .014, .06), 'choco', o => { const h = rnd(), a = rnd() * TAU, r = .78 * (1 - h) + .06; o.position.set(Math.cos(a) * r, .3 + h * .85, Math.sin(a) * r); o.rotation.set(rnd() * 2, rnd() * 6, rnd()); }));
  g.position.y = y; g.userData.y = y; return g;
}
export const vidroCopo = () => { const p = [[0, -.03], [COPO.r0, -.03], [COPO.r1, COPO.h + .06], [COPO.r1 + .07, COPO.h + .08], [COPO.r1 + .07, COPO.h + .13], [COPO.r1 + .01, COPO.h + .12]].map(a => new THREE.Vector2(...a)); const m = M(new THREE.LatheGeometry(p, 64), vidro(.13)); m.castShadow = false; m.renderOrder = 5; return m; };
export function copo(camadas, topo, mini) {
  const g = new THREE.Group(), h = (COPO.h - .06) / camadas.length; g.userData.camadas = [];
  camadas.forEach((k, i) => { const c = camadaCopo(k, i * h, h + .02); g.add(c); g.userData.camadas.push(c); });
  const t = topoCopo(topo), v = vidroCopo(); g.add(t, v); g.userData.topo = t; g.userData.vidro = v;
  const a = adesivo(raioCopo(1.05) + .035, 1.05, .74, .5); a.scale.set(1, 1, 1); g.add(a); g.userData.selo = a;
  if (mini) g.scale.set(1, .74, 1); return g;
}
function fatia(cs, cob, topo) {
  const R = 1.75, ang = .82, g = new THREE.Group(); let y = 0;
  const cunha = (h, k, r = R, extra = 0) => { const s = new THREE.Shape(); s.moveTo(-extra, 0); const n = 18, a0 = -ang / 2, d = extra ? .0 : 0; s.lineTo(Math.cos(a0 - d) * r, Math.sin(a0 - d) * r); for (let i = 1; i <= n; i++) s.lineTo(Math.cos(a0 + ang * i / n) * r, Math.sin(a0 + ang * i / n) * r); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: h - .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 }); e.rotateX(-Math.PI / 2); e.translate(0, .025, 0); return M(e, k); };
  cs.forEach(([k, h]) => { const c = cunha(h, k, SABORES[k] && k !== 'brownie' ? R + .015 : R); c.position.y = y; y += h; g.add(c); });
  const t = cunha(.14, cob, R + .08); t.position.y = y; g.add(t);
  const s = new THREE.CylinderGeometry(R + .06, R + .06, y + .1, 20, 1, false, Math.PI / 2 - ang / 2, ang); g.add(M(new THREE.CylinderGeometry(R + .09, R + .09, y + .12, 24, 1, true, Math.PI / 2 - ang / 2 - .015, ang + .03), (() => { const m = mat(cob).clone(); m.side = THREE.DoubleSide; return m; })(), 0, (y + .12) / 2, 0));
  const topY = y + .14;
  if (topo === 'brigadeiro') g.add(pos(brigadeiro('choco', .27, false), 1.32, topY + .24, 0));
  if (topo === 'raspas') { const r = raspas(70, .5, topY + .02); r.position.x = 1.15; g.add(r); }
  if (topo === 'branco') g.add(pos(brancoBola(.24), 1.35, topY + .22, 0), pos(brancoBola(.14), 1.05, topY + .12, .22));
  g.children.forEach(c => (c.position.x -= 1.0));
  const p = disco(1.55, 1.55, .12, 'prato', 0); p.position.y = -.14; g.add(p); g.rotation.y = -.75; g.position.y = .14; return G(g);
}
function bolo(cs, cob, topo, r = 1.2, laco = 'fita') {
  const g = new THREE.Group(); let y = 0;
  cs.forEach(([k, h]) => { const c = disco(r, r, h, k, 0, .035); c.position.y = y; y += h; g.add(c); });
  const t = disco(r, r * .98, .2, cob, .05, .08); t.position.y = y; g.add(t); y += .2;
  const v = M(new THREE.CylinderGeometry(r + .06, r + .06, y + .3, 64, 1, true), vidro(.16), 0, (y + .3) / 2 - .02); v.castShadow = false; v.renderOrder = 5; g.add(v);
  if (laco) { const f = M(new THREE.CylinderGeometry(r + .085, r + .085, .2, 64, 1, true), mat(laco), 0, y * .42); g.add(f); const L = new THREE.Group(); [-1, 1].forEach(s => { const o = M(new THREE.TorusGeometry(.23, .075, 12, 28), laco); o.scale.set(1.35, .8, 1.2); o.position.x = s * .32; o.rotation.z = s * .3; const c = caixa(.17, .62, .04, laco, .02); c.position.set(s * .17, -.38, 0); c.rotation.z = s * .28; L.add(o, c); }); L.add(M(new THREE.SphereGeometry(.12, 16, 12), laco, 0, 0, .05)); L.position.set(0, y * .42, r + .16); g.add(L); }
  const n = 7; if (topo) for (let i = 0; i < n; i++) { const a = i / n * TAU + .3, k = topo[i % topo.length]; let o = k === 'm' ? meioMorango(1.05) : k === 'c' ? brigadeiro('choco', .22, false) : k === 'n' ? brigadeiro('ninho', .22, false) : k === 'w' ? waffer() : brancoBola(.2); o.position.set(Math.cos(a) * r * .66, y + (k === 'm' ? .06 : .2), Math.sin(a) * r * .66); if (k === 'w') { o.rotation.set(.9, -a, .2); o.position.y += .1; } if (k === 'm') o.rotation.x = -.2; g.add(o); }
  const p = disco(r * 1.24, r * 1.24, .09, 'prato'); p.position.y = -.09; g.add(p); return g;
}
function travessa(cs, deco, P = 1) {
  const w = 3 * P, d = 1.95, g = new THREE.Group(); let y = .05;
  cs.forEach(([k, h]) => { const c = caixa(w - .12, h + .02, d - .12, k, .05); c.position.y = y + h / 2; y += h; g.add(c); });
  const H = y + .16, T = .055, v = vidro(.13);[[w, H, T, 0, d / 2], [w, H, T, 0, -d / 2], [T, H, d, w / 2, 0], [T, H, d, -w / 2, 0]].forEach(([a, b, c, x, z]) => { const m = caixa(a, b, c, v, .025); m.position.set(x, H / 2, z); m.castShadow = false; m.renderOrder = 5; g.add(m); });
  const q = [w - .5, d - .5], grade = (nx, nz, f) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const o = f(i, j); o.position.x += (i - (nx - 1) / 2) * q[0] / Math.max(1, nx - 1); o.position.z += (j - (nz - 1) / 2) * q[1] / Math.max(1, nz - 1); g.add(o); } }, nx = P < 1 ? 3 : 4;
  if (deco === 'uva') grade(nx + 1, 3, (i, j) => pos(uva(.95), 0, y + .06, 0, 0, 1, 1.2, i));
  if (deco === 'bolas') { grade(nx, 3, (i, j) => pos(brigadeiro((i + j) % 2 ? 'ninho' : 'choco', .19, false), 0, y + .16, 0)); g.add(raspas(120, 1, y + .01, 'choco', q)); }
  if (deco === 'banana') { grade(nx, 2, (i, j) => pos(rodelaBanana(), 0, y + .05, 0, i, 1, .15, .1)); g.add(farelo(90, 1, y, 'leite', .5, q)); }
  if (deco === 'maracuja') g.add(farelo(80, 1, y + .02, 'borracha', .8, q));
  if (deco === 'branco') { grade(nx, 3, () => pos(brancoBola(.2), 0, y + .14, 0)); g.add(raspas(70, 1, y + .01, 'chantilly', q)); }
  return g;
}
function pote(cs, deco) {
  const g = new THREE.Group(); let y = .04; const r = .88;
  cs.forEach(([k, h]) => { const c = disco(r, r + .02, h + .02, k, .03, .05); c.position.y = y; y += h; g.add(c); });
  const v = M(new THREE.LatheGeometry([[0, 0], [r + .02, 0], [r + .1, y + .22], [r + .17, y + .22], [r + .17, y + .28]].map(a => new THREE.Vector2(...a)), 56), vidro(.13)); v.castShadow = false; v.renderOrder = 5; g.add(v, adesivo(r + .085, y * .48, .66, .37));
  if (deco === 'uva') for (let i = 0; i < 6; i++) g.add(pos(uva(1), Math.cos(i) * .5, y + .08, Math.sin(i * 1.05) * .5, 0, 1, 1.1, i));
  if (deco === 'maracuja') { const c = disco(.62, .6, .06, 'maracuja', .02); c.position.y = y; g.add(c, farelo(26, .5, y + .06, 'borracha', 1)); }
  if (deco === 'coco') g.add(farelo(170, .8, y + .02, 'coco', .8)); if (deco === 'raspas') g.add(raspas(70, .7, y + .02));
  return g;
}
const brownie = () => { const u = () => G(caixa(1.7, .55, 1.7, 'brownie', .1), farelo(60, 1, .28, 'brownie', 1.1, [1.45, 1.45]), pos(M(new RoundedBoxGeometry(1.64, .05, 1.64, 3, .02), 'choco'), 0, .26, 0)); const b = u(); b.position.set(.1, .9, .05); b.rotation.set(.1, .55, .12); const s = M(new THREE.CircleGeometry(.52, 40), (adesivo(1, 0), seloMat)); s.rotation.x = -Math.PI / 2; s.position.y = .325; b.add(s); return G(pos(u(), 0, .28, 0, .15), b); };
const PERFIL = [[0, .78], [.35, .72], [.6, .45], [.68, .1], [.66, 0]].map(a => new THREE.Vector2(...a));
const bombom = k => {
  const pts = new THREE.SplineCurve(PERFIL).getPoints(24), casca = () => M(new THREE.LatheGeometry([...pts, new THREE.Vector2(0, 0)], 48), 'avela');
  const face = (e, m, d, z) => { const q = [...pts.map(p => new THREE.Vector2(p.x * e, .03 + p.y * e)), ...pts.slice().reverse().map(p => new THREE.Vector2(-p.x * e, .03 + p.y * e))]; return M(new THREE.ExtrudeGeometry(new THREE.Shape(q), { depth: d, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), m, 0, 0, z); };
  const metade = G(M(new THREE.LatheGeometry(pts, 32, Math.PI / 2, Math.PI), 'avela'), face(.99, 'avela', .02, -.03), face(.84, k, .03, .0));
  return G(disco(1.65, 1.65, .12, 'prato'), pos(casca(), -.72, .12, -.3), pos(casca(), .45, .12, -.75, 0, .96), pos(metade, .3, .12, .6, .3));
};
function paoMel(k) {
  const inteiro = G(disco(.95, .95, .62, 'avela', .03, .16)); const s = M(new THREE.CircleGeometry(.5, 40), (adesivo(1, 0), seloMat)); s.rotation.x = -Math.PI / 2; s.position.y = .66; inteiro.add(s);
  const meia = new THREE.Group(), cm = 'avela'; const S = (r, h, k2, y) => { const q = new THREE.Shape(); q.absarc(0, 0, r, 0, Math.PI); const e = new THREE.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 36 }); e.rotateX(-Math.PI / 2); return M(e, k2, 0, y, 0); };
  meia.add(S(.95, .64, cm, 0)); const frente = [[1.8, .2, 'mel', .16], [1.8, .16, k, .33], [1.8, .18, 'mel', .5]]; frente.forEach(([w, h, m, y]) => meia.add(pos(caixa(w, h, .06, m, .03), 0, y, .02)));
  meia.rotation.y = .1; return G(pos(inteiro, -.42, .02, -.5, .3), pos(meia, .55, .02, .75, -.18), pos(inteiro.clone(), -.5, .66, -.55, .1, .98));
}
const docinhos = (a, b, n = 4) => { const g = new THREE.Group(), q = n === 6 ? [3, 2] : [2, 2]; const w = q[0] * .78 + .16, d = q[1] * .78 + .16; g.add(pos(caixa(w, .08, d, 'papelao', .02), 0, .04, 0));[[w, .05, 0, d / 2], [w, .05, 0, -d / 2], [.05, d, w / 2, 0], [.05, d, -w / 2, 0]].forEach(([x, z, px, pz]) => g.add(pos(caixa(x, .42, z, 'papelao', .02), px, .2, pz))); let i = 0; for (let x = 0; x < q[0]; x++) for (let z = 0; z < q[1]; z++) g.add(pos(brigadeiro([a, b][(x + z) % 2], .31), (x - (q[0] - 1) / 2) * .78, .42, (z - (q[1] - 1) / 2) * .78, i++)); return g; };
const suspiros = () => { const g = new THREE.Group();[[0, 0, 0, 1], [.95, 0, .2, .9], [-.9, 0, .3, .95], [.4, 0, .95, .85], [-.45, 0, 1, .8], [.3, 0, -.85, .9], [-.6, 0, -.7, .85], [.05, .72, .25, .85]].forEach(([x, y, z, s], i) => g.add(pos(bico(.3, .62, i % 3 === 1 ? 'rotulo' : 'suspiro', 2.3, .3, 6), x, y, z, i, s))); return g; };
const biscoitos = () => { const g = new THREE.Group(), u = () => { const m = M(new THREE.CapsuleGeometry(.22, .5, 8, 20), 'biscoito'); const h = G(m); for (let i = 0; i < 5; i++) { const t = M(new THREE.TorusGeometry(.215, .022, 6, 24), 'biscoito', 0, (i - 2) * .13); t.rotation.x = Math.PI / 2; h.add(t); } return h; };[[-.7, .2, .5, .3], [0, .2, .6, -.2], [.72, .2, .45, .2], [-.4, .2, -.25, 1.2], [.4, .2, -.3, .8], [-.2, .58, .25, .9], [.42, .58, .2, -.4], [.05, .95, .15, .3]].forEach(([x, y, z, r]) => g.add(pos(u(), x, y, z, r, 1, Math.PI / 2))); g.children.forEach(o => o.rotation.set(Math.PI / 2, 0, o.rotation.y)); return g; };
function chocotone() {
  const g = G(disco(1.02, 1.08, 1.35, 'papelao', 0, .03), pos(disco(1.0, 1.0, .5, 'chocotone', 0, .2), 0, 1.2, 0), farelo(50, .99, 1.5, 'ganache', 1.4));
  const t = M(new THREE.SphereGeometry(1.1, 48, 20, 0, TAU, 0, Math.PI / 2), 'ganache'); t.scale.y = .42; t.position.y = 1.62; g.add(t, pos(respingo(1.04, 'ganache', 13), 0, 1.72, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.add(pos(brigadeiro('choco', .23, false), Math.cos(a) * .55, 2.14, Math.sin(a) * .55)); } g.add(pos(brigadeiro('choco', .27, false), 0, 2.32, 0)); g.add(pos(disco(1.3, 1.4, .08, 'dourado'), 0, -.08, 0)); for (let i = 0; i < 24; i++) g.add(pos(caixa(.018, 1.28, .02, 'fita', .008), Math.cos(i / 24 * TAU) * 1.055, .66, Math.sin(i / 24 * TAU) * 1.055, -i / 24 * TAU)); return g;
}
function fatiaChocotone(rocher) {
  const g = G(caixa(2.5, .5, 1.45, 'crosta', .22)); g.children[0].position.y = .28; g.add(pos(caixa(2.38, .16, 1.34, 'chocotone', .08), 0, .5, 0), farelo(40, 1, .55, 'ganache', 1.2, [2.2, 1.2]));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.add(pos(bico(.13, .28, rocher ? 'mousseChoco' : 'ninho', 1.8, .22, 6), (i - 2) * .47, .58, (j - .5) * .58, i));
  for (let i = 0; i < 9; i++) { const c = new THREE.CatmullRomCurve3([V((i - 4) * .27 - .1, .62, .72), V((i - 4) * .27, 1.12, .3), V((i - 4) * .27 + .04, 1.1, -.3), V((i - 4) * .27 + .1, .6, -.72)]); g.add(M(new THREE.TubeGeometry(c, 20, .035, 8), 'ganache')); }
  if (rocher) g.add(pos(bombomRocher(.3), -.5, 1.2, .1), pos(bombomRocher(.3, true), .55, 1.12, .1), farelo(80, 1, 1.08, 'amendoim', 1, [2, .9])); return g;
}
const lata = (k, h = 2.3) => { const p = [[0, 0], [.5, 0], [.6, .1], [.62, .2], [.62, h - .2], [.5, h], [.5, h + .04], [.46, h + .04], [.45, h - .02], [0, h - .02]].map(a => new THREE.Vector2(...a)); const g = G(M(new THREE.LatheGeometry(p, 56), 'aluminio'), M(new THREE.CylinderGeometry(.626, .626, h - .42, 56, 1, true), k, 0, h / 2)); g.add(M(new THREE.CylinderGeometry(.63, .63, .1, 56, 1, true), 'prato', 0, h * .34), pos(M(new THREE.TorusGeometry(.12, .03, 8, 20), 'aluminio'), .08, h + .03, 0, 0, 1, Math.PI / 2)); return g; };
const agua = k => { const p = new THREE.SplineCurve([[.5, 0], [.55, .1], [.52, .8], [.55, 1.5], [.5, 1.95], [.24, 2.35], [.2, 2.5]].map(a => new THREE.Vector2(...a))).getPoints(40); const v = M(new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...p], 48), new THREE.MeshPhysicalMaterial({ color: k ? '#a5e0c4' : '#b9dcf5', transparent: true, opacity: .42, roughness: .04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); return G(v, M(new THREE.CylinderGeometry(.56, .56, .62, 48, 1, true), k ? 'verde' : 'azul', 0, 1.12), M(new THREE.CylinderGeometry(.563, .563, .16, 48, 1, true), 'prato', 0, 1.12), M(new THREE.CylinderGeometry(.24, .24, .22, 28), k ? 'verde' : 'azul', 0, 2.6)); };

const DA = [['massa', .38], ['choco', .22], ['massa', .38], ['ninho', .24], ['massa', .34]];
const MODELOS = {
  copo2a: () => G(copo(['choco', 'ninho', 'brownie', 'choco', 'ninho'], 'brownie')),
  copoMini2a: () => copo(['choco', 'brownie', 'ninho'], 'brownie', 1),
  copoRocher: () => copo(['avela', 'brownie', 'choco', 'avela'], 'rocher', 1),
  copoAbacaxi: () => { const g = copo(['abacaxi', 'ninho', 'abacaxi', 'ninho'], 'raspas', 1); g.remove(g.userData.topo); const t = G(bico(.52, .75, 'chantilly', 3, .3)); for (let i = 0; i < 7; i++) t.add(pos(caixa(.2, .15, .17, 'abacaxi', .03), Math.cos(i) * .3, .75 + (i % 3) * .1, Math.sin(i) * .3, i)); t.position.y = 2.15; g.add(t); return g; },
  fatia2a: () => fatia(DA, 'ninho', 'raspas'), fatiaMatilda: () => fatia([['massa', .4], ['choco', .22], ['massa', .4], ['choco', .22], ['massa', .36]], 'ganache', 'brigadeiro'),
  fatiaBranco: () => fatia([['branca', .42], ['ninho', .24], ['branca', .42], ['choco', .22], ['branca', .34]], 'chantilly', 'branco'),
  boloNinho: () => bolo([['branca', .42], ['ninho', .22], ['branca', .42], ['ninho', .22], ['branca', .36]], 'ninho', 'nbnb'), bolo2a: () => bolo([['massa', .42], ['choco', .22], ['massa', .42], ['ninho', .22], ['massa', .36]], 'ninho', 'cwnw'),
  bolo2aP: () => bolo([['massa', .4], ['ninho', .22], ['massa', .4], ['choco', .22], ['massa', .3]], 'ninho', 'mcmn', .88, 'creme'), bolo2aB: () => bolo([['branca', .42], ['choco', .22], ['branca', .42], ['ninho', .22], ['branca', .36]], 'ninho', 'cwnw'),
  tortaNinho: () => bolo([['branca', .45], ['ninho', .28], ['branca', .45]], 'chantilly', 'nwnw', 1.2, 'creme'),
  kitFesta: () => { const b = bolo([['massa', .4], ['ninho', .22], ['massa', .4], ['choco', .22], ['massa', .3]], 'ninho', 'cn', .85); const v = G(M(new THREE.CylinderGeometry(.045, .045, .75, 12), 'papel', 0, .37), M(new THREE.SphereGeometry(.07, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffc04a' }), 0, .86)); v.children[1].scale.y = 1.8; v.position.y = 1.7; b.add(v); return G(pos(b, -.6, .1, -.35), pos(docinhos('ninho', 'choco', 6), 1.05, 0, .95, -.35, .72)); },
  banoffee: P => travessa([['crosta', .18], ['leite', .28], ['banana', .14], ['chantilly', .32]], 'banana', P), travUva: P => travessa([['ninho', .5], ['uva', .14], ['ninho', .14], ['ganache', .18]], 'uva', P),
  travChocotone: P => travessa([['chocotone', .28], ['ninho', .22], ['chocotone', .26], ['choco', .22]], 'bolas', P), travMaracuja: P => travessa([['maracuja', .7], ['abacaxi', .12]], 'maracuja', P),
  travBranco: P => travessa([['choco', .28], ['ninho', .24], ['choco', .16], ['chantilly', .28]], 'branco', P),
  dupla: () => G(pos(MODELOS.fatiaMatilda(), -1.25, 0, .3, .1), pos(MODELOS.fatia2a(), 1.3, 0, -.35, -.1)),
  tropical: () => G(pos(MODELOS.poteUva(), -1.35, 0, .55, .3, .85), pos(MODELOS.copoAbacaxi(), .1, 0, -.6, 0, 1), pos(MODELOS.poteMaracuja(), 1.4, 0, .5, -.3, .85)),
  chocNinho: () => fatiaChocotone(), chocRocher: () => fatiaChocotone(1), chocotone, biscoitos, suspiros, brownie,
  poteUva: () => pote([['ninho', .55], ['ganache', .2]], 'uva'), poteMaracuja: () => pote([['maracuja', .85], ['chantilly', .12]], 'maracuja'),
  tortaMaracuja: () => pote([['massa', .3], ['maracuja', .28], ['massa', .28], ['maracuja', .26], ['ganache', .13]], 'maracuja'), tortaCoco: () => pote([['massa', .32], ['coco', .28], ['massa', .3], ['coco', .28], ['massa', .14]], 'coco'),
  bombomCoco: () => bombom('coco'), bombomChoco: () => bombom('choco'), melCoco: () => paoMel('coco'), melChoco: () => paoMel('choco'), melLeite: () => paoMel('leite'), melNinho: () => paoMel('ninho'),
  docChoco: () => docinhos('choco', 'choco'), docNinho: () => docinhos('ninho', 'ninho'), docMix: () => docinhos('ninho', 'choco'),
  sBrig: () => brigadeiro('choco', .5, false), sNinho: () => brigadeiro('ninho', .5, false), sMorango: () => morango(1),
  sPimenta: () => { const c = new THREE.CatmullRomCurve3([V(0, 1.1, 0), V(.05, .7, 0), V(-.02, .3, 0), V(-.3, 0, 0)]), g = new THREE.TubeGeometry(c, 40, .17, 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.floor(i / 19) / 40, q = c.getPointAt(t), f = Math.sqrt(Math.max(.002, 1 - t)); a.setXYZ(i, q.x + (a.getX(i) - q.x) * f, q.y + (a.getY(i) - q.y) * f, a.getZ(i) * f); } g.computeVertexNormals(); return G(M(g, 'uva'), M(new THREE.SphereGeometry(.18, 16, 10), 'folha', 0, 1.1), M(new THREE.CylinderGeometry(.04, .05, .3, 8), 'folha', 0, 1.3)); },
  hero: () => copo(['choco', 'morango', 'ninho', 'brownie', 'ninho'], 'chantilly'),
  aguaGas: () => agua(1), agua: () => agua(0), lataV: () => lata('vermelho'), lataP: () => lata('preto'), lataG: () => lata('verde', 2.5),
};
export const MODELO_NOMES = { copo2a: 'Copo', fatia2a: 'Fatia de bolo', fatiaMatilda: 'Fatia de chocolate', bolo2a: 'Bolo', tortaNinho: 'Torta', travMaracuja: 'Travessa', poteMaracuja: 'Pote', brownie: 'Brownie', bombomChoco: 'Bombom', melLeite: 'Pão de mel', docMix: 'Docinhos', chocotone: 'Chocotone', biscoitos: 'Biscoitos', suspiros: 'Suspiros', lataV: 'Lata', agua: 'Garrafa' };
export function fazer(m) { semente = 7; const [k, p] = String(m || 'copo2a').split(':'); return (MODELOS[k] || MODELOS.copo2a)(p ? +p : 1); }

// ---------- palco ----------
export class Palco {
  constructor(canvas, { elev = .36, zoom = 1, dpr = 2, gira = .25, sombra = true, folga = 1.06 } = {}) {
    Object.assign(this, { canvas, elev, zoom, gira, folga, ang: 0, alvo: 0, vel: 0, ativo: false, onTick: null, elev0: elev });
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: false });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, dpr)); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .95;
    const c = this.cena = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); c.environment = pm.fromScene(new RoomEnvironment(), .04).texture; c.environmentIntensity = .55; pm.dispose();
    const l = new THREE.DirectionalLight('#fff3e4', 2.3); l.position.set(4, 7, 5); this.luz = l; c.add(l); const l2 = new THREE.DirectionalLight('#ffc4d2', 1.1); l2.position.set(-6, 3, -4); c.add(l2);
    if (sombra) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: 1, far: 20 }); l.shadow.bias = -.0006; l.shadow.normalBias = .025; l.shadow.radius = 6; const ch = this.chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: '#3a160c', opacity: .26 })); ch.rotation.x = -Math.PI / 2; ch.receiveShadow = true; c.add(ch); }
    this.cam = new THREE.PerspectiveCamera(26, 1, .1, 100); this.giro = new THREE.Group(); c.add(this.giro);
    this.t = 0; this.loop = this.loop.bind(this);
  }
  por(o) { if (this.obj) { this.giro.remove(this.obj); this.obj.traverse(x => x.geometry && x.geometry !== granGeo && x.geometry.dispose()); } this.obj = o; this.giro.add(o); this.enquadra(); }
  enquadra(suave) { const b = new THREE.Box3().setFromObject(this.obj); if (b.isEmpty()) return; const c = b.getCenter(V()), s = b.getSize(V()); let a = .01; const q = V(); this.obj.updateMatrixWorld(true); this.obj.traverse(o => { const pa = o.geometry?.attributes.position; if (!pa || o.isInstancedMesh) return; const st = Math.max(1, pa.count / 160 | 0); for (let i = 0; i < pa.count; i += st) { q.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); a = Math.max(a, Math.hypot(q.x - c.x, q.z - c.z)); } }); this.alvoC = { y: c.y, r: a, h: s.y / 2 }; if (!suave) this.obj.position.set(-c.x * this.obj.scale.x, this.obj.position.y - b.min.y, -c.z * this.obj.scale.z), this.alvoC.y = s.y / 2; if (this.chao) this.chao.position.y = 0; this.camera(); }
  camera() { const { y, r, h } = this.alvoC, e = this.elev, cam = this.cam, f = Math.tan(cam.fov * Math.PI / 360), vh = (h * Math.cos(e) + r * Math.sin(e)) * this.folga, vw = r * .94 * this.folga, d = Math.max(vh / f, vw / (f * cam.aspect)) / this.zoom + r * .5; cam.position.set(0, y + Math.sin(e) * d, Math.cos(e) * d); cam.lookAt(0, y, 0); if (this.desloca && this.w) cam.setViewOffset(this.w, this.h, this.desloca[0] * this.w, this.desloca[1] * this.h, this.w, this.h); }
  tamanho(w, h) { if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.obj) this.camera(); }
  ajusta() { const b = this.canvas.getBoundingClientRect(); if (b.width !== this.w || b.height !== this.h) { this.w = b.width; this.h = b.height; this.tamanho(b.width, b.height); } }
  desenha() { this.r.render(this.cena, this.cam); }
  liga() { if (this.ativo) return; this.ativo = true; this.ult = performance.now(); requestAnimationFrame(this.loop); }
  desliga() { this.ativo = false; }
  loop(n) { if (!this.ativo) return; const dt = Math.min(.05, (n - this.ult) / 1000); this.ult = n; this.t += dt; this.passo(dt); requestAnimationFrame(this.loop); }
  passo(dt) { this.ajusta(); if (!this.preso) { this.vel += (this.gira - this.vel) * Math.min(1, dt * 1.6); this.ang += this.vel * dt; } this.giro.rotation.y = this.ang; this.onTick && this.onTick(dt, this.t); this.desenha(); }
  arrasta() {
    const c = this.canvas; let x0, y0, tx; c.style.touchAction = 'pan-y'; c.style.cursor = 'grab';
    c.addEventListener('pointerdown', e => { this.preso = true; x0 = e.clientX; y0 = e.clientY; tx = e.timeStamp; c.style.cursor = 'grabbing'; try { c.setPointerCapture(e.pointerId); } catch { } });
    c.addEventListener('pointermove', e => { if (!this.preso) return; const dx = e.clientX - x0, dy = e.clientY - y0, dt = Math.max(8, e.timeStamp - tx); x0 = e.clientX; y0 = e.clientY; tx = e.timeStamp; this.ang += dx * .011; this.vel = Math.max(-7, Math.min(7, dx * 11 / dt)); if (e.pointerType === 'mouse') { this.elev = Math.max(.08, Math.min(1.15, this.elev + dy * .006)); this.camera(); } });
    const f = () => { this.preso = false; c.style.cursor = 'grab'; }; c.addEventListener('pointerup', f); c.addEventListener('pointercancel', f); return this;
  }
  fim() { this.desliga(); this.r.dispose(); this.r.forceContextLoss?.(); }
}
export { THREE, COPO };
