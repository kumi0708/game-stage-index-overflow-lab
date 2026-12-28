// 表紙と、noteに貼れない SVG を PNG にする
import { readFileSync, copyFileSync } from 'node:fs'; import { join } from 'node:path'; import { open } from '../tools/browser.mjs';
const D = join(import.meta.dirname, '../docs/images/'), O = join(import.meta.dirname, 'images/');
for (const a of ['fly.gif', 'crown.gif', 'dawn.gif', 'lab-paint.gif', 'lab-sign.gif', 'lab-field.gif', 'atlas.png', 'worlds.png', 'layers.png', 'font.png']) copyFileSync(D + a, O + a);
const cover = async () => {
  const o = await open({ viewport: { width: 1280, height: 670 } }), p = o.page, ring = [[6,0],[-6,0],[0,6],[0,-6],[5,5],[-5,5],[5,-5],[-5,-5],[10,10]].map(([x, y]) => `${x}px ${y}px #2a1038`).join();
  await p.evaluate(async () => {
    const h = hami, { CROWN } = await import('./js/core.mjs'), { set } = await import('./js/rom.mjs'), { me, glyph } = await import('./js/art.mjs'); h.hold = true; h.begin(3); for (const [x, y] of CROWN) set(36, x, y, 2); const v = h.view, W = 366; v.reset(h.s); v.resize(W * 3.5, 224 * 3.5); v.nohero = true; h.s.x = 35.5 * 224; h.s.y = 20; v.t = 40; v.cam = { x: 35 * 224 - 158, y: 0 }; v.draw({ hud: false });
    const c = document.createElement('canvas'); c.width = 366; c.height = 192; c.getContext('2d').drawImage(v.c, 0, 0); c.className = 'cv scene'; document.body.append(c);
    const q = document.createElement('canvas'); q.width = q.height = 18; q.getContext('2d').drawImage(me(0), 0, 0); q.className = 'cv me'; document.body.append(q);
    // 空白になった36と、残った−1
    const s = document.createElement('canvas'), g = s.getContext('2d'); s.width = 34; s.height = 12; g.fillStyle = '#0e6a92'; g.fillRect(0, 0, 34, 12); [36, 37, 1].forEach((k, i) => g.drawImage(glyph(k, '#ffffff', '#0a3a5a'), 3 + i * 10, 2)); g.strokeStyle = '#ff4f86'; g.setLineDash([2, 1]); g.strokeRect(1.5, 1.5, 9, 9); s.className = 'cv sign'; document.body.append(s);
    const t = document.createElement('h1'), u = document.createElement('p'); t.className = u.className = 'cv'; t.innerHTML = '幻の<b>−1面</b>は<br>なぜ<b>生まれる</b>？'; u.textContent = '36番目を読んだら、自分のドット絵だった'; document.body.append(t, u); await document.fonts.load('88px DotGothic16', t.textContent + u.textContent);
  });
  await p.addStyleTag({ content: `body>*:not(.cv){visibility:hidden!important}.cv{position:fixed;z-index:9;white-space:nowrap;margin:0;font-family:DotGothic16;font-weight:400;image-rendering:pixelated}
.scene{left:0;top:0;width:1281px;height:672px}.me{left:462px;top:420px;width:144px;height:144px;filter:drop-shadow(6px 6px 0 rgba(42,16,56,.35))}.sign{left:46px;top:440px;width:374px;height:132px;border:6px solid #2a1038;box-shadow:8px 8px 0 #ff4f86}
h1.cv{left:46px;top:34px;font-size:92px;line-height:1.26;color:#fff;text-shadow:${ring}}h1.cv b{font-weight:400;color:#ffe45a}
p.cv{left:46px;top:318px;background:#fff3e0;color:#2a1038;border:4px solid #2a1038;box-shadow:7px 7px 0 #e02a68;padding:8px 20px;font-size:29px;line-height:1.5}` });
  await p.waitForTimeout(300); await p.screenshot({ path: O + 'cover.png' }); if (o.errors.length) console.log(o.errors); await o.close();
};
const figs = async () => { const o = await open(), p = o.page; for (const n of ['race', 'address', 'planes', 'share', 'night', 'code', 'grid']) { const s = readFileSync(`${D}fig-${n}-ja.svg`, 'utf8'), [, w, h] = s.match(/viewBox="0 0 (\d+) (\d+)"/); await p.setViewportSize({ width: 1260, height: Math.round(h * 1260 / w) }); await p.setContent(`<style>body{margin:0}body>svg{display:block;width:1260px;height:auto}</style>${s}`); await p.waitForTimeout(100); await p.screenshot({ path: `${O}${n}.png` }); } await o.close(); };
await Promise.all(process.argv[2] === 'cover' ? [cover()] : [cover(), figs()]);
