// 音。矩形波・三角波・ノイズだけ。曲はメモリの13〜20番を読んで鳴らすので、壊すと曲も変わる
import { ROM, AT } from './rom.mjs';
let ac, out, noise, on = localStorage.getItem('hami-sound') !== '0', next = 0, beat = 0;
export const enabled = () => on;
export const setSound = v => { on = v; localStorage.setItem('hami-sound', v ? '1' : '0'); if (out) out.gain.value = v ? .5 : 0; };
export function unlock() { if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); }
function tone(f, t, d, type = 'square', v = .06, to = f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function hiss(t, d, v, f, to = f) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .3, d); }
const N = n => 440 * 2 ** ((n - 69) / 12), PENTA = [0, 2, 4, 7, 9], CHORD = [[50, 57, 62], [50, 57, 66], [47, 54, 62], [43, 55, 59], [45, 57, 61], [52, 59, 67], [54, 57, 61], [43, 50, 59]];
/** 下4ビットを音の高さとして読む。0は休み */
export const pitch = v => (v & 15) ? 62 + PENTA[((v & 15) - 1) % 5] + 12 * Math.floor(((v & 15) - 1) / 5) : null;
/** out は範囲の外にいるとき。半音ずれた音を重ねる。dark は夜の深さ */
export function music(outside, dark) {
  if (!ac || !on) return; if (next < ac.currentTime) next = ac.currentTime + .03;
  while (next < ac.currentTime + .1) { const v = ROM[AT.music + beat % 512], c = CHORD[v >> 4 & 7], p = pitch(v), k = beat % 16, q = 1 - dark * .65; if (p) { tone(N(p - (dark > .5 ? 12 : 0)), next, .36, outside ? 'square' : 'triangle', (outside ? .026 : .09) * q); if (outside) tone(N(p + 12) * 1.012, next + .075, .16, 'square', .009 * q); } tone(N(c[beat % 3] + 12), next, .13, 'triangle', .05 * q); if (k % 8 === 0) tone(N(c[0] - 12), next, .6, 'triangle', .2); if (k % 8 === 4) hiss(next, .09, .07 * q, 2200); if (k & 1) hiss(next, .03, .022 * q, 7000); if (k % 8 === 0) tone(120, next, .1, 'sine', .22 * q, 45); beat++; next += .15; }
}
const now = () => ac.currentTime, seq = (a, gap, d, type, v) => a.forEach((n, i) => tone(N(n), now() + i * gap, d, type, v));
const sfx = {
  dash() { hiss(now(), .22, .16, 500, 2600); }, clang() { tone(1200, now(), .1, 'square', .05, 700); }, break(e) { tone(N(66 + PENTA[e.combo % 5] + 12 * Math.min(2, e.combo / 5 | 0)), now(), .2, 'square', .06); hiss(now(), .08, .16, 1800); }, place() { seq([78, 85], .05, .16, 'square', .06); }, empty() { tone(150, now(), .1, 'square', .05); },
  write() { seq([54, 53], .09, .14, 'square', .07); }, enter() { seq([62, 69, 74, 81], .05, .3, 'triangle', .14); }, fly() { hiss(now() + .4, 2.4, .22, 300, 3000); tone(80, now() + .4, 2.2, 'sawtooth', .035, 620); }, crash() { hiss(now(), .7, .6, 5200, 700); tone(1600, now(), .5, 'square', .06, 90); tone(70, now(), .6, 'sine', .5, 28); }, arrive() { seq([62, 69, 74, 78, 81, 86], .05, .5, 'triangle', .13); },
  squash() { tone(500, now(), .3, 'sawtooth', .07, 60); hiss(now(), .16, .2, 900); }, ouch() { tone(300, now(), .3, 'square', .07, 90); }, eat() { seq([50, 44], .05, .1, 'sawtooth', .06); }, blocked() { seq([52, 52], .12, .16, 'square', .08); }, clear() { seq([62, 66, 69, 74, 78, 81, 86, 90], .08, .7, 'square', .055); },
};
export const play = e => ac && on && sfx[e.type]?.(e);
