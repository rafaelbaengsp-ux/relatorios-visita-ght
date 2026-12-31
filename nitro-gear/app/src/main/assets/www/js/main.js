import * as THREE from '../lib/three.module.min.js';
import { CARS, MAPS, DIFFS, DRAG_DIST, carById, mapById } from './data.js';
import { SHIFT, LAUNCH } from './physics.js';
import { Sprint, Drag } from './race.js';
import { buildCar, setEnv } from './cars3d.js';
import { canvasTex } from './geo.js';
import * as A from './audio.js';
import * as Mu from './music.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], N = window.NitroAndroid;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ng.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ng.' + k, JSON.stringify(v)); } catch {} } };
const cfg = Object.assign({ mode: 'sprint', map: 'sp', car: 'porsche', dist: 402, diff: 'normal', colors: {}, autoGas: false, assist: true, tilt: false, sfx: .8, music: .7 }, store.get('cfg', {}));
const save = () => store.set('cfg', cfg); A.vol.sfx = cfg.sfx; A.vol.music = cfg.music;
const colorOf = id => cfg.colors[id] || carById(id).colors[0];
const fmt = t => { const m = t / 60 | 0, s = t - m * 60; return (m ? `${m}:${s.toFixed(2).padStart(5, '0')}` : s.toFixed(3)).replace('.', ','); };
const sec = t => t.toFixed(2).replace('.', ',');

// ---------- renderizador ----------
const canvas = $('#c'), R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.outputColorSpace = THREE.SRGBColorSpace; let pr = Math.min(devicePixelRatio || 1, 2), W = 1, H = 1, race = null, paused = false, screen = 'home';
function resize() { W = innerWidth; H = innerHeight; R.setPixelRatio(pr); R.setSize(W, H, false); race?.resize(W, H); show.cam.aspect = W / H; frameShow(); }

// ---------- vitrine ----------
const show = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 2, .1, 100), car: null, id: '', a: 0, vx: .35 };
const studio = canvasTex(512, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(.42, '#f3d9d4'); g.addColorStop(.5, '#6a2a2c'); g.addColorStop(1, '#16161a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (const x of [40, 210, 380]) c.fillRect(x, 18, 90, 60); }); studio.mapping = THREE.EquirectangularReflectionMapping;
{ const s = show.scene; s.add(new THREE.HemisphereLight('#fff', '#8a4a46', 1.6)); const d = new THREE.DirectionalLight('#fff', 2.4); d.position.set(4, 7, 5); s.add(d); const e = new THREE.DirectionalLight('#ffd9b0', 1.0); e.position.set(-6, 3, -4); s.add(e);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, .12, 64), new THREE.MeshLambertMaterial({ color: '#1d1e23' })); disc.position.y = -.07; s.add(disc);
  const n = 48; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(3.7, 4.05, 2, 1, i / n * 6.2832, 6.2832 / n).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: i % 2 ? '#fff' : '#17181c' })); m.position.y = -.01; s.add(m); } }
function frameShow() { const c = show.cam, port = W / H < 1.1; c.position.set(0, 2.4, port ? 21 : 11.2); c.lookAt(0, .55, 0); c.setViewOffset(W, H, port ? 0 : -W * (screen === 'garage' ? .19 : .17), port ? H * .18 : screen === 'garage' ? -H * .10 : 0, W, H); c.updateProjectionMatrix(); }
function showCar(id) { const key = id + colorOf(id); if (show.id === key) return; show.id = key; if (show.car) { show.scene.remove(show.car.root); show.car.root.traverse(m => m.geometry?.dispose()); } setEnv(studio); show.car = buildCar(id, colorOf(id), String(10 + CARS.findIndex(c => c.id === id) * 11)); show.car.wheels.forEach(w => { if (w.f) w.p.rotation.y = -.35; }); show.scene.add(show.car.root); }
canvas.addEventListener('pointermove', e => { if (!race && e.buttons) { show.a += e.movementX * .01; show.hold = 1.5; } });

// ---------- telas ----------
function go(s) {
  screen = s; $$('.scr').forEach(e => e.classList.toggle('on', e.id === 's-' + s)); document.body.dataset.s = s; $('#hud').hidden = s !== 'race'; $('#pad').hidden = s !== 'race';
  if (s === 'home') { showCar(cfg.car); renderHome(); } if (s === 'maps') renderMaps(); if (s === 'garage') { showCar(cfg.car); renderGarage(); } if (s === 'music') renderMusic(); if (s === 'config') renderCfg(); frameShow();
}
let back = 'home'; const openSub = s => { back = screen; go(s); };
const rec = () => store.get('rec', {}), recKey = m => cfg.mode === 'drag' ? `drag${cfg.dist}-${m}` : `sprint-${m}`;
function renderHome() { $('#homecar').textContent = `${carById(cfg.car).brand} ${carById(cfg.car).name}`; $('#np').textContent = Mu.label(); }
const seg = (el, items, val, set) => { el.innerHTML = ''; for (const [v, t] of items) { const b = document.createElement('button'); b.textContent = t; b.className = v === val ? 'sel' : ''; b.setAttribute('aria-pressed', v === val); b.onclick = () => { A.fx.click(); set(v); }; el.append(b); } };
function renderMaps() {
  $('#maptitle').textContent = cfg.mode === 'drag' ? 'Arrancada' : 'Sprint'; const r = rec();
  $('#maplist').innerHTML = MAPS.map(m => `<button class="map${m.id === cfg.map ? ' sel' : ''}" data-m="${m.id}" aria-pressed="${m.id === cfg.map}"><img src="img/${m.id}.jpg" alt=""><span><b>${m.name}</b><i>${cfg.mode === 'drag' ? 'Reta com vista para os pontos turísticos' : m.sub}</i><em>${r[recKey(m.id)] ? 'Recorde ' + fmt(r[recKey(m.id)]) : 'Sem recorde'}</em></span></button>`).join('');
  $$('.map').forEach(b => b.onclick = () => { A.fx.click(); cfg.map = b.dataset.m; save(); renderMaps(); });
  seg($('#diff'), Object.entries(DIFFS).map(([k, d]) => [k, d.name]), cfg.diff, v => { cfg.diff = v; save(); renderMaps(); });
  $('#distbox').hidden = cfg.mode !== 'drag'; seg($('#dist'), DRAG_DIST.map(d => [d, d + ' m']), cfg.dist, v => { cfg.dist = v; save(); renderMaps(); });
}
function renderGarage() {
  const c = carById(cfg.car); $('#carlist').innerHTML = CARS.map(k => `<button data-c="${k.id}" class="${k.id === c.id ? 'sel' : ''}" aria-pressed="${k.id === c.id}"><i>${k.brand}</i>${k.name}</button>`).join('');
  $$('#carlist button').forEach(b => b.onclick = () => { A.fx.click(); cfg.car = b.dataset.c; save(); showCar(cfg.car); renderGarage(); });
  $('#caryear').textContent = c.year; $('#cartip').textContent = c.tip;
  $('#bars').innerHTML = [['Velocidade', c.vel], ['Aceleração', c.ace], ['Curva', c.cur], ['Nitro', c.nit]].map(([t, v]) => `<div><span>${t}</span><u><s style="width:${v * 10}%"></s></u><b>${v}</b></div>`).join('');
  $('#cores').innerHTML = c.colors.map(k => `<button style="--k:${k}" class="${k === colorOf(c.id) ? 'sel' : ''}" aria-label="Cor ${k}"></button>`).join(''); $$('#cores button').forEach((b, i) => b.onclick = () => { A.fx.click(); cfg.colors[c.id] = c.colors[i]; save(); showCar(c.id); renderGarage(); });
}
function renderMusic() {
  const st = Mu.state; $$('#srcs button').forEach(b => { const on = b.dataset.src === st.src; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); b.disabled = !Mu.isApp && (b.dataset.src === 'ytm' || b.dataset.src === 'yt'); });
  const yt = st.src === 'yt' || st.src === 'ytm'; $('#plbox').hidden = !yt; $('#trbox').hidden = st.src !== 'orig'; $('#webnote').hidden = Mu.isApp; if (document.activeElement !== $('#pl')) $('#pl').value = st.list ? 'https://music.youtube.com/playlist?list=' + st.list : '';
  $('#munote').textContent = st.note; $('#ythelp').textContent = st.src === 'ytm' ? 'Toca no app do YouTube Music enquanto você corre, até playlist privada. Para tocar em segundo plano, o Google exige assinatura Premium.' : 'O player do YouTube fica visível no canto durante a corrida. A playlist precisa ser pública ou não listada.';
  $('#ytplay').textContent = st.src === 'ytm' ? 'Abrir playlist' : st.playing ? 'Pausar' : 'Tocar playlist';
  $('#trs').innerHTML = A.tracks.map((t, i) => `<button class="${st.track === i ? 'sel' : ''}"><i>${t.style}</i>${t.name}</button>`).join(''); $$('#trs button').forEach((b, i) => b.onclick = () => { st.track = i; Mu.play(); });
}
const refreshMusic = () => { if (screen === 'music') renderMusic(); $('#np').textContent = Mu.label(); $('#mu-t').textContent = Mu.label(); $('#mu-p').setAttribute('aria-label', Mu.state.playing ? 'Pausar música' : 'Tocar música'); $('#mu-p').dataset.p = Mu.state.playing ? 1 : 0; };
function renderCfg() { for (const k of ['autoGas', 'assist', 'tilt']) { const e = $('#o-' + k); e.setAttribute('aria-checked', cfg[k]); } $('#o-sfx').value = cfg.sfx; $('#o-music').value = cfg.music; }

// ---------- corrida ----------
const inp = { gas: false, brake: false, nitro: false, steer: 0, assist: 0 }, keys = new Set(), held = new Map(); let tiltV = 0, mini = null, msgT = 0;
function start() {
  A.initAudio(); if (race) race.dispose(); go('load');
  requestAnimationFrame(() => setTimeout(() => {
    const opt = { mode: cfg.mode, map: cfg.map, car: cfg.car, color: colorOf(cfg.car), diff: cfg.diff, dist: cfg.dist };
    race = new (cfg.mode === 'drag' ? Drag : Sprint)({ event }, opt); paused = false; held.clear(); keys.clear(); document.body.dataset.mode = cfg.mode; document.body.classList.toggle('autogas', cfg.autoGas && cfg.mode === 'sprint'); document.body.classList.toggle('tilt', cfg.tilt);
    $('#tree').hidden = cfg.mode !== 'drag'; $$('#tree i').forEach(e => e.className = ''); if (cfg.mode === 'sprint') buildMini(); race.resize(W, H); go('race'); last = performance.now(); warm = 40;
    if (cfg.mode === 'drag') say('Segure ACELERAR na faixa verde', '', 2.2);
    if (Mu.state.src === 'orig' && !Mu.state.playing) Mu.play();
  }, 30));
}
function say(t, cls = '', d = 1) { const e = $('#msg'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on ' + cls; msgT = d; }
function event(k, v) {
  if (k === 'count') say(v || 'VAI!', 'big' + (v ? '' : ' go'), v ? .9 : .8);
  if (k === 'light') { const L = $$('#tree i'); if (v < 4) L[v - 1].className = 'am'; else { L.forEach(e => e.className = ''); L[3].className = 'gr'; say('VAI!', 'big go', .7); } }
  if (k === 'shift') say({ perfeita: 'Troca perfeita', boa: 'Boa troca', cedo: 'Cedo demais', tarde: 'Tarde demais' }[v], v, .8);
  if (k === 'result') result(v);
}
function result(r) {
  const key = recKey(cfg.map), all = rec(), best = !all[key] || r.time < all[key]; if (best) { all[key] = r.time; store.set('rec', all); }
  $('#rs-t').textContent = r.mode === 'drag' ? (r.win ? 'Vitória!' : 'Derrota') : r.win ? 'Vitória!' : `${r.pos}º lugar`; $('#s-result').dataset.win = r.win ? 1 : 0;
  $('#rs-time').textContent = fmt(r.time); $('#rs-rec').textContent = best ? 'Novo recorde da pista' : 'Recorde: ' + fmt(all[key]);
  $('#rs-body').innerHTML = r.mode === 'sprint' ? r.rows.map((q, i) => `<div class="${q.me ? 'me' : ''}"><b>${i + 1}</b><span>${q.name}</span><i>${i ? '+' + sec(q.t - r.rows[0].t) + ' s' : fmt(q.t)}</i></div>`).join('')
    : `<div class="${r.win ? '' : 'me'}"><b>${r.win ? 2 : 1}</b><span>${r.foe.name}</span><i>${fmt(r.foe.t)}</i></div><div class="kv"><span>Diferença</span><i>${sec(Math.abs(r.foe.t - r.time))} s</i></div><div class="kv"><span>Largada</span><i>${r.launch}${r.react > .06 ? ', reação ' + sec(r.react) + ' s' : ''}</i></div><div class="kv"><span>Trocas perfeitas</span><i>${r.shifts.filter(s => s === 'perfeita').length} de ${r.shifts.length}</i></div><div class="kv"><span>Velocidade na chegada</span><i>${r.top.toFixed(0)} km/h</i></div>`;
  go('result');
}
function pause() { if (screen !== 'race') return; paused = true; A.engine(0, false, 0, false, 0); A.stopEngine(); go('pause'); }
function unpause() { if (!race) return; paused = false; held.clear(); keys.clear(); A.startEngine(race.me.spec); last = performance.now(); go('race'); }
function quit(s = 'home') { race?.dispose(); race = null; show.id = ''; go(s); }

function buildMini() { const t = race.tr, c = $('#mini'), k = c.width = c.height = 220, g = c.getContext('2d'); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < t.n; i++) { a = Math.min(a, t.x[i]); b = Math.max(b, t.x[i]); d = Math.min(d, t.z[i]); e = Math.max(e, t.z[i]); } const s = (k - 34) / Math.max(b - a, e - d), ox = (k - (b - a) * s) / 2 - a * s, oz = (k - (e - d) * s) / 2 - d * s; const base = document.createElement('canvas'); base.width = base.height = k; const q = base.getContext('2d'); q.lineJoin = 'round'; for (const [w, col] of [[15, 'rgba(10,10,14,.75)'], [7, '#fff']]) { q.lineWidth = w; q.strokeStyle = col; q.beginPath(); for (let i = 0; i < t.length / 4; i += 4) q.lineTo(t.x[i] * s + ox, t.z[i] * s + oz); q.stroke(); } const p = {}; mini = dots => { g.clearRect(0, 0, k, k); g.drawImage(base, 0, 0); for (const [S, me, col] of dots.slice().sort((x, y) => x[1] - y[1])) { t.at(Math.min(S, t.length), 0, 0, p); g.beginPath(); g.arc(p.x * s + ox, p.z * s + oz, me ? 12 : 8, 0, 7); g.fillStyle = me ? '#ffd21f' : col; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke(); } }; }

// ---------- painel ----------
const gc = $('#gauge'), gx = gc.getContext('2d');
function gauge(h) {
  const drag = h.mode === 'drag', S = 300, c = 150; if (gc.height !== S) gc.width = gc.height = S; gx.clearRect(0, 0, S, S); const A0 = Math.PI * .75, A1 = Math.PI * 2.25, an = r => A0 + (A1 - A0) * r, arc = (a, b, w, col, r = 124) => { gx.beginPath(); gx.arc(c, c, r, an(a), an(b)); gx.lineWidth = w; gx.strokeStyle = col; gx.stroke(); };
  gx.beginPath(); gx.arc(c, c, 146, 0, 7); gx.fillStyle = 'rgba(16,17,21,.82)'; gx.fill(); arc(0, 1, 20, '#3b3d45');
  const z = drag ? (h.go ? [SHIFT.green, SHIFT.over] : LAUNCH) : null; if (z) { if (h.go) arc(SHIFT.good, SHIFT.green, 20, '#ffd21f'); arc(z[0], z[1], 24, '#25d366'); arc(z[1], 1, 20, '#e5222e'); } else arc(.9, 1, 20, '#e5222e');
  const r = Math.min(1, h.rpm); arc(0, Math.max(.01, r), 7, '#fff', 105); for (let i = 0; i <= 8; i++) { const a = an(i / 8); gx.beginPath(); gx.moveTo(c + Math.cos(a) * 134, c + Math.sin(a) * 134); gx.lineTo(c + Math.cos(a) * 113, c + Math.sin(a) * 113); gx.lineWidth = 3; gx.strokeStyle = '#fff'; gx.stroke(); }
  const a = an(r); gx.beginPath(); gx.moveTo(c + Math.cos(a) * 62, c + Math.sin(a) * 62); gx.lineTo(c + Math.cos(a) * 138, c + Math.sin(a) * 138); gx.lineWidth = 8; gx.lineCap = 'round'; gx.strokeStyle = '#ff3b30'; gx.stroke(); gx.lineCap = 'butt';
  gx.textAlign = 'center'; gx.fillStyle = '#fff'; gx.font = '800 italic 84px "Barlow Condensed"'; gx.fillText(h.kmh.toFixed(0), c, c + 22); gx.font = '600 24px "Barlow Condensed"'; gx.fillStyle = '#c9ccd4'; gx.fillText('km/h', c, c + 48); const hot = z && h.go && r >= z[0] && h.gear < 6; gx.font = '800 italic 54px "Barlow Condensed"'; gx.fillStyle = hot ? '#25d366' : '#ffd21f'; gx.fillText(drag && !h.go ? 'N' : h.gear, c, c + 108); if (gc.dataset.hot !== String(!!hot)) { gc.dataset.hot = !!hot; $('#b-shift').classList.toggle('hot', !!hot); }
}
const txt = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function drawHud(dt) {
  const h = race.hud(); if (h.mode === 'drag') gauge(h); else { txt('#spd b', h.kmh.toFixed(0)); txt('#spd em', h.gear + 'ª'); } txt('#h-time', fmt(Math.max(0, h.time))); $('#nos s').style.transform = `scaleX(${h.nitro.toFixed(3)})`; $('#nos').classList.toggle('burn', h.burning); $('#b-nitro').classList.toggle('ready', h.nitro > .5);
  txt('#h-left', h.left > 999 ? (h.left / 1000).toFixed(1).replace('.', ',') + ' km' : h.left.toFixed(0) + ' m');
  if (h.mode === 'sprint') { txt('#h-pos', h.pos + 'º'); txt('#h-n', 'de ' + h.n); mini(h.dots); $('#warn').className = h.warn ? (h.warn > 0 ? 'on r' : 'on l') : ''; }
  else { $('#dr-me').style.left = Math.min(1, h.me) * 100 + '%'; $('#dr-foe').style.left = Math.min(1, h.foe) * 100 + '%'; $('#warn').className = ''; }
  if (msgT > 0 && (msgT -= dt) <= 0) $('#msg').className = '';
}

// ---------- entradas ----------
const has = k => keys.has(k) || [...held.values()].includes(k);
function readInput() { const D = cfg.mode === 'drag'; inp.brake = has('brake') && !D; inp.gas = has('gas') || !D && cfg.autoGas && !inp.brake; inp.nitro = has('nitro'); let s = (has('right') ? 1 : 0) - (has('left') ? 1 : 0); const pad = navigator.getGamepads?.()?.[0]; if (pad?.connected) { if (Math.abs(pad.axes[0]) > .15) s = pad.axes[0]; const b = i => pad.buttons[i]?.pressed; if (b(7) || b(0)) inp.gas = true; if (b(6) || b(1)) inp.brake = !D; if (b(2) || b(5)) inp.nitro = true; if (b(3) && !readInput.p) race?.shift?.(); readInput.p = b(3); } if (cfg.tilt && !D && !s) s = Math.abs(tiltV) < .04 ? 0 : Math.max(-1, Math.min(1, tiltV * 2.6)); inp.steer = s; inp.assist = cfg.assist ? .4 : 0; }
const padEl = $('#pad'), which = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-k]')?.dataset.k;
const paint = () => { const on = new Set(held.values()); $$('#pad [data-k]').forEach(b => b.classList.toggle('dn', on.has(b.dataset.k))); };
padEl.addEventListener('pointerdown', e => { const k = which(e); if (!k) return; e.preventDefault(); try { padEl.setPointerCapture(e.pointerId); } catch {} if (k === 'shift') race?.shift?.(); held.set(e.pointerId, k); paint(); });
padEl.addEventListener('pointermove', e => { if (!held.has(e.pointerId)) return; const k = which(e), p = held.get(e.pointerId); if (k && k !== p && k !== 'shift' && p !== 'shift') { held.set(e.pointerId, k); paint(); } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (held.delete(e.pointerId)) paint(); });
const KM = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'nitro', ShiftLeft: 'nitro' };
addEventListener('keydown', e => { if (e.target.matches?.('input')) return; if (e.code === 'Escape') return onBack(); if (screen !== 'race') return; if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); race?.shift?.(); } if (KM[e.code]) { keys.add(KM[e.code]); e.preventDefault(); } }); addEventListener('keyup', e => keys.delete(KM[e.code])); addEventListener('blur', () => { keys.clear(); held.clear(); paint(); });
addEventListener('devicemotion', e => { const g = e.accelerationIncludingGravity; if (!g || g.y == null) return; const a = window.screen.orientation?.angle ?? window.orientation ?? 90, v = a === 270 || a === -90 ? -g.y : a === 90 ? g.y : a === 180 ? g.x : -g.x; tiltV += (v / 9.8 - tiltV) * .35; });
addEventListener('contextmenu', e => e.preventDefault());

function onBack() { if (screen === 'race') pause(); else if (screen === 'pause') unpause(); else if (screen === 'garage') go('maps'); else if (screen === 'maps') go('home'); else if (screen === 'music' || screen === 'config') go(back); else if (screen === 'result') quit(); else if (screen === 'home') N?.exit(); }
window.nitro = { back: onBack, shared: () => { if (Mu.takeShared()) { if (screen === 'race') pause(); openSub('music'); } }, pause: () => { pause(); A.suspend(); }, resume: () => A.resume() };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.suspend(); } else A.resume(); });

const on = (id, f) => $(id).addEventListener('click', () => { A.initAudio(); A.fx.click(); f(); });
on('#m-sprint', () => { cfg.mode = 'sprint'; save(); go('maps'); }); on('#m-drag', () => { cfg.mode = 'drag'; save(); go('maps'); }); on('#b-music', () => openSub('music')); on('#b-cfg', () => openSub('config')); on('#to-garage', () => go('garage')); on('#b-race', start);
$$('.back').forEach(b => b.addEventListener('click', () => { A.initAudio(); A.fx.click(); onBack(); })); on('#b-pause', pause); on('#p-go', unpause); on('#p-again', start); on('#p-music', () => openSub('music')); on('#p-cfg', () => openSub('config')); on('#p-quit', () => quit()); on('#r-again', start); on('#r-car', () => quit('garage')); on('#r-home', () => quit());
$$('#srcs button').forEach(b => b.addEventListener('click', () => { A.initAudio(); Mu.setSource(b.dataset.src); })); on('#pl-save', () => { if (Mu.setList($('#pl').value)) $('#pl').blur(); }); on('#ytplay', () => Mu.state.src === 'yt' && Mu.state.playing ? Mu.toggle() : Mu.play()); on('#ytnext', Mu.next); on('#mu-p', Mu.toggle); on('#mu-n', Mu.next);
for (const k of ['autoGas', 'assist', 'tilt']) on('#o-' + k, () => { cfg[k] = !cfg[k]; save(); renderCfg(); if (k === 'autoGas') document.body.classList.toggle('autogas', cfg.autoGas && cfg.mode === 'sprint'); document.body.classList.toggle('tilt', cfg.tilt); });
$('#o-sfx').oninput = e => { cfg.sfx = A.vol.sfx = +e.target.value; A.setVol(); save(); }; $('#o-music').oninput = e => { cfg.music = A.vol.music = +e.target.value; Mu.volume(); save(); }; $('#o-sfx').onchange = () => A.fx.go();

// ---------- laço principal com resolução adaptativa ----------
let last = performance.now(), warm = 60, acc = 0, cnt = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000), real = now - last; last = now; if (dt <= 0) return;
  if (race && (screen === 'race' || screen === 'result')) { readInput(); if (screen === 'result') inp.gas = inp.brake = inp.nitro = false; race.update(dt, inp); if (screen === 'race') drawHud(dt); R.render(race.scene, race.cam);
    if (warm > 0) warm--; else if (real < 200) { acc += real; if (++cnt === 50) { const ms = acc / cnt; acc = cnt = 0; if (ms > 21 && pr > .7) { pr = Math.max(.7, pr * .85); resize(); warm = 15; } } }
  } else if (race) R.render(race.scene, race.cam); else if (screen !== 'load') { show.hold = Math.max(0, (show.hold || 0) - dt); if (!show.hold) show.a += dt * .35; if (show.car) show.car.root.rotation.y = show.a + 2.5; R.render(show.scene, show.cam); }
}
addEventListener('resize', resize); Mu.initMusic(store, refreshMusic);
document.fonts?.load('800 italic 40px "Barlow Condensed"').finally(() => { resize(); go('home'); refreshMusic(); if (Mu.state.note) openSub('music'); requestAnimationFrame(frame); document.body.classList.add('ok'); });
if (location.hash === '#teste') window.__t = { cfg, start, go, get race() { return race; }, get pr() { return pr; }, set paused(v) { paused = v; }, inp, R, show, Mu, A };
