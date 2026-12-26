// README 用の図を、日本語版と英語版の SVG で書き出す。絵の部分は、ゲームと同じメモリを読んで描く
import { writeFileSync } from 'node:fs';
import { SECTIONS, get, locate, ROM, SELF_NO } from '../docs/js/rom.mjs';
import { SETTINGS } from '../docs/js/field.mjs';
const P = '#fff6e6', K = '#2a1038', T = '#0e8a9a', H = '#e02a68', G = '#ffc02e', M = '#6a5480', L = '#dcc8c0', W = '#fffdf8', V = '#5a2a80';
const F = `font-family="'Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',Arial,sans-serif"`;
const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.z ?? 17}" fill="${o.c ?? K}" text-anchor="${o.a ?? 'start'}" font-weight="${o.b ? 700 : 400}">${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`, mid = (x, y, s, o = {}) => tx(x, y, s, { a: 'middle', ...o });
const box = (x, y, w, h, f = 'none', s = 'none', q = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="2.5" ${q}/>`, line = (d, c = K, w = 2.5, q = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${q}/>`;
const ID = { [K]: 'k', [H]: 'h', [T]: 't' }, arrow = (d, c = K, w = 2.5) => line(d, c, w, `marker-end="url(#${ID[c]})"`);
const svg = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}" ${F}><defs>${Object.entries(ID).map(([c, i]) => `<marker id="${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${c}"/></marker>`).join('')}</defs>${box(0, 0, w, h, P)}${body}</svg>\n`;
const col = (n, v, y) => n === SELF_NO ? ['', '#3a1a58', y > 11 ? '#f2453e' : '#ffc02e', y > 11 ? '#ffe2a0' : '#fff0dc'][v] : ['', '#4a5a9a', '#ff7f6e', '#ffd24a'][v];
/** 海 n を、1マス k の大きさで描く */
const art = (n, x0, y0, k, bg) => { let o = box(x0, y0, 16 * k, 16 * k, bg); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = get(n, x, y); if (v) o += `<rect x="${x0 + x * k}" y="${y0 + y * k}" width="${k + .3}" height="${k + .3}" fill="${col(n, v, y)}"/>`; } return o; };
/** 番号の札。空白なら何も書かない */
const sign = (x, y, s, w = 54) => box(x, y, w, w, W, K, 'rx="4"') + (s ? mid(x + w / 2, y + w * .72, s, { z: w * .62, b: 1, c: H }) : '');

for (const Lg of ['ja', 'en']) {
  const t = (a, b) => (Lg === 'ja' ? a : b), save = (n, s) => writeFileSync(new URL(`../docs/images/${n}-${Lg}.svg`, import.meta.url), s);

  // 1. 番号が書かれる前と後
  { const o = [arrow('M60 150H930', K, 3), tx(872, 182, t('時間', 'time'), { c: M })]; [36, 5, 36].forEach((n, i) => o.push(sign(90 + i * 66, 60, n === 36 ? '' : n), mid(117 + i * 66, 138, n, { c: n === 36 ? H : M, b: n === 36 }))); [4, 3, 2].forEach((n, i) => o.push(sign(660 + i * 66, 60, n), mid(687 + i * 66, 138, n, { c: M }))); o.push(tx(90, 42, t('まだ誰も書いていない（残り値）', 'Not written yet (leftovers)'), { b: 1 }), tx(660, 42, t('カニが書いた後', 'After the crab writes'), { b: 1 }));
    o.push(box(380, 72, 220, 44, T, 'none', 'rx="6"'), mid(490, 100, t('カニが 4・3・2 を書く', 'Crab writes 4, 3, 2'), { c: '#fff', b: 1 }), arrow('M156 158V222', H, 3), arrow('M753 158V222', T, 3));
    o.push(box(60, 230, 380, 92, '#ffe0ea', H, 'rx="8"'), tx(80, 264, t('ここで入ると、行き先は36番', 'Enter here and you go to No. 36'), { b: 1, z: 20, c: H }), tx(80, 298, t('海は8番までなので、範囲の外', 'Only eight seas exist: out of bounds')), box(570, 230, 360, 92, '#dff6f6', T, 'rx="8"'), tx(590, 264, t('ここで入ると、2・3・4番の海', 'Enter here for seas 2, 3, or 4'), { b: 1, z: 20, c: T }), tx(590, 298, t('ふつうの海。やり直し', 'A normal sea. Try again')));
    save('fig-race', svg(960, 346, t('カニが番号を書く前に入ると、残っていた36が行き先になる', 'Entering before the crab writes uses the leftover 36'), o.join(''))); }

  // 2. 1本の配列と、番地の計算
  { const X = n => 40 + (n - 1) * 13.75, o = [tx(40, 40, t('4096バイトの配列（64バイト × 64枚）', 'One array of 4096 bytes (64 bytes × 64 pages)'), { b: 1 })]; SECTIONS.forEach((s, i) => { const w = (s.to - s.from + 1) * 13.75, cx = X(s.from) + w / 2, up = i % 2 || !i; o.push(box(X(s.from), 100, w - 1.5, 62, s.color)); const nm = t(s.name[0], s.name[1]); o.push(line(`M${cx} ${up ? 98 : 164}V${up ? 88 : 176}`, M, 1.5), mid(cx, up ? 80 : 194, nm, { z: 15 })); }); for (const n of [1, 9, 36, 64]) o.push(mid(X(n) + 7, 137, n, { b: 1, z: n === 36 ? 15 : 14 }));
    o.push(line(`M${X(9) - 1} 90V210`, H, 4, 'stroke-dasharray="7 5"'), tx(X(9) + 6, 226, t('海はここまで', 'Seas end here'), { c: H, b: 1 }));
    o.push(box(40, 252, 400, 60, '#dff6f6', T, 'rx="8"'), mid(240, 289, '(3 − 1) × 64 = 128', { z: 23, b: 1 }), arrow(`M130 250C130 216 ${X(3) + 7} 230 ${X(3) + 7} 168`, T, 3), box(500, 252, 420, 60, '#ffe0ea', H, 'rx="8"'), mid(710, 289, '(36 − 1) × 64 = 2240', { z: 23, b: 1 }), arrow(`M600 250C600 220 ${X(36) + 7} 232 ${X(36) + 7} 168`, H, 3));
    save('fig-address', svg(960, 334, t('番号から番地を計算すると、36番は主人公の絵に当たる', 'The address of No. 36 lands on the player sprite'), o.join(''))); }

  // 3. 2枚のビットを足して4色にする
  { const y = 4, a = ROM[locate(SELF_NO, 0, y).low], b = ROM[locate(SELF_NO, 0, y).low + 8], S = 46, X0 = 250, o = [], row = (yy, f, name, sub) => { o.push(tx(24, yy + 22, name, { b: 1 }), tx(24, yy + 43, sub, { c: M, z: 15 })); for (let i = 0; i < 8; i++) o.push(f(i, X0 + i * S, yy)); }, bits = (v, c) => (i, x, yy) => box(x, yy, S - 5, S - 5, v >> 7 - i & 1 ? c : '#efe2dc', L) + mid(x + 20, yy + 28, v >> 7 - i & 1, { c: v >> 7 - i & 1 ? '#fff' : M, b: 1, z: 20 });
    row(36, bits(a, T), t(`${locate(SELF_NO, 0, y).low}番地`, `Byte ${locate(SELF_NO, 0, y).low}`), t('色番号の下の桁', 'low bit of the color')); row(100, bits(b, H), t(`${locate(SELF_NO, 0, y).low + 8}番地`, `Byte ${locate(SELF_NO, 0, y).low + 8}`), t('色番号の上の桁', 'high bit of the color')); o.push(line('M24 158H620', L)); row(176, (i, x, yy) => { const v = get(SELF_NO, i, y); return box(x, yy, S - 5, S - 5, v ? col(SELF_NO, v, y) : '#ff9ab0', K) + mid(x + 20, yy + 28, v, { b: 1, z: 20, c: v === 1 ? '#fff' : K }); }, t('できた8マス', 'Eight cells'), t('下 ＋ 上×2', 'low + high × 2'));
    o.push(arrow('M640 196H700', K, 3), art(SELF_NO, 716, 30, 13, '#ff9ab0'), box(716, 30 + y * 13, 104, 13, 'none', K)); o.push(tx(716, 264, t('枠の中が、左の8マス', 'The outlined row is on the left'), { z: 15, c: M }));
    save('fig-planes', svg(960, 284, t('2つのバイトから8マスの色を作る', 'Two bytes make the colors of eight cells'), o.join(''))); }

  // 4. 同じ64バイトを、2つの読み方で使う
  { const o = [art(SELF_NO, 40, 60, 15, '#ff9ab0'), box(40, 60, 240, 240, 'none', K), mid(160, 42, t('海として読む：1マス14ドット', 'Read as a sea: 14 dots per cell'), { b: 1 })]; o.push(box(385, 116, 190, 130, V, 'none', 'rx="10"'), mid(480, 156, t('36番の64バイト', '64 bytes of No. 36'), { c: '#fff', b: 1 })); for (let i = 0; i < 24; i++) o.push(tx(402 + i % 6 * 27, 184 + (i / 6 | 0) * 16, ROM[2240 + i].toString(16).padStart(2, '0'), { z: 13, c: '#ffd9a0' })); o.push(arrow('M383 160H290', K, 3), arrow('M577 160H690', K, 3), box(704, 116, 130, 130, '#9ae8ea', K), art(SELF_NO, 721, 134, 6, '#9ae8ea'), mid(770, 98, t('主人公の絵として読む：1マス1ドット', 'Read as a sprite: 1 dot per cell'), { b: 1, z: 16 }));
    o.push(arrow('M290 276C390 340 440 312 460 256', H, 3), tx(400, 338, t('海のマスを壊す・置く ＝ このバイトに書く', 'Breaking or placing a cell writes these bytes'), { c: H, b: 1 }), tx(704, 276, t('次のコマから姿が変わる', 'You change on the next frame'), { c: M, z: 16 }));
    save('fig-share', svg(960, 362, t('大きな海と小さな主人公は、同じ64バイトを読む', 'The giant sea and the small player read the same 64 bytes'), o.join(''))); }

  // 5. 夜の3ビット
  { const o = []; [[0, 48, 1, 7], [1, 48, 9, 15], [2, 49, 9, 7]].forEach(([i, n, x, y]) => { const X = 40 + i * 212, { low } = locate(n, x, y), at = low + 8; o.push(mid(X + 92, 40, t(`${at}番地`, `Byte ${at}`), { b: 1 })); for (let k = 0; k < 8; k++) { const on = ROM[at] >> 7 - k & 1; o.push(box(X + k * 23, 54, 20, 30, on ? H : '#efe2dc', L), mid(X + k * 23 + 10, 76, on, { c: on ? '#fff' : M, b: 1 })); } o.push(mid(X + 92, 110, '64', { c: H, b: 1 }), arrow(`M${X + 92} 118V148`, K)); }); o.push(line('M132 150H556', K), arrow('M344 150V180', K), box(150, 186, 390, 52, V, 'none', 'rx="8"'), mid(345, 219, t('暗さ ＝ (64 ＋ 64 ＋ 64) ÷ 192', 'darkness = (64 + 64 + 64) / 192'), { c: '#fff', b: 1, z: 19 }));
    [['#14083a', '3'], ['#3a3a78', '2'], ['#5a86a8', '1'], ['#a0f0f0', '0']].forEach(([c, n], i) => o.push(box(690, 40 + i * 52, 80, 44, c, K), tx(786, 69 + i * 52, t(`残り${n}ビット`, `${n} bit${n === '1' ? '' : 's'} left`), { b: n === '0' }))); o.push(arrow('M546 212C610 212 630 150 680 150', K, 3));
    save('fig-night', svg(960, 262, t('色の表にある3つのビットが、夜の暗さを決める', 'Three bits in the color table set the darkness'), o.join(''))); }

  // 6. 文字コード
  { const o = [], cw = 23.5; for (let i = 0; i < 40; i++) { const f = i < 10 ? T : i < 36 ? '#b8a8d0' : i === 36 ? H : G; o.push(box(12 + i * cw, 60, cw - 2, 36, i === 36 ? W : f, i === 36 ? H : 'none'), mid(12 + i * cw + 11, 84, '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ -!.'[i], { b: 1, c: i < 10 ? '#fff' : K }), i % 5 === 0 || i === 36 ? mid(12 + i * cw + 11, 114, i, { z: 13, c: i === 36 ? H : M, b: i === 36 }) : ''); } o.push(tx(12, 42, t('文字コード表：0〜9、A〜Z の次の36が空白', 'Character codes: 0–9, A–Z, then 36 is the blank'), { b: 1 }));
    [['4 − 1', ['4', '−', '1'], 'M'], ['36 − 1', ['', '−', '1'], 'x']].forEach(([s, c], i) => { const x = 60 + i * 450; o.push(tx(x, 178, t(`${s === '4 − 1' ? '4番' : '36番'}の海の1面`, `Sea ${s.split(' ')[0]}, stage 1`), { b: 1 }), tx(x, 210, t('コード ', 'codes ') + (i ? '36, 37, 1' : '4, 37, 1'), { c: M }), arrow(`M${x + 170} 200H${x + 206}`, K, 3)); c.forEach((q, k) => o.push(box(x + 216 + k * 50, 160, 48, 66, '#0e6a92', i && !k ? H : 'none', i && !k ? 'stroke-dasharray="5 4"' : ''), mid(x + 240 + k * 50, 206, q, { c: '#fff', b: 1, z: 36 }))); });
    save('fig-code', svg(960, 250, t('36は空白の文字なので、36−1は−1に見える', '36 is a blank, so 36−1 looks like −1'), o.join(''))); }

  // 7. 10×10の格子と101番目
  { const o = [], S = 26, X0 = 70, Y0 = 50; o.push(box(X0 - 22, Y0, 12, 258, '#2ab8a0'), mid(X0 - 16, 34, '100V', { b: 1, z: 15 })); for (let c = 0; c < 10; c++) for (let r = 0; r < 10; r++) { const n = c * 10 + r + 1; o.push(box(X0 + c * S, Y0 + r * S, S - 2, S - 2, n === 91 ? '#ffd98a' : '#cfeef0', n === 91 ? H : 'none'), mid(X0 + c * S + 12, Y0 + r * S + 17, n, { z: 11 })); } o.push(box(X0 + 262, Y0, 12, 258, '#3a1a78'), mid(X0 + 268, 34, '0V', { b: 1, z: 15 }));
    o.push(tx(390, 76, t('91番の右どなり', 'Right of point 91'), { b: 1, z: 20 }), box(390, 92, 250, 52, '#dff6f6', T, 'rx="8"'), tx(404, 124, t('正しい：電極の 0V', 'Right: the plate, 0 V'), { b: 1, c: T }), box(660, 92, 276, 52, '#ffe0ea', H, 'rx="8"'), tx(674, 124, t('範囲外：91＋10＝101番目', 'Overrun: 91 + 10 = 101'), { b: 1, c: H }));
    o.push(tx(390, 190, t('メモリの並び', 'In memory'), { b: 1 })); for (let i = 0; i < 6; i++) { const x = 390 + i * 91, s = SETTINGS[i - 1]; o.push(box(x, 206, 88, 66, i ? i === 1 ? '#ffb8cc' : '#eadff0' : '#cfeef0', i === 1 ? H : 'none'), mid(x + 44, 232, i ? s[2] : '1–100', { b: 1 }), mid(x + 44, 258, i ? t(s[0], s[1]) : t('電位', 'Voltage'), { z: i && Lg === 'en' ? 12 : 14 }), mid(x + 44, 290, i ? 100 + i : '', { z: 13, c: M })); }
    o.push(arrow('M798 146C798 180 530 170 526 202', H, 3)); save('fig-grid', svg(960, 330, t('100点の次、101番目には温度の293が入っている', 'After 100 points, entry 101 holds a temperature of 293'), o.join(''))); }

  // 8. 1コマの流れ
  { const o = [], B = [[t('入力', 'Input'), t('方向・突進・置く', 'swim, dash, place'), T], ['step()', t('動かす・壊す・置く', 'move, break, place'), V], ['ROM', t('4096バイト', '4096 bytes'), H], [t('描画と音', 'Draw, sound'), t('毎回ここから読む', 'read it every time'), T]]; B.forEach(([a, b, c], i) => { const x = 24 + i * 238; o.push(box(x, 60, 190, 84, c, 'none', 'rx="10"'), mid(x + 95, 96, a, { c: '#fff', b: 1, z: 21 }), mid(x + 95, 124, b, { c: '#fff', z: 15 })); if (i < 3) o.push(arrow(`M${x + 194} 102H${x + 232}`, K, 3)); }); o.push(arrow('M595 150V190H357V150', K, 3), mid(476, 214, t('当たり判定も同じ ROM を読む', 'Collision reads the same ROM')));
    save('fig-loop', svg(960, 236, t('1コマの処理。すべてが同じ配列を読む', 'One frame: everything reads the same array'), o.join(''))); }
}
