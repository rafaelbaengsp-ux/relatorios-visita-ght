// Cenário 3D: pista, relevo, prédios e marcos de cada cidade, em blocos de 240 m.
import * as THREE from '../lib/three.module.min.js';
import { Batch, canvasTex, rng } from './geo.js';
import { glow, setEnv } from './cars3d.js';
import { STEP } from './track.js';

const CH = 240, VIEW = 780, OFF = [10.9, 11.4, 18, 30, 55, 110, 220, 420], RW = 9;
const LOOK = {
  sp: { fog: '#e6b48c', near: 160, far: 700, hemi: ['#fff3e8', '#b39a94', 2.5], sun: ['#ffd39a', 2.0, [-.6, .55, -.5]], water: -9, waterC: '#7d8a86', road: '#4b4a4f', line: '#f6f1e4' },
  tk: { fog: '#24163f', near: 120, far: 640, hemi: ['#a9a6ff', '#4b2f5e', 1.5], sun: ['#c9b8ff', .9, [.4, .8, .3]], water: -1, waterC: '#1b1c46', road: '#26262f', line: '#e8ecff' },
  it: { fog: '#cfe2e6', near: 220, far: 760, hemi: ['#f2f8ff', '#c2ae88', 2.2], sun: ['#fff1cf', 2.2, [.5, .75, -.35]], water: -6, waterC: '#1f7fb0', road: '#5a5854', line: '#fbf8ee' },
};
const WINDOWS = {
  sp: (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = '#b9b2ad'; c.fillRect(x * 64 + 6, y * 64 + 14, 52, 38); c.fillStyle = ['#3e4d5c', '#54687a', '#7d8f9a', '#e8b27c'][(x * 7 + y * 5) % 4]; c.fillRect(x * 64 + 10, y * 64 + 18, 21, 30); c.fillRect(x * 64 + 34, y * 64 + 18, 20, 30); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, y * 64 + 60, w, 4); } },
  tk: (c, w, h) => { c.fillStyle = '#4a4668'; c.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = (x * 5 + y * 3 + x * y) % 5; c.fillStyle = ['#ffe6a6', '#2b2946', '#c6e9ff', '#2b2946', '#ffc777'][k]; c.fillRect(x * 64 + 7, y * 64 + 14, 50, 32); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x * 64 + 30, y * 64 + 14, 3, 32); } },
  it: (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(120,80,40,${Math.random() * .08})`; c.fillRect(Math.random() * w, Math.random() * h, 26, 12); } for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = '#5b4636'; c.fillRect(x * 64 + 22, y * 64 + 12, 20, 36); c.fillStyle = ['#3f7355', '#3f7355', '#7b4a34', '#466c86'][(x + y * 3) % 4]; c.fillRect(x * 64 + 11, y * 64 + 12, 10, 36); c.fillRect(x * 64 + 43, y * 64 + 12, 10, 36); c.fillStyle = '#e9ddc6'; c.fillRect(x * 64 + 9, y * 64 + 49, 46, 4); } },
};
// Atlas 4x4 de placas: 0-1 setas de curva, 2-5 placas de estrada, 6-15 letreiros
const SIGNS = {
  sp: { road: ['#0b7a43', '#fff'], names: ['Av. Paulista', 'Centro', 'Marginal Pinheiros', 'Interlagos'], shop: ['PADARIA', 'PASTEL', 'CAFÉ', 'METRÔ', 'LANCHES', 'BANCA', 'FARMÁCIA', 'TEATRO', 'PIZZARIA', 'FEIRA'], cols: ['#d2342b', '#f0b51e', '#5a3826', '#1c4aa8', '#e2642a', '#1f7a4d', '#2aa0b8', '#7b2f86', '#b3262e', '#2f9e55'] },
  tk: { road: ['#11624a', '#fff'], names: ['渋谷 Shibuya', '首都高速 C1', '台場 Odaiba', '上野 Ueno'], shop: ['ラーメン', 'カラオケ', '居酒屋', '寿司', 'ゲーム', '薬', 'ホテル', '東京', '焼肉', '酒'], cols: ['#ff2e63', '#00c2ff', '#ff8a00', '#ff3b30', '#8d3bff', '#00d084', '#ff4fd8', '#1f6bff', '#e63900', '#ffd400'] },
  it: { road: ['#1f5aa6', '#fff'], names: ['SIENA', 'FIRENZE', 'AMALFI', 'ROMA'], shop: ['TRATTORIA', 'GELATO', 'CAFFÈ', 'PIZZERIA', 'VINO', 'PANE', 'HOTEL', 'BAR', 'OSTERIA', 'FIORI'], cols: ['#8f2d23', '#2f7f7a', '#5b3a26', '#2f6d3a', '#6d2140', '#b87a2a', '#27507e', '#a8432c', '#4d5a2a', '#a34a72'] },
};
const signTex = id => canvasTex(1024, 1024, (c) => {
  const S = SIGNS[id]; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 256, y = (i >> 2) * 256; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, 256, 256); c.clip();
    if (i < 2) { c.fillStyle = '#c9141d'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 44; for (const o of [30, 140]) { c.beginPath(); const d = i ? 1 : -1, m = i ? o : 256 - o; c.moveTo(m, -20); c.lineTo(m + d * 74, 128); c.lineTo(m, 276); c.stroke(); } }
    else {
      const rd = i < 6, t = rd ? S.names[i - 2] : S.shop[i - 6]; c.fillStyle = rd ? S.road[0] : S.cols[i - 6]; c.fillRect(0, 0, 256, 256);
      c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(10, 10, 236, 236); c.fillStyle = '#fff'; const words = rd ? t.split(' ') : [t]; let fs = 96; const fit = () => { c.font = `800 ${fs}px "Barlow Condensed","Noto Sans CJK JP","Noto Sans JP",sans-serif`; return Math.max(...words.map(w => c.measureText(w).width)) < 214 && words.length * fs < 210; }; while (!fit()) fs -= 4;
      words.forEach((w, k) => c.fillText(w, 128, 132 + (k - (words.length - 1) / 2) * fs * 1.02));
    }
    c.restore();
  }
});
const cell = i => { const u = (i % 4) / 4 + .004, v = 1 - (i >> 2) / 4 - .004, d = .242; return [[u, v - d], [u + d, v - d], [u + d, v], [u, v]]; };

function skyTex(id) {
  return canvasTex(2048, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * .52), S = { sp: ['#3a66a8', '#7f8fb8', '#e8a47c', '#ffcf94'], tk: ['#060818', '#141238', '#3b1c56', '#8a3566'], it: ['#1c6fce', '#4f9fe4', '#a9d6f0', '#e3f1ee'] }[id], R = rng(7);
    S.forEach((x, i) => g.addColorStop([0, .45, .85, 1][i], x)); c.fillStyle = g; c.fillRect(0, 0, w, h * .52); c.fillStyle = LOOK[id].fog; c.fillRect(0, h * .515, w, h);
    const hz = h * .515, disc = (x, y, r, a, b) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
    if (id === 'tk') { for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${R() * .8})`; c.fillRect(R() * w, R() * h * .4, 2, 2); } disc(w * .60, h * .26, 120, 'rgba(255,240,220,.4)', 'rgba(255,240,220,0)'); c.fillStyle = '#fff4df'; c.beginPath(); c.arc(w * .60, h * .26, 26, 0, 7); c.fill(); }
    if (id === 'sp') { disc(w * .56, h * .43, 330, 'rgba(255,226,160,.95)', 'rgba(255,190,120,0)'); c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(w * .56, h * .43, 34, 0, 7); c.fill(); }
    const cloud = (x, y, s, col) => { c.fillStyle = col; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(x + (i - 4) * s * .42, y - Math.sin(i / 8 * 3.1) * s * .5 * (.6 + R() * .7), s * .5, s * .26, 0, 0, 7); c.fill(); } };
    if (id === 'it') for (let i = 0; i < 15; i++) cloud(R() * w, h * (.2 + R() * .24), 30 + R() * 50, 'rgba(255,255,255,.75)');
    if (id === 'sp') for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(255,${190 + R() * 40 | 0},${150 + R() * 40 | 0},.35)`; c.beginPath(); c.ellipse(R() * w, h * (.28 + R() * .18), 120 + R() * 200, 5 + R() * 9, 0, 0, 7); c.fill(); }
    const ridge = (col, base, amp, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, hz + 4); for (let x = 0; x <= w; x += 8) c.lineTo(x, hz - base - amp * (.5 + .3 * Math.sin(x * f) + .2 * Math.sin(x * f * 2.7 + 1))); c.lineTo(w, hz + 4); c.fill(); };
    if (id === 'it') { ridge('#a3c3d2', 22, 44, 2 * Math.PI * 5 / w); ridge('#b0c9a8', 6, 34, 2 * Math.PI * 8 / w); }
    if (id === 'sp') { ridge('#c79a92', 8, 26, 2 * Math.PI * 4 / w); }
    if (id === 'tk') { const x = w * .47; c.fillStyle = '#3f2a62'; c.beginPath(); c.moveTo(x - 210, hz); c.quadraticCurveTo(x - 70, hz - 30, x - 26, hz - 104); c.lineTo(x + 26, hz - 104); c.quadraticCurveTo(x + 70, hz - 30, x + 210, hz); c.fill(); c.fillStyle = '#d9cdf2'; c.beginPath(); c.moveTo(x - 43, hz - 74); c.lineTo(x - 26, hz - 104); c.lineTo(x + 26, hz - 104); c.lineTo(x + 43, hz - 74); c.lineTo(x + 24, hz - 84); c.lineTo(x + 8, hz - 70); c.lineTo(x - 10, hz - 86); c.lineTo(x - 26, hz - 72); c.fill(); }
    if (id !== 'it') for (let x = 0; x < w;) { const bw = 10 + R() * 24, bh = 10 + R() * R() * 74; c.fillStyle = id === 'sp' ? `rgb(${190 + R() * 18 | 0},${146 + R() * 14 | 0},${134 + R() * 10 | 0})` : `rgb(${36 + R() * 14 | 0},${22 + R() * 10 | 0},${66 + R() * 14 | 0})`; c.fillRect(x, hz - bh, bw, bh + 3); if (id === 'tk') for (let k = 0; k < bh * bw / 60; k++) { c.fillStyle = ['#ffd98a', '#9fd8ff', '#ff7ab8'][R() * 3 | 0]; c.fillRect(x + 2 + R() * (bw - 4), hz - R() * bh, 2, 2); } x += bw + R() * 6; }
  });
}

// perfil do terreno por zona: altura (relativa à pista) nos afastamentos OFF; cores por faixa
const N2 = (s, d) => Math.sin(s * .011 + d * .02) + .6 * Math.sin(s * .023 - d * .031 + 2) + .4 * Math.sin(d * .05 + s * .004);
const flat = [0, .18, .18, .1, 0, 0, 0, 0];
const ZONE = {
  paulista: { h: () => flat, c: ['#a9a29a', '#cfc7bc', '#b5aca2', '#a79c92', '#a79c92', '#a79c92', '#a79c92'], wall: '#d9d4cb', city: { h: [22, 74], gap: 3, cols: ['#e5ddd2', '#cfc6bd', '#b9c3c9', '#d9c2a8', '#9fb0bb', '#c9b2a4'], row2: .75, shop: .35, roof: '#9d948c' }, tree: .3 },
  centro: { h: () => flat, c: ['#9d968f', '#c4bbb0', '#a99f95', '#a1968c', '#a1968c', '#a1968c', '#a1968c'], wall: '#c9c3ba', city: { h: [14, 52], gap: 1.5, cols: ['#d8cbb8', '#c4b6a6', '#b7a99c', '#d9b99a', '#aab0ae', '#cdb8a8'], row2: .85, shop: .55, roof: '#94897f' }, tree: .2 },
  tunel: { h: () => flat, c: ['#77706a', '#8a837c', '#7d8a5c', '#7d8a5c', '#7d8a5c', '#7d8a5c', '#7d8a5c'], wall: '#8f8880', tree: 0 },
  marginal: { h: (sd, s, y, L) => sd > 0 ? [0, 0, -1.5, L.water - 2 - y, L.water - 3 - y, L.water - 3 - y, L.water - 1 - y, .5 - y] : [0, .1, .3, .6, .4, 0, 0, 0], c: ['#8f9a5b', '#7f9150', '#7d8f4e', '#8a9a5a', '#9a978a', '#a39a90', '#a39a90'], cR: ['#8f9a5b', '#8a8a5a', '#8a7a5c', '#6b6a58', '#6b6a58', '#8a7a6c', '#a39a90'], wall: '#d5d0c6', city: { sides: [-1], from: 46, h: [30, 80], gap: 16, cols: ['#a9c0cc', '#8fb0c0', '#c4d2d6', '#d9cfc2'], row2: .3, shop: 0, roof: '#8d959a' }, tree: .8 },
  ponte: { h: (sd, s, y, L) => [0, L.water - 2 - y, L.water - 2 - y, L.water - 2 - y, L.water - 2 - y, L.water - 2 - y, -y - 2, 0], c: ['#8f8a82', '#6b6a58', '#6b6a58', '#6b6a58', '#6b6a58', '#8a7a6c', '#a39a90'], wall: '#e2ddd2', deck: 1, tree: 0 },
  shibuya: { h: () => flat, c: ['#4a4758', '#5b576d', '#3b384c', '#332f45', '#332f45', '#2c2840', '#2c2840'], wall: '#6d6a86', city: { h: [16, 56], gap: 1.2, cols: ['#ffffff', '#cfc9ff', '#ffd9e8', '#c9f0ff', '#e0d6ff'], row2: .8, shop: 1, roof: '#2a2740' }, tree: .08 },
  expressa: { h: (sd, s, y) => [0, -y, -y, -y, -y, -y, -y, -y], c: ['#3a384a', '#3b384c', '#332f45', '#332f45', '#332f45', '#2c2840', '#2c2840'], wall: '#8c89a8', deck: 1, city: { h: [20, 70], gap: 5, cols: ['#ffffff', '#cfc9ff', '#c9f0ff', '#e0d6ff'], row2: .7, shop: .5, roof: '#2a2740', abs: 1 }, tree: 0 },
  baia: { h: (sd, s, y, L) => [0, L.water - 3 - y, L.water - 3 - y, L.water - 3 - y, L.water - 3 - y, L.water - 3 - y, L.water - 3 - y, 0 - y], c: ['#3a384a', '#1b1c46', '#1b1c46', '#1b1c46', '#1b1c46', '#1b1c46', '#2c2840'], wall: '#b7b4d4', deck: 1, tree: 0 },
  parque: { h: (sd, s) => [0, .2, .4, 1.2, 3 + N2(s, sd * 40) * 1.5, 6 + N2(s, sd * 90) * 3, 4, 0], c: ['#55506a', '#3c5a4c', '#32523f', '#2c4a3a', '#26402f', '#22382f', '#22382f'], wall: '#8a5a5a', tree: .95, kind: 'sakura' },
  toscana: { h: (sd, s) => [0, .1, .4, 1.5 + N2(s, sd * 30), 4 + 3 * N2(s, sd * 55), 10 + 8 * N2(s, sd * 110), 20 + 13 * N2(s * .7, sd * 220), -9], c: ['#c9b078', '#a7b356', '#9bb04d', '#b9b85a', '#8faa4a', '#c9b765', '#92a95a'], wall: '#b8a888', tree: .9, kind: 'cipreste' },
  vila: { h: () => [0, .15, .15, .1, .5, 5, 12, -9], c: ['#c7b592', '#d3c19e', '#c2ad86', '#b3a070', '#a7ab5a', '#a7ab5a', '#92a95a'], wall: '#c9b48e', city: { h: [7, 16], gap: .4, near: 14.5, cols: ['#e6b980', '#dba06a', '#efd3a0', '#d98f6a', '#e9c9a8', '#c9785a'], row2: .8, shop: .5, gable: 1, roof: '#b5532f' }, tree: .05, kind: 'cipreste' },
  costa: { h: (sd, s, y, L) => sd > 0 ? [0, 0, -5, L.water - 2 - y, L.water - 4 - y, L.water - 4 - y, L.water - 4 - y, L.water - 4 - y] : [0, 1.5, 6, 15, 27 + 2 * N2(s, 5), 44 + 6 * N2(s, 60), 66, -9], c: ['#cdbd98', '#b9a67c', '#8f9f55', '#7f9550', '#8a9a5e', '#9aa27a', '#a9ab90'], cR: ['#cdbd98', '#c2ad86', '#b39a70', '#2f8fae', '#1f7fb0', '#1f7fb0', '#1f7fb0'], wall: '#f1ead8', city: { sides: [-1], from: 24, cliff: 1, h: [6, 12], gap: 2, cols: ['#f3d27a', '#ef9f7a', '#f6f0e2', '#e8857a', '#f2c1a0', '#9fc7c9'], row2: .8, shop: 0, gable: .5, roof: '#c4623a' }, tree: .5, kind: 'pinheiro' },
  roma: { h: () => [0, .15, .15, .1, .3, 1, 3, -9], c: ['#c9bda2', '#d8ccb0', '#bcae8c', '#a9ab6a', '#a9a878', '#a9a878', '#a9a878'], wall: '#ddd0b4', city: { h: [11, 21], gap: 4, cols: ['#e3b48a', '#d99a72', '#ead2b0', '#dcb79a', '#c98a68'], row2: .7, shop: .4, gable: .35, roof: '#b0603c' }, tree: .55, kind: 'pinheiro' },
};

export function buildWorld(scene, map, tr) {
  const id = map.id, L = LOOK[id], root = new THREE.Group(), R = rng(id.charCodeAt(0) * 31 + (tr.drag ? 5 : 0)), disposables = []; scene.add(root);
  const keep = x => (disposables.push(x), x);
  scene.fog = new THREE.Fog(L.fog, L.near, L.far); scene.background = new THREE.Color(L.fog);
  const sky = keep(skyTex(id)), envT = keep(sky.clone()); envT.mapping = THREE.EquirectangularReflectionMapping; setEnv(envT);
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(900, 32, 16)), keep(new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, depthWrite: false }))); dome.scale.x = -1; dome.renderOrder = -10; dome.rotation.y = Math.PI / 2 + (id === 'tk' ? .25 : id === 'sp' ? .3 : 0); root.add(dome);
  const hemi = new THREE.HemisphereLight(...L.hemi), sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]); sun.position.set(...L.sun[2]).multiplyScalar(100); root.add(hemi, sun, sun.target);
  const plane = new THREE.Mesh(keep(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2)), keep(new THREE.MeshPhongMaterial({ color: L.waterC, shininess: 90, specular: id === 'tk' ? '#7a5aa0' : '#666', envMap: envT, reflectivity: .25 }))); plane.position.y = L.water; root.add(plane);

  // materiais compartilhados
  const night = map.night, winT = keep(canvasTex(256, 256, WINDOWS[id], true)), sgT = keep(signTex(id));
  const mat = {
    solid: keep(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })),
    land: keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    face: keep(night ? new THREE.MeshBasicMaterial({ vertexColors: true, map: winT }) : new THREE.MeshLambertMaterial({ vertexColors: true, map: winT })),
    sign: keep(new THREE.MeshBasicMaterial({ map: sgT, side: THREE.DoubleSide, vertexColors: true })),
    lit: keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    pool: keep(new THREE.MeshBasicMaterial({ vertexColors: true, map: glow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })),
    road: keep(new THREE.MeshLambertMaterial({ map: keep(canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = L.road; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = Math.random() < .5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${Math.random() * .05})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 5); }
      const X = m => (m + RW) / (2 * RW) * w; c.fillStyle = 'rgba(0,0,0,.10)'; for (const l of [-5.3, 0, 5.3]) for (const t of [-.8, .8]) c.fillRect(X(l + t) - 9, 0, 18, h);
      c.fillStyle = L.line; for (const e of [-8, 8]) c.fillRect(X(e) - 4, 0, 8, h); if (tr.drag) { c.fillStyle = '#ffcf24'; c.fillRect(X(0) - 5, 0, 4, h); c.fillRect(X(0) + 3, 0, 4, h); } else for (const e of [-2.67, 2.67]) c.fillRect(X(e) - 3, 0, 6, h * .45);
    }, true)) })),
  };
  // relevo pré-calculado e suavizado
  const ns = tr.n, HT = [-1, 1].map(sd => { const raw = OFF.map(() => new Float32Array(ns)); for (let i = 0; i < ns; i++) { const h = ZONE[tr.zone(i * STEP)].h(sd, i * STEP, tr.y[i], L); OFF.forEach((_, k) => raw[k][i] = h[k]); } return raw.map((a, k) => { if (k === 0) return a; const w = 7, o = new Float32Array(ns); for (let i = 0; i < ns; i++) { let t = 0; for (let j = -w; j <= w; j++) t += a[Math.max(0, Math.min(ns - 1, i + j))]; o[i] = t / (2 * w + 1); } return o; }); });
  const lim = (i, sd, d) => { const k = tr.k[i] * sd; return k > 1e-4 ? Math.min(d, .82 / k) : d; };
  // no lado de dentro das curvas o relevo é encurtado e rebaixado para não se dobrar sobre si
  const hh0 = (H, k, i, sd) => { const q = lim(i, sd, OFF[k]) / OFF[k], t = Math.max(0, Math.min(1, (q - .5) * 2)); return H[k][i] > 0 ? H[k][i] * t : H[k][i]; };
  const ground = (s, sd, d) => { const i = Math.max(0, Math.min(ns - 1, Math.round(s / STEP))), H = HT[sd < 0 ? 0 : 1]; for (let k = 1; k < OFF.length; k++) { const e = lim(i, sd, OFF[k]); if (d <= e) { const a = OFF[k - 1], h0 = hh0(H, k - 1, i, sd); return h0 + (hh0(H, k, i, sd) - h0) * (d - a) / Math.max(.1, e - a); } } return 0; };

  const nCh = Math.ceil(tr.total / CH), chunks = Array.from({ length: nCh }, (_, i) => ({ s0: i * CH, s1: Math.min(tr.total, (i + 1) * CH), b: { solid: new Batch(), land: new Batch(), face: new Batch(true), sign: new Batch(true), lit: new Batch(), pool: new Batch(true) }, g: new THREE.Group() }));
  const chunkAt = s => chunks[Math.max(0, Math.min(nCh - 1, s / CH | 0))];
  const o = {}, P = (s, d, y) => { tr.at(s, d, y, o); return [o.x, o.y, o.z]; };
  const frame = (s, d, y = 0, yaw = 0) => { tr.at(s, d, y, o); return new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -o.h + yaw), new THREE.Vector3(1, 1, 1)); };
  const withF = (s, d, y, yaw, fn, far) => { const c = chunkAt(s), b = c.b, f = frame(s, d, y, yaw); for (const k in b) b[k].frame = f; fn(b); for (const k in b) b[k].frame = null; if (far) c.far = Math.max(c.far || 0, far); };

  // pista, relevo, muretas
  for (const ch of chunks) {
    const i0 = ch.s0 / STEP | 0, i1 = Math.min(ns - 1, ch.s1 / STEP | 0), pos = [], uv = [], idx = [], nor = [];
    for (let i = i0; i <= i1; i++) { for (const d of [-RW, RW]) { pos.push(...P(i * STEP, d, .02)); uv.push(d < 0 ? 0 : 1, i * STEP / 18); nor.push(0, 1, 0); } if (i < i1) { const k = (i - i0) * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); ch.g.add(new THREE.Mesh(g, mat.road));
    for (let i = i0; i < i1; i++) {
      const s = i * STEP, z = ZONE[tr.zone(s)], alt = (i >> 0) % 2;
      for (const sd of [-1, 1]) {
        const H = HT[sd < 0 ? 0 : 1], cols = sd > 0 && z.cR || z.c, f = sd > 0, q = (a, b, c, d, col, B = ch.b.land) => f ? B.quad(a, b, c, d, col) : B.quad(b, a, d, c, col);
        q(P(s, sd * RW, 0), P(s, sd * OFF[0], H[0][i]), P(s + STEP, sd * OFF[0], H[0][i + 1]), P(s + STEP, sd * RW, 0), cols[0]);
        for (let k = 0; k < OFF.length - 1; k++) {
          const a = lim(i, sd, OFF[k]), b = lim(i, sd, OFF[k + 1]), a2 = lim(i + 1, sd, OFF[k]), b2 = lim(i + 1, sd, OFF[k + 1]); if (b - a < .1 && b2 - a2 < .1) continue;
          const e = hh0(H, k + 1, i, sd), e2 = hh0(H, k + 1, i + 1, sd); q(P(s, sd * a, hh0(H, k, i, sd)), P(s, sd * b, e), P(s + STEP, sd * b2, e2), P(s + STEP, sd * a2, hh0(H, k, i + 1, sd)), cols[k]);
          if (b < OFF[k + 1] - .1) q(P(s, sd * b, e), P(s, sd * b, -14), P(s + STEP, sd * b2, -14), P(s + STEP, sd * b2, e2), cols[k]);
        }
        // mureta
        const w0 = sd * 11.05, w1 = sd * 11.4, hh = z.deck ? 1.0 : .8, B = ch.b.solid;
        q(P(s, w0, 0), P(s, w0, hh), P(s + STEP, w0, hh), P(s + STEP, w0, 0), z.wall, ch.b.land); q(P(s, w0, hh), P(s, w1, hh), P(s + STEP, w1, hh), P(s + STEP, w0, hh), z.wall, ch.b.land);
        if (id === 'tk') q(P(s, w0 - sd * .03, .5), P(s, w0 - sd * .03, .62), P(s + STEP, w0 - sd * .03, .62), P(s + STEP, w0 - sd * .03, .5), z === ZONE.parque ? '#ff8fc0' : '#31d7ff', ch.b.lit);
        if (z.deck) q(P(s, w1, hh), P(s, w1, -1.8), P(s + STEP, w1, -1.8), P(s + STEP, w1, hh), z.wall, ch.b.land);
        // zebras vermelhas e brancas nas curvas
        if (Math.abs(tr.k[i]) > 1 / 270) q(P(s, sd * 8.15, .05), P(s, sd * 9.1, .09), P(s + STEP, sd * 9.1, .09), P(s + STEP, sd * 8.15, .05), alt ? '#d8202a' : '#f7f3ea');
      }
      // placas de seta no lado de fora da curva
      if (!tr.drag && Math.abs(tr.k[i]) > 1 / 215 && i % 7 === 0) { const r = tr.k[i] > 0, sd = r ? -1 : 1; withF(s, sd * 12.2, .6, 0, b => { b.sign.quad([-1.1, .3, 0], [1.1, .3, 0], [1.1, 2.5, 0], [-1.1, 2.5, 0], '#fff', cell(r ? 1 : 0)); b.solid.add('box', 0, -.6, -.1, .16, 2, .12, '#555'); }); }
    }
  }

  // ---- objetos repetidos ----
  const tree = (b, x, y, z, s, kind) => {
    if (kind === 'cipreste') { b.solid.add('cyl', x, y, z, .16 * s, .8, .16 * s, '#6b4a30'); b.solid.add('cone', x, y + .6, z, s * .85, 9.2 * s, s * .85, R() < .5 ? '#2f5a34' : '#386b3b'); }
    else if (kind === 'pinheiro') { b.solid.add('cyl', x, y, z, .28 * s, 7 * s, .28 * s, '#7a5237'); b.solid.add('ico', x, y + 7.6 * s, z, 3.9 * s, 1.3 * s, 3.9 * s, '#4a7a3a'); }
    else if (kind === 'sakura') { b.solid.add('cyl', x, y, z, .26 * s, 3 * s, .26 * s, '#4d3140'); for (const [a, e, c, q, m] of [[-.4, 4.1, 0, 2.3, '#ff9ecb'], [1.5, 3.6, .5, 1.7, '#ffb9da']]) b.solid.add('ico', x + a * s, y + e * s, z + c * s, q * s, q * .72 * s, q * s, m); }
    else { b.solid.add('cyl', x, y, z, .24 * s, 3 * s, .24 * s, '#6a4c38'); const g = ['#5f8a3e', '#4f7a3a', '#6f9444'][R() * 3 | 0]; b.solid.add('ico', x, y + 4.4 * s, z, 2.2 * s, 2 * s, 2.2 * s, g); b.solid.add('ico', x + 1.1 * s, y + 3.7 * s, z + .5, 1.5 * s, 1.3 * s, 1.5 * s, g); }
  };
  const building = (b, w, h, dp, C, face, shop) => { // frame: frente voltada para +x*face
    const col = C.cols[R() * C.cols.length | 0], fu = [Math.max(1, Math.round(w / 12)), Math.max(1, Math.round(h / 13 * 2) / 2), Math.max(1, Math.round(dp / 12))];
    b.face.add('box', 0, -2, 0, dp, h + 2, w, col, 0, [fu[2], fu[1], fu[0]]);
    if (C.gable && R() < C.gable) b.solid.add('gable', 0, h, 0, dp + .8, 2.6, w + .6, C.roof); else { b.solid.add('box', 0, h, 0, dp + .3, .7, w + .3, C.roof); if (h > 24) { b.solid.add('box', dp * .1, h + .5, w * .1, dp * .4, 3, w * .35, C.roof); if (R() < .35) { b.solid.add('box', 0, h, 0, .25, 12, .25, '#c33a2c'); if (night) b.lit.add('box', 0, h + 12, 0, .6, .6, .6, '#ff3030'); } } }
    if (shop) {
      const x = face * (dp / 2 + .12), n = Math.max(1, w / 7 | 0);
      if (id === 'it' || R() < .6) for (let k = 0; k < n; k++) { const z = (k + .5) / n * w - w / 2, q = 6 + (R() * 10 | 0), H0 = id === 'tk' ? 3.2 : 3.4, sz = id === 'tk' ? 2.6 : 1.6; b.sign.quad([x, H0, z + face * sz], [x, H0, z - face * sz], [x, H0 + (id === 'tk' ? 3 : 1.7), z - face * sz], [x, H0 + (id === 'tk' ? 3 : 1.7), z + face * sz], '#fff', cell(q)); }
      b.solid.add('box', face * (dp / 2 + .6), 2.7, 0, 1.4, .18, w * .94, ['#c8432f', '#e8b23a', '#2f7f5a', '#e9e4d8'][R() * 4 | 0]);
      if (night) { b.lit.quad([x, .3, w * .46 * face], [x, .3, -w * .46 * face], [x, 2.6, -w * .46 * face], [x, 2.6, w * .46 * face], ['#ffe3a0', '#ffd0ec', '#bdeaff'][R() * 3 | 0]);
        if (h > 14) for (let k = 0; k < 2; k++) if (R() < .8) { const q = 6 + (R() * 10 | 0), hs = 3 + R() * 3.4, y = 7.5 + R() * Math.max(1, h * .55 - 6), z = w / 2 - .3 - k * (w - .6), X = face * (dp / 2 + .2); b.sign.quad([X + face * 0, y, z], [X + face * hs * .8, y, z], [X + face * hs * .8, y + hs, z], [X, y + hs, z], '#fff', face > 0 ? cell(q) : [1, 0, 3, 2].map(t => cell(q)[t])); b.lit.add('box', X + face * hs * .4, y - .25, z, hs * .85, .18, .3, SIGNS.tk.cols[q - 6]); }
        if (R() < .3) b.lit.add('box', face * (dp / 2 + .1), 3, w / 2, .25, h - 4, .25, SIGNS.tk.cols[R() * 10 | 0]); }
    }
  };
  // áreas reservadas para os marcos: [s0, s1, lado, distância mínima liberada]
  const block = [], isBlocked = (s, sd, d) => block.some(q => s > q[0] && s < q[1] && (q[2] === 0 || q[2] === sd) && d < q[3]);

  const lattice = (b, r0, r1, y0, y1, col, w = .5) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, e = a + Math.PI / 2, p = (A, r, y) => [Math.cos(A) * r, y, Math.sin(A) * r], ym = (y0 + y1) / 2, rm = (r0 + r1) / 2; b.solid.bar(p(a, r0, y0), p(a, r1, y1), w, col); b.solid.bar(p(a, r0, y0), p(e, r1, y1), w * .55, col); b.solid.bar(p(e, r0, y0), p(a, r1, y1), w * .55, col); b.solid.bar(p(a, r1, y1), p(e, r1, y1), w * .6, col); } };
  const arcade = (b, len, bays, y, h, dp, col, dark) => { const w = len / bays; for (let k = 0; k <= bays; k++) b.solid.add('box', 0, y, k * w - len / 2, dp, h, w * .32, col); b.solid.add('box', 0, y + h * .78, 0, dp, h * .22, len, col); b.solid.add('box', 0, y, 0, dp * .5, h * .8, len, dark); };
  const LM = {
    masp(s, sd) { block.push([s - 50, s + 50, sd, 50]); withF(s, sd * 33, 0, 0, b => { const r = '#d3271f'; b.solid.add('box', 0, 0, 0, 34, .6, 80, '#bdb4a8'); b.face.add('box', 0, 8.5, 0, 24, 13, 66, '#dfe6ea', 0, [2, 1.5, 7]); b.solid.add('box', 0, 8, 0, 25, .9, 68, '#8f8a84'); b.solid.add('box', 0, 21.2, 0, 25, .9, 68, '#8f8a84'); for (const x of [-9, 9]) { b.solid.add('box', x, 22, 0, 3, 3, 76, r); for (const z of [-36.5, 36.5]) b.solid.add('box', x, 0, z, 3, 25, 3, r); } for (let k = 0; k < 7; k++) tree(b, (k % 2 ? 6 : -6), .5, -24 + k * 8, .7); }); },
    antena(s, sd) { withF(s, sd * 34, 0, 0, b => { b.solid.add('box', 0, 58, 0, 12, 3, 12, '#9d948c'); b.face.add('box', 0, 0, 0, 20, 58, 20, '#cfd6da', 0, [2, 4.5, 2]); lattice(b, 6, 4, 61, 72, '#e0b13a', .6); lattice(b, 4, 2.6, 72, 84, '#e0b13a', .55); lattice(b, 2.6, 1.2, 84, 98, '#e0b13a', .5); b.solid.add('box', 0, 98, 0, .5, 16, .5, '#d3271f'); }, 1300); block.push([s - 18, s + 18, sd, 48]); },
    copan(s, sd) { block.push([s - 62, s + 62, sd, 62]); withF(s, sd * 40, 0, 0, b => { for (let k = 0; k < 26; k++) { const z = -54 + k * 4.3, x = Math.sin(k / 25 * Math.PI * 2) * 11; b.face.add('box', x, 0, z, 13, 52, 4.6, '#e6ded2', 0, [1, 4, .5]); for (let y = 4; y < 52; y += 3.4) b.solid.add('box', x, y, z, 15.4, .5, 4.7, '#f4efe6'); } }, 1100); },
    banespa(s, sd) { block.push([s - 26, s + 26, sd, 58]); withF(s, sd * 38, 0, 0, b => { const c = '#f1ece2'; b.face.add('box', 0, 0, 0, 34, 42, 38, c, 0, [3, 3, 3]); b.face.add('box', 0, 42, 0, 24, 22, 27, c, 0, [2, 2, 2]); b.face.add('box', 0, 64, 0, 16, 16, 18, c, 0, [1, 1, 1]); b.solid.add('box', 0, 80, 0, 11, 6, 12, c); b.solid.add('cyl', 0, 86, 0, 3.4, 6, 3.4, c); b.solid.add('box', 0, 92, 0, .4, 18, .4, '#888'); b.lit.quad([0, 103, 0], [0, 103, 8], [0, 109, 8], [0, 109, 0], '#d3271f'); }, 1300); },
    se(s, sd) { block.push([s - 34, s + 34, sd, 58]); withF(s, sd * 40, 0, 0, b => { const c = '#cfc6b8', k = -sd; b.solid.add('box', 0, 0, 0, 34, 20, 20, c); b.solid.add('gable', 0, 20, 0, 34, 6, 20, '#8a9a86', Math.PI / 2 * 0); b.solid.add('ico', -k * 6, 25, 0, 8, 11, 8, '#7fa08c'); for (const z of [-11, 11]) { b.solid.add('box', k * 15, 0, z, 7, 38, 7, c); b.solid.add('pyr', k * 15, 38, z, 7, 20, 7, '#b9b0a2'); for (const y of [12, 22, 31]) b.solid.add('box', k * 18.4, y, z, .5, 5, 2.2, '#4b4744'); } b.solid.add('wheel', k * 17.2, 15, 0, .6, 3.4, 3.4, '#5d6f86'); b.solid.add('box', k * 17.1, 0, 0, .6, 8, 5, '#4b3a2e'); }); },
    estaiada(s) { withF(s, 0, 0, 0, b => { const c = '#e9e4da'; for (const sd of [-1, 1]) { b.solid.bar([sd * 17, -22, 0], [sd * -13, 74, 0], 4, c); } b.solid.add('box', 0, 26, 0, 14, 3, 4, c); b.solid.add('box', 0, -4, 0, 36, 2.4, 5, c); b.solid.add('box', 0, 60, 0, 17, 2, 3.5, c); }, 1500);
      const c = chunkAt(s); for (const sd of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 11; k++) { const y = 34 + k * 3.3; const top = P(s, sd * (17 - 30 * (y + 22) / 96), y), bot = P(s + dir * k * 19, -sd * 11.3, 1); c.b.solid.bar(top, bot, .22, '#ffc91f'); } },
    tunel(s0, s1) { const n = 9, arc = k => { const a = k / n * Math.PI; return [-Math.cos(a) * 11.6, Math.sin(a) * 7.6]; }; for (let s = s0; s < s1; s += STEP) { const b = chunkAt(s).b, i = s / STEP | 0; for (let k = 0; k < n; k++) { const [x, y] = arc(k), [x2, y2] = arc(k + 1), c = k < 1 || k > 7 ? '#d9c79c' : i % 6 === 0 ? '#7c7265' : '#8f8475'; b.lit.quad(P(s, x, y), P(s, x2, y2), P(s + STEP, x2, y2), P(s + STEP, x, y), c); } if (i % 4 < 2) for (const x of [-4.4, 4.4]) b.lit.quad(P(s, x - .4, 6.7), P(s, x + .4, 6.7), P(s + STEP, x + .4, 6.7), P(s + STEP, x - .4, 6.7), '#fff3c4'); }
      for (const [s, e] of [[s0, 0], [s1, 0]]) withF(s, 0, 0, 0, b => { const c = '#a59c90'; for (let k = 0; k < n; k++) { const [x, y] = arc(k), [x2, y2] = arc(k + 1); b.lit.quad([x, y, .1], [x2, y2, .1], [x2, 14, .1], [x, 14, .1], c); } for (const sd of [-1, 1]) b.lit.quad([sd * 11.5 - (sd < 0 ? 50 : 0), -2, .1], [sd * 11.5 + (sd > 0 ? 50 : 0), -2, .1], [sd * 11.5 + (sd > 0 ? 50 : 0), 14, .1], [sd * 11.5 - (sd < 0 ? 50 : 0), 14, .1], c); b.solid.add('box', 0, 14, 0, 125, 1.4, 2, '#d8cfc0'); }, 900);
      for (let s = s0 + 8; s < s1 - 8; s += 16) withF(s, 0, 0, 0, b => b.solid.add('box', 0, 8, 0, 120, 5.6, 17, '#7d8a5c')); },
    torii(s) { withF(s, 0, 0, 0, b => { const r = '#e23a2e'; for (const x of [-12.5, 12.5]) { b.solid.add('cyl', x, 0, 0, .9, 15, .9, r); b.solid.add('cyl', x, 0, 0, 1.2, 1.2, 1.2, '#1b1a22'); } b.solid.add('box', 0, 11, 0, 29, 1.1, 1, r); b.solid.add('box', 0, 14.6, 0, 33, 1.3, 1.6, r); b.solid.add('box', 0, 15.9, 0, 35, .7, 2.2, '#1b1a22'); for (const x of [-1, 1]) b.solid.add('box', x * 16.6, 15.1, 0, 3.4, .8, 2, '#1b1a22', [0, 0, x * .18]); b.solid.add('box', 0, 12, 0, 2, 2.8, 1.1, '#1b1a22'); for (const x of [-7, 7]) { b.lit.add('ico', x, 9.4, 0, .9, 1.2, .9, '#ffb347'); } }, 900); },
    tokyotower(s, sd, d = 62) { block.push([s - 40, s + 40, sd, d + 34]); withF(s, sd * d, ground(s, sd, d) - 1, 0, b => { const O = '#ff5a26', W = '#fff2e6'; lattice(b, 27, 17, 0, 18, O, 1.7); lattice(b, 17, 11, 18, 40, O, 1.4); b.lit.add('box', 0, 40, 0, 17, 5, 17, '#fff0c9'); b.solid.add('box', 0, 45, 0, 18, 1, 18, W); lattice(b, 8.5, 5.4, 46, 66, W, 1.1); lattice(b, 5.4, 3.6, 66, 84, O, .9); b.lit.add('box', 0, 84, 0, 6.4, 3, 6.4, '#fff0c9'); lattice(b, 2.8, 1.5, 87, 104, W, .7); b.lit.add('box', 0, 104, 0, 1, 20, 1, O); b.lit.add('ico', 0, 125, 0, 1.2, 1.2, 1.2, '#ff3030'); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; b.lit.bar([Math.cos(a) * 26.4, 1, Math.sin(a) * 26.4], [Math.cos(a) * 16.6, 18, Math.sin(a) * 16.6], .7, '#ffb066'); b.lit.bar([Math.cos(a) * 16.6, 18, Math.sin(a) * 16.6], [Math.cos(a) * 10.7, 40, Math.sin(a) * 10.7], .6, '#ffb066'); b.lit.bar([Math.cos(a) * 8.2, 46, Math.sin(a) * 8.2], [Math.cos(a) * 3.4, 84, Math.sin(a) * 3.4], .45, '#ffd7a8'); } }, 1500); },
    skytree(s, sd, d = 90) { block.push([s - 20, s + 20, sd, d + 20]); withF(s, sd * d, ground(s, sd, d) - 2, 0, b => { lattice(b, 13, 8, 0, 45, '#a9c4ff', 1); lattice(b, 8, 5.5, 45, 100, '#a9c4ff', .9); b.lit.add('cyl20', 0, 100, 0, 9, 7, 9, '#bfe3ff'); b.lit.add('cyl20', 0, 118, 0, 6, 4, 6, '#d9b8ff'); b.solid.add('cyl', 0, 0, 0, 3.4, 130, 3.4, '#8fa6e6'); b.solid.add('cyl', 0, 130, 0, 1.2, 30, 1.2, '#dfe6ff'); b.lit.add('ico', 0, 161, 0, 1.4, 1.4, 1.4, '#ff3030'); }, 1500); },
    rainbow(s0, s1) { const pts = [s0 + 130, s1 - 130]; for (const s of pts) withF(s, 0, 0, 0, b => { for (const x of [-13, 13]) b.solid.add('box', x, -18, 0, 3.2, 70, 4, '#f2f0ff'); for (const y of [-4, 16, 46]) b.solid.add('box', 0, y, 0, 26, 3, 3.4, '#f2f0ff'); for (const x of [-13, 13]) { b.lit.add('box', x, 52, 0, 1, 1, 1, '#ff4040'); b.lit.add('box', x * .87, 4, 2.1, .3, 44, .2, '#9fe8ff'); } }, 1400);
      const yc = s => { const m = (pts[0] + pts[1]) / 2, half = (pts[1] - pts[0]) / 2; if (s > pts[0] && s < pts[1]) return 7 + 43 * ((s - m) / half) ** 2; const e = s <= pts[0] ? (s - s0) / 130 : (s1 - s) / 130; return 2 + 48 * Math.max(0, e); }; const C = ['#ff5a7a', '#ffb23e', '#fff06a', '#6aff9e', '#5ad1ff', '#b98cff'];
      for (let s = s0, k = 0; s < s1; s += 10, k++) for (const x of [-13, 13]) { const b = chunkAt(s).b; b.lit.bar(P(s, x, yc(s)), P(s + 10, x, yc(s + 10)), .42, C[k % 6]); b.solid.bar(P(s, x, 0), P(s, x, yc(s)), .14, '#cfcbe8'); } },
    pagoda(s, sd) { block.push([s - 20, s + 20, sd, 46]); withF(s, sd * 32, ground(s, sd, 32), 0, b => { b.solid.add('box', 0, -2, 0, 17, 3, 17, '#6d6880'); for (let k = 0; k < 5; k++) { const y = 1 + k * 5.4, w = 11 - k * 1.3; b.solid.add('box', 0, y, 0, w, 4, w, '#c23b34'); b.lit.add('box', 0, y + 1, 0, w + .1, 1.7, w * .6, '#ffcf7a'); b.solid.add('taper', 0, y + 3.8, 0, w + 7, 2, w + 7, '#2b2a3f'); } b.solid.add('cyl', 0, 28, 0, .3, 8, .3, '#e8b84a'); }); },
    telao(s, sd) { withF(s, sd * 27, 0, 0, b => { b.face.add('box', 0, 0, 0, 16, 40, 24, '#fff', 0, [1, 3, 2]); const f = -sd, x = f * 8.2; b.sign.quad([x, 9, f * 10], [x, 9, -f * 10], [x, 26, -f * 10], [x, 26, f * 10], '#fff', cell(6 + (R() * 10 | 0))); b.lit.add('box', x, 8, 0, .4, .8, 21, '#fff'); b.lit.add('box', x, 26.2, 0, .4, .8, 21, '#ff4fd8'); b.solid.add('box', 0, 40, 0, 17, 1, 25, '#2a2740'); }); block.push([s - 15, s + 15, sd, 38]); },
    pisa(s, sd, d = 38) { block.push([s - 40, s + 24, sd, d + 26]); const y = ground(s, sd, d); withF(s, sd * d, y, 0, b => { const c = '#f6f0e2', b0 = b.solid.frame.clone(); b.solid.add('cyl20', 0, -2, 0, 11, 2.3, 11, '#d8cdb4'); const T = b0.clone().multiply(new THREE.Matrix4().makeRotationZ(sd * .09)); for (const k in b) b[k].frame = T; for (let f = 0; f < 8; f++) { const r = f === 7 ? 4.6 : 5.6, Y = f * 5.2, h = 5.2; b.solid.add('cyl20', 0, Y, 0, r, h, r, f ? '#cdbd9c' : c); b.solid.add('cyl20', 0, Y + h - .6, 0, r + 1.3, .7, r + 1.3, c); if (f) for (let k = 0; k < 15; k++) { const a = k / 15 * Math.PI * 2; b.solid.add('box', Math.cos(a) * (r + .9), Y, Math.sin(a) * (r + .9), .42, h - .5, .42, c); } } }, 1100);
      withF(s - 26, sd * (d + 4), ground(s - 26, sd, d) , 0, b => { b.solid.add('box', 0, -2, 0, 15, 15, 22, '#f3ecdc'); b.solid.add('gable', 0, 13, 0, 16, 5, 23, '#b06a48'); b.solid.add('box', -sd * 7.8, 0, 0, .3, 6, 4, '#7a5a3c'); }); },
    coliseu(s, sd, d = 58) { block.push([s - 48, s + 48, sd, d + 44]); withF(s, sd * d, 0, 0, b => { const n = 40; for (let f = 0; f < 4; f++) { const Y = f * 8.4, hh = 8.4; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, broken = f === 3 && (k + (sd > 0 ? 20 : 0)) % n > 6 && (k + (sd > 0 ? 20 : 0)) % n < 24; if (broken) continue; const rx = 32, rz = 40, x = Math.cos(a) * rx, z = Math.sin(a) * rz, w = 6.2, yaw = -Math.atan2(Math.sin(a) * rx, Math.cos(a) * rz); const c = f % 2 ? '#dcc39a' : '#e6d0a8'; b.solid.add('box', x, Y + hh * .74, z, 4, hh * .26, w, c, yaw); if (f < 3) { b.solid.add('box', x, Y, z, 4, hh, 2, c, yaw); b.solid.add('box', x * .95, Y, z * .95, 1.4, hh, w, '#7a5f42', yaw); } else { b.solid.add('box', x, Y, z, 4, hh, w, c, yaw); b.solid.add('box', x * 1.063, Y + 2.6, z * 1.05, .5, 2.6, 1.6, '#7a5f42', yaw); } } } }, 1200); },
    aqueduto(s) { block.push([s - 14, s + 14, 0, 90]); withF(s, 0, 0, 0, b => { const c = '#d9bd8e'; for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) b.solid.add('box', sd * (13.5 + k * 11), -14, 0, 3.4, 35, 6, c); b.solid.add('box', 0, 17, 0, 140, 5, 6, c); for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) b.solid.add('box', sd * (19 + k * 11), 13.6, 0, 8, 3.6, 5.4, '#c9ab7a'); for (let k = -11; k <= 11; k++) { b.solid.add('box', k * 6, 22, 0, 1.8, 7, 5, c); } b.solid.add('box', 0, 28, 0, 140, 3, 6, c); }, 1000); },
    arco(s) { block.push([s - 10, s + 10, 0, 40]); withF(s, 0, 0, 0, b => { const c = '#ecdcbc'; for (const sd of [-1, 1]) { b.solid.add('box', sd * 17, 0, 0, 11, 22, 9, c); b.solid.add('box', sd * 17, 0, 0, 4, 9, 9.4, '#8a7350'); for (const x of [12.6, 21.4]) b.solid.add('cyl', sd * x, 1.5, 5, .8, 14, .8, '#d9b98a'); b.solid.add('box', sd * 17, 15.6, 5, 11, .9, 2, '#fff2d8'); } b.solid.add('box', 0, 12.5, 0, 24, 9.5, 9, c); b.solid.add('box', 0, 22, 0, 47, 7, 9.6, '#f3e6ca'); b.solid.add('box', 0, 21.4, 0, 48.5, 1, 11, '#fff2d8'); b.solid.add('box', 0, 23.4, 4.9, 20, 4, .3, '#c9b088'); }, 900); },
    portao(s) { block.push([s - 9, s + 9, 0, 30]); withF(s, 0, 0, 0, b => { const c = '#c9ab7a'; for (const sd of [-1, 1]) { b.solid.add('box', sd * 15.5, -1, 0, 8, 17, 8, c); for (let k = 0; k < 3; k++) b.solid.add('box', sd * 15.5 + (k - 1) * 3, 16, 3, 1.6, 1.8, 1.6, c); b.solid.add('box', sd * 34, -1, 0, 30, 9, 3, '#bfa070'); } b.solid.add('box', 0, 9.5, 0, 24, 5, 6, c); for (let k = -5; k <= 5; k++) b.solid.add('box', k * 2.3, 14.5, 2, 1.2, 1.5, 1.6, c); b.lit.quad([-1.8, 10, 3.2], [1.8, 10, 3.2], [1.8, 14, 3.2], [-1.8, 14, 3.2], '#a8342a'); }); },
    campanario(s, sd) { block.push([s - 12, s + 12, sd, 36]); withF(s, sd * 25, 0, 0, b => { b.solid.add('box', 0, -1, 0, 8, 32, 8, '#d9b184'); b.solid.add('box', 0, 25, 0, 8.4, 4.5, 3, '#4d3b2c'); b.solid.add('box', 0, 25, 0, 3, 4.5, 8.4, '#4d3b2c'); b.solid.add('box', 0, 31, 0, 9.4, .8, 9.4, '#efe0c0'); b.solid.add('pyr', 0, 31.8, 0, 9, 8, 9, '#b5532f'); }); },
  };
  const gantry = (s, kind) => withF(s, 0, 0, 0, b => { const c = kind === 'fim' ? '#17181c' : '#d8202a'; for (const x of [-11.6, 11.6]) b.solid.add('box', x, 0, 0, .8, 8.6, .8, '#d9dbe0'); b.solid.add('box', 0, 6.7, -.3, 24, 2.4, .6, c); const n = 24; for (let k = 0; k < n; k++) for (const r of [0, 1]) if ((k + r) % 2 === 0 || kind !== 'fim') b.lit.quad([-12 + k, 6.75 + r * 1.15, .05], [-11 + k, 6.75 + r * 1.15, .05], [-11 + k, 7.9 + r * 1.15, .05], [-12 + k, 7.9 + r * 1.15, .05], kind === 'fim' ? '#fff' : (k >> 1) % 2 ? '#fff' : c); for (let k = 0; k < 18; k++) for (let r = 0; r < 3; r++) b.lit.quad([-9 + k, .045, r - 1], [-8 + k, .045, r - 1], [-8 + k, .045, r - 2], [-9 + k, .045, r - 2], (k + r) % 2 ? '#fff' : '#111'); });
  const roadSign = (s, i) => withF(s, 0, 0, 0, b => { for (const x of [-11.8, 11.8]) b.solid.add('box', x, 0, -.4, .4, 8.4, .4, '#8d9097'); b.solid.add('box', 0, 7.9, -.4, 24, .4, .4, '#8d9097'); for (const [x, j] of [[-4.6, i % 4], [4.6, (i + 1) % 4]]) { b.sign.quad([x - 2.6, 5.4, 0], [x + 2.6, 5.4, 0], [x + 2.6, 8.8, 0], [x - 2.6, 8.8, 0], '#fff', cell(2 + j)); } });

  if (tr.drag) {
    ({ sp: () => { LM.masp(170, 1); LM.antena(290, -1); LM.banespa(430, 1); LM.antena(640, 1); LM.copan(880, -1); }, tk: () => { LM.telao(60, -1); LM.telao(150, 1); LM.tokyotower(520, -1, 58); LM.telao(330, 1); LM.torii(tr.length + 130); LM.skytree(900, 1, 70); }, it: () => { LM.coliseu(230, -1, 56); LM.pisa(420, 1, 36); LM.arco(tr.length + 120); LM.campanario(640, -1); } })[id]();
    gantry(tr.s0 + 2.4, 'ini'); gantry(tr.finish, 'fim');
  } else {
    ({ sp: () => { LM.masp(300, 1); LM.antena(170, -1); LM.antena(700, 1); LM.antena(1180, -1); LM.tunel(1452, 2048); LM.copan(2330, -1); LM.se(2700, 1); LM.banespa(3180, 1); LM.estaiada(4712); LM.antena(5400, -1); LM.masp(5760, 1); LM.antena(6050, -1); },
      tk: () => { LM.telao(110, -1); LM.telao(180, 1); LM.telao(480, 1); LM.telao(900, -1); LM.skytree(2150, 1, 100); LM.rainbow(2720, 3310); LM.torii(3800); LM.pagoda(4000, 1); LM.tokyotower(4560, -1, 62); LM.torii(4960); LM.telao(5300, 1); LM.telao(5560, -1); LM.telao(5900, 1); },
      it: () => { LM.pisa(700, 1); LM.campanario(1500, -1); LM.portao(2030); LM.campanario(2330, 1); LM.portao(2770); LM.aqueduto(4420); LM.arco(4800); LM.coliseu(5180, -1); LM.campanario(5500, 1); } })[id]();
    gantry(62, 'ini'); gantry(tr.length, 'fim'); [430, 1330, 2200, 3400, 3700, 5250].forEach((s, i) => { if (tr.zone(s) !== 'tunel') roadSign(s, i); });
  }

  // prédios, árvores e postes
  for (const sd of [-1, 1]) for (const row of [0, 1]) for (let s = row ? 6 : 3; s < tr.total - 4;) {
    const z = ZONE[tr.zone(s)], C = z.city; if (!C || C.sides && !C.sides.includes(sd)) { s += 12; continue; }
    const w = C.gable ? 8 + R() * 7 : 13 + R() * 13, dp = C.gable ? 9 + R() * 4 : 13 + R() * 9, step = w + C.gap * (.5 + R()), m = s + w / 2;
    if (row && R() > C.row2 || tr.zone(m + w) !== tr.zone(s)) { s += step; continue; }
    const d = (C.from || C.near && C.near || 19) + dp / 2 + (row ? dp + 9 + R() * 14 : 0), i = Math.min(ns - 1, m / STEP | 0);
    if (isBlocked(m, sd, d + dp) || tr.k[i] * sd > 0 && d + dp / 2 > .72 / Math.abs(tr.k[i])) { s += step; continue; }
    const h = C.h[0] + (C.h[1] - C.h[0]) * R() * R() * 1.0 + (row ? (C.h[1] - C.h[0]) * .35 : 0);
    withF(m, sd * d, C.abs ? -tr.y[i] : C.cliff ? Math.min(ground(m, sd, d - dp / 2), ground(m, sd, d)) : ground(m, sd, d), 0, b => building(b, w, h, dp, C, -sd, !row && R() < C.shop));
    s += step;
  }
  for (let s = 14; s < tr.total - 6; s += 9) for (const sd of [-1, 1]) {
    const z = ZONE[tr.zone(s)], city = z.city && !z.city.sides, b = chunkAt(s).b; let n = z.tree * (city ? 1 : 1.6);
    while (n > 0) { if (R() < n) { const d = city ? 15 + R() * 1.5 : 15 + R() * R() * 95, i = Math.min(ns - 1, s / STEP | 0); if (!(isBlocked(s, sd, d) || tr.k[i] * sd > 0 && d > .7 / Math.abs(tr.k[i]))) { const y = ground(s, sd, d); if (tr.y[i] + y > L.water + .8) { const p = P(s + R() * 6, sd * d, y - .3); tree(b, ...p, (.75 + R() * .5) * (city ? .8 : 1), z.kind); } } } n--; }
    const zn = tr.zone(s);
    if (id === 'it' && (zn === 'toscana') && R() < .055 && !isBlocked(s, sd, 60)) { const d = 34 + R() * 26, y = ground(s, sd, d); withF(s, sd * d, y, R() * .8, q => { q.face.add('box', 0, -4, 0, 9, 10, 14, '#edc48c', 0, [1, .75, 1]); q.solid.add('gable', 0, 6, 0, 10, 3, 15, '#b5532f'); q.face.add('box', -sd * 7, -4, 3, 6, 7.5, 7, '#e3b47a', 0, [1, .5, 1]); q.solid.add('box', -sd * 7, 3.5, 3, 6.6, .5, 7.6, '#b5532f'); }); }
    if (zn === 'toscana' && (s / 9 | 0) % 40 < 14 && sd > 0) for (let k = 0; k < 6; k++) { const d = 24 + k * 5, a = P(s, sd * d, ground(s, sd, d)), e = P(s + 8, sd * d, ground(s + 8, sd, d)); if (!isBlocked(s, sd, d)) b.solid.bar([a[0], a[1] + .6, a[2]], [e[0], e[1] + .6, e[2]], 1.2, '#5f7f33'); }
    if (zn === 'costa' && sd > 0 && R() < .2) { const d = 90 + R() * 150; tr.at(s, d, 0, o); const x = o.x, zz = o.z; b.solid.add('box', x, L.water - .3, zz, 2.4, 1.4, 7, '#fff', R() * 6); b.solid.add('pyr', x, L.water + 1.4, zz, .4, 9, 4.4, R() < .5 ? '#ffffff' : '#f3c25a'); }
  }
  for (let s = 24, k = 0; s < tr.total - 6; s += 34, k++) { const zn = tr.zone(s); if (zn === 'tunel' || zn === 'toscana' && k % 2) continue; for (const sd of [-1, 1]) if (!isBlocked(s, sd, 12.5)) withF(s, sd * 12, 0, 0, b => { const c = night ? '#6d6a86' : id === 'it' ? '#3e3a36' : '#8d9097'; if (id === 'it') { b.solid.add('cyl', 0, 0, 0, .12, 5, .12, c); b.lit.add('ico0', 0, 5.3, 0, .42, .5, .42, '#fff4d6'); } else { b.solid.add('box', 0, 0, 0, .22, 8.4, .22, c); b.solid.add('box', -sd * 1.5, 8.3, 0, 3.2, .16, .2, c); b.lit.add('box', -sd * 2.8, 8.14, 0, 1.1, .14, .4, night ? '#dff4ff' : '#fffbe8'); } if (night) { const col = ZONE[zn] === ZONE.parque ? '#8a4a68' : k % 3 ? '#5a6aa8' : '#a8508c'; b.pool.frame = null; const w = d => sd * 6 + d; for (const [u, v] of [[-9, 0], [0, .5]]) b.pool.quad(P(s + u, w(-8), .09), P(s + u, w(8), .09), P(s + u + 9, w(8), .09), P(s + u + 9, w(-8), .09), col, [[0, v], [1, v], [1, v + .5], [0, v + .5]]); } }); }

  for (const c of chunks) { for (const k in c.b) if (!c.b[k].empty) { const m = c.b[k].mesh(mat[k]); if (k === 'pool') m.renderOrder = 2; c.g.add(m); } c.b = null; root.add(c.g); }
  return {
    root, look: L, night,
    update(s, cam) {
      dome.position.set(cam.x, cam.y - 6, cam.z); plane.position.x = cam.x; plane.position.z = cam.z;
      for (const c of chunks) c.g.visible = c.s1 > s - 130 && c.s0 < s + Math.max(VIEW, c.far || 0);
    },
    dispose() { scene.remove(root); root.traverse(m => m.geometry?.dispose()); disposables.forEach(d => d.dispose()); },
  };
}
