// 4096バイトのメモリ1本。64バイトずつ、64枚の「海」に区切られる
// 海も、生きものも、曲も、色も、主人公も、全部ここから読む。書きかえれば、すべてに効く
import { SEAS, CRAB, CRAB2, FISH, JELLY, UNUSED, SELF, LEGS } from './pictures.mjs';
export const SEA = 8, SIZE = 64, COUNT = 64, SELF_NO = 36, LEGS_NO = 37;

/** 何番から何番に、何が入っているか */
export const SECTIONS = [
  { id: 'sea', from: 1, to: 8, color: '#2ec4c8', name: ['海の地形', 'Seas'] },
  { id: 'creature', from: 9, to: 12, color: '#ff7a4a', name: ['生きものの絵', 'Creatures'] },
  { id: 'music', from: 13, to: 20, color: '#8a5cf0', name: ['曲', 'Music'] },
  { id: 'text', from: 21, to: 24, color: '#4ac0ff', name: ['ことば', 'Words'] },
  { id: 'unused', from: 25, to: 35, color: '#ff9ac0', name: ['使われなかった絵', 'Unused art'] },
  { id: 'self', from: 36, to: 37, color: '#ffc02e', name: ['主人公の絵', 'You'] },
  { id: 'font', from: 38, to: 47, color: '#3ad8a0', name: ['文字の絵', 'Font'] },
  { id: 'color', from: 48, to: 49, color: '#ff5a5a', name: ['色', 'Colors'] },
  { id: 'ridge', from: 50, to: 52, color: '#5a8af0', name: ['遠い海底の形', 'Far ridges'] },
  { id: 'empty', from: 53, to: 64, color: '#8a80a8', name: ['未使用', 'Empty'] },
];
export const sectionOf = n => SECTIONS.find(s => n <= s.to) ?? SECTIONS.at(-1);
export const AT = Object.fromEntries(SECTIONS.map(s => [s.id, (s.from - 1) * SIZE]));
/** 海の番号から番地へ。1〜8かどうかは、ここでは確かめない */
export const address = n => (n - 1) * SIZE;
export const inRange = n => n >= 1 && n <= SEA;

/** 文字コード。0〜9、A〜Z の次の36が空白 */
export const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ -!.', BLANK = 36;

/** 8×8マスを16バイトに。前の8バイトが色の下の桁、後ろの8バイトが上の桁 */
const tile = rows => [0, 1].flatMap(p => rows.map(r => Array.from(r).reduce((b, c) => b << 1 | (+c >> p & 1), 0)));
const picture = rows => { const a = rows.map(r => r.replaceAll('.', '0')); return [0, 8].flatMap(x => [0, 8].flatMap(y => tile(a.slice(y, y + 8).map(r => r.slice(x, x + 8))))); };
const hex = s => s.match(/../g).map(v => parseInt(v, 16));

// 曲。1バイトが1音。下4ビットが高さ（0は休み）、上4ビットが和音
const SONG = [
  ['4006080706004000', 1], ['5006070600050000', 2], ['3005060500030400', 3], ['4004050700000000', 4],
  ['4006080706004000', 1], ['8009080706050000', 2], ['5006050403000200', 3], ['3004000000000000', 4],
  ['9080700080060000', 3], ['7060500060040000', 4], ['8070600070050000', 6], ['5060800060050000', 2],
  ['3050600050030000', 5], ['4050700090070000', 4], ['8070605060403020', 3], ['1000000040000000', 1],
  ['5608065035605030', 2], ['3506053013503010', 3], ['4608064024604020', 1], ['5680865068086500', 2],
  ['3568653035606530', 3], ['4579754045707540', 4], ['68a9860068906800', 1], ['5653500000000000', 2],
  ['a098a086a0986000', 3], ['9078907597805000', 4], ['8068a08680685000', 6], ['5068508653203000', 2],
  ['3050305060503000', 5], ['5070507090705000', 4], ['a090806080605040', 3], ['4000600080000000', 1],
];
const WORDS = [
  'THE SEA HAS', 'EIGHT ROOMS.', 'THAT IS WHAT', 'THEY TOLD ME.', 'SO WHO IS THIS', 'IN ROOM 36', '', 'IT IS ME.',
  'A CROWN OF DOTS', 'TEN BLOCKS HIGH', 'AND I FEEL', 'TALLER.', 'NIGHT WAS ONLY', 'THREE BITS.', 'GOOD MORNING', 'SEA.',
];
// 5×7の文字。1行を2桁で表す
const FONT = ('0e11131519110e 040c040404040e 0e11010204081f 1f02040201110e 02060a121f0202 1f101e0101110e 0608101e11110e 1f010204080808 0e11110e11110e 0e11110f01020c '
  + '0e1111111f1111 1e11111e11111e 0e11101010110e 1c12111111121c 1f10101e10101f 1f10101e101010 0e11101711110f 1111111f111111 0e04040404040e 0702020202120c 11121418141211 1010101010101f 111b1515111111 11111915131111 '
  + '0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 1111110a040404 1f01020408101f '
  + '00000000000000 0000001f000000 04040404040004 00000000000c0c').split(' ');
/** 8組の色。海の上・中・底、マスの2色、最後の1バイトが夜の暗さ */
const COLOR = [
  'b8fff018c0cc0a6a9eff7f6effd24a40', 'd4ffb02cb890085a68ffa83affec8a00', '8ae0ff2a7ae81c2c86ff7ac8ffd24a00', 'ffe6a8ff9468963c84ffe45afff4c040',
  'ffd09aff5c8a7a1c80ffc93affe45a00', 'd8b8ff8652ee2c1478c090ffffd24a00', 'a0fff018a0b8122868ff5a8afff6d040', 'fff4b8ffa838a82c40ff7a3affffff00',
];
const ridge = () => Array.from({ length: 192 }, (_, i) => Math.round(110 + 60 * Math.sin(i * Math.PI / 32) + 42 * Math.sin(i * Math.PI / 12 + 1) + 26 * Math.abs(Math.sin(i * Math.PI / 6))));

const PARTS = {
  sea: SEAS.flatMap(picture), creature: [CRAB, CRAB2, FISH, JELLY].flatMap(picture),
  music: SONG.flatMap(([s, c]) => Array.from(s, d => c << 4 | parseInt(d, 16))), text: WORDS.flatMap(s => Array.from(s.padEnd(16), c => CHARS.indexOf(c))),
  unused: UNUSED.flatMap(picture), self: [SELF, LEGS].flatMap(picture),
  font: FONT.flatMap(g => { const a = [...hex(g).map(v => v << 2), 0]; return [...a, ...a.map((v, y) => (y ? a[y - 1] >> 1 : 0) & ~v)]; }), color: COLOR.flatMap(hex), ridge: ridge(),
};
const FACTORY = new Uint8Array(COUNT * SIZE).fill(255);
for (const [id, d] of Object.entries(PARTS)) { const s = SECTIONS.find(q => q.id === id); if (d.length !== (s.to - s.from + 1) * SIZE || d.some(v => !(v >= 0 && v < 256))) throw new Error(`${id}: ${d.length} バイト`); FACTORY.set(d, AT[id]); }

/** いま動いているメモリ。version は書きかえるたびに増える */
export const ROM = Uint8Array.from(FACTORY);
export const state = { version: 0 };
export const reset = () => { ROM.set(FACTORY); state.version++; };

/** n番の (x, y) のマスは、どのバイトのどのビットか */
export const locate = (n, x, y) => ({ low: address(n) + (x >> 3) * 32 + (y >> 3) * 16 + (y & 7), bit: 7 - (x & 7) });
export function get(n, x, y) { const { low, bit } = locate(n, x, y); return ROM[low] >> bit & 1 | (ROM[low + 8] >> bit & 1) << 1; }
export const original = (n, x, y) => { const { low, bit } = locate(n, x, y); return FACTORY[low] >> bit & 1 | (FACTORY[low + 8] >> bit & 1) << 1; };
export function set(n, x, y, v) { const { low, bit } = locate(n, x, y), m = 1 << bit; ROM[low] = ROM[low] & ~m | (v & 1) << bit; ROM[low + 8] = ROM[low + 8] & ~m | (v >> 1) << bit; state.version++; }

/** 8組の色から1組を読む */
export function palette(i) { const a = AT.color + i * 16, c = k => [...ROM.slice(a + k * 3, a + k * 3 + 3)]; return { top: c(0), mid: c(1), low: c(2), b2: c(3), b3: c(4) }; }
/** 夜の暗さを持つ3つのビット。[番号, x, y] */
export const NIGHT = [[48, 1, 7], [48, 9, 15], [49, 9, 7]];
export const night = () => (ROM[AT.color + 15] + ROM[AT.color + 63] + ROM[AT.color + 111]) / 192;
