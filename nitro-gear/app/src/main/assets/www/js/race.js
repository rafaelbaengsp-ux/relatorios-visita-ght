// Os dois modos de jogo: Sprint (6 carros, trânsito e curvas) e Arrancada (1 x 1, marchas).
import * as THREE from '../lib/three.module.min.js';
import { CARS, DIFFS, carById, mapById } from './data.js';
import { Track } from './track.js';
import * as P from './physics.js';
import { buildWorld } from './world.js';
import { buildCar, buildTraffic, TRAFFIC, animateCar, glow } from './cars3d.js';
import * as A from './audio.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const o = {}, o2 = {}, V = new THREE.Vector3();

class Particles {
  constructor(scene) {
    this.n = 90; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(this.n * 3).fill(-999); this.c = new Float32Array(this.n * 4); this.v = Array.from({ length: this.n }, () => [0, 0, 0, 0, 1, 0]);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4));
    this.m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, vertexColors: true, transparent: true, depthWrite: false, map: glow() })); this.m.frustumCulled = false; scene.add(this.m); this.scene = scene;
  }
  emit(x, y, z, col, life, vx, vy, vz, grav = 0) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.c.set([...col, 1], i * 4); this.v[i] = [vx, vy, vz, life, life, grav]; }
  update(dt) { for (let i = 0; i < this.n; i++) { const v = this.v[i]; if (v[3] <= 0) { this.c[i * 4 + 3] = 0; continue; } v[3] -= dt; v[1] -= v[5] * dt; for (let k = 0; k < 3; k++) this.p[i * 3 + k] += v[k] * dt; this.c[i * 4 + 3] = Math.max(0, v[3] / v[4]) * .7; } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

class Base {
  constructor(G, opt) {
    this.G = G; this.opt = opt; this.map = mapById(opt.map); this.tr = new Track(this.map, opt.mode === 'drag' ? opt.dist : 0);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(56, 2, .3, 1600); this.scene.add(this.cam);
    this.world = buildWorld(this.scene, this.map, this.tr); this.fx = new Particles(this.scene); this.t = 0; this.time = 0; this.shake = 0; this.camX = 0; this.dead = false; this.result = null;
    const g = new THREE.BufferGeometry(), n = 44; this.lp = new Float32Array(n * 6); this.ls = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), r: rnd(1.6, 4.2), z: rnd(-30, 0) })); g.setAttribute('position', new THREE.BufferAttribute(this.lp, 3));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0, fog: false, depthWrite: false })); this.lines.frustumCulled = false; this.cam.add(this.lines);
  }
  addCar(spec, color, num, mine) { const m = buildCar(spec.id, color, num); this.scene.add(m.root); m.root.rotation.order = 'YXZ'; if (this.world.night && mine) { const h = new THREE.Mesh(new THREE.PlaneGeometry(8, 17).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), color: '#ffe9c0', transparent: true, opacity: .33, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); h.position.set(0, .07, -10.5); h.renderOrder = 3; m.root.add(h); } return m; }
  place(m, s, x, yaw = 0) { this.tr.at(s, x, 0, o); m.root.position.set(o.x, o.y + .02, o.z); m.root.rotation.set(Math.atan(this.tr.slope(s)), -o.h - yaw, 0); }
  camera(s, x, v, nitro, dt, back = 7.4, up = 2.75, ahead = 16) {
    this.camX += (x * .88 - this.camX) * Math.min(1, 7 * dt); this.shake = Math.max(0, this.shake - dt * 1.6);
    const sk = this.shake * .35 + (nitro ? .035 : 0) + v * .00016, bk = back + v * .012 - (nitro ? .0 : 0);
    this.tr.at(s - bk, this.camX, up, o); this.tr.at(s + ahead, this.camX * .92 + x * .04, 1.0, o2); const gy = this.tr.lerp(this.tr.y, s) + up;
    this.cam.position.set(o.x + rnd(-sk, sk), Math.max(o.y, gy - .6) + rnd(-sk, sk), o.z); this.cam.lookAt(o2.x, o2.y, o2.z); this.cam.rotateZ(-this.tr.curve(s) * v * .10);
    const f = 50 + clamp(v / 95, 0, 1.1) * 17 + (nitro ? 9 : 0); this.cam.fov += (f - this.cam.fov) * Math.min(1, 4 * dt); this.cam.updateProjectionMatrix();
    const op = nitro ? .55 : clamp((v - 66) / 40, 0, .25), lm = this.lines.material; lm.opacity += (op - lm.opacity) * Math.min(1, 6 * dt); this.lines.visible = lm.opacity > .02;
    if (this.lines.visible) { this.ls.forEach((l, i) => { l.z += v * dt * 1.1; if (l.z > -2) { l.z = rnd(-34, -24); l.a = rnd(0, 6.28); } const c = Math.cos(l.a) * l.r * 1.7, q = Math.sin(l.a) * l.r; this.lp.set([c, q, l.z, c, q, l.z - 1.2 - v * .02], i * 6); }); this.lines.geometry.attributes.position.needsUpdate = true; }
    this.world.update(s, this.cam.position);
  }
  resize(w, h) { this.cam.aspect = w / h; this.cam.setViewOffset(w, h, 0, h * (this.opt.mode === 'drag' ? .15 : .055), w, h); }
  dispose() { this.dead = true; A.stopEngine(); this.fx.dispose(); this.world.dispose(); this.scene.traverse(m => { m.geometry?.dispose(); if (m.material && !Array.isArray(m.material)) m.material.dispose(); }); }
}

export class Sprint extends Base {
  constructor(G, opt) {
    super(G, opt); const D = DIFFS[opt.diff], others = CARS.filter(c => c.id !== opt.car).sort(() => Math.random() - .5);
    this.cars = [...others.map((spec, i) => ({ spec, ai: { corner: D.corner * rnd(.98, 1.02), vmax: D.vmax * rnd(.985, 1.015), nitro: D.nitro, tx: 0 }, color: spec.colors[0] })), { spec: carById(opt.car), me: true, color: opt.color }];
    this.cars.forEach((c, i) => { c.p = P.sprintSpec(c.spec, this.map.id); c.st = P.newSprint(52 - (i >> 1) * 11 - (i % 2) * 5, i % 2 ? 3.4 : -3.4); c.m = this.addCar(c.spec, c.color, String(10 + CARS.indexOf(c.spec) * 11), c.me); c.w = 1.0; c.lane = c.st.x; c.inp = {}; });
    this.me = this.cars.find(c => c.me); this.camX = this.me.st.x * .88; this.D = D;
    this.traffic = []; const T = TRAFFIC[this.map.id]; for (let i = 0; i < 13; i++) { const m = buildTraffic(T[i % T.length]); this.scene.add(m.root); m.root.rotation.order = 'YXZ'; this.traffic.push({ s: 430 + i * 390 + rnd(0, 120), x: [-5.3, 0, 5.3][Math.random() * 3 | 0], v: rnd(20, 30), m }); }
    this.phase = 'count'; this.cd = 3.7; this.lastBeep = 4; A.startEngine(this.me.spec);
  }
  get pos() { const s = this.me; return 1 + this.cars.filter(c => c !== s && (c.end && s.end ? c.end < s.end : c.end ? true : s.end ? false : c.st.s > s.st.s)).length; }
  aiLane(c) {
    let tx = c.lane; const a = c.st; for (const q of [...this.traffic, ...this.cars.map(k => k !== c ? { s: k.st.s, x: k.st.x, v: k.st.v } : null)]) { if (!q) continue; const d = q.s - a.s; if (d > -3 && d < 24 + (a.v - q.v) * 1.7 && a.v > q.v - 1 && Math.abs(q.x - tx) < 2.7) { const l = q.x - 3.3, r = q.x + 3.3; tx = l < -7 ? r : r > 7 ? l : Math.abs(l - a.x) < Math.abs(r - a.x) ? l : r; } }
    c.ai.tx = tx; if (Math.random() < .004) c.lane = rnd(-5.5, 5.5);
  }
  update(dt, inp) {
    this.t += dt; const ev = this.G.event;
    if (this.phase === 'count') { this.cd -= dt; const n = Math.ceil(this.cd - .0); if (n < this.lastBeep && n >= 0) { this.lastBeep = n; if (n > 0) { A.fx.beep(); ev('count', n); } } if (this.cd <= 0) { this.phase = 'run'; A.fx.go(); ev('count', 0); } }
    const run = this.phase !== 'count', n = Math.max(1, Math.ceil(dt * 90)), h = dt / n, me = this.me;
    if (run) { if (this.phase === 'run') this.time += dt; for (const c of this.cars) if (!c.me || this.phase === 'done') { c.ai ||= { corner: .85, vmax: .7, nitro: 0, tx: 0, }; this.aiLane(c); } }
    if (run) for (let k = 0; k < n; k++) {
      for (const c of this.cars) {
        const i = c.me && this.phase === 'run' ? inp : P.driveAI(c.st, c.p, this.tr, c.ai, c.inp); if (c.st.s > this.tr.length + 170) { i.brake = true; i.gas = i.nitro = false; if (c.st.v < 1) continue; }
        c.brake = i.brake; const s0 = c.st.s; P.stepSprint(c.st, c.p, i, this.tr, h);
        if (!c.end && c.st.s >= this.tr.length) c.end = this.time - (n - k - 1) * h - (c.st.s - this.tr.length) / Math.max(1, c.st.v);
        if (c.me && c.st.hit > 1.2) { this.shake = Math.min(1, this.shake + .3); this.hitFx(c.st, Math.sign(c.st.x)); }
      }
      for (const t of this.traffic) t.s += t.v * h; this.collide();
    }
    const S = me.st; if (this.phase === 'run' && me.end) { this.phase = 'done'; this.doneT = 0; this.finish(); }
    if (this.phase === 'done') { this.doneT += dt; if (this.doneT > 1.9 && !this.sent) { this.sent = true; ev('result', this.result); } }
    for (const c of this.cars) { const s = c.st; this.place(c.m, s.s, s.x, Math.atan2(s.vx, Math.max(s.v, 14)) * .9 + s.steer * .05); animateCar(c.m, dt, s.v, s.steer, s.burning, c.brake && s.v > 2, clamp(-s.vx * .006 + this.tr.curve(s.s) * s.v * .10, -.06, .06), c.brake ? -.018 : s.burning ? .02 : 0); }
    for (const t of this.traffic) { t.m.root.visible = Math.abs(t.s - S.s - 280) < 420 && t.s < this.tr.length + 150; if (t.m.root.visible) this.place(t.m, t.s, t.x); }
    if (S.off && S.v > 15) { this.tr.at(S.s - 1.5, S.x + rnd(-1, 1), .3, o); this.fx.emit(o.x, o.y, o.z, [.62, .54, .42], .7, rnd(-2, 2), rnd(1, 3), rnd(-2, 2)); this.shake = Math.max(this.shake, .18); }
    this.fx.update(dt); this.camera(S.s, S.x, S.v, S.burning, dt);
    A.engine(run ? S.rpm : inp.gas ? .55 + Math.sin(this.t * 9) * .05 : .2, inp.gas || !run, S.v / 90, S.burning, clamp((S.slip - .8) * 3, 0, 1) * (S.v > 25 ? 1 : 0) + (me.brake && S.v > 30 ? .5 : 0));
  }
  hitFx(s, side) { if (this.t - (this.lh || 0) < .25) return; this.lh = this.t; A.fx.crash(); navigator.vibrate?.(60); this.tr.at(s.s, s.x + side, .6, o); for (let i = 0; i < 12; i++) this.fx.emit(o.x, o.y, o.z, [1, .75, .3], rnd(.2, .6), rnd(-6, 6), rnd(1, 7), rnd(-6, 6), 14); }
  collide() {
    const L = this.cars, bump = (a, b, la, lb, traffic) => { // a, b: {s,x,v}
      const ds = b.s - a.s, dx = b.x - a.x, ls = (la + lb) / 2 * .94, lx = 1.95; if (Math.abs(ds) > ls || Math.abs(dx) > lx) return false;
      const px = lx - Math.abs(dx), ps = ls - Math.abs(ds), sx = Math.sign(dx) || 1, ss = Math.sign(ds) || 1;
      if (px / lx < ps / ls * .9 || px < .5) { if (traffic) { a.x -= sx * px; a.vx = -sx * 3; a.v *= .985; } else { a.x -= sx * px / 2; b.x += sx * px / 2; const v = a.vx; a.vx = Math.min(sx * a.vx, 0) * sx - sx * 1.5; b.vx = v * .4 + sx * 1.5; } return .6; }
      const [r, f] = ss > 0 ? [a, b] : [b, a], dv = r.v - f.v; if (dv > 0) { if (traffic) { if (r === a) { a.v = Math.max(8, f.v * .75); a.s -= ps * ss; } } else { const m = (r.v + f.v) / 2; r.v = m - dv * .12; f.v = m + dv * .12; } } if (!traffic) { r.s -= ps * .5; f.s += ps * .5; } return dv > 4 ? 1 : .3; };
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const q = bump(L[i].st, L[j].st, L[i].m.len, L[j].m.len, false); if (q > .5 && (L[i].me || L[j].me)) { this.shake = Math.min(.6, this.shake + .15); this.hitFx(this.me.st, 0); } }
    for (const t of this.traffic) for (const c of L) if (Math.abs(t.s - c.st.s) < 12) { const q = bump(c.st, t, c.m.len, t.m.len, true); if (q && c.me) { this.shake = Math.min(1, this.shake + q * .4); this.hitFx(c.st, 0); } }
  }
  finish() {
    const L = this.tr.length, rows = this.cars.map(c => ({ id: c.spec.id, name: `${c.spec.brand} ${c.spec.name}`, me: !!c.me, t: c.end ?? this.time + (L - c.st.s) / (c.p.vmax * .82) })).sort((a, b) => a.t - b.t);
    const pos = rows.findIndex(r => r.me) + 1; this.result = { mode: 'sprint', win: pos === 1, pos, time: this.me.end, rows }; (pos <= 3 ? A.fx.win : A.fx.lose)();
  }
  hud() { const s = this.me.st; return { mode: 'sprint', pos: this.pos, n: this.cars.length, time: this.time, kmh: s.v * 3.6, rpm: s.rpm, gear: s.gear, nitro: s.nitro, burning: s.burning, left: Math.max(0, this.tr.length - s.s), dots: this.cars.map(c => [c.st.s, c.me, c.color]), warn: this.warn() }; }
  warn() { return P.cornerWarn(this.me.st, this.me.p, this.tr); }
}

export class Drag extends Base {
  constructor(G, opt) {
    super(G, opt); const D = this.D = DIFFS[opt.diff], foe = carById(opt.foe && opt.foe !== opt.car ? opt.foe : CARS.filter(c => c.id !== opt.car)[Math.random() * 5 | 0].id);
    const mk = (spec, color, x, me) => ({ spec, me, x, color, p: P.dragSpec(spec, opt.dist), st: P.newDrag(), m: this.addCar(spec, color, String(10 + CARS.indexOf(spec) * 11), me) });
    this.me = mk(carById(opt.car), opt.color, -3.7, true); this.foe = mk(foe, foe.colors[0] === opt.color ? foe.colors[1] : foe.colors[0], 3.7, false); this.cars = [this.me, this.foe]; this.S0 = this.tr.s0;
    this.phase = 'stage'; this.cd = 3.6 + rnd(0, .7); this.lights = 0; this.camX = -3.2; this.react = D.react * rnd(.8, 1.25); this.plan = Array.from({ length: 6 }, () => { const r = Math.random(); return r < D.perfect ? rnd(.91, .965) : r > 1 - D.miss ? (Math.random() < .5 ? rnd(.7, .78) : 1) : rnd(.83, .89); }); this.foeLaunch = Math.random() < D.perfect ? .65 : Math.random() < .5 ? .5 : .85; this.foeNos = Math.random() < D.nitro ? 3 : 5;
    A.startEngine(this.me.spec); this.after = false;
    // árvore de largada
    const g = this.tree = new THREE.Group(), pole = new THREE.Mesh(new THREE.BoxGeometry(.5, 3.4, .3), new THREE.MeshLambertMaterial({ color: '#1a1b1f' })); pole.position.y = 1.7; g.add(pole);
    this.bulbs = [0, 1, 2, 3].map(i => [-.42, .42].map(x => { const m = new THREE.Mesh(new THREE.SphereGeometry(.19, 12, 8), new THREE.MeshBasicMaterial({ color: '#333' })); m.position.set(x, 3.1 - i * .52, .1); g.add(m); return m; })); this.tr.at(this.S0 + 8, 0, 0, o); g.position.set(o.x, o.y, o.z); this.scene.add(g);
  }
  bulb(i, c) { this.bulbs[i].forEach(b => b.material.color.set(c)); }
  shift() { if (this.phase !== 'run') return; const q = P.shiftDrag(this.me.st); if (q) { A.fx.shift(q); navigator.vibrate?.(q === 'perfeita' ? 25 : 12); this.G.event('shift', q); } }
  update(dt, inp) {
    this.t += dt; const ev = this.G.event;
    if (this.phase === 'stage') { this.cd -= dt; const l = this.cd < .5 ? 3 : this.cd < 1 ? 2 : this.cd < 1.5 ? 1 : 0; if (l > this.lights) { this.lights = l; this.bulb(l - 1, '#ffb400'); A.fx.beep(); ev('light', l); } if (this.cd <= 0) { this.phase = 'run'; this.bulb(3, '#22e04a'); [0, 1, 2].forEach(i => this.bulb(i, '#333')); A.fx.go(); ev('light', 4); } }
    const green = this.phase !== 'stage', n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, D = this.opt.dist;
    for (let k = 0; k < n; k++) {
      if (green) this.time += h;
      for (const c of this.cars) {
        let i = inp; if (!c.me) { const s = c.st; if (!s.go) { if (green && this.time >= this.react) { s.rpm = this.foeLaunch; s.react = this.react; } else { s.rpm = .62 + Math.sin(this.t * 7) * .06; continue; } } if (s.go && s.gear < 6 && s.rpm >= this.plan[s.gear - 1]) P.shiftDrag(s); i = { gas: true, nitro: s.burning || s.gear >= this.foeNos && s.nitro > .5 }; }
        if (c.end) { c.st.v = Math.max(0, c.st.v - 17 * h); c.st.s += c.st.v * h; c.st.burning = false; continue; }
        P.stepDrag(c.st, c.p, i, green, h); if (c.st.s >= D) { c.end = this.time - (c.st.s - D) / c.st.v; c.top = c.st.v * 3.6; if (c.me) this.finish(); }
      }
    }
    if (this.result) { this.doneT = (this.doneT || 0) + dt; if (this.doneT > 1.7 && !this.sent) { this.sent = true; if (this.foe.end) this.result.foe.t = this.foe.end; ev('result', this.result); } }
    for (const c of this.cars) { const s = c.st; this.place(c.m, this.S0 + s.s, c.x + (s.go ? Math.sin(this.t * 3 + c.x) * .05 : 0)); const spin = s.go && s.gripT > 0 && s.launch === 'patinou'; animateCar(c.m, dt, spin ? 60 : s.v, 0, s.burning, !!c.end && s.v > 1, 0, s.cut > 0 ? -.012 : s.go && !c.end ? .012 + Math.max(0, s.gripT) * .02 : 0);
      if (s.go && s.gripT > 0 && s.v < 30) for (const x of [-.8, .8]) { this.tr.at(this.S0 + s.s - 1.4, c.x + x, .3, o); this.fx.emit(o.x, o.y, o.z, [.8, .8, .82], spin ? 1.1 : .6, rnd(-1.5, 1.5), rnd(.5, 2), rnd(-1, 3)); } }
    const M = this.me.st; this.fx.update(dt); this.camera(this.S0 + M.s, -1.6, M.v, M.burning, dt, 9.4, 3.1, 18); if (M.go && M.gripT > .6) this.shake = Math.max(this.shake, .12);
    A.engine(M.rpm, inp.gas && M.cut <= 0, M.v / 95, M.burning, M.go && M.gripT > 0 ? (M.launch === 'patinou' ? 1 : .45) : 0);
  }
  finish() { const m = this.me, f = this.foe, ft = f.end ?? this.time + (this.opt.dist - f.st.s) / Math.max(20, f.st.v), win = m.end <= ft; this.result = { mode: 'drag', win, pos: win ? 1 : 2, time: m.end, react: m.st.react, launch: m.st.launch, shifts: m.st.shifts, top: m.top, foe: { name: `${f.spec.brand} ${f.spec.name}`, t: ft } }; (win ? A.fx.win : A.fx.lose)(); }
  hud() { const s = this.me.st, d = this.foe.st.s - s.s; return { mode: 'drag', time: this.time, kmh: s.v * 3.6, rpm: s.rpm, gear: s.gear, nitro: s.nitro, burning: s.burning, left: Math.max(0, this.opt.dist - s.s), go: s.go, me: s.s / this.opt.dist, foe: this.foe.st.s / this.opt.dist, gap: d }; }
}
