// Fontes de música: app do YouTube Music, player do YouTube dentro do jogo ou trilha original.
import * as A from './audio.js';
const N = window.NitroAndroid; // ponte nativa (só existe no app Android)
export const isApp = !!N;
export const state = { src: 'orig', list: '', track: 0, playing: false, note: '' };
let store, player = null, apiReady = null, changed = () => {};
export function initMusic(s, onChange) { store = s; changed = onChange; Object.assign(state, s.get('music', {}), { playing: false, note: '' }); if (!isApp && state.src !== 'off') state.src = 'orig'; A.setOnTrack(i => { state.track = i % A.tracks.length; save(); }); takeShared(); }
const save = () => { store.set('music', { src: state.src, list: state.list, track: state.track }); changed(); };

export function parseList(t) {
  t = (t || '').trim(); const m = t.match(/[?&]list=([A-Za-z0-9_-]+)/) || t.match(/browse\/VL([A-Za-z0-9_-]+)/) || t.match(/^(?:VL)?((?:PL|OL|RD|UU|LL|FL|LM)[A-Za-z0-9_-]*)$/);
  return m ? m[1].replace(/^VL(?=PL|OL|RD)/, '') : '';
}
export function takeShared() { const t = N?.takeSharedText?.(); const id = parseList(t); if (id) { state.list = id; if (state.src === 'orig' || state.src === 'off') state.src = 'ytm'; state.note = 'Playlist recebida do YouTube Music.'; save(); return true; } if (t) { state.note = 'O link compartilhado não é de uma playlist.'; changed(); } return false; }
export function setList(t) { const id = parseList(t); if (!id) { state.note = 'Link inválido: cole o link da playlist (contém "list=").'; changed(); return false; } state.list = id; state.note = 'Playlist salva.'; if (state.src === 'yt' && player) stop(); save(); return true; }

const personal = () => /^(LM|LL)/.test(state.list);
export function setSource(src) { stop(); state.src = src; state.note = ''; save(); if (src === 'orig') play(); }
export function openApp() { // toca no app do YouTube Music, em segundo plano, enquanto se joga
  if (!state.list) { state.note = 'Cole ou compartilhe sua playlist primeiro.'; return changed(); }
  const u = personal() ? 'https://music.youtube.com/playlist?list=' + state.list : 'https://music.youtube.com/watch?list=' + state.list + '&shuffle=1';
  if (!N?.openMusic(u)) state.note = 'Não consegui abrir o YouTube Music neste aparelho.'; else state.note = 'Dê play no YouTube Music e volte ao jogo.'; state.playing = true; changed();
}
const loadApi = () => apiReady ||= new Promise((ok, no) => { window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { apiReady = null; no(new Error('offline')); }; document.head.append(s); setTimeout(() => no(new Error('tempo')), 12000); });
let errs = 0, watch = 0, picked = false;
// Se nada tocar em 25 s, explica em vez de ficar tentando.
const guard = () => { clearTimeout(watch); watch = setTimeout(() => { if (player) { stop(); state.note = 'O YouTube não liberou essas músicas fora do app dele. Use a opção YouTube Music.'; changed(); } }, 25000); };
async function playYT() {
  if (!state.list) { state.note = 'Cole ou compartilhe sua playlist primeiro.'; return changed(); }
  if (personal()) { state.note = 'Suas "curtidas" são privadas: use o modo app do YouTube Music.'; return changed(); }
  document.body.classList.add('yt-on');
  if (player?.playVideo) { player.playVideo(); state.playing = true; return changed(); }
  state.note = 'Carregando playlist…'; changed();
  try { await loadApi(); } catch { state.note = 'Sem conexão com o YouTube.'; document.body.classList.remove('yt-on'); return changed(); }
  if (state.src !== 'yt') return document.body.classList.remove('yt-on');
  document.getElementById('yt').innerHTML = '<div id="ytp"></div>'; errs = 0;
  // Gravadoras bloqueiam a origem 127.0.0.1: para testar, sirva o jogo por um domínio (o app usa com.nitrogear.game)
  picked = false; guard();
  player = new YT.Player('ytp', { width: 200, height: 200, playerVars: { listType: 'playlist', list: state.list, autoplay: 1, playsinline: 1, controls: 1, rel: 0, origin: location.origin },
    events: {
      onReady: e => { e.target.setVolume(A.vol.music * 100); e.target.playVideo(); state.playing = true; changed(); },
      onStateChange: e => { const n = e.target.getPlaylist?.()?.length || 0; if (n > 1 && !picked) { picked = true; e.target.setShuffle(true); e.target.playVideoAt(Math.random() * n | 0); return; }
        if (e.data === 1) { clearTimeout(watch); errs = 0; state.note = e.target.getVideoData?.().title || ''; state.playing = true; } else if (e.data === 2) state.playing = false; changed(); },
      onError: () => { if (++errs === 1) guard(); state.note = 'Faixa bloqueada fora do YouTube, pulando…'; changed(); setTimeout(() => { player?.nextVideo?.(); }, 700); },
    } });
}
export function play() { if (state.src === 'orig') { A.playTrack(state.track); state.playing = true; changed(); } else if (state.src === 'yt') playYT(); else if (state.src === 'ytm') openApp(); }
export function stop() { clearTimeout(watch); A.stopTrack(); if (player) { player.destroy?.(); player = null; } document.body.classList.remove('yt-on'); state.playing = false; changed(); }
export function toggle() { if (state.src === 'off') return; if (state.src === 'ytm') { N?.mediaKey('toggle'); state.playing = !state.playing; } else if (state.src === 'yt' && player?.pauseVideo) { state.playing ? player.pauseVideo() : player.playVideo(); state.playing = !state.playing; } else if (state.playing) { A.stopTrack(); state.playing = false; } else play(); changed(); }
export function next() { if (state.src === 'ytm') N?.mediaKey('next'); else if (state.src === 'yt') player?.nextVideo?.(); else if (state.src === 'orig') { state.track = (state.track + 1) % A.tracks.length; save(); play(); } }
export function volume() { A.setVol(); player?.setVolume?.(A.vol.music * 100); }
export function pauseAll() { player?.pauseVideo?.(); }
export const label = () => ({ off: 'Música desligada', orig: `${A.tracks[state.track].style}: ${A.tracks[state.track].name}`, ytm: 'YouTube Music (app)', yt: state.note || 'Sua playlist' })[state.src];
