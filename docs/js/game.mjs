// 進行と操作
import { FENCE, ROOM, STAGES, cleared, failed, roomAt, start, step, warp } from './core.mjs';
import { AT, ROM, SELF_NO, inRange, night, reset, sectionOf } from './rom.mjs';
import { View } from './view.mjs';
import { canvas, write } from './art.mjs';
import { bot } from './bot.mjs';
import { L } from './i18n.mjs';
import * as audio from './audio.mjs';
const $ = q => document.querySelector(q), KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'dash', KeyX: 'dash', KeyK: 'dash', KeyZ: 'act', KeyE: 'act', Enter: 'act', KeyJ: 'act' };
const FREE = 3, view = new View($('#screen')), keys = {}, read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) ?? d); } catch { return JSON.parse(d); } }, save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
let stage = 1, s, mode = 'title', auto = null, after = 0, active = true, acc = 0, last = 0, hintKey = '', warned = 0, rest = 0;

function begin(i, m = 'play', keep) { stage = i; s = start(STAGES[i], keep); mode = m; auto = m === 'title' ? bot() : null; after = warned = rest = 0; hintKey = ''; view.reset(s); if (m === 'title') { s.x = ROOM * 35 - 20; s.stock[2] = 10; s.bugs.length = 0; } frame(); $('#title').hidden = m !== 'title'; $('#panel').hidden = $('#pad').hidden = $('#stick').hidden = m !== 'play'; $('#result').hidden = true; $('#check').hidden = $('#undo').hidden = !STAGES[i].free; paint(); }
const home = () => begin(1, 'title');
/** タイトルでは、大きな自分を右側に置いて動かさない */
function frame() { view.free = mode === 'title' ? ROOM * 35.5 : 0; view.focus = mode === 'title' && view.W > 260 ? .73 : .5; view.sink = mode === 'title' && view.W <= 260; view.cam = null; }
export function tick(input) {
  if (mode !== 'result') for (const e of step(s, input ?? (auto ? auto(s) : { ...keys }))) emit(e);
  view.tick(); if (mode === 'title') { if (cleared(s) && ++rest > 260) home(); return; } if (mode !== 'play') return; if (warned) warned--;
  audio.music(s.x > FENCE, s.stage.dark ? night() : 0); hud(); if (cleared(s) && after < 90 && after % 9 === 0) view.party(); if ((cleared(s) || failed(s)) && ++after === (stage === 0 && !failed(s) ? 170 : 110)) result();
}
function emit(e) { if (!e) return; view.event(e, s); if (mode === 'play') { audio.play(e); if (e.type === 'blocked') warned = 170; } }
function hint() {
  const st = s.stage, n = roomAt(s.x), k = '<b>Z</b> ', w = sectionOf(n); if (warned) return [L('範囲チェック：1〜8番ではないので、行けない', 'Range check: not 1–8, so you can’t go'), 1];
  if (s.fly) return s.fly.n > 8 ? [L(`${s.fly.n}番へ。海は8番までしかないのに`, `To No. ${s.fly.n}. The seas end at 8`), 1] : L(`${s.fly.n}番の海へ`, `To sea No. ${s.fly.n}`);
  if (failed(s)) return ''; if (st.race) return s.arrived ? [L('36番の海は、自分の絵でできていた', 'Sea 36 is made of your own picture'), 1] : s.crab.done > 2 ? [L('ぜんぶ書かれてしまった　<b>R</b> やり直す', 'All numbered. <b>R</b> to restart'), 1] : L('白い札の貝へ急げ。突進でサンゴを壊せる　<b>スペース</b>', 'Rush to a shell with a blank sign. Dash to break coral <b>Space</b>');
  if (st.id === 'crown') { if (cleared(s)) return [L('小さな自分も、王冠をかぶった', 'The small you wears it too'), 1]; const g = s.stock[2], left = st.goal.max - st.goal.now(s); return !g ? L('左の宝箱へ突進して、金を集める', 'Dash into the chest on the left to gather gold') : g < left && n !== SELF_NO ? L(`金 ${g}個。あと${left - g}個`, `${g} gold, ${left - g} more to go`) : n !== SELF_NO ? L('右の大きな自分の、頭の上へ', 'Now to the top of the giant you, on the right') : k + L('押し続けて、光るマスに金を置く。バグは突進で追い払う', 'Hold to set gold on the glowing cells. Dash into bugs'); }
  if (st.dark) return n < 48 ? L(`${n}番は「${w.name[0]}」の海。右へ、48番まで`, `No. ${n} is “${w.name[1]}”. Head right to No. 48`) : cleared(s) ? [L('3つのビットが0になり、夜が明けた', 'Three bits are 0, and morning came'), 1] : L('光るマスが、夜の暗さを持つビット。突進で0にする', 'Glowing cells are the bits that hold the darkness. Dash to zero them');
  return s.t < 420 || n !== view.was ? L(`${n}番 ${w.name[0]}　下の絵を押すと、その番号へ飛ぶ`, `No. ${n}: ${w.name[1]}. Tap a picture below to fly there`) : L(`${n}番 ${w.name[0]}`, `No. ${n}: ${w.name[1]}`);
}
function hud() {
  const h = hint(), [html, hot] = Array.isArray(h) ? h : [h, 0], g = s.stage.goal, now = g ? Math.min(g.max, g.now(s)) : 0, key = html + hot + now + s.check + s.broken + s.placed; if (key === hintKey) return; hintKey = key; $('#hint').innerHTML = html; $('#hint').hidden = !html; $('#hint').classList.toggle('hot', !!hot);
  $('#goal').innerHTML = g ? L(...g.text) + (g.max > 1 ? `<b>${now} / ${g.max}</b>` : '') : L(`壊した ${s.broken}　置いた ${s.placed}`, `Broken ${s.broken}, placed ${s.placed}`); $('#check').setAttribute('aria-pressed', s.check); $('#check').textContent = L('範囲チェック ', 'Range check ') + (s.check ? 'ON' : 'OFF');
}
const LESSON = [
  () => L('札に番号が書かれる前は、空白の文字コード36が残っていました。貝はそれを行き先として使い、8番までしかない海の36番目を読みます。そこにあったのは、主人公のドット絵のデータでした。', 'Before the crab painted a number, the sign still held 36, the character code for a blank. The shell used it as a destination and read the 36th of only eight seas. The data stored there was your own sprite.'),
  () => L('大きな自分と小さな自分は、同じ64バイトを読んでいます。だからマスを1つ置けば、もう片方も1ドット変わります。読めるだけでなく、書けてしまうのが範囲外アクセスの怖いところです。', 'The giant you and the small you read the same 64 bytes, so one block here is one pixel there. Reading out of bounds is bad. Writing is worse.'),
  () => L('48〜49番は海の色の表です。壊した3マスは、夜の暗さを表す3つのビットでした。遠く離れた1ビットで、世界ぜんぶの明るさが変わります。', 'Seas 48–49 are the color table. The three cells were the bits holding the darkness. A single distant bit can change how the whole world looks.'),
];
/** ことばの区画から2行を読んで描く。そこを壊していれば、文字も壊れている */
function words(line) { const c = canvas(128, 22), g = c.getContext('2d'); c.className = 'words'; for (let y = 0; y < 2; y++) write(g, [...ROM.slice(AT.text + (line + y) * 16, AT.text + (line + y + 1) * 16)], 0, y * 11, '#4af0dc', '#1a5a7a'); return c; }
function result() {
  const bad = failed(s), time = (s.done || s.t) / 60, b = read('hami-best', '[]'); if (mode === 'play') { if (!bad && (!b[stage] || time < b[stage])) { b[stage] = time; save('hami-best', b); } audio.play({ type: bad ? 'blocked' : 'clear' }); } mode = 'result'; $('#hint').hidden = $('#pad').hidden = $('#stick').hidden = true;
  const r = $('#result'); r.hidden = false; r.innerHTML = bad ? `<h2>${L(`ふつうに${s.arrived}番へ着いた`, `Sea ${s.arrived}, as planned`)}</h2><p>${L('カニが先に番号を書いていました。白い札のままの貝を選ぶと、はみだせます。', 'The crab got there first. Pick a shell whose sign is still blank to slip outside.')}</p><div class="row"><button class="go" data-act="retry">${L('もう一度', 'Again')}</button><button data-act="title">${L('タイトル', 'Title')}</button></div>`
    : `<h2>${[L('はみだした！', 'Out of bounds!'), L('ぴったり似合う', 'It suits you'), L('朝がきた', 'Morning')][stage]}</h2><p class="score">${L(`${time.toFixed(1)}秒　壊した ${s.broken}　置いた ${s.placed}`, `${time.toFixed(1)} s, ${s.broken} broken, ${s.placed} placed`)}</p><p>${LESSON[stage]()}</p><div class="row"><button class="go" data-act="next">${stage < 2 ? L('次の海へ', 'Next sea') : L('自由な海へ', 'Open water')}</button><button data-act="retry">${L('もう一度', 'Again')}</button><button data-act="title">${L('タイトル', 'Title')}</button></div>`;
  if (!bad) r.querySelector('.score').after(words([4, 8, 12][stage])); r.querySelector('.go').focus({ preventScroll: true });
}
export function paint() {
  const b = read('hami-best', '[]'); $('#tag').textContent = L('海は、8番まで。\n36番に、ぼくがいた。', 'There are eight seas.\nIn the 36th, I found me.'); $('#lead').textContent = L('番号のない貝は、メモリの外へつながっている。自分の絵でできた海を壊すと、自分が変わる。', 'A shell with no number leads outside the map, to a sea made of your own sprite. Break it, and you change too.'); $('#go').textContent = L('飛びこむ', 'Dive in');
  $('#stages').innerHTML = STAGES.map((l, i) => `<button data-stage="${i}"><span>${l.free ? '∞' : i + 1} ${L(...l.name)}</span><small>${l.free ? L('1〜64番', 'No. 1–64') : b[i] ? b[i].toFixed(1) + L('秒', ' s') : '–'}</small></button>`).join('');
  $('#keys').innerHTML = L('<b>矢印 / WASD</b> 泳ぐ　<b>スペース</b> 突進で壊す　<b>Z</b> 置く　<b>R</b> やり直す', '<b>Arrows / WASD</b> swim　<b>Space</b> dash and break　<b>Z</b> place　<b>R</b> restart'); $('#retry').textContent = L('やり直す', 'Restart'); $('#home').textContent = L('タイトル', 'Title'); $('#undo').textContent = L('メモリを元に戻す', 'Restore memory'); $('#pad [data-k=act]').textContent = L('置く', 'Place'); $('#pad [data-k=dash]').textContent = L('突進', 'Dash'); hintKey = ''; if (mode === 'play') hud(); if (mode === 'result') result();
}
export function show(v, n) { active = v; $('#game').hidden = !v; if (v) { resize(); if (n) { begin(FREE, 'play', true); s.x = (n - .5) * ROOM; s.y = 14; view.cam = null; } else home(); } }
function resize() { const r = $('#game').getBoundingClientRect(); if (r.width) { view.resize(r.width, r.height); view.top = r.width < 720 ? 0 : 2; if (s) frame(); } }
export function init() {
  const clear = () => { for (const k in keys) delete keys[k]; $('#stick i').style.transform = ''; }; addEventListener('resize', resize); addEventListener('blur', clear);
  addEventListener('keydown', e => { if (!active || mode !== 'play' || e.metaKey || e.ctrlKey || e.target.closest('button,a')) return; const k = KEY[e.code]; if (k) { e.preventDefault(); keys[k] = true; audio.unlock(); } if (e.code === 'KeyR') begin(stage); if (e.code === 'Escape') home(); }); addEventListener('keyup', e => { const k = KEY[e.code]; if (k) delete keys[k]; });
  $('#game').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.k) return; audio.unlock(); clear(); b.blur(); const a = b.dataset.act; if (b.id === 'go') begin(0); else if (b.dataset.stage) begin(+b.dataset.stage); else if (b.id === 'check') { s.check = !s.check; if (s.check && s.x > FENCE) emit(warp(s, 1)); hud(); } else if (b.id === 'undo') { reset(); const { x, y } = s; view.reset(s); Object.assign(s, { x, y }); } else if (a === 'title') home(); else if (a) begin(a === 'next' ? stage + 1 : stage); });
  $('#screen').addEventListener('pointerdown', e => { if (mode !== 'play' || !s.stage.free) return; const r = $('#screen').getBoundingClientRect(), n = view.pick(e.clientX - r.left, e.clientY - r.top); if (n) { audio.unlock(); emit(warp(s, n)); } });
  const st = $('#stick'), move = e => { e.preventDefault(); audio.unlock(); const r = st.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44, m = Math.max(1, Math.hypot(x, y)); keys.ax = x / m; keys.ay = y / m; st.firstElementChild.style.transform = `translate(${keys.ax * 34}px,${keys.ay * 34}px)`; }, off = () => { delete keys.ax; delete keys.ay; st.firstElementChild.style.transform = ''; };
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); move(e); }); st.addEventListener('pointermove', e => st.hasPointerCapture(e.pointerId) && move(e)); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, off);
  for (const b of document.querySelectorAll('#pad button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); audio.unlock(); keys[b.dataset.k] = true; }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => delete keys[b.dataset.k]); }
  requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); if (!active || debug.hold) { last = now; return; } acc = Math.min(acc + now - last, 100); last = now; let n = 0; while (acc >= 1000 / 60 - .5) { tick(); acc -= 1000 / 60; n++; } if (n) view.draw({ hud: mode !== 'title' }); });
}
export const debug = { hold: false, view, tick, begin, bot, emit, warp, inRange, get mode() { return mode; }, get s() { return s; }, set auto(v) { auto = v; } };
