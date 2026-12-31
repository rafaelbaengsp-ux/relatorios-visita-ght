// Física pura (sem DOM nem Three.js): também roda no Node para o balanceamento.
import { SPRINT_K, DRAG_K } from './balance.js';
export const ROAD = 8, WALL = 10.6, PUSH = .30;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const at = (v, a, b) => a + (b - a) * (v - 1) / 9;

export function sprintSpec(car, mapId, k = SPRINT_K[mapId]?.[car.id] ?? 1) {
  return { vmax: at(car.vel, 79, 91) * Math.pow(k, .5), acc: at(car.ace, 14, 21) * k * k, lat: at(car.cur, 10.4, 13.2) * k,
    brk: 34, nPow: at(car.nit, .09, .13), nRate: at(car.nit, 1 / 19, 1 / 12), nUse: 1 / 3 };
}
export const newSprint = (s, x) => ({ s, x, v: 0, vx: 0, steer: 0, nitro: .25, burning: false, off: false, hit: 0, slip: 0, gear: 1, rpm: .2 });

const GEARS = [.24, .40, .56, .72, .87, 1.2];
// inp: {gas, brake, nitro, steer(-1..1), assist}
export function stepSprint(c, p, inp, tr, dt) {
  const k = tr.curve(c.s), push = k * c.v * c.v * PUSH;
  c.steer += clamp(inp.steer - c.steer, -7 * dt, 7 * dt);
  // nitro recarrega sozinho com o tempo
  c.burning = !!inp.nitro && c.nitro > 0 && (c.burning || c.nitro > .08) && !inp.brake;
  c.nitro = clamp(c.nitro + (c.burning ? -p.nUse : p.nRate) * dt, 0, 1);
  const vm = p.vmax * (c.burning ? 1 + p.nPow : 1);
  const r = c.v / vm;
  let a = inp.brake ? -p.brk : inp.gas || c.burning ? p.acc * (c.burning ? 1.45 : 1) * (1 - Math.pow(Math.min(r, 1.6), 1.7)) : -5;
  if (r > 1 && !inp.brake) a = Math.max(a, -9);
  a -= tr.slope(c.s) * 14;
  const turn = clamp(c.steer + (inp.assist ? clamp(push / p.lat, -1, 1) * inp.assist : 0), -1, 1);
  const load = Math.abs(push) / p.lat;
  a -= 5 * Math.pow(Math.min(load, 1.6), 3);
  c.slip = load;
  const vxT = turn * p.lat * Math.min(1, c.v / 14) - push;
  c.vx += (vxT - c.vx) * Math.min(1, 9 * dt);
  c.x += c.vx * dt;
  c.off = Math.abs(c.x) > ROAD + .3;
  if (c.off && c.v > 30) a -= 22 * (c.v / p.vmax);
  c.hit = 0;
  if (Math.abs(c.x) > WALL) { c.hit = Math.abs(c.vx); c.x = clamp(c.x, -WALL, WALL); c.vx *= -.35; c.v *= 1 - Math.min(.12, c.hit * .012); }
  c.v = Math.max(0, c.v + a * dt);
  c.s += c.v * dt;
  const f = c.v / p.vmax; let g = 0; while (g < 5 && f > GEARS[g]) g++;
  c.gear = g + 1; const lo = g ? GEARS[g - 1] * .72 : 0; c.rpm += (clamp((f - lo) / (GEARS[g] - lo), .12, 1) - c.rpm) * Math.min(1, 14 * dt);
}
// Aviso de freada: direção da curva forte que está chegando rápido demais (0 = tudo bem)
export function cornerWarn(s, p, tr) {
  let w = 0;
  for (let d = 20; d < 150; d += 10) { const k = tr.curve(s.s + d), vs = Math.sqrt(p.lat / Math.max(1e-6, Math.abs(k) * PUSH)); if (s.v > Math.sqrt(vs * vs + 2 * p.brk * .55 * d)) w = Math.sign(k); }
  return w;
}
// Piloto automático (rivais e simulador)
export function driveAI(c, p, tr, ai, out) {
  let brake = false, straight = true;
  for (let d = 0; d <= 170; d += 10) {
    const k = Math.abs(tr.curve(c.s + d)); if (k < 1e-4) continue;
    const vs = Math.sqrt(ai.corner * p.lat / (k * PUSH));
    if (d < 130 && vs < p.vmax * 1.06) straight = false;
    if (c.v > Math.sqrt(vs * vs + 2 * p.brk * .8 * Math.max(0, d - 4))) brake = true;
  }
  const push = tr.curve(c.s) * c.v * c.v * PUSH;
  out.steer = clamp((push + 1.6 * (ai.tx - c.x) - .35 * c.vx) / p.lat, -1, 1);
  out.brake = brake; out.gas = !brake && c.v < p.vmax * ai.vmax * (c.burning ? 1.3 : 1); out.assist = 0;
  out.nitro = straight && !brake && ai.nitro > 0 && (c.burning ? c.nitro > .02 : c.nitro > 1.25 - ai.nitro * .65);
  return out;
}

// ---------- Arrancada ----------
export const REDLINE = 8000, SHIFT = { good: .80, green: .895, over: .985 }, LAUNCH = [.55, .74];
export function dragSpec(car, dist, k = DRAG_K[dist]?.[car.id] ?? 1) {
  const top = at(car.vel, 88, 104) * Math.sqrt(k);
  return { top, trac: at(car.ace, 9.6, 12.6), pow: at(car.ace, 540, 670) * k * at(car.vel, .96, 1.08),
    ratios: [.20, .34, .49, .65, .82, 1.02].map(r => r * top), nPow: at(car.nit, 3, 5), nRate: at(car.nit, 1 / 13, 1 / 8), nUse: 1 / 2.4 };
}
export const newDrag = () => ({ s: 0, x: 0, v: 0, gear: 1, rpm: .12, nitro: .35, burning: false, go: false, cut: 0, boost: 0, grip: 1, gripT: 0, react: 0, last: '', shifts: [] });
const torque = r => Math.max(.25, 1 - 1.9 * (r - .84) * (r - .84) - (r > .95 ? (r - .95) * 3 : 0));

export function shiftDrag(c) {
  if (!c.go || c.gear >= 6 || c.cut > 0) return '';
  const r = c.rpm; let q;
  if (r >= SHIFT.green && r < SHIFT.over) q = 'perfeita'; else if (r >= SHIFT.over) q = 'tarde'; else if (r >= SHIFT.good) q = 'boa'; else q = 'cedo';
  c.gear++; c.cut = q === 'perfeita' ? .05 : q === 'boa' ? .16 : .26; c.boost = q === 'perfeita' ? .55 : 0;
  c.shifts.push(q); return c.last = q;
}
// Antes do verde o motor só gira; no verde sai quem estiver acelerando.
export function stepDrag(c, p, inp, green, dt) {
  c.nitro = clamp(c.nitro + (c.burning ? -p.nUse : p.nRate) * dt, 0, 1);
  if (!c.go) {
    c.rpm = clamp(c.rpm + (inp.gas ? .62 : -.75) * dt, .12, 1); c.burning = false;
    if (green) {
      c.react += dt;
      if (inp.gas) {
        c.go = true;
        c.launch = c.rpm > LAUNCH[1] ? 'patinou' : c.rpm < LAUNCH[0] ? 'fraca' : 'perfeita';
        c.grip = c.launch === 'perfeita' ? 1.12 : c.launch === 'fraca' ? .72 : .62; c.gripT = 1;
      }
    }
    return;
  }
  c.burning = !!inp.nitro && c.nitro > 0 && (c.burning || c.nitro > .08);
  c.gripT -= dt; if (c.gripT <= 0) c.grip = 1;
  c.cut -= dt; c.boost -= dt;
  const lim = p.ratios[c.gear - 1], r = c.v / lim;
  c.rpm += (clamp(Math.max(r, c.gear === 1 ? .35 : 0), .12, 1.02) - c.rpm) * Math.min(1, 22 * dt);
  let a = 0;
  if (inp.gas && c.cut <= 0) a = r >= 1 ? -3 : Math.min(p.trac * c.grip, p.pow * torque(r) / (lim * .62 + 14));
  else if (!inp.gas) a = -4;
  if (c.boost > 0) a += 2.6;
  if (c.burning) a += p.nPow;
  a -= 3.2 * Math.pow(c.v / p.top, 2);
  if (r > 1.01) a = Math.min(a, -4);
  c.v = Math.max(0, c.v + a * dt); c.s += c.v * dt;
}
