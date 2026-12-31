// Simula todos os carros em todas as pistas e ajusta um fator oculto por carro
// até os tempos ficarem iguais. "--check" só confere.
import { writeFileSync } from 'fs';
const J = new URL('../app/src/main/assets/www/js/', import.meta.url);
const { CARS, MAPS, DRAG_DIST } = await import(new URL('data.js', J)), { Track } = await import(new URL('track.js', J));
const P = await import(new URL('physics.js', J));
const DT = 1 / 120;

export function sprint(car, map, k, ai = { corner: .95, vmax: 1, nitro: 1, tx: 0 }) {
  const tr = new Track(map), p = P.sprintSpec(car, map.id, k), c = P.newSprint(0, 0), inp = {}; let t = 0, wall = 0, vmax = 0, brk = 0;
  while (c.s < tr.length && t < 400) { P.driveAI(c, p, tr, ai, inp); P.stepSprint(c, p, inp, tr, DT); t += DT; if (c.hit) wall++; if (inp.brake) brk += DT; vmax = Math.max(vmax, c.v); }
  return { t: t - (c.s - tr.length) / c.v, wall, vmax: vmax * 3.6, brk };
}
// "Dedo": quem joga no celular. Setas liga/desliga com 0,15 s de atraso, freia só quando o aviso aparece, nitro sempre que enche.
export function finger(car, map, k) {
  const tr = new Track(map), p = P.sprintSpec(car, map.id, k), c = P.newSprint(0, 0), q = []; let t = 0, n = 0, i = { gas: true, steer: 0, assist: .4 };
  while (c.s < tr.length && t < 400) {
    if (n++ % 6 === 0) { const e = -c.x - c.vx * .35 + tr.curve(c.s + c.v * .25) * c.v * c.v * P.PUSH * .27, w = P.cornerWarn(c, p, tr); q.push({ gas: !w, brake: !!w, nitro: !w && (c.burning || c.nitro > .6), steer: Math.abs(e) < .9 ? 0 : Math.sign(e), assist: .4 }); if (q.length > 3) i = q.shift(); }
    P.stepSprint(c, p, i, tr, DT); t += DT;
  }
  return { t: t - (c.s - tr.length) / c.v };
}
export function drag(car, dist, k, shiftAt = .93) {
  const p = P.dragSpec(car, dist, k), c = P.newDrag(), inp = { gas: true, nitro: false }; let t = 0, sh = [];
  c.rpm = .62;
  while (c.s < dist && t < 60) { if (c.go && c.rpm >= shiftAt && c.gear < 6) { P.shiftDrag(c); sh.push(+t.toFixed(2)); } inp.nitro = c.burning || (c.gear >= 3 && c.nitro > .6); P.stepDrag(c, p, inp, true, DT); t += DT; }
  return { t: t - (c.s - dist) / c.v, v: c.v * 3.6, sh };
}
const solve = (f, target) => { let lo = .75, hi = 1.3; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; f(m) > target ? lo = m : hi = m; } return +((lo + hi) / 2).toFixed(5); };

if (!process.argv.includes('--check')) {
  const S = {}, D = {};
  for (const m of MAPS) { const f = (c, k) => (sprint(c, m, k).t + finger(c, m, k).t) / 2, mean = CARS.reduce((a, c) => a + f(c, 1), 0) / 6; S[m.id] = Object.fromEntries(CARS.map(c => [c.id, solve(k => f(c, k), mean)])); }
  for (const d of DRAG_DIST) { const f = (c, k) => (drag(c, d, k).t + drag(c, d, k, .85).t) / 2, mean = CARS.reduce((a, c) => a + f(c, 1), 0) / 6; D[d] = Object.fromEntries(CARS.map(c => [c.id, solve(k => f(c, k), mean)])); }
  writeFileSync(new URL('balance.js', J), `// Gerado por tools/balance.mjs\nexport const SPRINT_K = ${JSON.stringify(S)};\nexport const DRAG_K = ${JSON.stringify(D)};\n`);
  console.log('balance.js gravado; rode com --check para conferir'); process.exit();
}
let bad = 0;
const row = (name, rs, tol = .3) => { const ts = rs.map(r => r.t), sp = (Math.max(...ts) - Math.min(...ts)) / Math.min(...ts) * 100; if (sp > tol) bad++; console.log(name.padEnd(12), ts.map(t => t.toFixed(2).padStart(8)).join(''), `  diferença ${sp.toFixed(2)}%`); };
console.log(' '.repeat(12), CARS.map(c => c.id.slice(0, 7).padStart(8)).join(''));
for (const m of MAPS) { const rs = CARS.map(c => sprint(c, m)), fg = CARS.map(c => finger(c, m)); row(m.name, rs, 1.5); row('  dedo', fg, 1.5); row('  média', rs.map((r, i) => ({ t: (r.t + fg[i].t) / 2 }))); console.log('   vmax km/h', rs.map(r => r.vmax.toFixed(0).padStart(8)).join('')); console.log('   freando s', rs.map(r => r.brk.toFixed(1).padStart(8)).join('')); if (rs.some(r => r.wall)) { bad++; console.log('   BATIDAS', rs.map(r => r.wall)); }
  const tr = new Track(m); let mh = 0; for (const h of tr.h) mh = Math.max(mh, Math.abs(h)); console.log('   compr.', tr.length, ' rumo máx °', (mh * 57.3).toFixed(0));
  let close = 1e9; for (let i = 0; i < tr.n; i += 4) for (let j = i + 60; j < tr.n; j += 4) close = Math.min(close, Math.hypot(tr.x[i] - tr.x[j], tr.z[i] - tr.z[j])); console.log('   menor distância entre trechos', close.toFixed(0)); }
for (const d of DRAG_DIST) { const rs = CARS.map(c => drag(c, d)); row(d + ' m', rs, 1); row('  troca boa', CARS.map(c => drag(c, d, undefined, .85)), 1); console.log('   vfinal', rs.map(r => r.v.toFixed(0).padStart(8)).join(''), ' trocas', rs[0].sh.join(' ')); row('  troca cedo', CARS.map(c => drag(c, d, undefined, .75)), 2.5); row('  no limite', CARS.map(c => drag(c, d, undefined, .99)), 2); }
process.exit(bad ? 1 : 0);
