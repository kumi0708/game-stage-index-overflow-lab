// ドット絵。海も主人公も、毎回メモリから読んで描く。画像ファイルは使わない
import { ROM, AT, SELF_NO, LEGS_NO, get, palette, sectionOf, state } from './rom.mjs';
import { CELL, ROOM } from './core.mjs';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), by = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = c => `rgb(${c.map(v => Math.round(v))})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const hash = (x, y = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const INK = '#2a1038', PAPER = '#fff3e0', GOLD = '#ffc93a', AQUA = '#4af0dc', PINK = '#ff4f86';
const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) { if (cache.size > 700) cache.clear(); cache.set(k, f()); } return cache.get(k); };
/** 暗い側は紫、明るい側は黄色に寄せた5段の色 */
export const ramp = c => [mix(c, [40, 8, 80], .55), mix(c, [60, 14, 96], .28), c, mix(c, [255, 246, 200], .32), mix(c, [255, 252, 232], .66)];

/** どの区画がどの色の組を使うか */
const PAL = { creature: 3, music: 5, text: 5, unused: 4, self: 4, font: 6, color: 7, ridge: 2, empty: 5 };
export const palNo = n => n <= 8 ? [0, 0, 0, 1, 2, 1, 3, 2][n - 1] : PAL[sectionOf(n).id];
const RAINBOW = ['#ff5a8a', '#ff8f3a', '#ffd23e', '#54e07a', '#36d6f0', '#9a80ff'].map(rgb), I = rgb('#3a1a58');
const TINT = { creature: { 9: ['#5a1a3a', '#ff5a3c', '#ffe6b0'], 10: ['#5a1a3a', '#ff5a3c', '#ffe6b0'], 11: ['#5a2a1a', '#ff9f2e', '#fff0c8'], 12: ['#5a2a9a', '#ff8fdc', '#ffe6ff'] },
  unused: { 25: ['#1a3a5a', '#4ac0d8', '#fff'], 26: ['#6a0a3a', '#ff3a6a', '#ffd0d8'], 27: ['#4a3a8a', '#ff8fb0', '#f4f0ff'], 28: ['#7a4a0a', '#ffce3a', '#fff'], 29: ['#6a2a3a', '#fff2dc', '#ff6a8a'], 30: ['#4a3a6a', '#c8b8e8', '#ff6a5a'], 31: ['#3a2a6a', '#f4f0ff', '#ff6a3a'], 32: ['#6a5a1a', '#ffe88a', '#fff'], 33: ['#3a2a2a', '#ffa24a', '#fff0d8'], 34: ['#14306a', '#4a8af0', '#e8f4ff'], 35: ['#5a2a1a', '#ffc93a', '#b8643a'] } };
const parsed = new Map(), P3 = h => { const f = h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h; if (!parsed.has(f)) parsed.set(f, rgb(f)); return parsed.get(f); };
/** 主人公の色。12行目からは赤い服 */
export const selfColor = (v, y) => v === 1 ? I : v === 2 ? rgb(y > 11 ? '#f2453e' : '#ffc02e') : rgb(y > 11 ? '#ffe2a0' : '#fff0dc');
export function tint(n, v, x, y, pal) {
  const id = sectionOf(n).id; if (id === 'self') return selfColor(v, n === LEGS_NO ? 13 : y); const t = TINT[id]?.[n]; if (t) return P3(t[v - 1]);
  if (id === 'font') { const c = RAINBOW[((n - 38) * 4 + (x >> 3) * 2 + (y >> 3)) % 6]; return v === 1 ? c : v === 3 ? P3('#ffffff') : mix(c, [30, 10, 90], .66); }
  if (id === 'color') { const a = AT.color + (n - 48) * 64 + (x >> 3) * 32 + (y >> 3) * 16, k = Math.min(4, (y & 7) * 2 / 3 | 0); return mix([...ROM.slice(a + k * 3, a + k * 3 + 3)], [60, 14, 60], v === 1 ? .45 : v === 2 ? .2 : 0); }
  if (id === 'music') return P3(['#5a34c8', '#36d6c0', '#ffd24a'][v - 1]); if (id === 'text') return P3(['#3a5ae0', '#4ac8ff', '#f4f0ff'][v - 1]); if (id === 'ridge') return P3(['#2a4ab8', '#4a8af0', '#a8e0ff'][v - 1]); if (id === 'empty') return P3('#a898c8');
  return v === 2 ? pal.b2 : v === 3 ? pal.b3 : mix(mix(pal.low, pal.mid, .25), [150, 130, 170], .38);
}
/** 1つの海を1枚に描く。1〜8番は岩とサンゴ、そのほかは丸い突起のついたブロック */
export function paintRoom(n) {
  const c = canvas(ROOM, ROOM), g = c.getContext('2d'), im = g.createImageData(ROOM, ROOM), d = im.data, pal = palette(palNo(n)), raw = n > 8, at = (x, y) => y > 15 ? 1 : x < 0 ? (n > 1 ? get(n - 1, 15, y) : 1) : x > 15 ? (n < 64 ? get(n + 1, 0, y) : 1) : y < 0 ? 0 : get(n, x, y);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = get(n, x, y); if (!v) continue; const base = tint(n, v, x, y, pal), r = ramp(base), T = at(x, y - 1), B = at(x, y + 1), W = at(x - 1, y), E = at(x + 1, y), lip = mix(pal.top, pal.b3, .25);
    for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) {
      const px = x * CELL + i, py = y * CELL + j, e = by(px, py) - .5; let q;
      if (raw) { // 面取り + まるい突起
        const u = i - 6, w = j - 6, l = Math.hypot(u, w); q = 2 + e * .5; if (j < 1 || i < 1) q = 3; if (j > 12 || i > 12) q = 0; else if (j > 11 || i > 11) q = 1; if (l < 4.6) { const s = (-u - w) / 8; q = l > 3.5 ? (s > .2 ? 4 : s < -.2 ? .6 : 2) : 2.6 + s * .6 + e * .7; } if (i === 1 && j === 1) q = 4;
      } else if (v === 1) { // 岩。となりとつながる
        const m = hash((px + py * .5) / 9 | 0, py / 7 | 0), crack = (py % 7 === 0 || (px + (py / 7 | 0) * 5) % 13 === 0) && hash(px / 3 | 0, py / 3 | 0) > .35; q = 1.6 + (m - .5) * 1 + e - (y * CELL + j) / 330; if (crack) q -= .9; if (!E && i > 11) q -= .9; if (!W && i < 2) q += .7; if (!B && j > 11) q -= 1;
        if (!T && j < 4 + hash(px >> 1, 7) * 3) { const s = mix(lip, pal.mid, j < 2 ? 0 : .35 + e * .3); d.set([...s, 255], (py * ROOM + px) * 4); continue; }
        if (!T && !W && i + j < 3 || !T && !E && 13 - i + j < 3 || !B && !W && i + 13 - j < 3 || !B && !E && 26 - i - j < 3) continue;
      } else { // サンゴと金。まるい粒のあつまり
        const u = (i + (y & 1) * 3) % 7 - 3, w = j % 7 - 3, l = Math.hypot(u, w); q = v === 3 ? (l > 3.4 ? .4 : 2.4 - (u + w) * .4 + e) : (l > 3.6 ? .3 : 2.2 - (u + w) * .36 + e * .8); if (l < 1.3 && u + w < 0) q += 1;
        if (!T && !W && i + j < 4 || !T && !E && 13 - i + j < 4 || !B && !W && i + 13 - j < 4 || !B && !E && 26 - i - j < 4) continue;
      }
      d.set([...r[Math.max(0, Math.min(4, Math.round(q)))], 255], (py * ROOM + px) * 4);
    }
  }
  g.putImageData(im, 0, 0); return c;
}
/** 16×16の小さな絵。下の帯と生きものに使う。大きな海とまったく同じバイトを読む */
export function small(n, left = false) { return memo(['s', n, left, state.version].join(), () => { const c = canvas(16, 16), g = c.getContext('2d'), pal = palette(palNo(n)); if (left) { g.translate(16, 0); g.scale(-1, 1); } for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = get(n, x, y); if (v) { g.fillStyle = css(tint(n, v, x, y, pal)); g.fillRect(x, y, 1, 1); } } return c; }); }
/** 主人公。顔はいつも36番から、泳ぐ足は37番から */
export function me(frame = 0, left = false) { return memo(['me', frame, left, state.version].join(), () => { const c = canvas(18, 18), g = c.getContext('2d'); if (left) { g.translate(18, 0); g.scale(-1, 1); } const V = (x, y) => frame && y > 12 ? get(LEGS_NO, x, y - 13 + (frame - 1) * 5) : get(SELF_NO, x, y); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = V(x, y); if (v) { g.fillStyle = css(selfColor(v, y)); g.fillRect(x + 1, y + 1, 1, 1); } } return c; }); }
/** 文字コードの絵。文字の表も、範囲を確かめずに引く */
export function glyph(code, a = PAPER, b = '') { return memo(['g', code, a, b, state.version].join(), () => { const c = canvas(8, 8), g = c.getContext('2d'), n = 38 + (code >> 2); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = n > 64 ? 3 : get(n, (code >> 1 & 1) * 8 + x, (code & 1) * 8 + y), f = v === 2 ? b : v ? a : ''; if (f) { g.fillStyle = f; g.fillRect(x, y, 1, 1); } } return c; }); }
export const write = (g, codes, x, y, a, b, k = 1) => codes.forEach((c, i) => g.drawImage(glyph(c, a, b), x + i * 8 * k, y, 8 * k, 8 * k));
export const digits = n => [...String(n)].map(Number);

const MINI = [31599, 11415, 29671, 29647, 23497, 31183, 31215, 29266, 31727, 31695]; // 3×5の数字。15ビットで1文字
export const miniW = s => String(s).length * 4 - 1;
export function mini(g, s, x, y, col) { g.fillStyle = col; [...String(s)].forEach((d, k) => { for (let i = 0; i < 15; i++) if (MINI[d] >> 14 - i & 1) g.fillRect(x + k * 4 + i % 3, y + (i / 3 | 0), 1, 1); }); }

/** 立体感のある楕円 */
export function ball(g, cx, cy, rx, ry, base, f) { const r = ramp(base).map(css); for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, d = u * u + v * v; if (d > 1) continue; const n = Math.sqrt(1 - d), lit = (-u * .5 - v * .65 + n * .6) * .5 + .5 + (f?.(u, v) ?? 0); g.fillStyle = r[Math.max(0, Math.min(4, Math.floor(lit * 4.6 + (by(x, y) - .5) * .8)))]; g.fillRect(x, y, 1, 1); } }
export const outline = (src, col = INK) => { const q = canvas(src.width + 2, src.height + 2), g = q.getContext('2d'); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(src, x, y); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, q.width, q.height); g.globalCompositeOperation = 'source-over'; g.drawImage(src, 1, 1); return q; };
/** 巻き貝。口は左を向く */
export const shell = () => memo('shell', () => { const c = canvas(50, 44), g = c.getContext('2d'), A = rgb('#ff9a7a'), B = rgb('#ffd9b0'), band = (u, v) => Math.sin((u * 1.4 + v) * 9) > .3 ? .16 : -.04; ball(g, 43, 9, 5, 5, A, band); ball(g, 37, 13, 8, 7, B, band); ball(g, 29, 19, 12, 11, A, band); ball(g, 20, 26, 18, 16, B, band); for (const [x, y] of [[46, 5], [38, 6], [28, 8]]) ball(g, x, y, 2.4, 2.4, B); for (let y = -11; y <= 11; y++) for (let x = -9; x <= 9; x++) { const d = (x / 9) ** 2 + (y / 11) ** 2; if (d < 1) { g.fillStyle = d > .74 ? '#ffe9d0' : d > .56 ? '#ff6f8a' : d > .3 ? '#7a1a5a' : '#2a0a3a'; g.fillRect(12 + x, 27 + y, 1, 1); } } return outline(c); });
export const bug = p => memo('bug' + p, () => { const c = canvas(16, 14), g = c.getContext('2d'); for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) if (hash(x * 3 + p * 41, y * 5) > .22 || x > 2 && x < 9 && y > 1 && y < 7) { g.fillStyle = ['#1a0a2a', '#2c1246', '#7a2ad8', '#1a0a2a', '#3cf07a'][hash(x + p * 17, y * 9) * 5 | 0]; g.fillRect(x + 2, y + 2, 1, 1); } g.fillStyle = '#fff'; g.fillRect(4, 4, 3, 3); g.fillRect(9, 4, 3, 3); g.fillStyle = '#ff2a5a'; g.fillRect(5 + p % 2, 5, 1, 2); g.fillRect(10 + p % 2, 5, 1, 2); g.fillStyle = '#1a0a2a'; for (let i = 0; i < 4; i++) g.fillRect(2 + i * 3 + (i + p & 1), 11, 1, 3); return c; });
export const glow = (r, c) => memo('glow' + r + c, () => { const q = canvas(r * 2, r * 2), g = q.getContext('2d'), [a, b, d] = rgb(c), im = g.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const v = Math.max(0, 1 - Math.hypot(x + .5 - r, y + .5 - r) / r), k = Math.floor(v * v * 7 + by(x, y)) / 7; im.data.set([a, b, d, k * 210], (y * r * 2 + x) * 4); } g.putImageData(im, 0, 0); return q; });

/** 題字。最後のひと文字だけ、枠からはみだす */
export function logo(inside, outside) {
  const t = canvas(200, 20), g = t.getContext('2d', { willReadFrequently: true }); g.font = '16px DotGothic16,monospace'; g.textBaseline = 'top'; g.fillStyle = '#fff'; const w1 = Math.ceil(g.measureText(inside).width), w2 = Math.ceil(g.measureText(outside).width); g.fillText(inside, 0, 2); g.fillText(outside, w1 + 4, 2); const d = g.getImageData(0, 0, 200, 20).data, on = (x, y) => x >= 0 && y >= 0 && x < 200 && y < 20 && d[(y * 200 + x) * 4 + 3] > 110;
  const c = canvas(w1 + w2 + 20, 30), k = c.getContext('2d'), dot = (x, y, f) => { k.fillStyle = f; k.fillRect(x, y, 1, 1); }, bw = w1 + 6;
  for (let y = 1; y < 25; y++) for (let x = 0; x < bw; x++) { const edge = y < 3 || y > 22 || x < 2, right = x > bw - 3; if (edge) dot(x, y, y < 3 ? '#c8fff4' : AQUA); else if (right) { if (y < 6 || y > 20 || hash(x, y) > .72) dot(x, y, AQUA); } else dot(x, y, by(x, y) < (y - 2) / 26 ? '#0c4a78' : '#0e6a92'); }
  const letter = (x0, x1, ox, oy, C, S) => { for (let y = 0; y < 20; y++) for (let x = x0; x < x1 + 2; x++) { const o = x < x1 && on(x, y); if (o) dot(x + ox, y + oy, C[Math.min(C.length - 1, Math.max(0, (y - 3) / 15 * C.length | 0))]); else if (x - 1 < x1 && x - 1 >= x0 && on(x - 1, y - 1)) dot(x + ox, y + oy, S); } };
  letter(0, w1, 4, 3, ['#ffffff', '#ffffff', '#e8fff8', '#c0fff0', '#8af8e4'], '#062a4e'); letter(w1 + 4, w1 + 4 + w2, 9, 8, ['#fff6b0', '#ffe45a', '#ffc02e', '#ff8a4a', '#ff4f86'], '#5a0f4a');
  for (const [x, y, f] of [[bw + 1, 9, AQUA], [bw + 4, 5, GOLD], [bw + 3, 21, PINK], [bw + 7, 3, AQUA], [bw + 11, 6, PINK], [bw + 1, 26, GOLD], [bw + w2 + 9, 5, GOLD]]) { k.fillStyle = f; k.fillRect(x, y, 2, 2); } return c;
}
