// 自動操縦。タイトル画面、テスト、画像の書き出しで使う
import { CELL, CROWN, ROOM, SHELLS, cell, hard, roomAt } from './core.mjs';
import { NIGHT, SELF_NO, get } from './rom.mjs';
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** 壊せるマスは遠回り5歩ぶんとみなして、いちばん早い道を探す */
function route(s, tx, ty, wall) {
  const x0 = Math.floor(s.x / CELL), y0 = Math.floor(s.y / CELL), left = Math.min(x0, tx) - 6, w = Math.abs(tx - x0) + 13, id = (x, y) => (y * w) + x - left, cost = new Map([[id(tx, ty), 0]]), open = [[0, tx, ty]];
  while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [c, x, y] = open.splice(m, 1)[0]; if (c > cost.get(id(x, y))) continue; if (x === x0 && y === y0) break; const here = cell(x, y) ? wall : 1; for (const [a, b] of N4) { const u = x + a, v = y + b; if (u < Math.max(0, left) || u >= left + w || v < 0 || v > 15 || hard(u, v)) continue; const q = c + here; if (q < (cost.get(id(u, v)) ?? 1e9)) { cost.set(id(u, v), q); open.push([q, u, v]); } } }
  let best = null; for (const [a, b] of N4) { const u = x0 + a, v = y0 + b, c = (cost.get(id(u, v)) ?? 1e9) + (cell(u, v) ? wall : 1); if (v >= 0 && v < 16 && (!best || c < best.c)) best = { c, x: u, y: v }; } return best;
}
/** マス (tx,ty) へ向かう入力。途中のマスは突進で壊す */
export function toward(s, tx, ty, wall = 5) {
  const x0 = Math.floor(s.x / CELL), y0 = Math.floor(s.y / CELL), n = x0 === tx && y0 === ty ? { x: tx, y: ty } : route(s, tx, ty, wall); if (!n) return {};
  const dx = (n.x + .5) * CELL - s.x, dy = (n.y + .5) * CELL - s.y, d = Math.hypot(dx, dy) || 1, block = cell(n.x, n.y);
  if (block) { const ox = n.x === x0 ? (x0 + .5) * CELL - s.x : 0, oy = n.y === y0 ? (y0 + .5) * CELL - s.y : 0; if (Math.abs(ox) + Math.abs(oy) > 3) return { ax: ox / 3, ay: oy / 3 }; return { ax: n.x - x0, ay: n.y - y0, dash: !s.held.dash && !s.cool }; }
  return { ax: dx / Math.max(4, d), ay: dy / Math.max(4, d) };
}
export function bot() {
  let wait = 0;
  return s => {
    if (s.fly || s.stun) return {}; const id = s.stage.id;
    if (id === 'race') { const k = s.plates.findLastIndex(n => n === 36), q = SHELLS[k < 0 ? 0 : k]; const i = toward(s, Math.floor(q.x / CELL), Math.floor(q.y / CELL), 7); if (!s.cool && !s.held.dash && !i.dash && i.ax > .9) i.dash = true; return i; }
    if (id === 'crown') {
      const todo = CROWN.filter(([x, y]) => !get(SELF_NO, x, y)); if (!todo.length) return {};
      if (s.stock[2] < todo.length && !(s.stock[2] && roomAt(s.x) === 36)) { let b = null; for (let Y = 0; Y < 8; Y++) for (let X = 34 * 16; X < 35 * 16; X++) if (cell(X, Y) === 2) { const d = Math.hypot((X + .5) * CELL - s.x, (Y + .5) * CELL - s.y); if (!b || d < b.d) b = { X, Y, d }; } if (b) return toward(s, b.X, b.Y); }
      if (s.stock[2]) { const [x, y] = todo.at(-1), low = todo[0], g = low[1] === 2 ? low : [x, y]; const X = 35 * 16 + g[0], d = Math.hypot((X + .5) * CELL - s.x, (g[1] + .5) * CELL - s.y); s.hold = 2; if (d < 30) { if (++wait % 9 === 0) return { act: true }; return {}; } return toward(s, X, 0, 30); }
      return {};
    }
    if (id === 'dawn') { const b = NIGHT.find(q => get(...q)); return b ? toward(s, (b[0] - 1) * 16 + b[1], b[2]) : {}; }
    return {};
  };
}
