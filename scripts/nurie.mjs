#!/usr/bin/env node
// 車両ごとのぬりえ（A4たて1枚のPDF）を作る。線画は写真から作らず、このスクリプトで描いた
// 横から見た電車の絵（オリジナル）なので、写真のライセンス表示は要らない。
//   node scripts/nurie.mjs            … data/trains.json で "nurie": true の車両ぜんぶ
//   node scripts/nurie.mjs yamanote   … 指定した車両だけ
// 出力: nurie/<slug>.pdf（A4たて）と nurie/<slug>.jpg（ページ画像。見本・ぬりえページ用）
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rb } from '../templates/page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data/trains.json'), 'utf8'));
const only = process.argv.slice(2);
const SW = 8;

// ---- 部品 ----
const P = (d, extra = '') => `<path d="${d}" ${extra}/>`;
const rr = (x, y, w, h, r = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const wheels = (xs) => xs.map((x) => `<circle cx="${x}" cy="568" r="26"/><circle cx="${x}" cy="568" r="8"/>`).join('');

// 空・山・地面（どの車両にも共通）。電車の線より細い線にして、電車が目立つようにする
function scene() {
  const sun = `<circle cx="860" cy="120" r="62"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return `<line x1="${860 + c * 82}" y1="${120 + s * 82}" x2="${860 + c * 112}" y2="${120 + s * 112}"/>`;
  }).join('');
  const cloud = (x, y, k = 1) => P(`M${x} ${y} h${150 * k} c${40 * k} 0 ${40 * k} ${-50 * k} 0 ${-50 * k} c${0} ${-50 * k} ${-70 * k} ${-60 * k} ${-90 * k} ${-25 * k} c${-35 * k} ${-25 * k} ${-85 * k} ${0} ${-70 * k} ${35 * k} c${-30 * k} 0 ${-30 * k} ${40 * k} ${10 * k} ${40 * k} z`);
  const hills = P('M0 330 C 90 230 190 230 290 320 C 380 250 470 215 580 320 C 680 260 790 240 1000 330 L1000 400 L0 400 Z');
  const ballast = P('M0 612 L1000 612');
  const sleepers = Array.from({ length: 21 }, (_, i) => rr(i * 50 + 8, 632, 34, 40, 6)).join('');
  const grass = [60, 230, 470, 700, 900].map((x) => P(`M${x} 740 l10 -34 l10 34 M${x + 20} 740 l12 -28 l10 28`)).join('');
  const flowers = [130, 610, 820].map((x) => `<circle cx="${x}" cy="715" r="14"/><circle cx="${x}" cy="715" r="4"/>` + P(`M${x} 729 v26`)).join('');
  return `<g class="thin">${sun}${cloud(120, 130)}${cloud(450, 90, 0.8)}${hills}${ballast}${sleepers}${grass}${flowers}</g>`;
}

// ---- 車両ごとの絵（横向き・左が先頭） ----
const ART = {
  // 山手線 E235系: 前が平らで角が丸い通勤電車。ドアと大きな窓、車体の下のほうに帯
  yamanote() {
    const body = P('M80 302 L840 302 L840 548 L52 548 Q40 548 40 536 L40 350 Q40 302 80 302 Z');
    const next = P('M880 302 L1000 302 M880 548 L1000 548 M880 302 V548');
    const gap = P('M840 340 H880 M840 520 H880');
    const cab = P('M62 340 Q62 322 80 322 L135 322 L135 420 L62 420 Z');
    const lamp = `<circle cx="70" cy="470" r="13"/>`;
    const doors = [165, 330, 495, 660].map((x) => rr(x, 330, 74, 190, 6) + rr(x + 10, 346, 54, 92, 6) + P(`M${x + 37} 330 V520`)).join('');
    const wins = [253, 418, 583, 748].map((x) => rr(x, 346, 78, 100, 10)).join('');
    const nextWins = rr(905, 346, 78, 100, 10);
    const stripe = P('M40 472 H840 M40 494 H840 M880 472 H1000 M880 494 H1000');
    const skirt = rr(150, 548, 190, 30, 8) + rr(560, 548, 190, 30, 8);
    return `${body}${next}${gap}${cab}${lamp}${doors}${wins}${nextWins}${stripe}${skirt}${wheels([200, 290, 610, 700])}`;
  },
  // はやぶさ E5系: 長くとがったくちばしのような先頭
  hayabusa() {
    const body = P('M40 520 C 52 490 110 440 215 392 C 300 352 360 318 450 304 L840 304 L840 548 L190 548 C 110 548 58 540 40 520 Z');
    const next = P('M880 304 L1000 304 M880 548 L1000 548 M880 304 V548');
    const gap = P('M840 340 H880 M840 520 H880');
    const cab = P('M232 378 C 270 352 330 332 400 326 L418 372 C 360 376 300 388 258 404 Z');
    const lamp = P('M110 478 C 130 462 160 455 190 452') + `<circle cx="150" cy="500" r="10"/>`;
    const door = rr(452, 336, 62, 196, 8);
    const wins = Array.from({ length: 6 }, (_, i) => rr(545 + i * 52, 346, 36, 52, 10)).join('');
    const nextWins = Array.from({ length: 2 }, (_, i) => rr(900 + i * 52, 346, 36, 52, 10)).join('');
    const band = P('M300 452 C 360 440 420 436 470 436 H840 M300 474 C 360 462 420 458 470 458 H840 M880 436 H1000 M880 458 H1000');
    const skirt = rr(200, 548, 210, 30, 8) + rr(620, 548, 210, 30, 8);
    return `${body}${next}${gap}${cab}${lamp}${door}${wins}${nextWins}${band}${skirt}${wheels([250, 350, 670, 770])}`;
  },
  // ドクターイエロー 923形: 先頭は新幹線らしいなめらかな形、窓は少なめ、まん中に帯
  'doctor-yellow'() {
    const body = P('M40 524 C 56 488 120 440 220 396 C 290 362 352 322 430 308 L840 308 L840 548 L190 548 C 110 548 58 544 40 524 Z');
    const next = P('M880 308 L1000 308 M880 548 L1000 548 M880 308 V548');
    const gap = P('M840 340 H880 M840 520 H880');
    const cab = P('M130 440 C 180 410 240 380 300 358 C 330 348 362 340 392 336 L404 380 C 340 388 270 410 210 442 Z');
    const lamp = `<circle cx="104" cy="500" r="11"/><circle cx="146" cy="486" r="11"/>`;
    const door = rr(470, 340, 60, 190, 8);
    const wins = [575, 665, 755].map((x) => rr(x, 350, 50, 44, 8)).join('');
    const nextWins = rr(925, 350, 50, 44, 8);
    const band = P('M330 436 C 380 428 430 424 470 424 H840 M330 462 C 380 454 430 450 470 450 H840 M880 424 H1000 M880 450 H1000');
    const roofbox = rr(520, 268, 200, 40, 8);
    const skirt = rr(200, 548, 210, 30, 8) + rr(620, 548, 210, 30, 8);
    return `${body}${next}${gap}${cab}${lamp}${door}${wins}${nextWins}${band}${roofbox}${skirt}${wheels([250, 350, 670, 770])}`;
  },
};

const officialRuby = (s) =>
  rb(String(s).replace(/系/g, '[系|けい]').replace(/番台/g, '[番台|ばんだい]').replace(/形/g, '[形|がた]').replace(/編成/g, '[編成|へんせい]'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const page = (t) => `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<style>
@page{size:210mm 297mm;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{width:210mm;height:297mm;font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#111;position:relative;overflow:hidden}
ruby{ruby-align:center}rt{font-size:.5em;font-weight:700}
.head{padding:11mm 10mm 0;text-align:center}
.tag{display:inline-block;border:2.2mm solid #111;border-radius:99mm;padding:1mm 9mm;font-size:12mm;font-weight:900;letter-spacing:1mm}
h1{margin:5mm 0 0;font-size:17mm;line-height:1.2;font-weight:900}
.off{margin:2mm 0 0;font-size:7mm;font-weight:700}
.msg{margin:3mm 0 0;font-size:6mm}
svg{position:absolute;left:10mm;top:90mm;width:190mm;height:auto}
.name{position:absolute;left:10mm;right:10mm;bottom:20mm;font-size:6.5mm;font-weight:700;display:flex;align-items:flex-end;gap:4mm}
.name i{flex:1;border-bottom:1.2mm solid #111;height:9mm}
.foot{position:absolute;left:10mm;right:10mm;bottom:8mm;font-size:3.6mm;color:#333;display:flex;justify-content:space-between}
</style></head><body>
<div class="head">
  <div class="tag">${rb('ぬりえ')}</div>
  <h1>${esc(t.kana)}</h1>
  <p class="off">${officialRuby(t.official)}　（${esc(t.company)}）</p>
  <p class="msg">すきな いろを ぬって みよう！</p>
</div>
<svg viewBox="0 0 1000 760" xmlns="http://www.w3.org/2000/svg" fill="#fff" stroke="#111" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round">
<style>.thin *{stroke-width:5}</style>
${scene()}
<g>${ART[t.slug]()}</g>
</svg>
<div class="name">なまえ <i></i></div>
<div class="foot"><span>こども てつどうずかん</span><span>toodataa-ai.github.io/kodomo-zukan/train/${esc(t.slug)}.html</span></div>
</body></html>`;

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const tmp = join(ROOT, '.build');
mkdirSync(tmp, { recursive: true });
mkdirSync(join(ROOT, 'nurie'), { recursive: true });
let n = 0;
for (const t of data.trains) {
  if (!t.nurie || (only.length && !only.includes(t.slug))) continue;
  if (!ART[t.slug]) throw new Error(`絵がない: ${t.slug}`);
  const htmlPath = join(tmp, `nurie-${t.slug}.html`);
  writeFileSync(htmlPath, page(t));
  const pg = await browser.newPage();
  await pg.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
  await pg.emulateMedia({ media: 'print' });
  await pg.evaluate(() => document.fonts.ready);
  const pdf = join(ROOT, 'nurie', `${t.slug}.pdf`);
  await pg.pdf({ path: pdf, width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true });
  await pg.close();
  const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }))[1]);
  if (pages !== 1) throw new Error(`${t.slug}: PDF が ${pages} ページ（1ページのはず）`);
  const prefix = join(tmp, `nurie-${t.slug}`);
  execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=82', '-r', '80', '-singlefile', pdf, prefix]);
  writeFileSync(join(ROOT, 'nurie', `${t.slug}.jpg`), readFileSync(`${prefix}.jpg`));
  rmSync(`${prefix}.jpg`);
  console.log(`✓ nurie/${t.slug}.pdf`);
  n++;
}
await browser.close();
console.log(`${n} 枚`);
