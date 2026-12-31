// Som 100% sintetizado: motor, efeitos e trilha original (nu metal e hip hop).
let ac, master, sfx, mus, noise, eng;
export const vol = { sfx: .8, music: .7 };
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC({ latencyHint: 'interactive' }); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
  sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(master); mus.connect(master); setVol();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVol() { if (!ac) return; sfx.gain.value = vol.sfx; mus.gain.value = vol.music * .55; }
export const suspend = () => ac?.suspend(), resume = () => ac?.resume();
const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
const shaper = k => { const w = ac.createWaveShaper(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k); } w.curve = c; w.oversample = '2x'; return w; };
const loopNoise = () => { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; return n; };

export function startEngine(car) {
  stopEngine(); if (!ac) return; const out = G(0, sfx), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; const sh = shaper(2.4); sh.connect(lp); lp.connect(out);
  const osc = [['sawtooth', 1, .34], ['square', .5, .26], ['sawtooth', 1.506, .12], ['triangle', .25, .3]].map(([t, m, g]) => { const o = ac.createOscillator(); o.type = t; o.connect(G(g, sh)); o.start(); return [o, m]; });
  const chan = (type, f, q) => { const n = loopNoise(), b = ac.createBiquadFilter(), g = G(0, sfx); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); b.connect(g); n.start(); return { n, b, g }; };
  eng = { out, lp, osc, wind: chan('lowpass', 700, .3), nit: chan('bandpass', 1500, .8), skid: chan('bandpass', 1150, 7), base: (car.cyl === 12 ? 92 : car.cyl === 8 ? 56 : 74) * car.note };
}
export function engine(rpm, gas, speed, nitro, skid) {
  if (!eng) return; const t = ac.currentTime, f = eng.base * (.55 + rpm * 2.7); for (const [o, m] of eng.osc) o.frequency.setTargetAtTime(f * m, t, .03);
  eng.lp.frequency.setTargetAtTime(320 + rpm * 1900 + (gas ? 900 : 0), t, .05); eng.out.gain.setTargetAtTime(gas ? .30 : .17, t, .06);
  eng.wind.g.gain.setTargetAtTime(speed * speed * .16, t, .1); eng.nit.g.gain.setTargetAtTime(nitro ? .34 : 0, t, .06); eng.nit.b.frequency.setTargetAtTime(nitro ? 2400 : 900, t, .25); eng.skid.g.gain.setTargetAtTime(skid * .3, t, .05);
}
export function stopEngine() { if (!eng) return; const e = eng; eng = null; e.osc.forEach(o => o[0].stop()); for (const k of ['wind', 'nit', 'skid']) e[k].n.stop(); e.out.disconnect(); }
const tone = (f, d, type = 'square', g = .2, f2 = f, at = 0, to = sfx) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); o.start(t); o.stop(t + d + .02); };
const burst = (d, g, f, type = 'lowpass', to = sfx, at = 0) => { if (!ac) return; const t = (at || ac.currentTime), n = ac.createBufferSource(), b = ac.createBiquadFilter(), a = G(0, to); n.buffer = noise; b.type = type; b.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(b); b.connect(a); n.start(t, Math.random()); n.stop(t + d + .02); };
export const fx = {
  click: () => tone(620, .06, 'square', .08, 900), beep: () => tone(440, .22, 'square', .2), go: () => tone(880, .6, 'square', .22), crash: () => { burst(.35, .8, 700); tone(110, .25, 'triangle', .5, 40); },
  shift: q => { burst(.09, .4, 1800, 'highpass'); if (q === 'perfeita') { tone(880, .12, 'triangle', .25); tone(1320, .2, 'triangle', .25, 1320, .08); } else if (q === 'cedo' || q === 'tarde') tone(170, .2, 'sawtooth', .18, 110); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'square', .16, f, i * .13)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, .32, 'triangle', .24, f, i * .18)),
};

// ---------- Trilha original: sequenciador de 16 passos ----------
// riff: semitons a partir da fundamental, '.' = pausa; bateria: x = toque
const TR = [
  { name: 'Asfalto Partido', style: 'Nu metal', bpm: 104, root: 36.71, kind: 'metal', secs: [
    { r: '0 . 0 0 . 0 . 3 0 . 0 0 . 6 5 3', k: 'x..x..x.x..x....', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' }, { r: '0 . 0 0 . 0 . 3 1 . 1 1 . 1 -2 -2', k: 'x..x..x.x.xx....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    { r: '. . . . . . . . . . . . . . . .', k: 'x.......x.x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', l: '12 . . 15 . . 13 . 12 . . 10 . . 7 .' }, { r: '0 - - - - - 3 - 5 - - - 6 - 5 -', k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'x...x...x...x...', c: 1 }], form: [2, 2, 0, 1, 0, 1, 3, 3, 0, 1, 3, 3] },
  { name: 'Marginal 2h', style: 'Hip hop', bpm: 90, root: 43.65, kind: 'hop', secs: [
    { b: '0 . . . . . 0 . . . 3 . . . . .', k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.xxx.x.x.x.', p: '0 3 7|0 3 7 10|-4 0 3|-2 2 5' }, { b: '-4 . . . . . -4 . . . -2 . . . . .', k: 'x..x..x...x..x..', s: '....x.......x..x', h: 'xxx.x.xxx.xxx.x.', p: '-4 0 3 7|-4 0 3|-2 2 5|-2 2 5 8' }], form: [0, 1, 0, 1], l: '. . 12 . . 10 . 7 . . 3 . . 5 . .' },
  { name: 'Pista Vermelha', style: 'Nu metal', bpm: 116, root: 32.7, kind: 'metal', secs: [
    { r: '0 0 . 0 . 0 0 . 8 . 7 . 0 0 . 1', k: 'xx.x.xx.x...xx.x', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, { r: '0 0 . 0 . 0 0 . 3 . 5 . 6 . 5 .', k: 'xx.x.xx.x...x...', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.' },
    { r: '8 - - - 7 - - - 3 - - - 5 - - -', k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x...x...x...x...', c: 1, l: '20 . 19 . 15 . 12 . 15 . 12 . 17 . 14 .' }, { r: '. . . . . . . . . . . . . . . .', k: 'x...x...x...x...', s: '............x.xx', h: '..x...x...x...x.', l: '12 . 13 . 12 . 8 . 12 . 13 . 15 . 8 .' }], form: [0, 1, 0, 1, 2, 2, 3, 0, 1, 2, 2] },
  { name: 'Neon em Shibuya', style: 'Hip hop', bpm: 142, root: 41.2, kind: 'hop', secs: [
    { b: '0 . . . . . . 0 . . . . 0 . . .', k: 'x......x....x...', s: '........x.......', h: 'x.x.x.xxx.x.xxxx', p: '0 3 7|0 3 7|1 5 8|1 5 8' }, { b: '-4 . . . . . . -4 . . -2 . . . . .', k: 'x......x..x.....', s: '........x.......', h: 'x.xxx.x.x.x.x.xx', p: '-4 0 3|-4 0 3|-2 1 5|-2 1 5' }], form: [0, 0, 1, 1], l: '12 . . 15 . . 13 . . 12 . . 8 . 7 .' },
];
export const tracks = TR.map(t => ({ name: t.name, style: t.style }));
let seq = null; const parse = new Map(), cells = s => { let v = parse.get(s); if (!v) parse.set(s, v = s.split(' ')); return v; };
const hz = (r, n) => r * 2 ** (n / 12);
function voice(t, f, d, type, g, to, cut) { const o = ac.createOscillator(), a = G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.setValueAtTime(g * .9, t + d * .8); a.gain.linearRampToValueAtTime(0, t + d); if (cut) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(cut * .35, t + d); o.connect(b); b.connect(a); } else o.connect(a); o.start(t); o.stop(t + d + .02); return o; }
function drum(k, t, S) {
  if (k === 'k') { const o = ac.createOscillator(), a = G(0, S.drums); o.frequency.setValueAtTime(S.T.kind === 'hop' ? 130 : 160, t); o.frequency.exponentialRampToValueAtTime(42, t + .1); a.gain.setValueAtTime(1.1, t); a.gain.exponentialRampToValueAtTime(.001, t + (S.T.kind === 'hop' ? .4 : .22)); o.connect(a); o.start(t); o.stop(t + .45); burst(.02, .4, 3000, 'highpass', S.drums, t); }
  if (k === 's') { burst(.19, .75, 1300, 'highpass', S.drums, t); voice(t, 195, .1, 'triangle', .5, S.drums); }
  if (k === 'h') burst(.04, S.T.kind === 'hop' ? .22 : .2, 8000, 'highpass', S.drums, t);
  if (k === 'c') burst(1.1, .38, 5200, 'highpass', S.drums, t);
}
function step(S, t) {
  const T = S.T, q = 60 / T.bpm / 4, i = S.i % 16, bar = S.i >> 4, sec = T.secs[T.form[bar % T.form.length]], sw = T.kind === 'hop' && T.bpm < 120 && i % 2 ? q * .22 : 0; t += sw;
  if (sec.k[i] === 'x') drum('k', t, S); if (sec.s[i] === 'x') drum('s', t, S); if (sec.h[i] === 'x') drum('h', t, S); if (sec.c && i === 0) drum('c', t, S);
  if (sec.r) { const c = cells(sec.r), n = c[i]; if (n !== '.' && n !== '-') { let L = 1; while (i + L < 16 && c[i + L] === '-') L++; const d = q * (L > 1 ? L : .82), f = hz(T.root, +n) * 2; for (const [m, dt] of [[1, -7], [1, 8], [1.498, 4], [2, -4]]) voice(t, f * m, d, 'sawtooth', .20, S.gtr).detune.value = dt; voice(t, f / 1, d, 'square', .26, S.bass, 420); } }
  if (sec.b) { const c = cells(sec.b), n = c[i]; if (n !== '.') { const d = q * 5; const o = voice(t, hz(T.root, +n), d, 'sine', .85, S.bass); o.frequency.setValueAtTime(hz(T.root, +n) * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz(T.root, +n), t + .05); } }
  if (sec.p && i % (T.bpm > 120 ? 8 : 8) === 0) { const ch = sec.p.split('|')[(bar % 2) * 2 + i / 8]; ch.split(' ').forEach((n, k) => voice(t + k * .012, hz(T.root, +n) * 8, q * 7, 'triangle', .13, S.keys, 1900)); }
  const l = sec.l || (T.kind === 'hop' && (bar >> 2) % 2 ? T.l : null); if (l) { const n = cells(l)[i]; if (n !== '.') voice(t, hz(T.root, +n) * (T.kind === 'hop' ? 8 : 4), q * 1.7, T.kind === 'hop' ? 'square' : 'sawtooth', T.kind === 'hop' ? .06 : .12, S.keys, 2600); }
}
export function playTrack(i) {
  stopTrack(); if (!ac) return; const T = TR[i % TR.length], out = G(0, mus); out.gain.linearRampToValueAtTime(1, ac.currentTime + .4);
  const cab = ac.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3300; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; const dist = shaper(16); dist.connect(hp); hp.connect(cab); cab.connect(G(.2, out));
  const keys = G(.8, out), dl = ac.createDelay(1), fb = G(.32, dl); dl.delayTime.value = 60 / T.bpm * .75; keys.connect(dl); dl.connect(fb); dl.connect(G(.3, out));
  seq = { T, i: 0, n: i % TR.length, next: ac.currentTime + .1, out, gtr: G(1, dist), bass: G(.7, out), drums: G(.75, out), keys };
  const tick = () => { if (!seq) return; const S = seq; if (ac.state === 'running') { if (S.next < ac.currentTime - .3) S.next = ac.currentTime + .05; while (S.next < ac.currentTime + .22) { step(S, S.next); S.next += 60 / S.T.bpm / 4; S.i++; } if (S.i >= 16 * 40) { playTrack(S.n + 1); onTrack?.(S.n + 1); return; } } };
  seq.timer = setInterval(tick, 60);
}
export function stopTrack() { if (!seq) return; clearInterval(seq.timer); const o = seq.out; o.gain.cancelScheduledValues(0); o.gain.setTargetAtTime(0, ac.currentTime, .08); setTimeout(() => o.disconnect(), 600); seq = null; }
export let onTrack = null; export const setOnTrack = f => { onTrack = f; };
export const current = () => seq ? seq.n : -1;
