// 画面の切り替え
import * as game from './game.mjs';
import * as lab from './lab.mjs';
import * as audio from './audio.mjs';
import { logo } from './art.mjs';
import { L, lang, toggle } from './i18n.mjs';
const $ = q => document.querySelector(q);
function text() {
  document.documentElement.lang = lang; document.title = L('ハミダシ — 海は8番まで。36番に、ぼくがいた', 'Hamidashi — Eight seas, and I found myself in the 36th'); $('.brand').textContent = L('ハミダシ', 'Hamidashi'); $('#logo').replaceChildren(L(0, 1) ? logo('HAMIDA', 'SHI') : logo('ハミダ', 'シ')); $('#logo').setAttribute('aria-label', L('ハミダシ', 'Hamidashi'));
  $('#nplay').textContent = L('遊ぶ', 'Play'); $('#nlab').textContent = L('ラボ', 'Lab'); $('#lang').textContent = L('English', '日本語'); $('#sound').textContent = L('音 ', 'Sound ') + (audio.enabled() ? L('オン', 'on') : L('オフ', 'off')); game.paint();
}
// #/lab はラボ、#/sea/36 は自由な海の36番
function route() { const h = location.hash, l = h.startsWith('#/lab'), n = /^#\/sea\/(\d+)$/.exec(h)?.[1]; $('#nplay').toggleAttribute('aria-current', !l); $('#nlab').toggleAttribute('aria-current', l); $('#lab').hidden = !l; game.show(!l, n && Math.max(1, Math.min(64, +n))); l ? lab.show($('#lab')) : lab.hide(); scrollTo(0, 0); }
// ドット文字は先に読みこむ。届かなくても3秒で始める
await Promise.race([document.fonts.load('16px DotGothic16', 'ハミダシHAMIDASHI').catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
game.init(); route(); text(); addEventListener('hashchange', route); document.fonts.addEventListener('loadingdone', text);
$('#lang').onclick = () => { toggle(); text(); if (!$('#lab').hidden) lab.show($('#lab')); }; $('#sound').onclick = () => { audio.unlock(); audio.setSound(!audio.enabled()); text(); };
if (new URLSearchParams(location.search).has('debug')) window.hami = game.debug;
