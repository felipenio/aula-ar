// Catálogo de objetos. Cada um: {id, area, nome, info, criar() -> {obj, tick(t)}}.
// Modelos com y para cima, cabendo em ~1 unidade (largura do cartão).
(() => {
const T = () => AFRAME.THREE;
const mat = (cor, op = 1) => new (T().MeshStandardMaterial)({ color: cor, transparent: op < 1, opacity: op, side: T().DoubleSide, depthWrite: op === 1, roughness: .6 });
const malha = (g, cor, op) => new (T().Mesh)(g, mat(cor, op));
const em = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const grupo = (...f) => { const g = new (T().Group)(); f.forEach(o => g.add(o)); return g; };
const bola = (r, cor, x = 0, y = 0, z = 0) => em(malha(new (T().SphereGeometry)(r, 24, 16), cor), x, y, z);
function barra(a, b, cor, r = .008) {
  const A = new (T().Vector3)(...a), B = new (T().Vector3)(...b), d = B.clone().sub(A);
  const m = malha(new (T().CylinderGeometry)(r, r, d.length(), 10), cor);
  m.position.copy(A).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(new (T().Vector3)(0, 1, 0), d.normalize());
  return m;
}
function seta(a, b, cor, r = .014) {
  const A = new (T().Vector3)(...a), B = new (T().Vector3)(...b), d = B.clone().sub(A), n = d.clone().normalize();
  const p = Math.min(.09, d.length() * .5), base = B.clone().addScaledVector(n, -p);
  const ponta = malha(new (T().ConeGeometry)(r * 2.8, p, 16), cor);
  ponta.position.copy(base).addScaledVector(n, p / 2);
  ponta.quaternion.setFromUnitVectors(new (T().Vector3)(0, 1, 0), n);
  return grupo(barra(a, base.toArray(), cor, r), ponta);
}
function rotulo(texto, pos, cor = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.font = 'bold 56px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 10; x.strokeStyle = '#000'; x.strokeText(texto, 128, 48); x.fillStyle = cor; x.fillText(texto, 128, 48);
  const s = new (T().Sprite)(new (T().SpriteMaterial)({ map: new (T().CanvasTexture)(c), depthTest: false }));
  s.scale.set(.32, .12, 1); s.position.set(...pos); return s;
}
// Sólido translúcido com arestas e vértices destacados
function solido(geo, cor, vertices = true) {
  const g = grupo(malha(geo, cor, .45));
  const arestas = new (T().EdgesGeometry)(geo, 20);
  const p = arestas.attributes.position, vistos = new Map();
  for (let i = 0; i < p.count; i += 2) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
    g.add(barra(a, b, '#ffffff', .006));
    [a, b].forEach(v => vistos.set(v.map(n => n.toFixed(3)).join(), v));
  }
  if (vertices) vistos.forEach(v => g.add(bola(.022, '#ffd400', ...v)));
  return g;
}
const girando = obj => ({ obj, tick: t => { obj.rotation.y = t * .5; } });
const geo = (id, nome, info, fazer, h, cor, vert) => ({ id, area: 'Geometria', nome, info,
  criar: () => { const s = em(solido(fazer(), cor, vert), 0, h / 2, 0); const g = grupo(s); return girando(g); } });

function orbita(r) { const m = malha(new (T().TorusGeometry)(r, .003, 6, 80), '#8899aa'); m.rotation.x = Math.PI / 2; return m; }
function sistemaSolar() {
  const g = grupo(bola(.11, '#ffb300'));
  g.children[0].material.emissive.set('#aa6600');
  // [nome, raio da órbita, tamanho, cor, período em anos]
  const P = [['Mercúrio', .17, .015, '#aaaaaa', .24], ['Vênus', .23, .024, '#e8c27a', .62], ['Terra', .30, .026, '#3b82f6', 1],
    ['Marte', .37, .019, '#d9532c', 1.88], ['Júpiter', .47, .06, '#d2a679', 11.9], ['Saturno', .60, .05, '#e5d29a', 29.5],
    ['Urano', .71, .036, '#7fd6d6', 84], ['Netuno', .81, .035, '#4466dd', 165]];
  const planetas = P.map(([nome, r, s, cor, per]) => {
    g.add(orbita(r)); const p = grupo(bola(s, cor), rotulo(nome, [0, s + .045, 0]));
    p.children[1].scale.set(.2, .075, 1);
    if (nome === 'Saturno') { const a = malha(new (T().RingGeometry)(s * 1.4, s * 2.1, 40), '#c9b27a', .8); a.rotation.x = 1.25; p.add(a); }
    g.add(p); return { p, r, per };
  });
  g.scale.setScalar(.75);
  const base = grupo(em(g, 0, .25, 0));
  return { obj: base, tick: t => planetas.forEach(({ p, r, per }, i) => {
    const a = t * 1.2 / Math.sqrt(per) + i; p.position.set(r * Math.cos(a), 0, -r * Math.sin(a)); }) };
}
function atomoCarbono() {
  const nucleo = grupo();
  for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4;
    nucleo.add(bola(.045, i % 2 ? '#ef4444' : '#9ca3af', r * Math.cos(a) * .065, y * .065, r * Math.sin(a) * .065)); }
  const g = grupo(nucleo), e = [];
  [[.24, 2, .5], [.40, 4, -.35]].forEach(([r, n, inc]) => {
    const camada = grupo(orbita(r)); camada.rotation.z = inc; g.add(camada);
    for (let i = 0; i < n; i++) { const b = bola(.028, '#38bdf8'); camada.add(b); e.push({ b, r, f: i * 2 * Math.PI / n, v: .36 / r }); }
  });
  return { obj: grupo(em(g, 0, .45, 0)), tick: t => { g.rotation.y = t * .25; nucleo.rotation.y = t;
    e.forEach(({ b, r, f, v }) => b.position.set(r * Math.cos(f + t * v), 0, -r * Math.sin(f + t * v))); } };
}
function molecula(atomos, ligacoes) {
  const g = grupo();
  atomos.forEach(([el, p]) => {
    const [cor, r] = { O: ['#ef4444', .13], H: ['#f3f4f6', .085], C: ['#4b5563', .13] }[el];
    g.add(bola(r, cor, ...p), rotulo(el, [p[0], p[1] + r + .06, p[2]]));
  });
  ligacoes.forEach(([i, j, dupla]) => (dupla ? [-.03, .03] : [0]).forEach(d => {
    const a = atomos[i][1], b = atomos[j][1];
    g.add(barra([a[0], a[1] + d, a[2]], [b[0], b[1] + d, b[2]], '#d1d5db', .018));
  }));
  return girando(grupo(em(g, 0, .42, 0)));
}
function vetores() {
  const a = [.55, 0, 0], b = [.2, .5, 0], s = [.75, .5, 0];
  const g = grupo(seta([0, 0, 0], a, '#ef4444'), seta([0, 0, 0], b, '#3b82f6'), seta([0, 0, 0], s, '#22c55e', .02),
    barra(a, s, '#3b82f6', .004), barra(b, s, '#ef4444', .004),
    rotulo('a', [.32, -.07, 0], '#ff8080'), rotulo('b', [.02, .32, 0], '#80b0ff'), rotulo('a + b', [.5, .42, 0], '#70f090'));
  const base = grupo(em(g, -.38, .15, 0));
  return { obj: base, tick: t => { base.rotation.y = Math.sin(t * .5) * .35; } };
}
function planoInclinado() {
  const ang = Math.PI / 6, L = 1, H = Math.tan(ang) * L, forma = new (T().Shape)();
  forma.moveTo(-L / 2, 0); forma.lineTo(L / 2, 0); forma.lineTo(L / 2, H); forma.closePath();
  const cunha = em(solido(new (T().ExtrudeGeometry)(forma, { depth: .3, bevelEnabled: false }), '#a78bfa', false), 0, 0, -.15);
  const dir = [Math.cos(ang), Math.sin(ang)], nor = [-Math.sin(ang), Math.cos(ang)], lado = .15;
  const bloco = malha(new (T().BoxGeometry)(lado, lado, lado), '#f59e0b', .85); bloco.rotation.z = ang;
  const forcas = grupo(
    seta([0, 0, 0], [0, -.36, 0], '#ef4444'), rotulo('P', [.07, -.34, 0], '#ff8080'),
    seta([0, 0, 0], [nor[0] * .31, nor[1] * .31, 0], '#3b82f6'), rotulo('N', [nor[0] * .39, nor[1] * .39, 0], '#80b0ff'),
    seta([0, 0, 0], [dir[0] * .12, dir[1] * .12, 0], '#22c55e'), rotulo('Fat', [dir[0] * .24, dir[1] * .24, 0], '#70f090'));
  forcas.position.z = .17;
  const corpo = grupo(bloco, forcas), g = grupo(cunha, corpo, rotulo('30°', [-.2, .05, .18]));
  return { obj: grupo(em(g, 0, .15, 0)), tick: () => {
    const s = .62; // posição fixa ao longo da rampa (bloco em equilíbrio)
    corpo.position.set(-L / 2 + dir[0] * s + nor[0] * lado / 2, dir[1] * s + nor[1] * lado / 2, 0); } };
}
function onda() {
  const N = 41, pts = [], g = grupo(barra([-.65, 0, 0], [.65, 0, 0], '#9ca3af', .004));
  for (let i = 0; i < N; i++) { const b = bola(.022, i === 20 ? '#ef4444' : '#38bdf8'); g.add(b); pts.push(b); }
  g.add(seta([-.6, .32, 0], [-.25, .32, 0], '#22c55e'), rotulo('v', [-.42, .41, 0], '#70f090'));
  return { obj: grupo(em(g, 0, .35, 0)), tick: t => pts.forEach((b, i) => {
    const x = -.65 + 1.3 * i / (N - 1); b.position.set(x, .18 * Math.sin(2 * Math.PI * (x / .65 - t * .6)), 0); }) };
}
window.KIT = { T, mat, malha, em, grupo, bola, barra, seta, rotulo, solido };
window.OBJETOS = [
  geo('cubo', 'Cubo', 'V=8 · A=12 · F=6\nVolume = a³ · Área = 6a²', () => new (T().BoxGeometry)(.5, .5, .5), .5, '#3b82f6'),
  geo('paralelepipedo', 'Paralelepípedo', 'V=8 · A=12 · F=6\nVolume = a·b·c · Área = 2(ab+ac+bc)', () => new (T().BoxGeometry)(.7, .4, .4), .4, '#06b6d4'),
  geo('prisma', 'Prisma triangular', 'V=6 · A=9 · F=5\nVolume = área da base × altura', () => new (T().CylinderGeometry)(.33, .33, .6, 3), .6, '#10b981'),
  geo('piramide', 'Pirâmide quadrada', 'V=5 · A=8 · F=5\nVolume = (área da base × h) ÷ 3', () => new (T().ConeGeometry)(.4, .6, 4), .6, '#f59e0b'),
  geo('cilindro', 'Cilindro', 'Volume = πr²h\nÁrea = 2πr(r + h)', () => new (T().CylinderGeometry)(.27, .27, .6, 48), .6, '#8b5cf6', false),
  geo('cone', 'Cone', 'Volume = πr²h ÷ 3\nÁrea = πr(r + g)', () => new (T().ConeGeometry)(.3, .6, 48), .6, '#ec4899', false),
  geo('esfera', 'Esfera', 'Volume = 4πr³ ÷ 3\nÁrea = 4πr²', () => new (T().SphereGeometry)(.33, 18, 12), .66, '#ef4444', false),
  { id: 'solar', area: 'Ciências', nome: 'Sistema solar', info: 'Quanto mais longe do Sol, mais longa a órbita.\nTamanhos e distâncias fora de escala.', criar: sistemaSolar },
  { id: 'atomo', area: 'Ciências', nome: 'Átomo de carbono', info: 'Modelo de Bohr: 6 prótons, 6 nêutrons, 6 elétrons\nCamadas: K=2, L=4', criar: atomoCarbono },
  { id: 'agua', area: 'Ciências', nome: 'Água (H₂O)', info: 'Geometria angular, cerca de 104,5°', criar: () => molecula([['O', [0, .08, 0]], ['H', [-.24, -.11, 0]], ['H', [.24, -.11, 0]]], [[0, 1], [0, 2]]) },
  { id: 'co2', area: 'Ciências', nome: 'Gás carbônico (CO₂)', info: 'Geometria linear (180°), duas ligações duplas', criar: () => molecula([['C', [0, 0, 0]], ['O', [-.36, 0, 0]], ['O', [.36, 0, 0]]], [[0, 1, true], [0, 2, true]]) },
  { id: 'metano', area: 'Ciências', nome: 'Metano (CH₄)', info: 'Geometria tetraédrica, cerca de 109,5°', criar: () => molecula([['C', [0, 0, 0]], ['H', [0, .33, 0]], ['H', [.31, -.11, 0]], ['H', [-.155, -.11, .27]], ['H', [-.155, -.11, -.27]]], [[0, 1], [0, 2], [0, 3], [0, 4]]) },
  { id: 'vetores', area: 'Física', nome: 'Soma de vetores', info: 'Regra do paralelogramo:\na diagonal é o vetor resultante a + b', criar: vetores },
  { id: 'plano', area: 'Física', nome: 'Plano inclinado', info: 'Bloco em repouso: P (peso), N (normal), Fat (atrito)\nFat = P·sen 30° · N = P·cos 30°', criar: planoInclinado },
  { id: 'onda', area: 'Física', nome: 'Onda transversal', info: 'Cada ponto só sobe e desce (veja o vermelho);\na energia é que avança.', criar: onda },
];
})();
