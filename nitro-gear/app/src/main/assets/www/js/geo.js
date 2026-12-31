// Acumulador de geometria: junta centenas de peças em poucas malhas (poucos draw calls).
import * as THREE from '../lib/three.module.min.js';
const base = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, .5, 0),
  cyl20: new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, .5, 0),
  cone: new THREE.ConeGeometry(1, 1, 7).translate(0, .5, 0),
  pyr: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0),
  taper: new THREE.CylinderGeometry(.6 * Math.SQRT1_2, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0),
  ico: new THREE.IcosahedronGeometry(1, 1),
  ico0: new THREE.IcosahedronGeometry(1, 0),
  wheel: new THREE.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2),
  gable: (() => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); })(),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
const cache = new Map();
const rgb = c => { let v = cache.get(c); if (!v) { _c.set(c); cache.set(c, v = [_c.r, _c.g, _c.b]); } return v; };

export class Batch {
  constructor(uv = false) { this.p = []; this.n = []; this.c = []; this.i = []; this.u = uv ? [] : null; this.frame = null; }
  get empty() { return !this.i.length; }
  // o = { r:[x,y,z] rotação | número (yaw), uv:[u,v] repetição da fachada }
  add(kind, x, y, z, sx, sy, sz, color, r = 0, uv) {
    const g = typeof kind === 'string' ? base[kind] : kind;
    _e.set(r[0] || 0, r.length ? r[1] || 0 : r, r[2] || 0, 'YXZ');
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
    if (this.frame) _m.premultiply(this.frame);
    _n.getNormalMatrix(_m);
    const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, I = g.index, [cr, cg, cb] = rgb(color);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(cr, cg, cb);
    }
    if (this.u) for (let k = 0; k < P.count; k++) {
      const top = Math.abs(N.getY(k)) > .5, f = k >> 2;
      if (top || !uv) this.u.push(.01, .01); else { const w = f < 2 ? uv[2] ?? uv[0] : uv[0]; this.u.push(g.attributes.uv.getX(k) * w, g.attributes.uv.getY(k) * uv[1]); }
    }
    if (I) for (let k = 0; k < I.count; k++) this.i.push(o + I.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(o + k);
    return this;
  }
  quad(a, b, c, d, color, uv) {
    const o = this.p.length / 3, [cr, cg, cb] = rgb(color); const M = this.frame, vs = [a, b, c, d].map(q => { const v = new THREE.Vector3(...q); return M ? v.applyMatrix4(M) : v; });
    const n = new THREE.Vector3().subVectors(vs[1], vs[0]).cross(new THREE.Vector3().subVectors(vs[2], vs[0])).normalize();
    vs.forEach((v, k) => { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(cr, cg, cb); if (this.u) this.u.push(...(uv ? uv[k] : [.01, .01])); });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  // barra entre dois pontos (cabos, vigas)
  bar(a, b, w, color) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), yaw = Math.atan2(d.x, d.z), pit = -Math.asin(d.y / L);
    _e.set(pit + Math.PI / 2, yaw, 0, 'YXZ'); return this.add('box', a[0], a[1], a[2], w, L, w, color, [pit + Math.PI / 2, yaw, 0]);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}
export const canvasTex = (w, h, draw, repeat) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
