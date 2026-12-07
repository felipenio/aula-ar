// Modelos com controle deslizante: óptica, astronomia, biologia, geografia e volume.
(() => {
const { T, mat, malha, em, grupo, bola, barra, seta, rotulo, solido } = window.KIT;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, c = 2) => v.toFixed(c).replace('.', ',');
const limpar = g => { while (g.children.length) g.remove(g.children[0]); };
const etiqueta = (texto, pos, cor, k = .7) => { const s = rotulo(texto, pos, cor); s.scale.multiplyScalar(k); return s; };
const liso = cor => new (T().MeshBasicMaterial)({ color: cor });

// ---------- Óptica: lentes e espelhos esféricos (aproximação de Gauss) ----------
// espelho = "lente desdobrada": a luz que sai é espelhada em x (s = -1).
function optica(tipo) {
  const espelho = tipo.startsWith('espelho'), s = espelho ? -1 : 1;
  const f = (tipo === 'lente-conv' || tipo === 'espelho-concavo') ? .2 : -.2;
  const h = .12, X = .68, Y = .45;
  const base = grupo(), din = grupo();
  base.add(barra([-X, 0, 0], [X, 0, 0], '#94a3b8', .003));
  if (tipo === 'lente-conv') {
    const l = bola(.3, '#7dd3fc'); l.material = mat('#7dd3fc', .4); l.scale.set(.14, 1, .5); base.add(l);
  } else if (tipo === 'lente-div') {
    const p = [[0, .3], [.06, .3], [.02, .15], [.012, 0], [.02, -.15], [.06, -.3], [0, -.3]];
    const forma = new (T().Shape)(); forma.moveTo(-.06, .3);
    p.forEach(([x, y]) => forma.lineTo(x, y));
    [[-.06, -.3], [-.02, -.15], [-.012, 0], [-.02, .15]].forEach(([x, y]) => forma.lineTo(x, y));
    base.add(em(malha(new (T().ExtrudeGeometry)(forma, { depth: .12, bevelEnabled: false }), '#7dd3fc', .4), 0, 0, -.06));
  } else {
    const R = .4, sinal = f > 0 ? 1 : -1;
    for (const z of [-.05, 0, .05]) {
      let ant = null;
      for (let a = -48; a <= 48; a += 8) {
        const t = a * Math.PI / 180, p = [sinal * R * (Math.cos(t) - 1), R * Math.sin(t), z];
        if (ant) base.add(barra(ant, p, '#7dd3fc', .012));
        ant = p;
      }
    }
  }
  // focos e centros
  const marcas = espelho ? [[s * f, 'F'], [s * 2 * f, 'C']] : [[f, "F'"], [-f, 'F']];
  marcas.forEach(([x, n]) => base.add(bola(.014, '#facc15', x, 0, 0), etiqueta(n, [x, -.06, 0], '#fde047')));
  base.add(din);
  const g = grupo(em(base, 0, .45, 0));

  function raio(pontos, cor, virtual) { din.add(barra(pontos[0], pontos[1], cor, virtual ? .002 : .005)); }
  // corta o segmento que sai de (0,y0) com inclinação m para caber no quadro
  function saida(y0, m) {
    let x = X;
    if (m !== 0) x = Math.min(X, ((m > 0 ? Y : -Y) - y0) / m);
    return [s * x, y0 + m * x, 0];
  }
  function aplicar(r) {
    limpar(din);
    const p = r * Math.abs(f), noInfinito = Math.abs(p - f) < 1e-3;
    const q = noInfinito ? Infinity : 1 / (1 / f - 1 / p);
    din.add(seta([-p, 0, 0], [-p, h, 0], '#22c55e', .01), etiqueta('objeto', [-p, h + .06, 0], '#86efac'));
    const topo = [-p, h, 0];
    // raio 1: chega paralelo ao eixo e sai pela direção do foco
    raio([topo, [0, h, 0]], '#f87171'); raio([[0, h, 0], saida(h, -h / f)], '#f87171');
    // raio 2: pelo centro da lente / vértice do espelho
    raio([topo, [0, 0, 0]], '#60a5fa'); raio([[0, 0, 0], saida(0, -h / p)], '#60a5fa');
    if (noInfinito) return 'Objeto no foco: os raios saem paralelos (imagem imprópria).';
    const hi = -h * q / p, xi = s * q, m = -q / p;
    const cabe = Math.abs(xi) <= X && Math.abs(hi) <= Y;
    if (cabe) {
      din.add(seta([xi, 0, 0], [xi, hi, 0], '#e879f9', .01), etiqueta('imagem', [xi, hi + (hi > 0 ? .06 : -.06), 0], '#f0abfc'));
      if (q < 0) {   // prolongamentos (imagem virtual)
        raio([[0, h, 0], [xi, hi, 0]], '#fca5a5', true); raio([[0, 0, 0], [xi, hi, 0]], '#93c5fd', true);
      }
    }
    const tam = Math.abs(Math.abs(m) - 1) < .02 ? 'mesmo tamanho' : Math.abs(m) > 1 ? 'maior' : 'menor';
    return `p = ${num(p / Math.abs(f))}·|f| · p' = ${num(q / Math.abs(f))}·|f| · A = ${num(m)}\n` +
      `Imagem ${q > 0 ? 'real' : 'virtual'}, ${m < 0 ? 'invertida' : 'direita'}, ${tam}${cabe ? '' : ' (fora do quadro)'}`;
  }
  return { obj: g, tick: () => {}, controle: { rotulo: 'Distância do objeto', min: .4, max: 3.2, passo: .05, valor: 2.5, aplicar } };
}

// ---------- Astronomia ----------
// Sol à esquerda (-x). Corpo com o lado voltado ao Sol claro e o outro escuro.
function meioIluminado(r, claro, escuro) {
  const meia = (ini, cor) => new (T().Mesh)(new (T().SphereGeometry)(r, 32, 20, ini, Math.PI), liso(cor));
  // SphereGeometry: phi 0..π cobre z>0; de -π/2 a π/2 cobre x<0
  return grupo(meia(-Math.PI / 2, claro), meia(Math.PI / 2, escuro));
}
function raiosDeSol(g) {
  [-.3, 0, .3].forEach(z => g.add(seta([-.75, 0, z], [-.58, 0, z], '#facc15', .008)));
  g.add(etiqueta('Sol', [-.7, .09, 0], '#fde047', 1));
}
function anel(r) { const m = malha(new (T().TorusGeometry)(r, .003, 6, 80), '#64748b'); m.rotation.x = Math.PI / 2; return m; }

function faseDaLua(d) {
  const k = d / 29.53;
  if (k < .03 || k > .97) return 'Lua nova';
  if (k < .22) return 'Crescente (côncava)';
  if (k < .28) return 'Quarto crescente';
  if (k < .47) return 'Crescente gibosa';
  if (k < .53) return 'Lua cheia';
  if (k < .72) return 'Minguante gibosa';
  if (k < .78) return 'Quarto minguante';
  return 'Minguante (côncava)';
}
function luaFases() {
  const g = grupo(meioIluminado(.1, '#60a5fa', '#172554'), anel(.38));
  raiosDeSol(g);
  const lua = meioIluminado(.05, '#e5e7eb', '#374151'); g.add(lua, etiqueta('Terra', [0, .15, 0]));
  const tela = document.createElement('canvas'); tela.width = tela.height = 128;
  const tex = new (T().CanvasTexture)(tela);
  const vista = new (T().Sprite)(new (T().SpriteMaterial)({ map: tex, depthTest: false }));
  vista.scale.set(.26, .26, 1); vista.position.set(0, .52, 0);
  g.add(vista, etiqueta('no céu', [0, .7, 0], '#e2e8f0', .9));
  function desenhar(fi) {   // como se vê do hemisfério sul: na crescente a luz fica à ESQUERDA
    const c = tela.getContext('2d'), R = 58, n = 64;
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = '#1f2937'; c.beginPath(); c.arc(n, n, R, 0, 7); c.fill();
    const lado = fi <= Math.PI ? -1 : 1, t = Math.cos(fi);
    c.fillStyle = '#f1f5f9'; c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + Math.PI * i / 40; c.lineTo(n + lado * R * Math.cos(a), n + R * Math.sin(a)); }
    for (let i = 40; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / 40; c.lineTo(n + lado * t * R * Math.cos(a), n + R * Math.sin(a)); }
    c.fill(); tex.needsUpdate = true;
  }
  const aplicar = d => {
    const fi = 2 * Math.PI * d / 29.53, a = Math.PI + fi;
    lua.position.set(.38 * Math.cos(a), 0, -.38 * Math.sin(a)); desenhar(fi % (2 * Math.PI));
    return `Dia ${num(d, 0)} · ${faseDaLua(d)}`;
  };
  g.scale.setScalar(.72);
  return { obj: grupo(em(g, 0, .2, 0)), tick: () => {}, controle: { rotulo: 'Dia do ciclo', min: 0, max: 29.5, passo: .5, valor: 7.5, aplicar } };
}
function cone(r0, r1, comp, cor, op) {   // sombra apontando para +x
  const m = malha(new (T().CylinderGeometry)(r1, r0, comp, 32, 1, true), cor, op);
  m.rotation.z = -Math.PI / 2; m.position.x = comp / 2; return m;
}
function eclipses() {
  const terra = meioIluminado(.09, '#60a5fa', '#172554');
  const lua = meioIluminado(.035, '#e5e7eb', '#374151');
  const sombraTerra = grupo(cone(.09, .025, .6, '#000000', .55), cone(.09, .17, .6, '#475569', .22));
  const sombraLua = grupo(cone(.035, .003, .36, '#000000', .6), cone(.035, .09, .36, '#475569', .25));
  const g = grupo(terra, anel(.34), sombraTerra, lua, sombraLua, etiqueta('Terra', [0, .15, 0]));
  raiosDeSol(g);
  const aplicar = ang => {
    const a = ang * Math.PI / 180, p = [.34 * Math.cos(a), 0, -.34 * Math.sin(a)];
    lua.position.set(...p); sombraLua.position.set(...p);
    if (Math.abs(ang - 180) <= 6) { lua.position.y = 0; return 'ECLIPSE SOLAR: a sombra da Lua atinge a Terra (Lua nova).'; }
    if (ang <= 12 || ang >= 348) { lua.children.forEach(m => m.material.color.set('#b45309')); return 'ECLIPSE LUNAR: a Lua entra na sombra da Terra (Lua cheia).'; }
    lua.children[0].material.color.set('#e5e7eb'); lua.children[1].material.color.set('#374151');
    return 'Sem eclipse. Gire a Lua até alinhar Sol, Terra e Lua.';
  };
  g.scale.setScalar(.72);
  return { obj: grupo(em(g, 0, .3, 0)), tick: () => {}, controle: { rotulo: 'Posição da Lua', min: 0, max: 360, passo: 3, valor: 90, aplicar } };
}

// ---------- DNA ----------
function dna() {
  const N = 16, seq = 'ATGCCGTAAGCTTGCA', par = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const cor = { A: '#ef4444', T: '#facc15', G: '#22c55e', C: '#3b82f6' };
  const g = grupo(), pares = [];
  for (let i = 0; i < N; i++) {
    const ang = i * .55, y = .06 + i * .048, u = [Math.cos(ang) * .13, 0, Math.sin(ang) * .13];
    const metade = (sinal, base, fita) => grupo(
      barra([0, 0, 0], [sinal * u[0], 0, sinal * u[2]], cor[base], .011),
      bola(.024, fita, sinal * u[0], 0, sinal * u[2]));
    const velhaA = metade(1, seq[i], '#e2e8f0'), velhaB = metade(-1, par[seq[i]], '#94a3b8');
    const novaA = metade(-1, par[seq[i]], '#f472b6'), novaB = metade(1, seq[i], '#f472b6');
    [velhaA, velhaB, novaA, novaB].forEach(m => { m.position.y = y; g.add(m); });
    pares.push({ velhaA, velhaB, novaA, novaB });
  }
  const aplicar = v => {
    pares.forEach((p, i) => {   // a forquilha abre de cima para baixo
      const a = lim(v / 100 * (N + 4) - (N - 1 - i), 0, 1), n = lim(v / 100 * (N + 4) - (N - 1 - i) - 3, 0, 1);
      p.velhaA.position.x = p.novaA.position.x = .19 * a;
      p.velhaB.position.x = p.novaB.position.x = -.19 * a;
      [p.novaA, p.novaB].forEach(m => { m.visible = n > 0; m.scale.setScalar(n || .001); });
    });
    if (v === 0) return 'A pareia com T (vermelho-amarelo) · G pareia com C (verde-azul)';
    if (v < 100) return 'A helicase separa as fitas; cada fita antiga serve de molde.';
    return 'Duas moléculas iguais, cada uma com uma fita antiga e uma nova (rosa): semiconservativa.';
  };
  return { obj: g, tick: t => { g.rotation.y = Math.sin(t * .4) * .5; }, controle: { rotulo: 'Duplicação', min: 0, max: 100, passo: 1, valor: 0, aplicar } };
}

// ---------- Divisão celular (célula 2n = 4) ----------
// 8 cromátides: ordem [cromossomo (0 grande, 1 pequeno), homólogo (0, 1), cromátide (0, 1)]
const CROM = [];
for (const c of [0, 1]) for (const h of [0, 1]) for (const k of [0, 1]) CROM.push({ c, h, k });
const X2 = (x, y, k, ang = .42) => [x + (k ? .012 : -.012), y, k ? -ang : ang];  // par de irmãs em forma de X
const celula = (x = 0, y = .45, sx = .42, sy = .42) => [x, y, sx, sy];

const MITOSE = [
  ['Interfase', 'O DNA se duplica; a célula se prepara.', [celula()], q => X2((q.h ? .1 : -.1) * (q.c ? .6 : 1), .45 + (q.c ? -.1 : .09), q.k, .8), .75],
  ['Prófase', 'Cromossomos condensam; a carioteca se desfaz.', [celula()], q => X2((q.h ? .13 : -.13), .45 + (q.c ? -.13 : .11), q.k), 1],
  ['Metáfase', 'Cromossomos alinhados no centro da célula.', [celula()], q => X2(0, .45 + [.24, .09, -.08, -.21][q.c * 2 + q.h], q.k), 1],
  ['Anáfase', 'As cromátides-irmãs se separam para polos opostos.', [celula(0, .45, .5, .38)], q => [q.k ? .27 : -.27, .45 + [.2, .07, -.07, -.18][q.c * 2 + q.h], 0], 1],
  ['Telófase e citocinese', 'Duas células 2n = 4, idênticas à original.', [celula(-.33, .45, .3, .32), celula(.33, .45, .3, .32)], q => [(q.k ? .33 : -.33) + (q.h ? .07 : -.07), .45 + (q.c ? -.1 : .07), 0], .9],
];
const MEIOSE = [
  ['Interfase', 'O DNA se duplica. Célula 2n = 4.', [celula()], MITOSE[0][3], .75],
  ['Prófase I', 'Homólogos se emparelham; pode ocorrer crossing-over.', [celula()], q => X2(q.h ? .045 : -.045, .45 + (q.c ? -.13 : .11), q.k), 1],
  ['Metáfase I', 'PARES de homólogos alinhados no centro.', [celula()], q => X2(q.h ? .07 : -.07, .45 + (q.c ? -.14 : .12), q.k), 1],
  ['Anáfase I', 'Separam-se os homólogos (as irmãs continuam juntas): redução.', [celula(0, .45, .5, .38)], q => X2(q.h ? .25 : -.25, .45 + (q.c ? -.13 : .11), q.k), 1],
  ['Telófase I', 'Duas células n = 2, ainda com cromátides duplas.', [celula(-.33, .45, .3, .32), celula(.33, .45, .3, .32)], q => X2(q.h ? .33 : -.33, .45 + (q.c ? -.11 : .08), q.k), .9],
  ['Metáfase II', 'Em cada célula, os cromossomos se alinham no centro.', [celula(-.33, .45, .3, .32), celula(.33, .45, .3, .32)], q => X2((q.h ? .33 : -.33) + (q.c ? .08 : -.08), .45, q.k), .9],
  ['Anáfase II', 'Agora separam-se as cromátides-irmãs.', [celula(-.33, .45, .3, .4), celula(.33, .45, .3, .4)], q => [(q.h ? .33 : -.33) + (q.c ? .08 : -.08), .45 + (q.k ? -.2 : .2), 0], .9],
  ['Telófase II', 'Quatro células n = 2, geneticamente diferentes.', [celula(-.33, .7, .26, .22), celula(.33, .7, .26, .22), celula(-.33, .2, .26, .22), celula(.33, .2, .26, .22)], q => [(q.h ? .33 : -.33) + (q.c ? .07 : -.07), q.k ? .2 : .7, 0], .75],
];
function divisao(fases) {
  const g = grupo();
  const membranas = [0, 1, 2, 3].map(() => { const m = bola(1, '#38bdf8'); m.material = mat('#38bdf8', .16); g.add(m); return m; });
  const pecas = CROM.map(q => {
    const L = q.c ? .08 : .15, cor = q.h ? '#3b82f6' : '#ef4444';
    const o = grupo(barra([0, -L / 2, 0], [0, L / 2, 0], cor, .018), bola(.018, cor, 0, L / 2, 0), bola(.018, cor, 0, -L / 2, 0), bola(.012, '#fde047'));
    g.add(o); return { o, q };
  });
  let fase = 0, primeiro = true;
  function mover(a) {
    const [, , cels, onde, tam] = fases[fase];
    pecas.forEach(({ o, q }) => {
      const [x, y, rz] = onde(q);
      o.position.x += (x - o.position.x) * a; o.position.y += (y - o.position.y) * a;
      o.rotation.z += (rz - o.rotation.z) * a; o.scale.y += (tam - o.scale.y) * a;
    });
    membranas.forEach((m, i) => {
      const [x, y, sx, sy] = cels[i] || [cels[i % cels.length][0], cels[i % cels.length][1], .001, .001];
      m.position.x += (x - m.position.x) * a; m.position.y += (y - m.position.y) * a;
      m.scale.x += (sx - m.scale.x) * a; m.scale.y += (sy - m.scale.y) * a; m.scale.z = Math.max(.001, m.scale.x * .5);
      m.visible = m.scale.x > .01;
    });
  }
  let antes = 0;
  const aplicar = v => { fase = v; if (primeiro) { mover(1); primeiro = false; } return `${v + 1}. ${fases[v][0]}: ${fases[v][1]}`; };
  return { obj: g, tick: t => { const dt = lim(t - antes, 0, .05); antes = t; mover(1 - Math.exp(-dt * 6)); },
    controle: { rotulo: 'Fase', min: 0, max: fases.length - 1, passo: 1, valor: 0, aplicar } };
}

// ---------- Curvas de nível ----------
function curvas() {
  const N = 60, L = 1.1, H = .42;
  const pico = (x, z, cx, cz, a, s) => a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
  // altitude de 0 a ~500 m: morro alto (encosta íngreme) e morro baixo (suave)
  const alt = (x, z) => pico(x, z, -.18, 0, 500, .2) + pico(x, z, .24, .08, 280, .27);
  const P = (i, j) => { const x = -L / 2 + L * i / N, z = -L / 2 + L * j / N; return [x, alt(x, z), z]; };
  const Y = m => m / 500 * H;
  const faixas = ['#166534', '#4d7c0f', '#a16207', '#b45309', '#9a3412', '#e7e5e4'];
  const pos = [], cores = [], c = new (T().Color)();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    for (const tri of [[P(i, j), P(i, j + 1), P(i + 1, j)], [P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]]) {
      c.set(faixas[Math.min(5, Math.floor((tri[0][1] + tri[1][1] + tri[2][1]) / 3 / 100))]);
      tri.forEach(([x, m, z]) => { pos.push(x, Y(m), z); cores.push(c.r, c.g, c.b); });
    }
  }
  const geo = new (T().BufferGeometry)();
  geo.setAttribute('position', new (T().Float32BufferAttribute)(pos, 3));
  geo.setAttribute('color', new (T().Float32BufferAttribute)(cores, 3));
  geo.computeVertexNormals();
  const terreno = new (T().Mesh)(geo, new (T().MeshStandardMaterial)({ vertexColors: true, side: T().DoubleSide, roughness: .9, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  // curvas: cruza cada triângulo com o plano da altitude
  const linhas = [];
  for (let nivel = 100; nivel <= 400; nivel += 100) {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      for (const tri of [[P(i, j), P(i, j + 1), P(i + 1, j)], [P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]]) {
        const corte = [];
        for (let e = 0; e < 3; e++) {
          const a = tri[e], b = tri[(e + 1) % 3];
          if ((a[1] - nivel) * (b[1] - nivel) < 0) {
            const t = (nivel - a[1]) / (b[1] - a[1]);
            corte.push([a[0] + (b[0] - a[0]) * t, Y(nivel) + .004, a[2] + (b[2] - a[2]) * t]);
          }
        }
        if (corte.length === 2) linhas.push(...corte[0], ...corte[1]);
      }
    }
  }
  const gl = new (T().BufferGeometry)(); gl.setAttribute('position', new (T().Float32BufferAttribute)(linhas, 3));
  const contorno = new (T().LineSegments)(gl, new (T().LineBasicMaterial)({ color: '#ffffff' }));
  const relevo = grupo(terreno, contorno);
  const rotulos = [100, 200, 300, 400].map(m => { const s = etiqueta(m + ' m', [0, 0, 0], '#ffffff', .6); return { s, m }; });
  const g = grupo(relevo);
  rotulos.forEach(({ s }) => g.add(s));
  const aplicar = v => {
    const k = 1 - v / 100;
    relevo.scale.y = Math.max(.01, k);
    rotulos.forEach(({ s, m }) => {   // rótulo na frente de cada curva do morro alto
      const r = .2 * Math.sqrt(Math.log(500 / m));
      // direções diferentes para os rótulos não se sobreporem no mapa plano
      const [dx, dz] = { 100: [-1, 0], 200: [0, -1], 300: [0, 1], 400: [0, 0] }[m];
      s.position.set(-.18 + dx * r, Y(m) * k + .02, dz * r);
    });
    return v < 100 ? 'Cada linha branca une pontos de mesma altitude.' : 'Mapa plano: linhas próximas = encosta íngreme; afastadas = suave.';
  };
  return { obj: grupo(em(g, 0, .08, 0)), tick: t => { g.rotation.y = Math.sin(t * .3) * .25; },
    controle: { rotulo: 'Achatar até virar mapa', min: 0, max: 100, passo: 1, valor: 0, aplicar } };
}

// ---------- Volume ----------
function volumeBloco() {
  const A = 5, B = 4, C = 3, u = .12, g = grupo(), cubos = [];
  const caixa = new (T().BoxGeometry)(u * .94, u * .94, u * .94);
  for (let y = 0; y < C; y++) for (let z = 0; z < B; z++) for (let x = 0; x < A; x++) {
    const m = malha(caixa, ['#3b82f6', '#22c55e', '#f59e0b'][y]);
    m.position.set((x - (A - 1) / 2) * u, (y + .5) * u, (z - (B - 1) / 2) * u);
    m.add(new (T().LineSegments)(new (T().EdgesGeometry)(caixa), new (T().LineBasicMaterial)({ color: '#ffffff' })));
    g.add(m); cubos.push(m);
  }
  const moldura = solido(new (T().BoxGeometry)(A * u, C * u, B * u), '#e2e8f0', false);
  moldura.children[0].visible = false; moldura.position.y = C * u / 2;
  g.add(moldura, etiqueta('5 cm', [0, -.05, B * u / 2 + .04]), etiqueta('4 cm', [A * u / 2 + .1, -.03, 0]), etiqueta('3 cm', [-A * u / 2 - .1, C * u / 2, B * u / 2]));
  const aplicar = n => {
    cubos.forEach((m, i) => { m.visible = i < n; });
    return `${n} cubinhos de 1 cm³ = ${n} cm³ = ${n} mL\nCada camada: 5×4 = 20 · Cheio: 5×4×3 = 60 cm³`;
  };
  return { obj: grupo(em(g, 0, .15, 0)), tick: t => { g.rotation.y = .5 + Math.sin(t * .3) * .35; },
    controle: { rotulo: 'Cubinhos', min: 0, max: 60, passo: 1, valor: 7, aplicar } };
}
function volumeCilindro() {
  const R = .22, H = .6, g = grupo();
  const copo = solido(new (T().CylinderGeometry)(R, R, H, 48), '#e2e8f0', false);
  copo.children[0].material.opacity = .15; copo.position.y = H / 2;
  const agua = malha(new (T().CylinderGeometry)(R * .97, R * .97, 1, 48), '#0ea5e9', .75);
  g.add(agua, copo, barra([0, 0, 0], [R, 0, 0], '#facc15', .006), etiqueta('r = 1 dm', [R / 2, -.06, R], '#fde047'), etiqueta('4 dm', [R + .12, H, 0]));
  const aplicar = v => {
    const h = H * v / 4;
    agua.visible = v > 0; agua.scale.y = Math.max(.001, h); agua.position.y = h / 2;
    const V = Math.PI * v;
    return `V = π·r²·h = 3,14 × 1² × ${num(v, 1)} = ${num(V)} dm³\n= ${num(V)} litros`;
  };
  return { obj: grupo(em(g, 0, .1, 0)), tick: () => {}, controle: { rotulo: 'Altura da água (dm)', min: 0, max: 4, passo: .1, valor: 2, aplicar } };
}

const novo = (area, id, nome, info, criar) => ({ area, id, nome, info, criar });
window.OBJETOS.push(
  novo('Óptica', 'lente-conv', 'Lente convergente', '', () => optica('lente-conv')),
  novo('Óptica', 'lente-div', 'Lente divergente', '', () => optica('lente-div')),
  novo('Óptica', 'espelho-concavo', 'Espelho côncavo', '', () => optica('espelho-concavo')),
  novo('Óptica', 'espelho-convexo', 'Espelho convexo', '', () => optica('espelho-convexo')),
  novo('Astronomia', 'lua', 'Fases da Lua', 'Vista do hemisfério sul. Fora de escala.', luaFases),
  novo('Astronomia', 'eclipses', 'Eclipses', 'Não há eclipse todo mês: a órbita da Lua é inclinada cerca de 5°.', eclipses),
  novo('Biologia', 'dna', 'DNA', '', dna),
  novo('Biologia', 'mitose', 'Mitose', '', () => divisao(MITOSE)),
  novo('Biologia', 'meiose', 'Meiose', '', () => divisao(MEIOSE)),
  novo('Geografia', 'curvas', 'Curvas de nível', '', curvas),
  novo('Volume', 'bloco', 'Bloco e cubinhos', '', volumeBloco),
  novo('Volume', 'litros', 'Cilindro e litros', '', volumeCilindro),
);
})();
