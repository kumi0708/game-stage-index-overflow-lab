// 描画。低い解像度で描き、整数倍で拡大する
import { ROM, AT, SEA, SELF_NO, COUNT, NIGHT, get, inRange, night, palette, sectionOf } from './rom.mjs';
import { CELL, CROWN, DEPTH, FENCE, FLIGHT, ROOM, SHELLS, WIDTH, aim, cell, fenced, jellyY, roomAt } from './core.mjs';
import { AQUA, BAYER, GOLD, INK, PAPER, PINK, ball, bug, canvas, css, digits, glow, glyph, hash, me, mini, miniW, mix, paintRoom, palNo, rgb, shell, small, tint, write } from './art.mjs';
export const STRIP = 31, PITCH = 20; // 下の帯の高さと、1枚の幅

export class View {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.t = 0; this.focus = .5; this.rooms = new Map(); this.bg = new Map(); this.reset(null); }
  resize(w, h) { const k = this.k = Math.max(2, Math.min(Math.round(h / 252), Math.floor(w / 185))); this.W = Math.ceil(w / k); this.H = Math.ceil(h / k); this.c.width = this.W; this.c.height = this.H; this.c.style.width = this.W * k + 'px'; this.dark = canvas(this.W, this.H); this.bg.clear(); this.cam = null; }
  reset(s) { this.s = s; this.rooms.clear(); this.bg.clear(); this.dust = []; this.shards = []; this.links = []; this.trail = []; this.shake = this.flash = this.pop = this.cheer = 0; this.dim = s?.stage.dark ? night() : 0; this.cam = null; this.shown = null; }
  room(n) { if (!this.rooms.has(n)) this.rooms.set(n, paintRoom(n)); return this.rooms.get(n); }
  /** 書きかえた番号だけ描き直す。色を書きかえたら、全部が変わる */
  touch(e) { if (e.id === 'color') { this.rooms.clear(); this.bg.clear(); } else for (const d of [-1, 0, 1]) if (!d || inRange(e.n)) this.rooms.delete(e.n + d); }
  burst(x, y, n, cols, v = 2, g = .02) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random() * v; this.dust.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g, l: 16 + Math.random() * 26 | 0, c: cols[i % cols.length] }); } }
  bubbles(x, y, n) { for (let i = 0; i < n; i++) this.dust.push({ x: x + (Math.random() - .5) * 8, y, vx: (Math.random() - .5) * .5, vy: -.3 - Math.random() * .7, g: -.006, l: 40 + Math.random() * 40 | 0, b: 1 + Math.random() * 2 | 0 }); }
  event(e, s) {
    const X = (e.X + .5) * CELL, Y = (e.Y + .5) * CELL;
    if (e.type === 'break') { const c = tint(e.n, e.v, e.x, e.y, palette(palNo(e.n))); this.touch(e); this.burst(X, Y, 12, [css(c), css(mix(c, [255, 255, 255], .5)), css(mix(c, [60, 10, 90], .4))], 2.6); this.shake = Math.max(this.shake, 4); this.pop = 8; if (e.n === SELF_NO) this.links.push({ x: X, y: Y, px: e.x, py: e.y, t: 0, c: css(c) }); if (e.id === 'color' && NIGHT.some(b => b[0] === e.n && b[1] === e.x && b[2] === e.y)) { this.flash = 16; this.shake = 14; this.burst(X, Y, 60, [GOLD, '#fff', PINK, AQUA], 5); } }
    if (e.type === 'place') { this.touch(e); this.burst(X, Y, 10, [GOLD, '#fff'], 1.8); if (e.n === SELF_NO) this.links.push({ x: X, y: Y, px: e.x, py: e.y, t: 0, c: GOLD }); }
    if (e.type === 'eat') { this.touch({ n: SELF_NO, id: 'self' }); this.burst(X, Y, 10, ['#7a2ad8', '#3cf07a', GOLD], 2); this.links.push({ x: X, y: Y, px: e.X & 15, py: e.Y, t: 0, c: '#3cf07a' }); }
    if (e.type === 'dash') this.bubbles(s.x, s.y, 9); if (e.type === 'clang') { this.shake = 5; this.burst(s.x + s.dx * 8, s.y + s.dy * 8, 6, ['#fff'], 2); } if (e.type === 'squash') { this.shake = 7; this.burst(X, Y, 34, ['#3cf07a', '#7a2ad8', '#fff', '#2c1246'], 3.6); } if (e.type === 'ouch') { this.shake = 7; this.burst(s.x, s.y, 14, [GOLD, '#ff5a5a', '#fff'], 2.6); }
    if (e.type === 'fly') { this.bubbles(s.x, s.y, 26); this.shake = 6; } if (e.type === 'arrive') { this.burst(s.x, s.y, 46, ['#ffffff', AQUA, PINK, GOLD], 4); this.bubbles(s.x, s.y, 20); this.flash = 6; this.shake = 10; }
    if (e.type === 'crash') { this.flash = 13; this.shake = 24; for (let i = 0; i < 70; i++) this.shards.push({ x: this.W * .5 + (Math.random() - .5) * 60, y: Math.random() * this.H, vx: (Math.random() - .65) * 13, vy: (Math.random() - .5) * 7, w: 2 + Math.random() * 9 | 0, h: 2 + Math.random() * 12 | 0, l: 30 + Math.random() * 40 | 0, c: ['#ffffff', '#c8fff4', AQUA, '#7ad8ff'][i & 3] }); }
    if (e.type === 'write') this.burst(SHELLS[e.k].x, SHELLS[e.k].y - 34, 12, ['#ff5a3c', '#fff'], 2);
  }
  /** クリアしたときの紙ふぶき */
  party() { const c = this.cam; this.burst(c.x + Math.random() * this.W, c.y + Math.random() * this.H * .6, 26, [GOLD, PINK, AQUA, '#fff'], 3.4, .03); }
  tick() {
    this.t++; for (const k of ['shake', 'flash', 'pop', 'cheer']) if (this[k]) this[k]--; const s = this.s;
    for (const p of this.dust) { p.x += p.vx; p.y += p.vy; p.vy += p.g; if (!p.b) { p.vx *= .95; p.vy *= .95; } p.l--; } this.dust = this.dust.filter(p => p.l > 0); for (const p of this.shards) { p.x += p.vx; p.y += p.vy; p.l--; } this.shards = this.shards.filter(p => p.l > 0); for (const l of this.links) l.t++; this.links = this.links.filter(l => l.t < 46);
    if (s.dash || s.fly) this.trail.unshift({ x: s.x, y: s.y, l: 12, f: s.face }); for (const p of this.trail) p.l--; this.trail = this.trail.filter(p => p.l > 0); if (this.t % 26 === 0 && !s.fly) this.bubbles(s.x + s.face * 3, s.y - 6, 1);
    if (s.stage.dark) this.dim += (night() - this.dim) * .03; this.follow(s.fly ? .3 : .09);
  }
  follow(k) {
    const s = this.s, view = this.H - STRIP, lim = !this.free && fenced(s) && !s.fly, lo = lim && s.x > FENCE ? FENCE - 30 : 0, hi = (lim && s.x < FENCE ? FENCE + 30 : WIDTH) - this.W; const tx = this.free ? this.free - this.W * this.focus : Math.max(lo, Math.min(Math.max(lo, hi), s.x + s.vx * 14 - this.W * this.focus)), ty = view >= DEPTH ? -Math.round((view - DEPTH) * (this.sink ? .86 : .3)) : Math.max(0, Math.min(DEPTH - view, s.y - view / 2));
    if (!this.cam) this.cam = { x: tx, y: ty }; else { this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; } if (s.fly) this.cam.x = Math.max(this.cam.x, Math.min(s.x - this.W * .3, Math.max(this.cam.x, s.x - this.W * .7)));
  }
  /** 海の色。縦4ドットの網目を1枚作り、横に並べる */
  sea(i) { if (!this.bg.has(i)) { const c = canvas(4, this.H), g = c.getContext('2d'), p = palette(i); for (let y = 0; y < this.H; y++) for (let x = 0; x < 4; x++) { const t = Math.min(1, Math.floor(y / (this.H - STRIP) * 13 + BAYER[(y & 3) * 4 + x]) / 13); g.fillStyle = css(t < .5 ? mix(p.top, p.mid, t * 2) : mix(p.mid, p.low, t * 2 - 1)); g.fillRect(x, y, 1, 1); } this.bg.set(i, this.g.createPattern(c, 'repeat')); } return this.bg.get(i); }

  draw({ hud = true, only } = {}) {
    const { g, W, H, s, t } = this, on = k => !only || only.includes(k); if (!this.cam) this.follow(1); g.imageSmoothingEnabled = false; const jolt = this.shake ? Math.round(Math.sin(t * 2.3) * this.shake * .35) : 0, cx = Math.round(this.cam.x) + jolt, cy = Math.round(this.cam.y) + (jolt >> 1), X = x => Math.round(x - cx), Y = y => Math.round(y - cy), n0 = roomAt(cx), n1 = roomAt(cx + W);
    // 海の色。となりの海とは網目で混ぜる
    for (let n = n0; n <= n1; n++) { g.fillStyle = this.sea(palNo(n)); g.fillRect(X((n - 1) * ROOM), 0, ROOM, H); if (n < n1 && palNo(n) !== palNo(n + 1) && n !== SEA) { g.fillStyle = this.sea(palNo(n + 1)); for (let i = 0; i < 80; i += 1) { const a = i / 80, x = X(n * ROOM) - 80 + i; for (let y = 0; y < H; y += 2) if (hash(x + cx, y) < a) g.fillRect(x, y, 1, 2); } } }
    this.deep(cx, cy, n0, n1);
    if (on('rooms')) for (let n = n0; n <= n1; n++) { const im = this.room(n), x = X((n - 1) * ROOM); g.globalAlpha = .22; g.drawImage(this.shade(n), x + 4, Y(0) + 4); g.globalAlpha = 1; g.drawImage(im, x, Y(0)); }
    if (on('things')) { this.marks(X, Y); if (n0 <= SEA && n1 >= SEA) this.fence(X(FENCE), Y); this.things(X, Y); }
    this.floor(X, Y, n0, n1, cx);
    if (on('things')) { if (!this.nohero) this.hero(X, Y); this.bits(X, Y); }
    if (on('light')) { if (this.dim > .01) this.nightfall(X, Y); this.rays(cx); }
    if (s.fly) this.speed(); for (const p of this.shards) { g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.l / 20); g.fillRect(p.x, p.y, p.w, 1); g.fillRect(p.x, p.y, 1, p.h); g.globalAlpha *= .4; g.fillRect(p.x, p.y, p.w, p.h); } g.globalAlpha = 1;
    if (hud) this.porthole(X, Y); this.strip(); if (this.flash) { g.globalAlpha = Math.min(1, this.flash / 13); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  shade(n) { const k = 'd' + n; if (!this.rooms.has(k) || this.shadeOf?.[n] !== this.rooms.get(n)) { const c = canvas(ROOM, ROOM), g = c.getContext('2d'); g.drawImage(this.room(n), 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1a0838'; g.fillRect(0, 0, ROOM, ROOM); this.rooms.set(k, c); (this.shadeOf ??= {})[n] = this.rooms.get(n); } return this.rooms.get(k); }
  /** 遠くの海底と、水に溶けたバイトの列 */
  deep(cx, cy, n0, n1) {
    const { g, W, H, t } = this, bottom = DEPTH - cy, tones = Array.from({ length: n1 - n0 + 1 }, (_, i) => palette(palNo(n0 + i))), out = this.s.x > FENCE;
    if (out) { const d = Math.round(cx * .55), y0 = 14; g.globalAlpha = .2; for (let c = Math.floor(d / 26); c <= (d + W) / 26; c++) { const x = c * 26 - d, v = hash(c, 3), off = (t * (.12 + v * .25) + v * 400) % 26 | 0; for (let r = -1; r < H / 26; r++) { const q = ROM[(c * 7 + r * 13 + (n0 - 1) * 64) & 4095], y = y0 + r * 26 + off; g.drawImage(glyph(q >> 4, '#ffffff'), x, y); g.drawImage(glyph(q & 15, '#ffffff'), x + 8, y); } } g.globalAlpha = 1; }
    for (const [l, sp, sc, m] of [[0, .22, .42, .3], [1, .42, .28, .62]]) for (let x = 0; x < W; x++) { const u = (x + cx * sp) / 9 + l * 50, i = Math.floor(u), f = u - i, A = ROM[AT.ridge + i % 192], B = ROM[AT.ridge + (i + 1) % 192], h = Math.round((A + (B - A) * f) * sc) + 6, p = tones[Math.max(0, Math.min(n1 - n0, roomAt(cx + x + (hash(x, h) - .5) * 60) - n0))]; g.fillStyle = `rgba(${mix(p.mid, p.low, m).map(Math.round)},.8)`; g.fillRect(x, bottom - h, 1, h + 40); }
  }
  rays(cx) { const { g, W, H, t } = this; g.globalCompositeOperation = 'lighter'; const bright = 1 - this.dim * .9; for (let i = 0; i < 6; i++) { const x = ((i * 97 - cx * .3 + Math.sin(t * .004 + i) * 24) % (W + 220) + W + 220) % (W + 220) - 110, w = 12 + i % 3 * 12, a = (.055 + Math.sin(t * .011 + i * 2) * .03) * bright; g.fillStyle = `rgba(255,250,220,${a})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2.4 - 80, H - STRIP); g.lineTo(x - 80, H - STRIP); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  floor(X, Y, n0, n1, cx) {
    const { g, W, H, t } = this, y = Y(DEPTH); for (let n = n0; n <= n1; n++) { const p = palette(palNo(n)), x = X((n - 1) * ROOM); g.fillStyle = css(mix(p.low, [30, 8, 50], .45)); g.fillRect(x, y, ROOM, H); g.fillStyle = css(mix(p.low, p.b3, .35)); g.fillRect(x, y, ROOM, 2); }
    // 海藻。1〜8番だけに生える
    for (let i = Math.floor(cx / 17); i <= (cx + W) / 17; i++) { const wx = i * 17 + hash(i) * 12, X0 = Math.floor(wx / CELL); if (wx > FENCE - 6 || hash(i, 2) > .62) continue; let Y0 = 15; while (Y0 > 0 && cell(X0, Y0)) Y0--; if (Y0 < 5) continue; const h = 12 + hash(i, 5) * 34, base = (Y0 + 1) * CELL, p = palette(palNo(roomAt(wx))), c1 = css(mix([40, 170, 110], p.mid, .3)), c2 = css(mix([130, 230, 120], p.top, .3)); for (let k = 0; k < h; k++) { const w = Math.sin(t * .03 + k * .14 + i) * k * .11; g.fillStyle = k % 6 < 2 ? c2 : c1; g.fillRect(X(wx + w), Y(base - k), k > h - 5 ? 1 : 2 + (k % 6 < 3 ? 1 : 0), 1); } }
    if (n0 <= SEA) { g.fillStyle = 'rgba(255,255,255,.75)'; const top = Y(0); for (let x = 0; x < W && x < X(FENCE); x++) { const h = Math.round(Math.sin((x + cx) * .06 + t * .03) * 1.6 + Math.sin((x + cx) * .13 - t * .02)); g.fillRect(x, top + 3 + h, 1, 1); if ((x + cx >> 3) % 3 === 0) g.fillRect(x, top + 6 + h, 1, 1); } }
  }
  /** 王冠の予定地と、夜のビット */
  marks(X, Y) {
    const { g, s, t } = this; if (s.stage.id === 'crown') { const a = aim(s); for (const [x, y] of CROWN) if (!get(SELF_NO, x, y)) { const px = X((560 + x) * CELL), py = Y(y * CELL), hot = a && a.X === 560 + x && a.Y === y && s.stock[2]; g.globalAlpha = hot ? .75 : .28 + Math.sin(t * .09 + x) * .12; g.fillStyle = GOLD; g.fillRect(px + 2, py + 2, 10, 10); g.globalAlpha = 1; g.fillStyle = '#fff'; for (let k = (t >> 3) % 4; k < 14; k += 4) { g.fillRect(px + k, py, 2, 1); g.fillRect(px + 12 - k, py + 13, 2, 1); g.fillRect(px, py + 12 - k, 1, 2); g.fillRect(px + 13, py + k, 1, 2); } } }
    if (s.stage.id === 'dawn' || s.stage.free) for (const [n, x, y] of NIGHT) if (get(n, x, y)) { const px = X((n - 1) * ROOM + (x + .5) * CELL), py = Y((y + .5) * CELL), r = 22 + Math.sin(t * .1) * 3 | 0; g.globalCompositeOperation = 'lighter'; g.drawImage(glow(28, '#ff5ab0'), px - 28, py - 28); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#fff'; g.strokeRect(px - r / 2 + .5 | 0, py - r / 2 + .5 | 0, r, r); }
  }
  /** 8番と9番のさかいめ */
  fence(x, Y) { const { g, H, t } = this, top = 0, h = H - STRIP; g.fillStyle = 'rgba(200,255,250,.3)'; g.fillRect(x - 5, top, 10, h); for (let y = 0; y < h; y++) { g.fillStyle = (y + (t >> 2) >> 3) & 1 ? '#ff4f6a' : '#fff3e0'; g.fillRect(x - 5, y, 2, 1); g.fillRect(x + 3, y, 2, 1); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 5; k++) g.fillRect(x - 2, (k * 53 + (t >> 1)) % h, 2, 12); }
  things(X, Y) {
    const { g, s, t } = this;
    if (s.plates) SHELLS.forEach((q, k) => { const x = X(q.x), y = Y(q.y), n = s.plates[k]; if (n === 36) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6 + Math.sin(t * .08 + k) * .25; g.drawImage(glow(34, '#ff7ac8'), x - 38, y - 32); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } g.drawImage(shell(), x - 14, y - 28); const b = Math.round(Math.sin(t * .05 + k * 2) * 1.5); this.plate(x + 8, y - 54 + b, n, 2); });
    if (s.crab) { const c = s.crab, y = Y(DEPTH - CELL * 2 - 1) - (c.done < 3 && !c.t && t >> 2 & 1), x = X(c.x); g.drawImage(small(c.t ? 9 : 9 + (t >> 2 & 1)), x - 8, y); if (c.done < 3) { const a = c.t ? Math.sin(t * .8) * 4 : 0; g.fillStyle = '#8a4a2a'; for (let i = 0; i < 12; i++) g.fillRect(x + 6 + (i >> 1), y + 2 - i + Math.round(a * i / 12), 2, 1); g.fillStyle = '#ff3a4a'; g.fillRect(x + 11, y - 14 + Math.round(a), 4, 5); } }
    for (const b of s.bugs) if (!b.dead) { const x = X((b.X + .5) * CELL), y = Y((b.Y + .5) * CELL); g.globalCompositeOperation = 'lighter'; g.drawImage(glow(18, '#4af07a'), x - 18, y - 18); g.globalCompositeOperation = 'source-over'; g.drawImage(bug(t >> 3 & 3), x - 8, y - 7); }
    for (const j of s.jelly) { const x = X(j.x), y = Y(jellyY(j, s.t)), q = Math.sin(s.t * .1 + j.p); g.globalCompositeOperation = 'lighter'; g.drawImage(glow(30, '#ff7ae0'), x - 30, y - 30); g.globalCompositeOperation = 'source-over'; g.drawImage(small(12), x - 9 - (q > .4 ? 1 : 0), y - 8, 18 + (q > .4 ? 2 : 0), 18 - (q > .4 ? 2 : 0)); }
  }
  /** 番号の札。番号を文字コードとして1文字だけ描くので、36は空白になる */
  plate(x, y, n, k) { const { g } = this, w = 8 * k + 8; g.fillStyle = INK; g.fillRect(x - w / 2 - 1, y - 1, w + 2, w + 2); g.fillStyle = PAPER; g.fillRect(x - w / 2, y, w, w); g.fillStyle = '#ffd0a0'; g.fillRect(x - w / 2, y + w - 2, w, 2); g.drawImage(glyph(n, '#e0284a', '#ffc8b8'), x - 4 * k + 1, y + 4, 8 * k, 8 * k); g.fillStyle = INK; g.fillRect(x - 1, y + w + 1, 2, 5); }
  hero(X, Y) {
    const { g, s, t } = this; for (const p of this.trail) { g.globalAlpha = p.l / 22; g.drawImage(me(3, p.f < 0), X(p.x) - 9, Y(p.y) - 11); } g.globalAlpha = 1; const x = X(s.x), y = Y(s.y + Math.sin(t * .06) * 1.4), sp = Math.hypot(s.vx, s.vy), f = s.dash || s.fly ? 3 : sp > .5 ? 1 + (t >> 3 & 1) : 0;
    if (s.stun && t >> 2 & 1) return; g.drawImage(me(f, s.face < 0), x - 9, y - 11);
    if (s.fly) { g.strokeStyle = '#ffffff'; for (const r of [17, 18]) { g.globalAlpha = r === 17 ? .9 : .4; g.beginPath(); g.arc(x + .5, y - 1.5, r, 0, 7); g.stroke(); } g.globalAlpha = .18; g.fillStyle = '#c8fff4'; g.beginPath(); g.arc(x, y - 2, 17, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(x - 11, y - 12, 4, 2); g.fillRect(x - 12, y - 10, 2, 4); }
    const n = s.stock[s.hold]; if (n && !s.fly) { const c = css(tint(SELF_NO, s.hold, 0, 0)); for (let i = 0; i < Math.min(n, 10); i++) { const a = t * .045 + i / Math.min(n, 10) * 6.283; g.fillStyle = INK; g.fillRect(x + Math.cos(a) * 17 - 2 | 0, y - 2 + Math.sin(a) * 13 - 2 | 0, 5, 5); g.fillStyle = c; g.fillRect((x + Math.cos(a) * 17 - 2 | 0) + 1, (y - 2 + Math.sin(a) * 13 - 2 | 0) + 1, 3, 3); } }
  }
  bits(X, Y) { const { g } = this; for (const p of this.dust) { const x = X(p.x), y = Y(p.y); if (p.b) { g.fillStyle = 'rgba(255,255,255,.75)'; if (p.b === 1) g.fillRect(x, y, 1, 1); else { const r = p.b; g.fillRect(x - r, y - r + 1, 1, r * 2 - 1); g.fillRect(x + r, y - r + 1, 1, r * 2 - 1); g.fillRect(x - r + 1, y - r, r * 2 - 1, 1); g.fillRect(x - r + 1, y + r, r * 2 - 1, 1); } } else { g.fillStyle = p.c; const z = p.l > 22 ? 3 : p.l > 10 ? 2 : 1; g.fillRect(x, y, z, z); } } }
  nightfall(X, Y) { const { s, W, H, t } = this, d = this.dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = `rgba(10,4,40,${this.dim * .8})`; d.fillRect(0, 0, W, H - STRIP); d.globalCompositeOperation = 'destination-out'; const hole = (x, y, r) => { const q = glow(r, '#ffffff'); d.drawImage(q, x - r, y - r); d.drawImage(q, x - r, y - r); }; hole(X(s.x), Y(s.y), 92 + (Math.sin(t * .07) * 2 | 0)); for (const j of s.jelly) hole(X(j.x), Y(jellyY(j, s.t)), 34); for (const [n, x, y] of NIGHT) if (get(n, x, y)) hole(X((n - 1) * ROOM + (x + .5) * CELL), Y((y + .5) * CELL), 34); this.g.drawImage(this.dark, 0, 0); }
  /** 飛行中の流線と、通りすぎる番号 */
  speed() { const { g, W, H, s } = this, f = s.fly, k = Math.sin(Math.max(0, Math.min(1, (f.t - 26) / (FLIGHT - 46))) * Math.PI), dir = f.to < f.from ? 1 : -1; for (let i = 0; i < 46; i++) { const y = hash(i, 1) * (H - STRIP), l = 20 + hash(i, 2) * 120 * k, x = ((hash(i, 3) * 700 + dir * f.t * (9 + hash(i, 4) * 14)) % (W + 160) + W + 160) % (W + 160) - 120; g.globalAlpha = k * .55; g.fillStyle = i % 3 ? '#fff' : AQUA; g.fillRect(x, y, l, 1); } g.globalAlpha = 1; const n = roomAt(s.x), d = digits(n), z = 5, w = d.length * 8 * z, y = H * .1 | 0, x = W - w >> 1; if (f.t > 18 && f.t < FLIGHT - 8) { g.fillStyle = '#1c0a2e'; g.fillRect(x - 8, y - 6, w + 12, 8 * z + 8); g.fillStyle = inRange(n) ? AQUA : PINK; g.fillRect(x - 8, y - 6, w + 12, 2); g.fillRect(x - 8, y + 8 * z, w + 12, 2); write(g, d, x + 2, y, inRange(n) ? '#ffffff' : '#ffe45a', '', z); } }
  /** 右上ののぞき窓。小さな自分を3倍で見る。書きかえた1ドットが光る */
  porthole(X, Y) {
    const { g, W, s } = this, r = 31, x = W - r - 9, y = r + 8 + (this.top ?? 0); if (!this.ring) { const c = this.ring = canvas(80, 80), q = c.getContext('2d'); ball(q, 40, 40, 35, 35, rgb('#e8a02a')); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(40, 40, 28, 0, 7); q.fill(); q.globalCompositeOperation = 'source-over'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; q.fillStyle = '#7a3a1a'; q.fillRect(38 + Math.cos(a) * 31.5 | 0, 38 + Math.sin(a) * 31.5 | 0, 4, 4); q.fillStyle = '#ffe9a0'; q.fillRect(38 + Math.cos(a) * 31.5 | 0, 38 + Math.sin(a) * 31.5 | 0, 2, 2); } }
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(x, y, 28, 0, 7); g.clip(); g.fillStyle = this.sea(4); g.fillRect(x - 30, y - 30, 60, 60); g.drawImage(me(0), x - 27, y - 28, 54, 54); g.restore(); g.drawImage(this.ring, x - 40, y - 40);
    for (const l of this.links) { const tx = x - 24 + l.px * 3, ty = y - 25 + l.py * 3, k = Math.min(1, l.t / 18), hx = X(s.x), hy = Y(s.y) - 10; if (l.t < 30) { const px = X(l.x), py = Y(l.y); g.globalAlpha = 1 - l.t / 30; for (let i = 0; i < 26; i++) { const q = i / 26; if (q > k) break; g.fillStyle = i & 1 ? '#fff' : l.c; const bend = Math.sin(q * Math.PI) * 26; g.fillRect(px + (tx - px) * q | 0, (py + (ty - py) * q | 0) - (bend | 0), 2, 2); } g.globalAlpha = 1; } if (l.t > 12 && l.t >> 2 & 1) { g.fillStyle = '#fff'; g.fillRect(tx - 1, ty - 1, 5, 5); g.fillRect(hx - 8 + (s.face < 0 ? 15 - l.px : l.px), hy + l.py, 2, 2); } }
  }
  /** 下の帯。メモリの64枚を、小さな絵として並べる */
  strip() {
    const { g, W, H, s } = this, y = H - STRIP, at = s.x / ROOM, x0 = this.stripX = Math.round(Math.max(Math.min(0, W - COUNT * PITCH - 8), Math.min(0, W * (this.free ? .7 : .5) - at * PITCH))) + 4, pop = this.pop ? 1 : 0; g.fillStyle = '#1c0a2e'; g.fillRect(0, y, W, STRIP); g.fillStyle = '#ffffff22'; g.fillRect(0, y, W, 1);
    for (let n = 1; n <= COUNT; n++) { const x = x0 + (n - 1) * PITCH; if (x < -PITCH || x > W) continue; const here = n === roomAt(s.x), k = sectionOf(n); g.fillStyle = here ? '#ffffff' : k.color; g.fillRect(x, y + 3, 18, 18); g.fillStyle = css(mix(palette(palNo(n)).low, [20, 6, 40], .35)); g.fillRect(x + 1, y + 4, 16, 16); g.drawImage(small(n), x + 1, y + 4 - (here ? pop : 0)); g.fillStyle = k.color; g.fillRect(x, y + 21, 18, 2); const w = miniW(n); mini(g, n, x + 9 - (w >> 1), y + 24, here ? '#fff' : '#a08ac0'); if (n === SEA) for (let j = 0; j < 27; j++) { g.fillStyle = j >> 1 & 1 ? '#ff4f6a' : '#fff3e0'; g.fillRect(x + 18, y + 2 + j, 2, 1); } }
    const m = x0 + at * PITCH - 1 | 0; g.fillStyle = GOLD; g.fillRect(m - 2, y - 3, 5, 2); g.fillRect(m - 1, y - 1, 3, 1); g.fillRect(m, y, 1, 3);
  }
  /** 画面の座標が帯の何番の上か */
  pick(x, y) { x /= this.k; y /= this.k; if (y < this.H - STRIP) return 0; const n = Math.floor((x - this.stripX) / PITCH) + 1; return n >= 1 && n <= COUNT ? n : 0; }
}
