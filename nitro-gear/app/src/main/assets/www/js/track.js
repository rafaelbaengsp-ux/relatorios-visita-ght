// Traçado: converte segmentos em amostras de posição, direção, curvatura e altura.
export const STEP = 4;
const smooth = t => t * t * (3 - 2 * t);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Track {
  constructor(map, straight = 0) {
    const segs = straight ? [[straight + 560, 0, 0]] : map.segs;
    this.map = map; this.drag = !!straight;
    const total = segs.reduce((a, s) => a + s[0], 0);
    const n = this.n = Math.floor(total / STEP) + 1;
    this.total = (n - 1) * STEP;
    this.length = straight || this.total - 250;
    const K = this.k = new Float32Array(n), X = this.x = new Float32Array(n), Y = this.y = new Float32Array(n),
      Z = this.z = new Float32Array(n), H = this.h = new Float32Array(n), G = this.g = new Float32Array(n);
    let i0 = 0, y0 = 0, pos = 0;
    for (const [len, r, y1] of segs) {
      for (let i = i0; i < n && i * STEP <= pos + len; i++) {
        const t = clamp((i * STEP - pos) / len, 0, 1), e = clamp(Math.min(t, 1 - t) / .28, 0, 1);
        K[i] = r ? smooth(e) / r : 0;
        Y[i] = y0 + (y1 - y0) * smooth(t);
        i0 = i + 1;
      }
      pos += len; y0 = y1;
    }
    for (let i = 1; i < n; i++) {
      H[i] = H[i - 1] + (K[i - 1] + K[i]) / 2 * STEP;
      const h = (H[i] + H[i - 1]) / 2;
      X[i] = X[i - 1] + Math.sin(h) * STEP; Z[i] = Z[i - 1] - Math.cos(h) * STEP;
      G[i] = (Y[i] - Y[i - 1]) / STEP;
    }
    this.zones = straight ? null : map.zones;
    this.s0 = straight ? 22 : 0; this.finish = this.length + this.s0;  // arrancada: grid um pouco depois do início da malha
  }
  lerp(a, s) { const f = clamp(s / STEP, 0, this.n - 1.001), i = f | 0; return a[i] + (a[i + 1] - a[i]) * (f - i); }
  curve(s) { return this.lerp(this.k, s); }
  slope(s) { return this.lerp(this.g, s); }
  // ponto no mundo: s ao longo da pista, d lateral (+direita), up altura
  at(s, d = 0, up = 0, o = {}) {
    const over = s < 0 ? s : s > this.total ? s - this.total : 0;
    const h = this.lerp(this.h, s), sn = Math.sin(h), cs = Math.cos(h);
    o.h = h; o.x = this.lerp(this.x, s) + cs * d + sn * over; o.y = this.lerp(this.y, s) + up; o.z = this.lerp(this.z, s) + sn * d - cs * over;
    return o;
  }
  zone(s) { if (!this.zones) return this.map.zones[0][0]; for (const [z, e] of this.zones) if (s < e) return z; return 'x'; }
}
