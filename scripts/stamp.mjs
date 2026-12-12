#!/usr/bin/env node
// 「のったよ！ スタンプちょう」（印刷用 A4 縦 PDF）を data/trains.json の全車両から作る。
//   node scripts/stamp.mjs [出力PDFのパス]   （既定: sheets/stamp-book.pdf）
// 車両が増えたら data/trains.json に足してもう一度実行すれば、ページ数も自動で増える。
// 写真は images/<slug>/card.jpg（Wikimedia Commons）。作者・ライセンスを各マスに入れる。
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { rb } from '../templates/page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] || join(ROOT, 'sheets/stamp-book.pdf'));
const data = JSON.parse(readFileSync(join(ROOT, 'data/trains.json'), 'utf8'));
const photos = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, 'sources/photos.json'), 'utf8')).map((p) => [p.id, p]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const officialRuby = (s) =>
  rb(String(s).replace(/系/g, '[系|けい]').replace(/番台/g, '[番台|ばんだい]').replace(/形/g, '[形|がた]').replace(/編成/g, '[編成|へんせい]'));

const PER = 14; // 1ページ 2列×7行
const pages = [];
for (let i = 0; i < data.trains.length; i += PER) pages.push(data.trains.slice(i, i + PER));

const cell = (t) => {
  const p = photos[`${t.slug}/main.jpg`];
  if (!p) throw new Error(`写真の記録がない: ${t.slug}`);
  return `<div class="cell" style="--c:${t.color.line};--d:${t.color.dark}">
  <div class="nm2"><span class="no">No.${esc(t.no)}</span><b>${esc(t.kana)}</b></div>
  <div class="ph"><img src="${pathToFileURL(join(ROOT, 'images', t.slug, 'card.jpg')).href}" alt=""></div>
  <div class="tx"><span class="of">${officialRuby(t.official)}</span><span class="cr">写真：${esc(p.author)}／${esc(p.license)}</span></div>
  <div class="st"><i></i><span>のった！</span></div>
</div>`;
};

const pageHtml = (items, pi) => `<section class="pg">
<header><h1>${rb('のったよ！ スタンプ[帳|ちょう]')}</h1>
<p>${rb('のった[電車|でんしゃ]の')} ○ に スタンプか シールを はろう！　<span class="nm">${rb('[名前|なまえ]')}　　　　　　　　</span></p></header>
<div class="grid">${items.map(cell).join('\n')}</div>
<footer>${rb('[写真|しゃしん]')}は Wikimedia Commons の${rb('[自由|じゆう]ライセンス')}写真（縮小・トリミング）。作者とライセンスは${rb('[各|かく]マス')}に${rb('[記載|きさい]')}。${rb('[詳|くわ]しくは')} toodataa-ai.github.io/kodomo-zukan/credits.html　／　${pi + 1}/${pages.length}</footer>
</section>`;

const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>のったよ！ スタンプちょう（${data.trains.length}しゅるい）</title>
<style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#1b2b22;-webkit-print-color-adjust:exact;print-color-adjust:exact}
ruby{ruby-align:center}rt{font-size:.5em;font-weight:700}
.pg{width:210mm;height:297mm;padding:9mm 10mm 7mm;display:flex;flex-direction:column;page-break-after:always;overflow:hidden}
header{height:24mm;overflow:hidden;border-bottom:1.2mm solid #21382a;margin-bottom:3mm}
h1{margin:0;font-size:9mm;line-height:1.4;color:#21382a}
header p{margin:0;font-size:4.2mm;line-height:1.9}
.nm{border-bottom:.3mm solid #21382a}
.grid{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(7,minmax(0,1fr));min-height:0;gap:2mm 3mm}
.cell{display:grid;grid-template-columns:28mm 1fr 20mm;grid-template-rows:auto 1fr;gap:1mm 2mm;border:.8mm solid var(--c);border-radius:3mm;padding:1.4mm 2mm 1.4mm 1.6mm;background:#fff;overflow:hidden}
.nm2{grid-column:1/4;display:flex;align-items:center;gap:2mm;border-bottom:.3mm solid var(--c);padding-bottom:.6mm}
.nm2 b{font-size:4.4mm;line-height:1.2;color:var(--d);white-space:nowrap}
.no{background:var(--d);color:#fff;font-weight:900;font-size:2.6mm;padding:.3mm 1.6mm;border-radius:99px;white-space:nowrap}
.ph img{display:block;width:28mm;height:18.7mm;object-fit:cover;border-radius:1.4mm}
.tx{display:flex;flex-direction:column;gap:.6mm;min-width:0}
.of{font-size:2.6mm;line-height:1.85;color:#3b4d42}
.cr{font-size:1.9mm;line-height:1.3;color:#6a786f}
.st{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6mm}
.st i{display:block;width:17mm;height:17mm;border:.5mm dashed var(--d);border-radius:50%}
.st span{font-size:2.6mm;font-weight:900;color:var(--d)}
footer{flex:none;margin-top:2mm;font-size:2.2mm;line-height:1.6;color:#4c5d52}
</style></head><body>
${pages.map(pageHtml).join('\n')}
</body></html>`;

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
const tmp = join(ROOT, '.build');
mkdirSync(tmp, { recursive: true });
const htmlPath = join(tmp, 'stamp-book.html');
(await import('node:fs')).writeFileSync(htmlPath, html);
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });
await page.emulateMedia({ media: 'print' });
const bad = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => !i.complete || !i.naturalWidth).length);
const overflow = await page.evaluate(() => [...document.querySelectorAll('.cell')].filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).length);
mkdirSync(dirname(out), { recursive: true });
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
if (bad || overflow) { console.error(`✗ 画像の読み込み失敗 ${bad} / はみ出し ${overflow}`); process.exit(1); }
console.log(`✓ ${out}（${data.trains.length}車両・${pages.length}ページ）`);
