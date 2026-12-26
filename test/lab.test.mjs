import test from 'node:test';
import assert from 'node:assert/strict';
import { AT, COUNT, NIGHT, ROM, SELF_NO, address, get, inRange, locate, night, reset, sectionOf, set } from '../docs/js/rom.mjs';
import { CROWN, FENCE, ROOM, STAGES, cleared, failed, start, step, warp } from '../docs/js/core.mjs';
import { bot } from '../docs/js/bot.mjs';
import { create, currents, relax, POINTS } from '../docs/js/field.mjs';
const run = (s, f, max = 9000) => { while (max-- && !cleared(s) && !failed(s)) step(s, f(s)); return s; };

test('メモリは64バイト×64枚の1本の配列', () => { assert.equal(ROM.length, 4096); assert.equal(address(36), 2240); assert.equal(sectionOf(SELF_NO).id, 'self'); });
test('海は1〜8番だけ', () => { assert.deepEqual([0, 1, 8, 9, 36].map(inRange), [false, true, true, false, false]); });
test('1マスの書きかえは、2つのバイトの1ビットずつだけを変える', () => {
  reset(); const was = [...ROM]; set(36, 5, 2, 3); const { low, bit } = locate(36, 5, 2), diff = was.map((v, i) => v ^ ROM[i]).map((v, i) => [i, v]).filter(d => d[1]);
  assert.deepEqual(diff, [[low, 1 << bit], [low + 8, 1 << bit]]); assert.equal(get(36, 5, 2), 3); reset(); assert.deepEqual([...ROM], was);
});
test('すべてのマスで、書いた値がそのまま読める', () => { for (let n = 1; n <= COUNT; n += 7) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = (x + y * 3 + n) & 3; set(n, x, y, v); assert.equal(get(n, x, y), v); } reset(); });
test('夜の深さは3つのビットで決まる', () => { reset(); assert.equal(night(), 1); for (const [n, x, y] of NIGHT) set(n, x, y, 0); assert.equal(night(), 0); reset(); });
test('番号が書かれる前の貝は36番へ、書かれた貝はふつうの海へ', () => {
  const a = run(start(STAGES[0]), bot()); assert.equal(a.arrived, SELF_NO); assert.ok(a.x > FENCE);
  const s = start(STAGES[0]); while (s.crab.done < 3) step(s, {}); assert.deepEqual(s.plates, [4, 3, 2]); s.x = ROOM * 2 + 46; s.y = 196; run(s, () => ({})); assert.ok(failed(s)); assert.equal(s.arrived, 4);
});
test('範囲チェックがあると、36番へは行けない', () => { const s = start(STAGES[3]); s.check = true; assert.equal(warp(s, 36).type, 'blocked'); assert.equal(warp(s, 3).type, 'fly'); });
test('大きな自分に置いた王冠は、小さな自分のデータに入る', () => { const s = run(start(STAGES[1]), bot()); assert.ok(cleared(s)); for (const [x, y] of CROWN) assert.equal(get(SELF_NO, x, y), 2); });
test('クリア後は、バグが王冠を食べない', () => { const s = run(start(STAGES[1]), bot()); for (let i = 0; i < 1200; i++) step(s, {}); assert.ok(cleared(s)); });
test('夜明けまで泳げる', () => { const s = run(start(STAGES[2]), bot()); assert.ok(cleared(s)); assert.ok(s.x > ROOM * 47); });
test('文字も曲も色も、同じ配列の中にある', () => { for (const k of ['music', 'text', 'font', 'color', 'ridge']) assert.ok(AT[k] >= 512 && AT[k] < 4096, k); });
test('100番までなら電流が釣り合い、101番目を読むと崩れる', () => {
  const a = create(), b = create(); for (let i = 0; i < 4000; i++) { relax(a); relax(b, 101); } const [i, o] = currents(a), [p, q] = currents(b);
  assert.ok(Math.abs(i - o) < .01); assert.ok(Math.max(...a.slice(0, POINTS)) < 100); assert.ok(q - p > 200); assert.ok(Math.max(...b.slice(0, POINTS)) > 100);
});
test('岩とサンゴに同時に触れていても、突進でサンゴを壊せる', () => {
  const s = start(STAGES[0]); let n = 0; for (let i = 0; i < 400; i++) n += step(s, { r: true, dash: i % 27 === 0 }).filter(e => e.type === 'break').length; assert.ok(n > 0); assert.ok(s.x > 170, `x=${s.x}`);
});
