// ラボ。メモリの地図に絵を描く、36−1 の表示、電場の計算の範囲外アクセス
import { CHARS, COUNT, ROM, SECTIONS, SELF_NO, address, get, inRange, locate, palette, reset, sectionOf, set } from './rom.mjs';
import { create, relax, currents, fieldAt, SETTINGS, POINTS, N } from './field.mjs';
import { CELL, ROOM } from './core.mjs';
import { AQUA, GOLD, INK, by, css, digits, glyph, me, mini, miniW, mix, paintRoom, palNo, ramp, rgb, small, tint } from './art.mjs';
import { L } from './i18n.mjs';
let raf = 0, root, no = SELF_NO, brush = 2, spot = [5, 2], num = 36, limit = 101, sims, t = 0;
const $ = q => root.querySelector(q), TILE = 18, bin = v => v.toString(2).padStart(8, '0');

function map() {
  const g = $('#map').getContext('2d'); g.fillStyle = '#1c0a2e'; g.fillRect(0, 0, 144, 200);
  for (let n = 1; n <= COUNT; n++) { const x = (n - 1) % 8 * TILE, y = ((n - 1) >> 3) * 25, k = sectionOf(n); g.fillStyle = k.color; g.fillRect(x, y, 17, 24); g.fillStyle = css(mix(palette(palNo(n)).low, [20, 6, 40], .35)); g.fillRect(x + 1, y + 1, 15, 16); g.drawImage(small(n), x, y + 1); mini(g, n, x + 8 - (miniW(n) >> 1), y + 18, INK); if (n === no) { g.strokeStyle = '#fff'; g.strokeRect(x + .5, y + .5, 16, 23); g.strokeRect(x - .5, y - .5, 18, 25); } }
}
function big() {
  const g = $('#big').getContext('2d'), p = palette(palNo(no)); for (let y = 0; y < ROOM; y++) { const k = y / ROOM; for (let x = 0; x < 4; x++) { const q = Math.min(1, Math.floor(k * 12 + by(x, y)) / 12); g.fillStyle = css(q < .5 ? mix(p.top, p.mid, q * 2) : mix(p.mid, p.low, q * 2 - 1)); for (let u = x; u < ROOM; u += 4) g.fillRect(u, y, 1, 1); } }
  g.drawImage(paintRoom(no), 0, 0); const [x, y] = spot; g.strokeStyle = '#fff'; g.strokeRect(x * CELL + .5, y * CELL + .5, CELL - 1, CELL - 1); g.strokeStyle = '#ffffff88'; g.strokeRect((x & 8) * CELL + .5, y * CELL + .5, CELL * 8 - 1, CELL - 1);
}
/** 選んだ横8マスを、2つのバイトに分けて見せる */
function planes() {
  const [x, y] = spot, { low } = locate(no, x, y), a = ROM[low], b = ROM[low + 8], c = $('#planes'), g = c.getContext('2d'), S = 20, X0 = 66; g.fillStyle = '#1c0a2e'; g.fillRect(0, 0, c.width, c.height); g.font = '16px DotGothic16'; g.textBaseline = 'top';
  const line = (yy, v, col, plus) => { for (let i = 0; i < 8; i++) { const on = v >> 7 - i & 1, hot = i === (x & 7); g.fillStyle = on ? col : '#3a1656'; g.fillRect(X0 + i * S, yy, S - 2, S - 2); g.drawImage(glyph(on, on ? INK : '#9a78c0'), X0 + i * S + 5, yy + 5); if (hot) { g.strokeStyle = '#fff'; g.strokeRect(X0 + i * S - .5, yy - .5, S - 1, S - 1); } } digits(plus).forEach((d, i) => g.drawImage(glyph(d, '#fff3e0'), 6 + i * 9, yy + 5)); [v >> 4, v & 15].forEach((d, i) => g.drawImage(glyph(d, GOLD), X0 + 8 * S + 8 + i * 9, yy + 5)); };
  line(6, a, AQUA, low); line(30, b, '#ff8ac0', low + 8); const pal = palette(palNo(no)); for (let i = 0; i < 8; i++) { const v = get(no, (x & 8) + i, y), r = v ? ramp(tint(no, v, (x & 8) + i, y, pal)).map(css) : null; g.fillStyle = r ? r[2] : '#3a1656'; g.fillRect(X0 + i * S, 60, S - 2, S - 2); if (r) { g.fillStyle = r[4]; g.fillRect(X0 + i * S, 60, S - 2, 2); g.fillRect(X0 + i * S, 60, 2, S - 2); g.fillStyle = r[0]; g.fillRect(X0 + i * S, 76, S - 2, 2); } g.drawImage(glyph(v, v > 1 ? INK : v ? '#fff3e0' : '#9a78c0'), X0 + i * S + 5, 65); }
}
function look() {
  map(); big(); planes(); const s = sectionOf(no), [x, y] = spot, { low, bit } = locate(no, x, y), v = get(no, x, y); $('#nv').textContent = no; $('#no').value = no; $('#what').textContent = L(`${no}番：${s.name[0]}`, `No. ${no}: ${s.name[1]}`);
  $('#calc').innerHTML = L(`番地 ＝ (<b>${no}</b> − 1) × 64 ＝ <b>${address(no)}</b>　${inRange(no) ? '海の表の中' : '海の表は 0〜511。範囲の外'}`, `Address = (<b>${no}</b> − 1) × 64 = <b>${address(no)}</b>, ${inRange(no) ? 'inside the sea table' : 'outside the sea table (0–511)'}`);
  $('#bits').innerHTML = L(`選んだマスの色は <b>${v}</b>。${low}番地と${low + 8}番地の、右から${bit + 1}けた目のビットを足して決まる（${ROM[low] >> bit & 1} ＋ ${ROM[low + 8] >> bit & 1}×2）`, `The chosen cell has color <b>${v}</b>: bit ${bit} of bytes ${low} and ${low + 8} (${ROM[low] >> bit & 1} + ${ROM[low + 8] >> bit & 1}×2)`);
  const g = $('#mini').getContext('2d'); g.clearRect(0, 0, 18, 18); g.drawImage(me(0), 0, 0); $('#visit').href = '#/sea/' + no; $('#visit').textContent = L(`${no}番の海を泳ぐ`, `Swim in sea ${no}`); sign(); for (const b of root.querySelectorAll('.paint [data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === brush);
  const pal = palette(palNo(no)); root.querySelectorAll('.paint [data-v]').forEach(b => { const k = +b.dataset.v; b.style.color = k > 1 ? INK : '#fff3e0'; b.style.background = k ? css(tint(no, k, spot[0], spot[1], pal)) : '#3a1656'; });
}
function sign() {
  const g = $('#sign').getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#1c0a2e'; g.fillRect(0, 0, 200, 70); const box = (x, w, f) => { g.fillStyle = INK; g.fillRect(x - 2, 9, w + 4, 52); g.fillStyle = f; g.fillRect(x, 11, w, 48); }; box(10, 48, '#fff3e0'); box(76, 114, '#0e6a92'); digits(num).forEach((d, i, a) => g.drawImage(glyph(d, '#e0284a'), 34 - a.length * 10 + i * 20 + 2, 25, 20, 20)); g.fillStyle = GOLD; g.fillRect(62, 34, 6, 2); g.fillRect(66, 32, 2, 6); g.fillRect(68, 33, 2, 4);
  [num, 37, 1].forEach((c, i) => g.drawImage(glyph(c, '#ffffff', '#0a3a5a'), 84 + i * 34, 19, 32, 32)); $('#sv').textContent = num; const c = CHARS[num];
  $('#signt').textContent = num === 36 ? L('36は空白の文字コード。先頭が消えて「−1」に見える', '36 is the code for a blank. The first character vanishes and leaves “−1”') : num > 39 ? L(`文字の表は39まで。${num}では、別のデータが文字の形になる`, `The font ends at 39. ${num} turns other data into a letter shape`) : num > 9 ? L(`${num}は「${c}」の文字コード。「${c}−1」と表示される`, `${num} is the code for “${c}”, so it shows “${c}−1”`) : L(`${num}は数字の「${num}」。ふつうの面はこの範囲`, `${num} is the digit “${num}”. Real stages stay here`);
}

const fresh = () => { sims = [create(), create()]; };
const SCALE = [[0, '#3a1a78'], [35, '#2a6ad8'], [70, '#28c8d0'], [100, '#a8ffd8'], [150, '#ffd23e'], [220, '#ff7a3a'], [300, '#ff2a6a']].map(([v, c]) => [v, rgb(c)]);
const heat = x => { const v = Math.max(0, Math.min(300, x)), i = Math.max(1, SCALE.findIndex(s => v <= s[0])), a = SCALE[i - 1], b = SCALE[i]; return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
function plate(c, m, lim) {
  const g = c.getContext('2d'), S = 18, ox = 16, oy = 6; g.fillStyle = '#1c0a2e'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = css(heat(100)); g.fillRect(3, oy, 7, N * S); g.fillStyle = css(heat(0)); g.fillRect(ox + N * S + 6, oy, 7, N * S);
  const gem = (x, y, v) => { const r = ramp(heat(v)).map(css); g.fillStyle = r[2]; g.fillRect(x, y, 17, 17); g.fillStyle = r[3]; g.fillRect(x, y, 17, 1); g.fillRect(x, y, 1, 17); g.fillStyle = r[0]; g.fillRect(x, y + 16, 17, 1); g.fillRect(x + 16, y, 1, 17); };
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { gem(ox + x * S, oy + y * S, m[x * N + y]); const [ex, ey] = fieldAt(m, x, y, lim), e = Math.hypot(ex, ey), l = Math.min(7, e * .55), px = ox + x * S + 8, py = oy + y * S + 8, dx = ex / (e || 1), dy = ey / (e || 1); for (const [o, f] of [[1, INK], [0, '#fff']]) { g.fillStyle = f; for (let k = -l; k <= l; k += .5) g.fillRect(Math.round(px + dx * k) + o, Math.round(py + dy * k) + o, 1, 1); if (l > 1.5) g.fillRect(Math.round(px + dx * l) - 1 + o, Math.round(py + dy * l) - 1 + o, 3, 3); } }
  for (let i = POINTS; i < lim; i++) { const y = oy + (i - POINTS) * S; gem(ox + N * S, y, m[i]); if (t >> 4 & 1) { g.strokeStyle = '#fff'; g.strokeRect(ox + N * S - .5, y - .5, 18, 18); } }
}
const memory = () => { $('#lv').textContent = limit; $('#mem').innerHTML = `<li class="grid"><b>1–100</b>${L('電位', 'Voltage')}</li>` + SETTINGS.map((s, i) => `<li class="${POINTS + i < limit ? 'read' : ''}"><b>${s[2]}</b>${POINTS + i + 1}<br>${L(s[0], s[1])}</li>`).join(''); };
function loop() { raf = requestAnimationFrame(loop); t++; for (let k = 0; k < 3; k++) { relax(sims[0]); relax(sims[1], limit); } plate($('#ok'), sims[0], POINTS); plate($('#ng'), sims[1], limit); sims.forEach((m, i) => { const [a, b] = currents(m), q = Math.max(...m.slice(0, POINTS)); $(i ? '#ngv' : '#okv').textContent = L(`入る ${a.toFixed(0)}　出る ${b.toFixed(0)}　最大 ${q.toFixed(0)} V`, `in ${a.toFixed(0)}, out ${b.toFixed(0)}, max ${q.toFixed(0)} V`); }); }

export function show(r) {
  root = r; hide(); fresh();
  r.innerHTML = `<section><h2>${L('大きな海に描くと、小さな自分が変わる', 'Paint the giant sea, change the small you')}</h2><p>${L('このゲームのデータは4096バイト。64バイトずつ、64枚の絵に区切れます。海はそのうち8枚だけです。マスを塗ると、メモリの中の2ビットが書きかわります。', 'The whole game lives in 4096 bytes: 64 pictures of 64 bytes each. Only eight are seas. Painting one cell rewrites two bits of memory.')}</p>
  <div class="desk"><figure><h3 id="what"></h3><canvas id="big" width="${ROOM}" height="${ROOM}"></canvas><div class="paint">${[1, 2, 3, 0].map(v => `<button data-v="${v}" aria-label="${v ? L('色', 'color ') + v : L('消す', 'erase')}">${v || L('消す', 'Erase')}</button>`).join('')}<button id="undo" style="width:auto;padding:0 14px">${L('元に戻す', 'Restore')}</button></div></figure>
  <figure><h3>${L('メモリの地図', 'Memory map')}</h3><canvas id="map" width="144" height="200"></canvas></figure></div>
  <label class="slide" style="margin-top:20px">${L('海の番号', 'Sea number')} <input id="no" type="range" min="1" max="64"><output id="nv"></output></label><p class="calc" id="calc"></p><p id="bits"></p>
  <div class="desk"><canvas id="planes" width="252" height="84"></canvas><div class="who"><canvas id="mini" width="18" height="18"></canvas><div><p>${L('ゲームの中の自分。36番を塗ると、すぐに変わる。', 'You, as the game draws you. Paint No. 36 and watch.')}</p><a id="visit" class="link"></a></div></div></div></section>
  <section><h2>${L('「36−1」が「−1」に見える', 'Why “36−1” reads “−1”')}</h2><p>${L('面の番号は、文字コードとしてそのまま画面に出ます。0〜9は数字、10〜35はA〜Z、36は空白です。', 'The stage number goes straight to the screen as a character code. 0–9 are digits, 10–35 are A–Z, and 36 is a blank.')}</p><label class="slide">${L('番号', 'Number')} <input id="num" type="range" min="0" max="63" value="${num}"><output id="sv"></output></label><canvas id="sign" width="200" height="70"></canvas><p id="signt" style="margin-top:12px"></p></section>
  <section><h2>${L('100個しかない点の、101番目', 'The 101st of 100 points')}</h2><p>${L('左が100V、右が0Vの電極。あいだの100点の電位を、となりの平均から求めます。右端の点の右どなりは電極です。ところが範囲を確かめないと101番目を読み、そこにある温度の293を、293Vとして使ってしまいます。', 'The left plate is at 100 V, the right at 0 V. Each of the 100 points between takes the average of its neighbors. Right of the last column is the plate, but without a range check the code reads entry 101: a temperature, 293, used as 293 V.')}</p>
  <label class="slide">${L('何番まで読む', 'Read up to')} <input id="limit" type="range" min="100" max="110" value="${limit}"><output id="lv"></output></label><ol id="mem"></ol><div class="pair"><figure><canvas id="ok" width="216" height="192"></canvas><figcaption><strong>${L('100番までで止める', 'Stop at 100')}</strong><em id="okv"></em></figcaption></figure><figure><canvas id="ng" width="216" height="192"></canvas><figcaption><strong class="bad">${L('その先も読む', 'Keep reading')}</strong><em id="ngv"></em></figcaption></figure></div>
  <p style="margin-top:18px">${L('矢印は電場です。正しければ、どこでも同じ長さで右を向きます。電極の100Vを超える点が現れたり、入る電流と出る電流が合わなくなったりすれば、式ではなく読む場所を疑えます。', 'Arrows show the electric field. Done right, they all point right with equal length. If a point exceeds the plates’ 100 V, or current in no longer matches current out, suspect where the code reads, not the formula.')}</p></section>`;
  look(); memory(); $('#no').oninput = e => { no = +e.target.value; look(); }; $('#num').oninput = e => { num = +e.target.value; sign(); }; $('#limit').oninput = e => { limit = +e.target.value; memory(); }; $('#undo').onclick = () => { reset(); look(); }; r.querySelectorAll('.paint [data-v]').forEach(b => { b.onclick = () => { brush = +b.dataset.v; look(); }; });
  const on = (q, cols, rows, f) => { const c = $(q), h = e => { if (e.type === 'pointermove' && !e.buttons) return; const b = c.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * cols), y = Math.floor((e.clientY - b.top) / b.height * rows); if (x >= 0 && y >= 0 && x < cols && y < rows) f(x, y); }; c.onpointerdown = c.onpointermove = h; };
  on('#big', 16, 16, (x, y) => { spot = [x, y]; if (get(no, x, y) !== brush) set(no, x, y, brush); look(); }); on('#map', 8, 8, (x, y) => { no = y * 8 + x + 1; look(); }); loop();
}
export function hide() { cancelAnimationFrame(raf); }
