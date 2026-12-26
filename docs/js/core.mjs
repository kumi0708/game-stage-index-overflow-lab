// 泳ぎ、壊す・置く、ステージ。画面にも音にも依存しない
import { BLANK, COUNT, NIGHT, SEA, SELF_NO, get, inRange, reset, sectionOf, set } from './rom.mjs';
export const CELL = 14, ROOM = CELL * 16, DEPTH = ROOM, WIDTH = ROOM * COUNT, R = 5.5, FLIGHT = 190;
export const roomAt = x => Math.max(1, Math.min(COUNT, Math.floor(x / ROOM) + 1));
/** 海ぜんたいを1枚のマス目とみなす。X は 0〜1023、Y は 0〜15 */
export const cell = (X, Y) => X < 0 || X >= COUNT * 16 || Y < 0 || Y > 15 ? 0 : get((X >> 4) + 1, X & 15, Y);
/** 1〜8番の岩だけは壊れない */
export const hard = (X, Y) => X >> 4 < SEA && cell(X, Y) === 1;
export const FENCE = SEA * ROOM;

/** 自分の頭にのせる王冠。36番のマスの位置 */
export const CROWN = [[5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [5, 1], [7, 1], [8, 1], [10, 1]];
export const SHELLS = [46, 118, 190].map(x => ({ x: ROOM * 2 + x, y: DEPTH - CELL - 14 }));
const LEFTOVER = [BLANK, 5, BLANK], PROPER = [4, 3, 2]; // 番号が書かれる前と後
const CRAB_V = 1.7, WRITE = 55;
export const crownDone = () => CROWN.every(([x, y]) => get(SELF_NO, x, y) === 2);

export const STAGES = [
  { id: 'race', name: ['番号のない貝', 'The Unnumbered Shell'], x: 34, y: 90, race: true, goal: { text: ['カニが番号を書く前に、貝へ飛びこむ', 'Dive into a shell before the crab numbers it'], now: s => +(s.arrived === SELF_NO), max: 1 } },
  { id: 'crown', name: ['大きなぼく', 'The Giant Me'], x: ROOM * 34 - 60, y: 60, bugs: 2, goal: { text: ['金を集めて、大きな自分に王冠をのせる', 'Gather gold and crown the giant you'], now: () => CROWN.filter(([x, y]) => get(SELF_NO, x, y) === 2).length, max: CROWN.length } },
  { id: 'dawn', name: ['夜は3ビット', 'Night Is Three Bits'], x: ROOM * 37 + 20, y: 110, dark: true, jelly: 7, goal: { text: ['文字の海を抜けて、夜のビットを3つ壊す', 'Cross the letters and break the three bits of night'], now: () => NIGHT.filter(b => !get(...b)).length, max: 3 } },
  { id: 'free', name: ['自由な海', 'Open Water'], free: true, x: ROOM * 35 + 20, y: 30, jelly: 0 },
];
const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** keep なら、書きかえたメモリのまま始める */
export function start(stage, keep) {
  if (!keep) reset();
  return {
    stage, x: stage.x, y: stage.y, vx: 0, vy: 0, dx: 1, dy: 0, face: 1, t: 0, dash: 0, cool: 0, stun: 0, stock: [0, 0, 0, 0], hold: 2, broken: 0, placed: 0, combo: 0, comboT: 0, fly: null, arrived: 0, done: 0, rep: 0, check: false, held: {}, rand: rng(9),
    plates: stage.race ? [...LEFTOVER] : null, crab: stage.race ? { x: 14, t: 0, done: 0 } : null,
    bugs: Array.from({ length: stage.bugs ?? 0 }, (_, i) => ({ X: 35 * 16 + (i ? 14 : 2), Y: i ? 0 : 3, t: 0, dead: 0 })),
    jelly: Array.from({ length: stage.jelly ?? 0 }, (_, i) => ({ x: ROOM * (37.75 + i * 1.5), p: i * 2.1 })),
  };
}
/** 8番の境目は、範囲チェックがあるときと、物語の中では閉じている */
export const fenced = s => !s.stage.free || s.check;

/** n番の海へ。ここで n を確かめないことが、すべての始まり */
export function warp(s, n) {
  if (s.fly) return null;
  if (s.check && !inRange(n)) return { type: 'blocked', n };
  s.fly = { from: s.x, to: (n - .5) * ROOM, n, t: 0, y: s.y }; return { type: 'fly', n, out: !inRange(n) };
}
const hits = (s, x, y) => { const out = []; for (let X = Math.floor((x - R) / CELL); X <= Math.floor((x + R) / CELL); X++) for (let Y = Math.floor((y - R) / CELL); Y <= Math.floor((y + R) / CELL); Y++) if (cell(X, Y)) { const qx = Math.max(X * CELL, Math.min((X + 1) * CELL, x)), qy = Math.max(Y * CELL, Math.min((Y + 1) * CELL, y)); if ((qx - x) ** 2 + (qy - y) ** 2 < R * R) out.push([X, Y]); } return out; };
/** 進めなければ角をすべるように押しもどす */
function slide(s) {
  for (let k = 0; k < 3; k++) for (const [X, Y] of hits(s, s.x, s.y)) {
    const qx = Math.max(X * CELL, Math.min((X + 1) * CELL, s.x)), qy = Math.max(Y * CELL, Math.min((Y + 1) * CELL, s.y)); let nx = s.x - qx, ny = s.y - qy, d = Math.hypot(nx, ny);
    if (!d) { nx = s.x - (X + .5) * CELL; ny = s.y - (Y + .5) * CELL; d = Math.hypot(nx, ny) || 1; s.x += nx / d * 2; s.y += ny / d * 2; continue; }
    s.x += nx / d * (R - d + .01); s.y += ny / d * (R - d + .01); const v = (s.vx * nx + s.vy * ny) / d; if (v < 0) { s.vx -= v * nx / d; s.vy -= v * ny / d; }
  }
}
function smash(s, X, Y, ev) { const v = cell(X, Y), n = (X >> 4) + 1; set(n, X & 15, Y, 0); s.stock[v]++; s.hold = v; s.broken++; s.combo = s.comboT ? s.combo + 1 : 1; s.comboT = 70; ev.push({ type: 'break', n, x: X & 15, y: Y, X, Y, v, combo: s.combo, id: sectionOf(n).id }); }

/** 置く先。王冠の予定地が近ければそこへ、なければ目の前へ */
export function aim(s) {
  if (s.stage.id === 'crown') { let best = null; for (const [x, y] of CROWN) if (!get(SELF_NO, x, y)) { const d = Math.hypot((35 * 16 + x + .5) * CELL - s.x, (y + .5) * CELL - s.y); if (d < 34 && (!best || d < best.d)) best = { X: 35 * 16 + x, Y: y, d }; } if (best) return best; }
  const X = Math.floor((s.x + s.dx * 15) / CELL), Y = Math.floor((s.y + s.dy * 15) / CELL); return Y >= 0 && Y < 16 && X >= 0 && X < COUNT * 16 && !cell(X, Y) ? { X, Y } : null;
}
function place(s, ev) {
  if (s.stage.id === 'crown') s.hold = 2; // 王冠に使えるのは金だけ
  else if (!s.stock[s.hold]) s.hold = s.stock.findIndex((n, i) => i && n); if (s.hold < 1 || !s.stock[s.hold]) { s.hold = 2; return ev.push({ type: 'empty' }); }
  const a = aim(s); if (!a || s.stage.race) return; const n = (a.X >> 4) + 1; s.stock[s.hold]--; s.placed++; set(n, a.X & 15, a.Y, s.hold); ev.push({ type: 'place', n, x: a.X & 15, y: a.Y, X: a.X, Y: a.Y, v: s.hold, id: sectionOf(n).id }); slide(s);
}

export function step(s, i = {}) {
  const ev = []; s.t++;
  if (s.fly) { const f = s.fly, k = Math.max(0, Math.min(1, (f.t++ - 26) / (FLIGHT - 46))), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, was = s.x; s.x = f.from + (f.to - f.from) * e; s.y = f.y + (60 - f.y) * Math.min(1, f.t / 40) + Math.sin(f.t * .1) * 5; if (f.t > FLIGHT - 40) s.y += (14 - s.y) * (f.t - FLIGHT + 40) / 40; if ((was - FENCE) * (s.x - FENCE) < 0) ev.push({ type: 'crash' }); s.face = f.to < f.from ? -1 : 1;
    if (f.t >= FLIGHT) { s.fly = null; s.arrived = f.n; s.x = f.to; s.vx = s.vy = 0; slide(s); ev.push({ type: 'arrive', n: f.n }); if (cleared(s)) s.done = s.t; } s.held = { ...i }; return ev; }
  if (s.stun) s.stun--; let dx = (i.r ? 1 : 0) - (i.l ? 1 : 0), dy = (i.d ? 1 : 0) - (i.u ? 1 : 0); if (i.ax !== undefined) { dx = i.ax; dy = i.ay; } const m = Math.hypot(dx, dy); if (m > .2) { dx /= Math.max(1, m); dy /= Math.max(1, m); const l = Math.hypot(dx, dy); s.dx = dx / l; s.dy = dy / l; if (Math.abs(dx) > .2) s.face = Math.sign(dx); } else dx = dy = 0;
  if (s.cool) s.cool--; if (s.comboT) s.comboT--; if (s.stun) dx = dy = 0;
  if (i.dash && !s.held.dash && !s.cool && !s.stun) { s.dash = 12; s.cool = 24; s.vx = s.dx * 5.6; s.vy = s.dy * 5.6; ev.push({ type: 'dash' }); }
  if (s.dash) s.dash--; else { s.vx = (s.vx + dx * .24) * .9; s.vy = (s.vy + dy * .24 + (m > .2 ? 0 : .012)) * .9; }
  // 1コマを細かく分けて進む。突進中は、ぶつかったマスを壊す
  for (let k = 0; k < 3; k++) {
    s.x += s.vx / 3; s.y += s.vy / 3; if (s.dash) { // 岩にも触れているときは、壊せるマスを先に壊す
      const all = hits(s, s.x + s.dx * 2, s.y + s.dy * 2), soft = all.filter(([X, Y]) => !hard(X, Y)); for (const [X, Y] of soft) { smash(s, X, Y, ev); s.vx *= .93; s.vy *= .93; }
      if (all.length && !soft.length) { ev.push({ type: 'clang' }); s.dash = 0; s.vx *= -.4; s.vy *= -.4; }
    } slide(s);
    s.y = Math.max(R, Math.min(DEPTH - R, s.y)); s.x = Math.max(R, Math.min(WIDTH - R, s.x)); if (fenced(s)) { if (s.x < FENCE && s.x > FENCE - R - 2 || s.x < FENCE && s.x + s.vx > FENCE) s.x = FENCE - R - 2; else if (s.x >= FENCE && s.x < FENCE + R + 2) s.x = FENCE + R + 2; }
  }
  s.rep = i.act ? s.rep + 1 : 0; if (s.rep % 11 === 1) place(s, ev); // 押し続けると、続けて置く

  const c = s.crab; if (c && c.done < 3) { // カニは近い貝から順に番号を書く
    const goal = SHELLS[c.done].x - 16; if (c.x < goal) c.x += CRAB_V; else if (++c.t > WRITE) { s.plates[c.done] = PROPER[c.done]; ev.push({ type: 'write', k: c.done, n: PROPER[c.done] }); c.done++; c.t = 0; }
  }
  if (s.plates) SHELLS.forEach((q, k) => { if (!s.fly && Math.hypot(s.x - q.x, s.y - q.y) < 17) { ev.push({ type: 'enter', k }); ev.push(warp(s, s.plates[k])); } });
  if (!cleared(s)) for (const b of s.bugs) { // バグ。36番をはい回り、王冠を1マスずつ食べる
    if (b.dead) { b.dead--; continue; } const bx = (b.X + .5) * CELL, by = (b.Y + .5) * CELL;
    if (Math.hypot(s.x - bx, s.y - by) < 13) { if (s.dash) { b.dead = 1500; ev.push({ type: 'squash', X: b.X, Y: b.Y }); continue; } if (!s.stun) { s.stun = 28; s.vx = (s.x < bx ? -1 : 1) * 3; s.vy = -2; if (s.stock[2]) s.stock[2]--; ev.push({ type: 'ouch' }); } }
    if (b.full) b.full--; else if (++b.t % 30 === 0) { const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], prey = CROWN.filter(([x, y]) => get(SELF_NO, x, y) === 2).map(([x, y]) => [35 * 16 + x, y]), near = prey.sort((a, q) => Math.hypot(a[0] - b.X, a[1] - b.Y) - Math.hypot(q[0] - b.X, q[1] - b.Y))[0]; let [ax, ay] = D[s.rand() * 4 | 0]; if (near && s.rand() < .6) { const ex = near[0] - b.X, ey = near[1] - b.Y; [ax, ay] = Math.abs(ex) > Math.abs(ey) ? [Math.sign(ex), 0] : [0, Math.sign(ey)]; } b.X = Math.max(35 * 16, Math.min(35 * 16 + 15, b.X + ax)); b.Y = Math.max(0, Math.min(14, b.Y + ay));
      if (CROWN.some(([x, y]) => 35 * 16 + x === b.X && y === b.Y) && get(SELF_NO, b.X & 15, b.Y)) { set(SELF_NO, b.X & 15, b.Y, 0); b.full = 150; ev.push({ type: 'eat', X: b.X, Y: b.Y }); } }
  }
  for (const j of s.jelly) { const y = jellyY(j, s.t); if (!s.stun && Math.hypot(s.x - j.x, s.y - y) < 13) { s.stun = 40; s.dash = 0; s.vx = (s.x < j.x ? -1 : 1) * 3; s.vy = (s.y < y ? -1 : 1) * 1.5; ev.push({ type: 'ouch' }); } }
  if (!s.done && cleared(s)) s.done = s.t; s.held = { ...i }; return ev;
}
export const jellyY = (j, t) => 112 + Math.sin(t * .017 + j.p) * 88;
export const cleared = s => !!s.stage.goal && !s.fly && s.stage.goal.now(s) >= s.stage.goal.max;
/** 番号が書かれた貝に入り、ふつうの海へ着いてしまった */
export const failed = s => !!s.stage.race && !s.fly && s.arrived > 0 && s.arrived !== SELF_NO;
