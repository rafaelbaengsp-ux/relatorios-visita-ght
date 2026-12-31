// Carros low-poly: carroceria por seções (loft) + peças próprias de cada modelo. Frente = -Z.
import * as THREE from '../lib/three.module.min.js';
import { Batch, canvasTex } from './geo.js';

const lerp = (a, b, t) => a + (b - a) * t;
// seções: [z, meia-largura, yBase, yOmbro, yCapô(centro), larguraTopo 0-1]
function loftBody(b, st, color, dark) {
  const ring = s => { const [z, w, y0, ys, yc, k = .78] = s; return [[w * .93, y0, z], [w, lerp(y0, ys, .3), z], [w * .985, lerp(y0, ys, .72), z], [w * .93, ys, z], [w * k, lerp(ys, yc, .7), z], [w * k * .5, yc, z], [0, yc + .005, z]]; };
  const mir = p => [-p[0], p[1], p[2]];
  for (let i = 0; i < st.length - 1; i++) {
    const A = ring(st[i]), B = ring(st[i + 1]);
    for (let j = 0; j < 6; j++) { const c = j === 0 ? dark : color; b.quad(A[j], B[j], B[j + 1], A[j + 1], c); b.quad(mir(A[j + 1]), mir(B[j + 1]), mir(B[j]), mir(A[j]), c); }
  }
  for (const [s, f] of [[st[0], 1], [st[st.length - 1], 0]]) { const R = ring(s); for (let j = 0; j < 6; j++) { const c = j === 0 ? dark : color, q = [R[j], R[j + 1], mir(R[j + 1]), mir(R[j])]; b.quad(...(f ? q : q.reverse()), c); } }
}
// cabine: [z, meiaBase, meiaTeto, yBase, yTeto]
function loftCabin(b, st, roof, glass, from, to) {
  for (let i = 0; i < st.length - 1; i++) {
    const [z, w, t, y, h] = st[i], [z2, w2, t2, y2, h2] = st[i + 1];
    b.quad([w, y, z], [w2, y2, z2], [t2, h2, z2], [t, h, z], glass); b.quad([-t, h, z], [-t2, h2, z2], [-w2, y2, z2], [-w, y, z], glass);
    b.quad([t, h, z], [t2, h2, z2], [-t2, h2, z2], [-t, h, z], i >= from && i < to ? roof : glass);
  }
}
const DARK = '#15161a', BLACK = '#0b0c0f', GLASS = '#11161d', CARBON = '#202226', RED = '#ff1a1a', WHITE = '#f4fbff';

const M = {
  porsche(b, g, L, c, wing) {
    loftBody(b, [[-2.28, .72, .22, .46, .50], [-2.12, .88, .14, .62, .60], [-1.75, .97, .12, .82, .68, .6], [-1.2, .97, .12, .84, .76, .62], [-.6, .95, .13, .80, .84], [.4, .98, .13, .82, .86], [1.1, 1.02, .13, .90, .90], [1.7, 1.01, .16, .90, .90], [2.12, .95, .22, .84, .82], [2.26, .86, .30, .70, .70]], c, DARK);
    loftCabin(b, [[-.95, .72, .70, .80, .81], [-.18, .78, .58, .82, 1.27], [.35, .80, .57, .84, 1.31], [1.0, .76, .52, .88, 1.17], [1.85, .58, .46, .88, .89]], c, GLASS, 1, 2);
    for (const s of [-1, 1]) {
      g.add('ico', s * .73, .68, -1.98, .17, .17, .2, '#c9d2da'); L.add('ico', s * .73, .685, -2.06, .125, .125, .15, WHITE);
      b.add('box', s * .22, .69, -1.62, .3, .05, .5, BLACK, [.12, 0, 0]); // saídas do capô
      for (let i = 0; i < 4; i++) b.add('box', s * .82, .845, -1.95 + i * .14, .2, .02, .06, BLACK);
      b.add('box', s * .5, .86, 1.5, .05, .62, .16, CARBON, [-.25, 0, 0]);          // pescoço de cisne
      b.add('box', s * .93, 1.22, 1.72, .03, .36, .62, c); b.add('cyl', s * .1, .3, 2.24, .055, .1, .055, '#777', [1.57, 0, 0]);
    }
    b.add('box', 0, 1.42, 1.62, 1.86, .05, .32, CARBON, [.1, 0, 0]); b.add('box', 0, 1.52, 1.88, 1.86, .04, .16, CARBON, [.35, 0, 0]);
    L.add('box', 0, .74, 2.24, 1.72, .06, .08, RED); b.add('box', 0, .2, 2.2, 1.5, .2, .16, BLACK); b.add('box', 0, .1, -2.25, 1.6, .05, .3, CARBON);
    return { w: [-1.42, 1.4, .345, .37], L: 2.28 };
  },
  ferrari(b, g, L, c) {
    loftBody(b, [[-2.42, .55, .18, .34, .40], [-2.2, .86, .12, .52, .48], [-1.75, .98, .10, .74, .54, .5], [-1.25, .98, .10, .78, .60, .5], [-.6, .90, .11, .70, .72], [.2, .94, .11, .74, .78], [.9, 1.01, .12, .86, .82], [1.5, 1.01, .14, .88, .84], [2.05, .96, .24, .82, .78], [2.28, .86, .36, .70, .68]], c, DARK);
    loftCabin(b, [[-1.15, .62, .60, .64, .65], [-.3, .74, .50, .74, 1.09], [.25, .74, .48, .78, 1.12], [.95, .66, .42, .84, 1.02], [1.95, .40, .36, .82, .83]], BLACK, GLASS, 1, 4);
    for (const s of [-1, 1]) {
      L.add('box', s * .74, .62, -1.98, .10, .05, .46, WHITE, [.32, s * -.28, 0]); b.add('box', s * .45, .2, -2.36, .5, .14, .2, BLACK, [0, s * .25, 0]);
      b.add('box', s * .965, .34, .55, .1, .34, .7, BLACK, [0, s * -.1, 0]);
      L.add('wheel', s * .62, .70, 2.29, .06, .14, .14, RED, [0, 1.57, 0]); g.add('wheel', s * .62, .70, 2.27, .06, .18, .18, BLACK, [0, 1.57, 0]);
      b.add('cyl', s * .16, .52, 2.3, .06, .1, .06, '#8a8a8a', [1.57, 0, 0]); b.add('box', s * .5, .14, 2.2, .04, .24, .4, CARBON);
    }
    b.add('box', 0, .16, -2.5, 1.0, .03, .4, BLACK); b.add('box', 0, .22, -2.42, .1, .2, .1, c); b.add('box', 0, .36, 2.24, 1.5, .26, .14, BLACK); b.add('box', 0, .84, 2.12, 1.5, .03, .3, c, [-.12, 0, 0]); b.add('box', 0, .14, 2.3, 1.5, .1, .2, CARBON);
    return { w: [-1.45, 1.35, .35, .36], L: 2.42 };
  },
  lambo(b, g, L, c) {
    loftBody(b, [[-2.45, .62, .16, .30, .33], [-2.28, .96, .12, .44, .42], [-1.7, 1.02, .10, .72, .56, .55], [-1.2, 1.01, .10, .74, .64, .6], [-.5, .97, .11, .70, .74], [.3, 1.0, .11, .78, .82], [.9, 1.06, .12, .92, .88, .7], [1.6, 1.06, .16, .92, .88, .7], [2.15, 1.02, .30, .84, .82], [2.38, .92, .44, .74, .74]], c, DARK);
    loftCabin(b, [[-1.5, .70, .68, .62, .63], [-.25, .76, .52, .74, 1.12], [.2, .78, .50, .80, 1.13], [1.0, .70, .44, .88, 1.02], [2.1, .56, .42, .86, .88]], c, GLASS, 1, 2);
    for (let i = 0; i < 4; i++) b.add('box', 0, 1.0 - i * .045, .95 + i * .28, .95 - i * .05, .05, .2, CARBON, [.16, 0, 0]);
    for (const s of [-1, 1]) {
      const y = .5, z = -2.12; L.add('box', s * .72, y, z, .3, .035, .05, WHITE, [0, s * -.5, s * .35]); L.add('box', s * .6, y + .02, z - .04, .16, .035, .05, WHITE, [0, s * -.4, s * -.7]); L.add('box', s * .85, y + .05, z + .08, .05, .035, .26, WHITE);
      b.add('box', s * .62, .16, -2.36, .55, .2, .2, BLACK, [0, s * -.3, s * -.2]); b.add('box', s * 1.0, .4, .62, .12, .42, .5, BLACK, [0, s * -.2, 0]);
      for (let i = 0; i < 3; i++) { L.add('box', s * (.86 - i * .2), .62, 2.40, .07, .2, .06, RED, [0, 0, s * .7]); L.add('box', s * (.80 - i * .2), .62, 2.40, .07, .13, .06, RED, [0, 0, s * -.9]); }
      b.add('box', s * .78, .88, 1.85, .05, .3, .3, CARBON);
    }
    b.add('box', 0, 1.16, 1.95, 2.0, .045, .34, c, [.08, 0, 0]); b.add('box', 0, .3, 2.3, 1.7, .26, .16, BLACK); b.add('cyl', 0, .42, 2.3, .13, .14, .10, '#888', [1.57, 0, 0]); b.add('box', 0, .12, 2.25, 1.6, .14, .3, CARBON);
    return { w: [-1.45, 1.4, .35, .375], L: 2.45 };
  },
  bmw(b, g, L, c) {
    loftBody(b, [[-2.38, .80, .20, .62, .66], [-2.2, .92, .14, .76, .78], [-1.6, .95, .13, .88, .90, .7], [-.8, .94, .14, .92, .96, .7], [.2, .94, .15, .92, .94], [1.0, .97, .15, .96, .97], [1.6, .97, .16, 1.0, 1.0], [2.15, .92, .24, 1.0, .99], [2.38, .84, .34, .90, .90]], c, DARK);
    loftCabin(b, [[-.85, .78, .76, .92, .93], [-.05, .80, .60, .92, 1.36], [.55, .80, .58, .94, 1.40], [1.05, .78, .56, .96, 1.33], [1.85, .68, .56, .99, 1.01]], CARBON, GLASS, 1, 3);
    for (const s of [-1, 1]) {
      g.add('box', s * .17, .26, -2.42, .27, .48, .1, BLACK, [-.06, 0, s * .05]); L.add('box', s * .66, .70, -2.27, .34, .05, .1, '#ffe24a', [0, s * -.3, 0]); L.add('box', s * .72, .63, -2.24, .28, .04, .1, '#ffe24a', [0, s * -.3, 0]);
      b.add('box', s * .66, .2, -2.32, .34, .22, .12, BLACK, [0, s * -.25, 0]); b.add('box', s * .3, .915, -1.55, .05, .02, 1.3, BLACK, [.06, 0, 0]);
      L.add('box', s * .60, .80, 2.385, .46, .08, .06, RED); L.add('box', s * .80, .73, 2.37, .07, .18, .08, RED); for (const q of [.32, .52]) b.add('cyl', s * q, .3, 2.34, .06, .12, .06, '#555', [1.57, 0, 0]);
    }
    b.add('box', 0, 1.02, 2.2, 1.5, .1, .1, CARBON, [-.3, 0, 0]); b.add('box', 0, .2, 2.3, 1.5, .24, .14, BLACK); b.add('box', 0, .1, -2.4, 1.6, .04, .3, CARBON); b.add('box', 0, .84, -2.43, .3, .025, .02, '#d02030');
    return { w: [-1.48, 1.4, .35, .355], L: 2.38 };
  },
  demon(b, g, L, c) {
    loftBody(b, [[-2.52, .84, .22, .72, .76], [-2.42, .96, .15, .84, .86], [-1.7, 1.0, .14, .95, .97, .78], [-.7, .99, .15, .97, 1.0, .78], [.3, .98, .15, .97, .98], [1.0, 1.02, .15, 1.04, 1.03], [1.7, 1.02, .16, 1.06, 1.05], [2.35, .97, .22, 1.04, 1.04], [2.5, .92, .34, .98, .98]], c, DARK);
    loftCabin(b, [[-.62, .80, .78, .98, .99], [.02, .82, .64, .98, 1.40], [.6, .82, .62, 1.0, 1.44], [1.1, .80, .60, 1.03, 1.38], [1.95, .74, .62, 1.05, 1.06]], c, GLASS, 1, 3);
    g.add('box', 0, .50, -2.56, 1.72, .24, .1, BLACK);
    for (const s of [-1, 1]) {
      for (const q of [.68, .42]) { L.add('wheel', s * q, .625, -2.61, .04, .085, .085, q > .5 ? WHITE : '#ffd9a0', [0, 1.57, 0]); }
      b.add('box', s * 1.0, .30, -1.42, .10, .60, .98, DARK); b.add('box', s * 1.02, .30, 1.42, .10, .60, 1.0, DARK); // alargadores
      L.add('box', s * .50, .84, 2.485, .80, .055, .06, RED); L.add('box', s * .50, .68, 2.485, .80, .055, .06, RED); L.add('box', s * .90, .69, 2.46, .04, .17, .09, RED); L.add('box', s * .1, .69, 2.475, .04, .17, .08, RED);
      b.add('box', s * .62, .26, 2.46, .24, .09, .12, '#777'); b.add('box', s * .22, 1.0, -1.5, .16, .012, 1.7, BLACK, [.02, 0, 0]);
    }
    b.add('box', 0, .97, -1.45, .8, .13, 1.0, BLACK, [.03, 0, 0]); b.add('box', 0, .99, -1.93, .6, .09, .06, '#33363c'); b.add('box', 0, 1.06, 2.36, 1.7, .11, .1, BLACK, [-.25, 0, 0]); b.add('box', 0, .24, 2.44, 1.5, .2, .12, BLACK); b.add('box', 0, .13, -2.52, 1.7, .05, .26, BLACK);
    return { w: [-1.52, 1.45, .37, .385], L: 2.52 };
  },
  corvette(b, g, L, c) {
    loftBody(b, [[-2.4, .66, .16, .40, .46], [-2.2, .94, .12, .60, .58], [-1.7, 1.02, .11, .80, .66, .55], [-1.2, 1.0, .11, .82, .72, .58], [-.6, .95, .12, .76, .80], [.2, 1.0, .12, .80, .86], [.9, 1.06, .13, .94, .92, .72], [1.6, 1.06, .16, .96, .94, .74], [2.15, 1.02, .24, .94, .93], [2.36, .95, .36, .84, .84]], c, DARK);
    loftCabin(b, [[-1.15, .72, .70, .74, .75], [-.3, .78, .54, .78, 1.19], [.2, .80, .52, .84, 1.22], [.85, .72, .46, .92, 1.12], [1.95, .52, .40, .94, .95]], BLACK, GLASS, 1, 2);
    b.add('box', 0, .93, 1.3, .1, .16, 1.2, c, [.12, 0, 0]);
    for (const s of [-1, 1]) {
      L.add('box', s * .76, .64, -2.02, .06, .04, .42, WHITE, [.2, s * .5, 0]); L.add('box', s * .86, .55, -2.12, .05, .14, .05, WHITE, [0, 0, s * -.3]); b.add('box', s * .6, .18, -2.3, .5, .26, .2, BLACK, [0, s * -.35, 0]);
      b.add('box', s * 1.0, .32, .5, .12, .5, .42, BLACK, [.35, s * -.12, 0]); b.add('box', s * .3, .72, -1.55, .34, .03, .5, BLACK, [.13, 0, 0]);
      for (const q of [.8, .52]) { L.add('box', s * q, .74, 2.375, .2, .055, .06, RED, [0, 0, s * .1]); L.add('box', s * (q + .1), .65, 2.375, .055, .15, .06, RED, [0, 0, s * -.3]); L.add('box', s * q, .61, 2.375, .2, .05, .06, RED); }
      b.add('box', s * .62, .92, 1.95, .05, .42, .22, CARBON, [-.2, 0, 0]); b.add('box', s * .98, 1.2, 2.06, .03, .26, .44, CARBON); for (const q of [.08, .22]) b.add('cyl', s * q, .34, 2.34, .055, .1, .055, '#999', [1.57, 0, 0]);
    }
    b.add('box', 0, 1.33, 2.04, 1.96, .045, .36, CARBON, [.12, 0, 0]); b.add('box', 0, .28, 2.28, 1.7, .22, .14, BLACK); b.add('box', 0, .13, 2.3, 1.6, .1, .24, CARBON); b.add('box', 0, .1, -2.4, 1.6, .04, .3, CARBON);
    return { w: [-1.42, 1.4, .35, .375], L: 2.4 };
  },
};

const matLight = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
let env = null; export const setEnv = t => { env = t; };
let shadowTex, plateTex = {};
const shadow = () => shadowTex ||= canvasTex(64, 128, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.max(0, Math.abs(x / w * 2 - 1) - .55) / .45, b = Math.max(0, Math.abs(y / h * 2 - 1) - .75) / .25; im.data[(y * w + x) * 4 + 3] = 190 * Math.max(0, 1 - Math.hypot(a, b)) ** 1.5; } c.putImageData(im, 0, 0); });
const flameGeo = new THREE.ConeGeometry(.13, 1.5, 8).rotateX(Math.PI / 2).translate(0, 0, .75);

export function buildCar(id, color, num) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paint = new Batch(), matte = new Batch(), light = new Batch(), glass = new Batch();
  // tinta reflete muito, vidro um pouco, plástico e carbono nada
  const pick = c => c === GLASS ? glass : c === DARK || c === BLACK || c === CARBON || c === '#1a1b1f' ? matte : paint;
  const route = { add: (...a) => pick(a[7]).add(...a), quad: (...a) => pick(a[4]).quad(...a) };
  const d = M[id](route, matte, light, color);
  const [zf, zr, rf, rr] = d.w, hw = id === 'demon' ? 1.05 : id === 'lambo' || id === 'corvette' ? 1.03 : .98;
  const pm = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, shininess: 70, specular: '#444', envMap: env, reflectivity: .07, combine: THREE.MixOperation });
  const mm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const gm = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, shininess: 110, specular: '#9ab', envMap: env, reflectivity: .16, combine: THREE.MixOperation });
  // retrovisores, caixas de roda e placa
  for (const s of [-1, 1]) {
    matte.add('box', s * (hw - .06), id === 'demon' || id === 'bmw' ? 1.0 : .86, -.42, .24, .12, .14, DARK);
    for (const [z, r] of [[zf, rf], [zr, rr]]) matte.add('wheel', s * (hw - .06), r + .02, z, .16, r + .055, r + .055, BLACK);
  }
  plateTex[num] ||= canvasTex(128, 40, (c, w, h) => { c.fillStyle = '#f3f3ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2a6b'; c.fillRect(0, 0, w, 7); c.fillStyle = '#111'; c.font = '800 30px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.fillText(num, w / 2, 35); });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.42, .13), new THREE.MeshLambertMaterial({ map: plateTex[num] })); plate.position.set(0, id === 'demon' ? .56 : .52, d.L + (id === 'ferrari' ? -.02 : .06)); body.add(plate);
  body.add(paint.mesh(pm), glass.mesh(gm), matte.mesh(mm), light.mesh(matLight));
  // rodas: pneu + aro com raios
  const wheels = [];
  for (const s of [-1, 1]) for (const [z, r, f] of [[zf, rf, 1], [zr, rr, 0]]) {
    const wb = new Batch(); wb.add('wheel', 0, 0, 0, .27, r, r, '#1a1b1e'); wb.add('wheel', s * .125, 0, 0, .04, r * .72, r * .72, '#3a3d43');
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; wb.add('box', s * .15, 0, 0, .03, r * .68, .07, id === 'bmw' ? '#c9a24a' : '#b9bdc4', [a, 0, 0]); } wb.add('wheel', s * .16, 0, 0, .03, r * .16, r * .16, '#e33');
    const p = new THREE.Group(), w = wb.mesh(mm); p.position.set(s * (hw - .10), r, z); p.add(w); root.add(p); wheels.push({ p, w, f, r });
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false, color: '#000' })); sh.position.y = .025; root.add(sh);
  const flames = new THREE.Group(); for (const s of [-1, 1]) for (const [k, col] of [[1, '#29b8ff'], [.55, '#ffffff']]) { const f = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: k === 1 ? .7 : .95, blending: THREE.AdditiveBlending, depthWrite: false })); f.scale.setScalar(k); f.position.set(s * .3, .4, d.L); flames.add(f); } flames.visible = false; body.add(flames);
  const brake = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .5), new THREE.MeshBasicMaterial({ color: '#ff2010', transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, map: glow() })); brake.position.set(0, .74, d.L + .12); brake.visible = false; body.add(brake);
  return { root, body, wheels, flames, brake, len: d.L * 2, spin: 0 };
}
let glowTex; export const glow = () => glowTex ||= canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

export function animateCar(m, dt, v, steer, burning, brake, roll = 0, pitch = 0) {
  m.spin -= v * dt / .35; for (const w of m.wheels) { w.w.rotation.x = m.spin % 6.2832; if (w.f) w.p.rotation.y = -steer * .3; }
  m.body.rotation.z += (roll - m.body.rotation.z) * Math.min(1, 8 * dt); m.body.rotation.x += (pitch - m.body.rotation.x) * Math.min(1, 7 * dt);
  m.flames.visible = burning; if (burning) for (const f of m.flames.children) f.scale.z = (.7 + Math.random() * .6) * (f.scale.x);
  m.brake.visible = brake;
}

// Tráfego: [cor, tipo]
export const TRAFFIC = {
  sp: [['#f2f2ee', 'taxi'], ['#c23a2e', 'onibus'], ['#7d858c', 'hatch'], ['#2f5d8c', 'hatch'], ['#e8e4da', 'van'], ['#1f7a4d', 'onibus']],
  tk: [['#1d5c3f', 'taxi'], ['#f0b429', 'taxi'], ['#e9ecef', 'van'], ['#c9ced4', 'hatch'], ['#d8455f', 'kei'], ['#3c4a63', 'hatch']],
  it: [['#f4efe2', 'kei'], ['#c0392b', 'kei'], ['#8fc0b5', 'kei'], ['#e5c65c', 'van'], ['#3f6b8f', 'hatch'], ['#eee', 'taxi']],
};
export function buildTraffic([color, type]) {
  const b = new Batch(), L = new Batch(), root = new THREE.Group(); let len = 4.1, hw = .86;
  if (type === 'onibus') {
    len = 11; hw = 1.25; b.add('box', 0, .35, 0, 2.5, 2.7, 11, color); b.add('box', 0, 1.5, 0, 2.54, .95, 10.4, GLASS); b.add('box', 0, 1.4, 5.46, 2.1, 1.0, .1, GLASS); b.add('box', 0, 3.05, .5, 1.6, .2, 3, '#ddd'); b.add('box', 0, .7, 0, 2.53, .22, 11.02, '#f5f5f5');
    for (const s of [-1, 1]) { L.add('box', s * 1.0, .75, 5.52, .22, .4, .06, RED); L.add('box', s * .95, .7, -5.52, .3, .2, .06, WHITE); }
  } else if (type === 'van') {
    len = 5; hw = .98; loftBody(b, [[-2.5, .8, .25, .8, .85], [-2.3, .95, .2, 1.05, 1.1], [-1.6, .97, .2, 1.2, 1.25], [-1, .98, .2, 1.9, 2.05], [2.4, .98, .22, 1.95, 2.1], [2.5, .95, .3, 1.9, 2.0]], color, DARK);
    b.add('box', 0, 1.3, 2.46, 1.5, .5, .08, GLASS); b.add('box', 0, 1.3, -1.25, 1.7, .5, .3, GLASS, [.35, 0, 0]); for (const s of [-1, 1]) { L.add('box', s * .85, .8, 2.5, .14, .4, .06, RED); L.add('box', s * .7, .75, -2.45, .3, .16, .06, WHITE); }
  } else {
    const k = type === 'kei' ? .82 : 1; len = 4.2 * k; hw = .88 * (type === 'kei' ? .9 : 1);
    loftBody(b, [[-2.1 * k, hw * .82, .25, .62, .68], [-1.9 * k, hw * .96, .2, .8, .82], [-.9 * k, hw, .2, .92, .95], [1.4 * k, hw, .2, .98, 1.0], [2.0 * k, hw * .95, .25, .92, .95], [2.1 * k, hw * .88, .32, .8, .82]], color, DARK);
    loftCabin(b, [[-1.1 * k, .76 * hw / .88, .74 * hw / .88, .94, .95], [-.35 * k, .78 * hw / .88, .62, .94, 1.46], [1.1 * k, .78 * hw / .88, .6, .98, 1.46], [1.9 * k, .72 * hw / .88, .56, .96, 1.0]], color, GLASS, 1, 2);
    if (type === 'taxi') L.add('box', 0, 1.47, .3, .5, .15, .18, '#ffe9a8');
    for (const s of [-1, 1]) { L.add('box', s * (hw - .16), .72, 2.08 * k, .24, .14, .06, RED); L.add('box', s * (hw - .2), .62, -2.06 * k, .26, .13, .06, WHITE); }
  }
  for (const s of [-1, 1]) for (const z of [-len * .3, len * .3]) b.add('wheel', s * (hw - .08), .34, z, .24, .34, .34, '#17181b');
  root.add(b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })), L.mesh(matLight));
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2.9, len * 1.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false, color: '#000' })); sh.position.y = .025; root.add(sh);
  return { root, len, hw };
}
