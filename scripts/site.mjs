// 図鑑サイト（index.html・train/・sitemap.xml など）を data/trains.json から作る。
// 使い方: node scripts/site.mjs   （PDF とプレビュー画像は先に scripts/build.mjs で作っておく）
import { readFileSync, writeFileSync as writeRaw, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
// ページの「ばん」：中身から作る みじかい しるし。中身が かわったときだけ かわるので、本番に はいったかを くらべられる
function writeFileSync(path, body) {
  if (!String(path).endsWith('.html') || /http-equiv="refresh"/.test(body)) return writeRaw(path, body);
  const v = createHash('sha1').update(body).digest('hex').slice(0, 7);
  const tag = `<span class="ver" style="display:block;margin-top:6px;font-size:11px;color:#8a958e">ばん ${v}</span>`;
  // 出す場所を <!--ver--> で きめてあるページ（路線図は 地図のすぐ下）
  if (body.includes('<!--ver-->')) return writeRaw(path, body.replace('<!--ver-->', `<span class="ver">ばん ${v}</span>`));
  const i = body.lastIndexOf('</footer>');
  const j = body.lastIndexOf('</body>');
  const out = i >= 0 ? body.slice(0, i) + tag + body.slice(i) : j >= 0 ? body.slice(0, j) + `<p style="text-align:center">${tag}</p>` + body.slice(j) : body;
  return writeRaw(path, out);
}
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rb } from '../templates/page.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data/trains.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 形式名の漢字にふりがなをつける
const officialRuby = (s) =>
  rb(String(s).replace(/系/g, '[系|けい]').replace(/番台/g, '[番台|ばんだい]').replace(/形/g, '[形|がた]').replace(/編成/g, '[編成|へんせい]'));

for (const t of data.trains) {
  for (const f of [`pdf/${t.pdf}`, `images/${t.slug}/card.jpg`, `previews/${t.slug}-1.jpg`, `previews/${t.slug}-2.jpg`]) {
    if (!existsSync(join(ROOT, f))) throw new Error(`見つからない: ${f}`);
  }
}

const COMMON_CSS = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#f3f6f2;color:#1b2b22;font-family:system-ui,-apple-system,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif}
ruby{ruby-align:center}rt{font-size:.5em;font-weight:700}
a:focus-visible,button:focus-visible{outline:4px solid #0a84ff;outline-offset:3px}
.top{background:#21382a;color:#f0ffe7;padding:14px 16px 18px}
.top .in{max-width:1080px;margin:auto}
.nav{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:10px 18px;border-radius:14px;border:2px solid currentColor;color:inherit;font-weight:900;font-size:18px;text-decoration:none;background:transparent}
.top h1{margin:14px 0 4px;font-size:clamp(28px,6vw,44px);line-height:1.5}
.top p{margin:0;font-size:18px}
footer{max-width:1080px;margin:auto;padding:18px 16px 40px;font-size:12px;color:#4c5d52;line-height:1.7}
footer a{color:inherit}
`;

// 一覧の絞り込み。車両の分類は data/trains.json の kind（分け方は README）
const KINDS = [['all', 'ぜんぶ'], ['shinkansen', 'しんかんせん'], ['tokkyu', 'とっきゅう'], ['densha', 'まちの でんしゃ'], ['chikatetsu', 'ちかてつ・モノレール']];
for (const t of data.trains) {
  if (!KINDS.slice(1).some(([k]) => k === t.kind)) throw new Error(`kind がない、または違う: ${t.slug}`);
  if (t.wrap && t.wrap.replaceAll('|', '') !== t.kana) throw new Error(`wrap が kana と合わない: ${t.slug}`);
}
// ボタンは JavaScript が動くときだけ出す。動かなければ全部の車両が見えたまま
const FILTER = `<div class="filter" role="group" aria-label="でんしゃの しゅるいで えらぶ" hidden>
${KINDS.map(([k, label]) => `<button type="button" data-kind="${k}" aria-pressed="${k === 'all'}">${label.replace('・', '・<wbr>')}</button>`).join('\n')}
</div>`;
const FILTER_JS = `<script>(function(){
var bar=document.querySelector('.filter'),buttons=bar.querySelectorAll('button'),cards=document.querySelectorAll('.card');
bar.addEventListener('click',function(e){
var b=e.target.closest('button');if(!b)return;
var k=b.getAttribute('data-kind');
buttons.forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});
cards.forEach(function(c){c.hidden=k!=='all'&&c.getAttribute('data-kind')!==k});
});
bar.hidden=false;
})();</script>`;

const card = (t) => `
<a class="card" data-kind="${t.kind}" href="train/${t.slug}.html" style="--c:${t.color.line};--d:${t.color.dark}" aria-label="${esc(t.kana)}（${esc(t.official)}）の ずかんを みる">
  <span class="no">No.${esc(t.no)}</span>
  <img src="images/${esc(t.slug)}/card.jpg" alt="${esc(t.name)}の写真" width="800" height="533" loading="lazy">
  <span class="txt">
    <strong>${(t.wrap || t.kana).split('|').map(esc).join('<wbr>')}</strong>
  </span>
</a>`;

// アクセス計測（GoatCounter。利用者が登録したサイトコード kodomo-zukan）。
// URL に ?me=1 が付いて開かれたら、この端末の localStorage に skipgc=t を保存して以後の表示を数えない
// （count.js が読み込み時にこの値を見て送信を止める。#toggle-goatcounter の切り替えもそのまま使える）。
// 保存が使えない端末でもエラーにしない。viewer.html（転送だけのページ）には入れない。
const GOATCOUNTER = `<script>try{if(/[?&]me=1(&|$)/.test(location.search))localStorage.setItem('skipgc','t')}catch(e){}</script>
<script data-goatcounter="https://kodomo-zukan.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
`;
const SITE = 'https://kodomo-zukan-e4m.pages.dev/';
// 全ページの下に出す断り書き（2026-12-19 利用者OK）
const DISCLAIMER = 'このサイトは個人が作ったもので、鉄道会社の公式のものではありません。電車の名前は各社の商標の場合があります。';
// Cloudflare Pages は .html を外した URL に転送する（308）。canonical・og:url・sitemap はその URL にそろえる
const pretty = (u) => u.replace(/\.html$/, '');
const plain = (s) => String(s ?? '').replace(/\[([^\[\]|]+)\|[^\[\]|]+\]/g, '$1').replace(/\*\*|~~/g, '');
const photoMap = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, 'sources/photos.json'), 'utf8')).map((p) => [p.id, p]));
const metaTags = (title, desc, url, image) => `<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${pretty(url)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${pretty(url)}">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">`;

// 車両ごとのページ（train/<slug>.html）。検索で見つけてもらえるよう、内容を HTML に直接書く
function trainPage(t, i) {
  const d = JSON.parse(readFileSync(join(ROOT, 'data/trains', `${t.slug}.json`), 'utf8'));
  const n = data.trains.length;
  const prev = data.trains[(i + n - 1) % n], next = data.trains[(i + 1) % n];
  const title = `${t.name}の図鑑（ふりがなつき・PDF）｜こども てつどうずかん`;
  const desc = `${t.name}（${t.company}）を、写真・路線図・ふりがなつきの解説で紹介する子ども向けの無料の電車図鑑です。印刷できるPDF（A4・2ページ）もあります。`;
  const hp = photoMap[d.front.photo.id];
  const rows = (list) => `<dl>${list.map((x) => `<div><dt>${rb(x.k)}</dt><dd>${rb(x.v)}</dd></div>`).join('')}</dl>`;
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${metaTags(title, desc, `${SITE}train/${t.slug}.html`, `previews/${t.slug}-1.jpg`)}
<style>${COMMON_CSS}
.top h1{font-size:clamp(30px,7vw,48px);margin:12px 0 0;line-height:1.5}
main{max-width:1080px;margin:auto;padding:16px 12px}
.photo{width:100%;height:auto;border-radius:12px;display:block}
.cap{font-size:13px;color:#4c5d52;line-height:2;margin:6px 2px 16px}
.act{display:flex;align-items:center;justify-content:center;min-height:64px;padding:12px;border-radius:16px;background:var(--d);color:#fff;font-size:21px;font-weight:900;text-decoration:none}
.act.nurie{margin-top:10px;background:#fff;color:var(--d);border:3px solid var(--d)}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:16px 0}
dl div{background:#fff;border-left:8px solid var(--c);border-radius:10px;padding:8px 12px;line-height:2}
dt{font-size:14px;color:#4c5d52}dd{margin:0;font-size:21px;font-weight:900}
.page{margin:0 0 22px;background:#fff;border-radius:12px;overflow:hidden}
.page img{display:block;width:100%;height:auto}
h2{font-size:22px;margin:22px 0 10px}
.pager{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pager .btn{color:var(--d);background:#fff}
.ouchi-card{display:block;margin:22px 0 4px;padding:12px 16px;border:2px dashed #8a9a90;border-radius:14px;background:#fff;color:inherit;text-decoration:none;line-height:1.7}
.ouchi-card small{display:block;font-size:12px;color:#6a786f}
.ouchi-card b{font-size:18px}
.ouchi-card span{display:block;font-size:14px;color:#4c5d52}
</style>
${GOATCOUNTER}</head>
<body style="--c:${t.color.line};--d:${t.color.dark}">
<header class="top" style="background:var(--d)"><div class="in">
  <nav class="nav"><a class="btn" href="../">← ずかんの いちらん</a></nav>
  <h1>No.${esc(t.no)}　${esc(t.kana)}</h1>
  <div>${officialRuby(t.name)}</div>
</div></header>
<main>
<img class="photo" src="../images/${d.front.photo.id}" alt="${esc(t.name)}の写真">
<p class="cap">${rb(d.front.photo.cap)}<br>写真：${esc(hp.author)}／${esc(hp.license)}（<a href="../credits.html#${t.slug}">出典</a>）</p>
<a class="act" href="../pdf/${t.pdf}" target="_blank" rel="noopener">📖 PDFで ひらく</a>
${t.nurie ? `<a class="act nurie" href="../nurie/${t.slug}.pdf" target="_blank" rel="noopener">🖍️ ぬりえ（印刷）</a>\n` : ''}${rows(d.front.facts)}
${rows(d.back.stats)}
<h2>ずかんの ページ</h2>
${[1, 2].map((p) => `<div class="page"><a href="../previews/${t.slug}-${p}.jpg" target="_blank" rel="noopener"><img src="../previews/${t.slug}-${p}.jpg" width="1754" height="1240" loading="lazy" alt="${esc(t.name)}の図鑑 ${p}ページめ"></a></div>`).join('\n')}
<nav class="pager"><a class="btn" href="${prev.slug}.html">← ${esc(prev.kana)}</a><a class="btn" href="../">いちらん</a><a class="btn" href="${next.slug}.html">${esc(next.kana)} →</a></nav>
<a class="ouchi-card" href="../ouchi.html"><small>PR（広告をふくむ）</small><b>おうちの人へ</b><span>電車の本や おもちゃの しょうかい</span></a>
</main>
<footer>調べた日：${esc(t.checkedAt || data.checkedAt)}。資料は図鑑の2ページめに載せています。<br>${DISCLAIMER}</footer>
</body></html>
`;
}
mkdirSync(join(ROOT, 'train'), { recursive: true });
data.trains.forEach((t, i) => writeFileSync(join(ROOT, 'train', `${t.slug}.html`), trainPage(t, i)));
const urls = ['', ...data.trains.map((t) => `train/${t.slug}.html`), 'credits.html', 'ouchi.html', 'quiz.html', 'n-gauge/', 'rosenzu.html', 'stamp-book.html', 'shinkansen-sheet.html', 'nurie.html', ...data.trains.filter((t) => t.nurie).map((t) => `nurie/${t.slug}.pdf`), 'sheets/shinkansen-sheet.pdf', 'sheets/stamp-book.pdf'];
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${SITE}${pretty(u)}</loc><lastmod>${data.checkedAt}</lastmod></url>`).join('\n')}
</urlset>
`);

// 印刷物（スタンプ帳・新幹線チェックシート）の専用ページ。検索で見つけてもらう入口
// 見本の画像は PDF の1ページめ（pdftoppm で previews/ に作る）
const sheetBySlug = Object.fromEntries(data.trains.map((t) => [t.slug, t]));
const SHEET_NAMES = [['hayabusa', 'はやぶさ'], ['komachi', 'こまち'], ['tsubasa', 'つばさ'], ['kagayaki', 'かがやき'], [null, 'とき'], ['nozomi', 'のぞみ'], ['hikari', 'ひかり'], ['kodama', 'こだま'], [null, 'さくら'], [null, 'つばめ'], [null, 'かもめ'], ['doctor-yellow', 'ドクターイエロー']];
const PRINT_CSS = `${COMMON_CSS}
.top h1{font-size:clamp(22px,6vw,40px)}
main{max-width:800px;margin:auto;padding:16px 14px;line-height:1.8}
h2{font-size:22px;margin:26px 0 10px}
.sample{display:block;width:100%;max-width:420px;height:auto;margin:12px auto;border:1px solid #c9d3cc;border-radius:8px;background:#fff}
.act{display:flex;align-items:center;justify-content:center;min-height:64px;padding:12px;border-radius:16px;background:#1f5fbf;color:#fff;font-size:21px;font-weight:900;text-decoration:none}
.list{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;list-style:none;margin:0;padding:0}
.list a,.list span{display:flex;align-items:center;min-height:48px;padding:8px 12px;background:#fff;border-radius:10px;border-left:8px solid var(--c,#8a9a90);color:inherit;font-weight:700;text-decoration:none}
.list span{color:#4c5d52;font-weight:400}
.list small{display:block;font-size:12px;font-weight:400;color:#4c5d52}
.pager{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 0}
.pager .btn{background:#fff;color:#21382a}
`;
const trainLi = (t) => `<li><a href="train/${t.slug}.html" style="--c:${t.color.line}"><span style="all:unset"><b>${esc(t.kana)}</b><small>${esc(t.official)}</small></span></a></li>`;
const printPage = ({ file, title, desc, h1, lead, use, image, imageAlt, pdf, pdfLabel, listTitle, list, other }) => `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${metaTags(title, desc, `${SITE}${file}`, image)}
<style>${PRINT_CSS}</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>${h1}</h1><p>${lead}</p></div></header>
<main>
<h2>おうちの人へ</h2>
<p>${use}</p>
<img class="sample" src="${image}" alt="${esc(imageAlt)}" width="${PRINT_W}" height="${PRINT_H}">
<a class="act" href="${pdf}" target="_blank" rel="noopener">🖨️ ${pdfLabel}</a>
<h2>${listTitle}</h2>
<ul class="list">${list}</ul>
<nav class="pager"><a class="btn" href="${other.file}">${other.label}</a><a class="btn" href="./">いちらんへ もどる</a></nav>
</main>
<footer>写真はWikimedia Commonsの自由ライセンス写真です（作者・ライセンスは <a href="credits.html">写真の出典</a> に記載）。調べた日：${esc(data.checkedAt)}。<br>${DISCLAIMER}</footer>
</body></html>
`;
const PRINT_W = 744, PRINT_H = 1053;
const stampPages = Math.ceil(data.trains.length / 14);
for (const f of ['previews/sheet-stamp-book-1.jpg', 'previews/sheet-shinkansen-sheet-1.jpg']) if (!existsSync(join(ROOT, f))) throw new Error(`見つからない: ${f}（pdftoppm で PDF の1ページめから作る）`);
writeFileSync(join(ROOT, 'stamp-book.html'), printPage({
  file: 'stamp-book.html',
  title: '電車 スタンプ帳 無料 印刷（PDF）｜こども てつどうずかん',
  desc: `のった電車にスタンプやシールをはる、子ども向けの電車スタンプ帳です。無料で印刷できるPDF（A4・${stampPages}枚）。山手線、新幹線、特急など${data.trains.length}種類ぶんの写真つき。`,
  h1: '🎫 のったよ！ でんしゃスタンプ帳',
  lead: 'のった でんしゃの ○ に スタンプか シールを はろう！',
  use: `電車に乗ったり、見かけたりした記念に、スタンプやシールをはって遊べる印刷用のスタンプ帳です。A4のPDF（${stampPages}枚）を印刷してお使いください。1マスに電車の写真と名前（ふりがなつき）が入っています。無料です。`,
  image: 'previews/sheet-stamp-book-1.jpg', imageAlt: 'スタンプ帳の1ページめ（見本）',
  pdf: 'sheets/stamp-book.pdf', pdfLabel: 'PDFを ひらく（A4）',
  listTitle: `のっている でんしゃ（${data.trains.length}しゅるい）`,
  list: data.trains.map(trainLi).join(''),
  other: { file: 'shinkansen-sheet.html', label: '🚄 しんかんせん みつけたシート' },
}));
writeFileSync(join(ROOT, 'shinkansen-sheet.html'), printPage({
  file: 'shinkansen-sheet.html',
  title: '新幹線 チェックシート 無料 印刷（PDF）｜こども てつどうずかん',
  desc: '見つけた新幹線に○をつける、子ども向けの新幹線チェックシート。はやぶさ・のぞみ・ドクターイエローなど12種類。無料で印刷できるPDF（A4・1枚）です。',
  h1: '📝 しんかんせん みつけたシート',
  lead: 'みつけたら □ に まるを かこう！',
  use: '駅や線路ぎわで見つけた新幹線に、○をつけて遊べる印刷用のチェックシートです。A4・1枚のPDFで、はやぶさ・のぞみ・ドクターイエローなど12種類がのっています。それぞれの走る区間もかいてあります。ドクターイエローは「みられたら ラッキー！」としています。無料です。',
  image: 'previews/sheet-shinkansen-sheet-1.jpg', imageAlt: '新幹線チェックシート（見本）',
  pdf: 'sheets/shinkansen-sheet.pdf', pdfLabel: 'PDFを ひらく（A4）',
  listTitle: 'のっている しんかんせん（12しゅるい）',
  list: SHEET_NAMES.map(([slug, name]) => slug ? trainLi(sheetBySlug[slug]).replace(`<b>${esc(sheetBySlug[slug].kana)}</b>`, `<b>${name}</b>`) : `<li><span>${name}</span></li>`).join(''),
  other: { file: 'stamp-book.html', label: '🎫 のったよ！ スタンプ帳' },
}));
// ぬりえの専用ページ（試作：data/trains.json で nurie:true の車両だけ）
const nurieTrains = data.trains.filter((t) => t.nurie);
for (const t of nurieTrains) for (const f of [`nurie/${t.slug}.pdf`, `nurie/${t.slug}.jpg`]) if (!existsSync(join(ROOT, f))) throw new Error(`見つからない: ${f}（node scripts/nurie.mjs）`);
const nurieTitle = '電車・新幹線のぬりえ 無料 印刷（PDF）｜こども てつどうずかん';
const nurieDesc = `${nurieTrains.map((t) => t.kana).join('・')}の、子どもが塗りやすい太い線のぬりえです。無料で印刷できるPDF（A4・1枚）。電車の名前はふりがなつき。`;
writeFileSync(join(ROOT, 'nurie.html'), `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(nurieTitle)}</title>
${metaTags(nurieTitle, nurieDesc, `${SITE}nurie.html`, `nurie/${nurieTrains[0].slug}.jpg`)}
<style>${COMMON_CSS}
.top h1{font-size:clamp(22px,6vw,40px)}
main{max-width:800px;margin:auto;padding:16px 14px;line-height:1.8}
h2{font-size:22px;margin:26px 0 10px}
.list{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;list-style:none;margin:0;padding:0}
.list a{display:flex;flex-direction:column;justify-content:center;min-height:48px;padding:8px 12px;background:#fff;border-radius:10px;border-left:8px solid var(--c);color:inherit;font-weight:700;text-decoration:none}
.list small{font-size:12px;font-weight:400;color:#4c5d52}
.pager{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 0}
.pager .btn{background:#fff;color:#21382a}
.nu{padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:12px 0}
.nu a{display:block;background:#fff;border:4px solid var(--c);border-radius:18px;padding:10px;color:inherit;text-decoration:none;text-align:center;box-shadow:0 5px 0 var(--d)}
.nu img{display:block;width:100%;height:auto;border:1px solid #c9d3cc;border-radius:8px}
.nu b{display:block;font-size:22px;margin-top:8px}
.nu span{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:6px;border-radius:12px;background:var(--d);color:#fff;font-weight:900;font-size:18px}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>🖍️ でんしゃの ぬりえ</h1><p>すきな でんしゃを えらんで、いろを ぬって みよう！</p></div></header>
<main>
<h2>おうちの人へ</h2>
<p>印刷して使える、電車と新幹線のぬりえです（A4・1枚）。線は太めで、小さなお子さんでも塗りやすくしています。電車の名前にはふりがなをつけました。今は${nurieTrains.length}種類です。無料です。</p>
<ul class="nu">${nurieTrains.map((t) => `<li style="list-style:none"><a href="nurie/${t.slug}.pdf" target="_blank" rel="noopener" style="--c:${t.color.line};--d:${t.color.dark}"><img src="nurie/${t.slug}.jpg" alt="${esc(t.kana)}のぬりえ（見本）" width="661" height="935" loading="lazy"><b>${esc(t.kana)}</b><span>🖨️ PDFを ひらく（A4）</span></a></li>`).join('')}</ul>
<h2>ずかんも みてみよう</h2>
<ul class="list">${nurieTrains.map((t) => `<li><a href="train/${t.slug}.html" style="--c:${t.color.line}"><b>${esc(t.kana)}</b><small>${esc(t.official)}</small></a></li>`).join('')}</ul>
<nav class="pager"><a class="btn" href="stamp-book.html">🎫 のったよ！ スタンプ帳</a><a class="btn" href="./">いちらんへ もどる</a></nav>
</main>
<footer>ぬりえの線は、このサイトで描いたオリジナルのイラストです。調べた日：${esc(data.checkedAt)}。<br>${DISCLAIMER}</footer>
</body></html>
`);

// ふりがな路線図（rosenzu.html）。国土数値情報（鉄道データ）の線路と駅の位置から描き、駅名に ふりがなを つける
// データは data/rosenzu.json（scripts/rosenzu/ の手順で作る）。1都3県
const RZ = JSON.parse(readFileSync(join(ROOT, 'data/rosenzu.json'), 'utf8'));
{
  const [RW, RH] = RZ.size;
  const FS = 7, KS = 4.2;
  const pts = (p) => p.map(([x, y]) => `${x},${y}`).join(' ');
  const lineSvg = RZ.lines.map((l) => l.paths.map((p) => `<polyline class="ln" data-l="${l.id}" stroke="${l.color}" points="${pts(p)}"/>`).join('')).join('');
  const r1 = (n) => Math.round(n * 10) / 10;
  const anchor = (s) => {
    const [x0, yb, w] = s.lb; const y0 = yb - FS - (s.ruby ? KS + 1 : 0), y1 = yb + 1;
    const cx = s.dots.reduce((a, d) => a + d[1], 0) / s.dots.length, cy = s.dots.reduce((a, d) => a + d[2], 0) / s.dots.length;
    return [r1(Math.max(x0, Math.min(x0 + w, cx))), r1(Math.max(y0, Math.min(y1, cy)))];
  };
  const label = (s) => {
    const [x0, yb, w] = s.lb; const [ax, ay] = anchor(s);
    let out = `<g class="sc lbl" data-a="${ax},${ay}" data-b="${r1(x0)},${r1(yb - FS - (s.ruby ? 5.2 : 0))},${r1(x0 + w)},${r1(yb + 1.5)}" data-p="${s.lines.length + (s.xf || []).length}" style="transform-origin:${ax}px ${ay}px"><text class="nm" x="${x0}" y="${yb}" textLength="${w}">${esc(s.name)}</text>`;
    if (s.ruby) {
      const kw = [...s.yomi].length * KS;
      out += `<text class="kn" x="${r1(x0 + w / 2)}" y="${r1(yb - FS - 0.6)}"${kw > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(s.yomi)}</text>`;
    }
    return out + '</g>';
  };
  // 路線名のふだ
  const TF = 5, TK = 3.2;
  const tagSvg = RZ.lines.map((l) => (l.tags || []).map(([x, y]) => {
    const w = r1([...l.name].length * TF * 0.98 + 4), h = TF + TK + 3;
    const kw = Math.min(w - 2, [...l.kana].length * TK);
    return `<g class="sc tgp" data-l="${l.id}" data-x="${x}" data-y="${y}" style="transform-origin:${x}px ${y}px"><rect class="tg" x="${r1(x - w / 2)}" y="${r1(y - h / 2)}" width="${w}" height="${h}" rx="2" fill="${l.color}"/><text class="tk" x="${x}" y="${r1(y - h / 2 + TK + 0.8)}" textLength="${r1(kw)}" lengthAdjust="spacingAndGlyphs">${esc(l.kana)}</text><text class="tn" x="${x}" y="${r1(y + h / 2 - 1.6)}">${esc(l.name)}</text></g>`;
  }).join('')).join('');
  // 乗りかえ：同じ駅の○どうしを、いちばん短い つなぎかた（最小全域木）で白い帯でつなぐ
  const links = (d) => {
    const inT = [0], out = [];
    while (inT.length < d.length) {
      let best = null;
      for (const i of inT) for (let j = 0; j < d.length; j++) if (!inT.includes(j)) {
        const L = Math.hypot(d[i][1] - d[j][1], d[i][2] - d[j][2]);
        if (!best || L < best[0]) best = [L, i, j];
      }
      inT.push(best[2]); out.push([d[best[1]], d[best[2]]]);
    }
    return out;
  };
  // 乗りかえ駅：駅名から それぞれの○へ、細い点線で さす
  const tfSvg = RZ.stations.map((s, i) => {
    if (s.dots.length < 2 && !s.ld) return '';
    const [ax, ay] = anchor(s);
    return s.dots.map((d) => {
      return `<line class="ld" x1="${ax}" y1="${ay}" x2="${d[1]}" y2="${d[2]}"/>`;
    }).join('');
  }).join('');
  // とおるけど とまらない線：○の上に その線を かさねて「とおりすぎる」ことを見せる
  const LB = Object.fromEntries(RZ.lines.map((l) => [l.id, l]));
  // 線ごとの とまる○（ここには とまらない線を かさねない）
  const STOPS = {};
  RZ.stations.forEach((s) => s.dots.forEach((d) => d[0].split(',').forEach((c) => (STOPS[c] = STOPS[c] || []).push([d[1], d[2]]))));
  RZ.lines.forEach((l) => { STOPS[l.id] = STOPS[l.id] || []; });
  // 線を こまかく区切ってから ○のまわりだけ とりだす
  const dense = (p) => p.flatMap((q, k) => {
    if (!k) return [q];
    const a = p[k - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 1));
    return Array.from({ length: n }, (_, j) => [r1(a[0] + (q[0] - a[0]) * (j + 1) / n), r1(a[1] + (q[1] - a[1]) * (j + 1) / n)]);
  });
  const ovSvg = RZ.stations.map((s) => (s.pass || []).map((id) => s.dots.map((d) => LB[id].paths.map((p0) => {
    const p = dense(p0.filter((q) => Math.hypot(q[0] - d[1], q[1] - d[2]) < 60)); const out = []; let cur = [];
    p.forEach((q, k) => {
      const near = Math.hypot(q[0] - d[1], q[1] - d[2]) < 5.5 && !STOPS[id].some((e) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 4);
      if (near) { if (!cur.length && k > 0) cur.push(p[k - 1]); cur.push(q); } else if (cur.length) { cur.push(q); out.push(cur); cur = []; }
    });
    if (cur.length > 1) out.push(cur);
    return out.map((c) => `<polyline class="ln" stroke="${LB[id].color}" points="${pts(c)}"/>`).join('');
  }).join('')).join('')).join('')).join('');
  const dotSvg = (pick) => RZ.stations.map((s, i) => pick(s) ? s.dots.map((d) => `<circle class="st sc" style="transform-origin:${d[1]}px ${d[2]}px;stroke:${LB[d[0].split(',')[0]].color}" data-i="${i}" cx="${d[1]}" cy="${d[2]}" r="2.7"/>`).join('') : '').join('');
  // とまらない線が上を とおる駅の○は下に、それ以外の○は その線より上に描く
  const stLow = dotSvg((s) => (s.pass || []).length), stSvg = dotSvg((s) => !(s.pass || []).length);
  const lbSvg = RZ.stations.map(label).join('');
  // 海と陸：海の色を しいてから、陸を白く ぬる
  const landSvg = RZ.land ? `<rect class="sea" x="-1500" y="-1500" width="${RW + 3000}" height="${RH + 3000}"/><path class="land" d="${RZ.land.map((f) => { let q = ''; for (let i = 0; i < f.length; i += 2) q += (i ? 'L' : 'M') + f[i] + ' ' + f[i + 1]; return q + 'Z'; }).join('')}"/>` : '';
  // 区・市町村の界（細い点線）と 都県の境（太い点線）
  const bdSvg = (RZ.bd || []).map(([t, , , , , f]) => { let q = ''; for (let i = 0; i < f.length; i += 2) q += (i ? ' ' : '') + f[i] + ',' + f[i + 1]; return `<polyline class="bd${t}" points="${q}"/>`; }).join('');
  // 地図のはしで切れる線：「この先も つづくよ」の やじるしと 行き先
  const contDone = [];
  const contSvg = (RZ.cont || []).map((c) => {
    const l = LB[c.l]; const ax = r1(c.x + c.dx * 6), ay = r1(c.y + c.dy * 6), nx = -c.dy, ny = c.dx;
    const tri = [[r1(c.x + c.dx * 12), r1(c.y + c.dy * 12)], [r1(ax + nx * 4), r1(ay + ny * 4)], [r1(ax - nx * 4), r1(ay - ny * 4)]];
    let out = `<g class="cnt" style="transform-origin:${c.x}px ${c.y}px"><line class="ctl" x1="${c.x}" y1="${c.y}" x2="${ax}" y2="${ay}" stroke="${l.color}"/><polygon points="${pts(tri)}" fill="${l.color}"/>`;
    if (!contDone.some((d) => d[0] === c.to && Math.hypot(d[1] - c.x, d[2] - c.y) < 80)) {
      contDone.push([c.to, c.x, c.y]);
      const tx = r1(c.x + c.dx * 22), ty = r1(c.y + c.dy * 22 + 3), an = c.dx > 0.35 ? 'start' : c.dx < -0.35 ? 'end' : 'middle';
      out += `<text class="cn" x="${tx}" y="${ty}" text-anchor="${an}">${esc(c.to)} ほうめん</text>`;
      if (c.yomi && /[\u4e00-\u9fff々]/.test(c.to)) {
        const w = [...c.to].length * 6, kx = an === 'start' ? tx + w / 2 : an === 'end' ? tx - w / 2 - [...' ほうめん'].length * 6 + w / 2 + 0 : tx - [...' ほうめん'].length * 3;
        out += `<text class="ck" x="${r1(an === 'end' ? tx - 6 * 5 - w / 2 : kx)}" y="${r1(ty - 7)}">${esc(c.yomi)}</text>`;
      }
    }
    return out + '</g>';
  }).join('');
  const lineById = Object.fromEntries(RZ.lines.map((l) => [l.id, l]));
  // 線の記号：鉄道会社が使っている記号だけ出す（会社の記号がない線・ほかの線の記号とまちがえやすい線は 出さない）
  const BADGE = { GL: 'G', SSt: 'SW', SSm: 'ST', SIg: 'SY' };
  const NOBADGE = new Set(['JKw', 'JSg', 'JHc', 'JSb', 'JNr', 'JNa', 'JNk', 'JSo', 'JUc', 'JTg', 'JKr', 'JKs', 'JCh', 'IS', 'KM', 'CB', 'CD', 'CG', 'RT', 'YK', 'DR', 'MTc', 'TKc', 'OYc', 'ODc', 'OD', 'SMo', 'SY', 'KSm']);
  const badge = (id) => NOBADGE.has(id) ? '' : (BADGE[id] || id.replace(/[a-z]$/, ''));
  // いまの 運行のようす（公式の おしらせで 確認したもの）。でんしゃ（イメージ）も 走らせない
  const NOTE = { IS: 'いまは じこの ため、ぜんぶの くかんで でんしゃが とまっています（かわりに バスが はしっています）。2027ねん あきごろ また はしる よてい。' };
  // ならんで 1本に見える 線（同じ名前）：一覧には 1つだけ
  const SAMENAME = new Set(['Mb', 'JEn', 'JEm']);
  const chip = (l) => `<span class="chip" style="--c:${l.color}">${badge(l.id) ? `<b>${esc(badge(l.id))}</b>` : ''}${rb(`[${l.name}|${l.kana}]`).replace(/\[|\]/g, '')}</span>`;
  const LEG = RZ.lines.filter((l) => !SAMENAME.has(l.id));
  const legend = LEG.map((l) => `<li>${l.book ? `<a href="train/${l.book}.html" style="--c:${l.color}">` : `<span style="--c:${l.color}">`}${badge(l.id) ? `<b>${esc(badge(l.id))}</b>` : '<b class="nb"></b>'}<span><ruby>${esc(l.name)}<rt>${esc(l.kana)}</rt></ruby><small>${esc(l.op)}${l.book ? '　📘 ずかん' : ''}</small></span>${l.book ? '</a>' : '</span>'}</li>`).join('');
  // 一方通行の線（ディズニーリゾートラインと ユーカリが丘線は 左回り＝反時計回り だけ）。画面は y が下向きなので、面積がプラスなら 点の順が時計回り
  const ONEWAY = { DR: 'ccw', YK: 'ccw' };
  const oneWay = (l, r) => {
    if (!ONEWAY[l.id] || !r.o) return 0;
    let a = 0; const p = r.p; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
    const cw = a > 0; return ONEWAY[l.id] === 'ccw' ? (cw ? -1 : 1) : (cw ? 1 : -1);
  };
  const DATA = JSON.stringify({ s: RZ.stations.map((s) => [s.name, s.ruby ? s.yomi : '', s.lines.filter((id, i, a) => a.findIndex((j) => lineById[j].name === lineById[id].name) === i), s.pass || [], (s.xf || []).map((n) => { const o = RZ.stations.find((t) => t.name === n); return [n, o && o.ruby ? o.yomi : '']; })]), l: Object.fromEntries(RZ.lines.map((l) => [l.id, [l.name, l.kana, l.color, l.book || '', badge(l.id), NOTE[l.id] || '']])), b: (RZ.bd || []), r: RZ.lines.filter((l) => !NOTE[l.id]).flatMap((l) => (l.rt || []).map((r) => [l.color, r.p.flat(), r.s, r.o, oneWay(l, r)])) });
  const okN = RZ.stations.filter((s) => s.ok === 2).length;
  const title = 'ふりがなつき 首都圏の路線図（JR・地下鉄・私鉄）｜こども てつどうずかん';
  const desc = `東京・神奈川・埼玉・千葉の、JR・地下鉄・私鉄の${LEG.length}路線・${RZ.stations.length}駅に ふりがなをつけた路線図。ひらがなで読めるので、子どもが駅の名前をおぼえるのにぴったり。区や市の境めと名前もいっしょに見られます。スマホで拡大できます。`;
  writeFileSync(join(ROOT, 'rosenzu.html'), `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${metaTags(title, desc, `${SITE}rosenzu.html`, 'previews/sheet-shinkansen-sheet-1.jpg')}
<style>${COMMON_CSS}
.top h1{font-size:clamp(22px,6vw,40px)}
main{max-width:900px;margin:auto;padding:12px 10px;line-height:1.7}
h2{font-size:22px;margin:22px 0 8px}
.rzv{display:flex;flex-direction:column;height:100vh;height:100dvh}
.rzv .top{padding:8px 12px 8px}
.rzv .top .in{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
.rzv .top .btn{min-height:36px;padding:4px 12px;font-size:15px}
.rzv .top h1{margin:0;font-size:22px;line-height:1.4}
.rzv .top p{width:100%;font-size:14px}

.rzm{flex:1;min-height:0;display:flex;flex-direction:column;width:100%;max-width:900px;margin:0 auto;padding:8px 10px;box-sizing:border-box}
.rzm .mapw{flex:1 1 auto;height:auto;min-height:0}
.rzm .ver{flex:0 0 auto;margin:2px 6px 0;text-align:right;font-size:10px;line-height:12px;color:#8a958e}
.rzm #panel{flex:0 0 auto;height:20vh;height:20dvh;min-height:96px;overflow-y:auto;margin:2px 0 0;box-sizing:border-box;padding:6px 10px;border-width:2px;border-radius:10px;font-size:12px}

.mapw{position:relative;height:72vh;min-height:420px;background:#eceeec;border:3px solid #21382a;border-radius:14px;overflow:hidden;touch-action:none}
#rz{width:100%;height:100%;display:block;user-select:none;-webkit-user-select:none;will-change:transform;transform-origin:0 0}
.ln{fill:none;stroke-width:3.2px;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.st{fill:#fff;stroke:#222;stroke-width:1.3}
.ld{stroke:#333;stroke-width:1.3;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}
.far .ld{display:none}
.st.on{fill:#ffd84d}
#lb,#ov,#tgs,#trn{pointer-events:none}
.tr .b{fill:#fff;stroke-width:.7}
.tr .w{fill:#26344f}
#tb[aria-pressed=true]{background:#ffd84d}
.tnote{position:absolute;left:8px;top:8px;max-width:calc(100% - 80px);background:#fffd;border-radius:8px;padding:2px 8px;font-size:12px;line-height:1.5}
.toff .tnote{display:none}
.sc{transform:scale(var(--k,1))}
.tk,.tn{fill:#fff;text-anchor:middle;font-family:'Noto Sans JP','Hiragino Sans',sans-serif}
.tk{font-size:3.2px;font-weight:700}
.tn{font-size:5px;font-weight:700}
.tg{stroke:#fff;stroke-width:.8}
.tgp.hid{display:none}
.xf{margin:12px 0 0;font-size:15px;line-height:2}
.xf b{display:inline-block;white-space:nowrap;margin:0 8px 0 0;padding:0 8px;border:2px solid #9aa59e;border-radius:10px;font-size:17px}
.ps{margin:10px 0 0;font-size:14px;line-height:1.7}
.pc{border-bottom:4px solid var(--c);font-weight:700}
.nm{font:700 7px 'Noto Sans JP','Hiragino Sans',sans-serif;fill:#1d2b22}
.nm.ol{fill:none;stroke:#fff;stroke-width:1.6px;stroke-linejoin:round}
.kn{font:400 4.2px 'Noto Sans JP','Hiragino Sans',sans-serif;fill:#3c4d42;text-anchor:middle}
.kn.ol{fill:none;stroke:#fff;stroke-width:1.1px;stroke-linejoin:round}
.lbl.lh{display:none}
.sea{fill:#cfe8f7}
.land{fill:#fff;fill-rule:evenodd;stroke:#9cc7e0;stroke-width:1px;vector-effect:non-scaling-stroke}
#sl{pointer-events:none}
.bd0,.bd1{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.bd0{stroke:#a3aea7;stroke-width:1.3px;stroke-dasharray:5 3}
.bd1{stroke:#8f9a93;stroke-width:2.2px;stroke-dasharray:9 4 2 4}
.vfar .bd0{display:none}
.cnt{transform:scale(var(--q,1))}
#bd,#bdl,#cnt{pointer-events:none}
.bl{font-family:'Noto Sans JP','Hiragino Sans',sans-serif;fill:#7d8a82;font-weight:700;paint-order:stroke;stroke:#fff;stroke-linejoin:round}
.bl.p{fill:#5f6d65}
.ctl{stroke-width:3.2px;vector-effect:non-scaling-stroke;stroke-dasharray:2 2}
.cn{font:700 6px 'Noto Sans JP','Hiragino Sans',sans-serif;fill:#1d2b22}
.cn.ol{fill:none;stroke:#fff;stroke-width:1.6px;stroke-linejoin:round}
.ck{font:400 3.6px 'Noto Sans JP','Hiragino Sans',sans-serif;fill:#3c4d42;text-anchor:middle}
.ck.ol{fill:none;stroke:#fff;stroke-width:1px;stroke-linejoin:round}
.zb{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}
.zb button{width:48px;height:48px;border-radius:12px;border:2px solid #21382a;background:#fff;font-size:26px;font-weight:900}
.hint{position:absolute;left:8px;bottom:8px;background:#fffd;border-radius:8px;padding:2px 8px;font-size:13px}
#panel{overflow-x:hidden;min-height:96px;margin:10px 0;padding:12px 14px;background:#fff;border-radius:14px;border:3px solid #21382a}
#panel .sn{font-size:28px;font-weight:900;line-height:1.9}
#panel rt{font-size:13px;font-weight:700}
#panel .nt{margin:6px 0 0;padding:4px 8px;border-radius:8px;background:#fff4e0;color:#7a3a00;font-size:12px;line-height:1.6}
.rzm #panel p{margin:0;font-size:12px}
.rzm #panel .sn{font-size:16px;line-height:1.7}
.rzm #panel rt{font-size:8px}
.rzm #panel .chip{gap:4px;margin:3px 4px 0 0;padding:2px 6px 2px 2px;border-width:2px;border-radius:12px;font-size:12px}
.rzm #panel .chip b{min-width:18px;height:18px;font-size:9px}
.rzm #panel .chip rt{font-size:7px;font-weight:400}
.rzm #panel .xf{margin:6px 0 0;font-size:11px;line-height:1.8}
.rzm #panel .xf b{margin:0 4px 0 0;padding:0 5px;border-width:1px;border-radius:6px;font-size:12px}
.rzm #panel .ps{margin:6px 0 0;font-size:11px;line-height:1.6}
.chip{max-width:100%;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;margin:4px 6px 0 0;padding:4px 10px 4px 4px;border-radius:20px;border:3px solid var(--c);background:#fff;font-weight:700;text-decoration:none;color:inherit}
.chip b{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;border-radius:50%;background:var(--c);color:#fff;font-size:13px}
.lg{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}
.lg a,.lg>li>span{display:flex;align-items:center;gap:10px;padding:8px 10px;background:#fff;border-radius:12px;border-left:10px solid var(--c);color:inherit;text-decoration:none}
.lg b{display:inline-flex;align-items:center;justify-content:center;min-width:38px;height:38px;border-radius:50%;background:var(--c);color:#fff;font-size:14px}
.lg ruby{font-weight:700;font-size:17px}.lg rt{font-size:10px;font-weight:400}
.lg small{display:block;font-size:12px;color:#4c5d52}
.pager{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0}
.pager .btn{background:#fff;color:#21382a}
/* 横向きで 高さが ひくいとき：地図を左、説明の箱を右に ならべ、見出しは 1行に */
@media (orientation:landscape) and (max-height:540px){
.rzv .top{padding:4px 12px}
.rzv .top .in{flex-wrap:nowrap}
.rzv .top .btn{white-space:nowrap;min-height:30px;padding:2px 10px;font-size:14px}
.rzv .top h1{font-size:17px;white-space:nowrap}
.rzv .top p{width:auto;margin:0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rzm .ver{position:absolute;right:20px;bottom:10px;margin:0;z-index:1;pointer-events:none}
.rzm{position:relative;flex-direction:row;gap:8px;max-width:none;padding:6px 8px;padding-left:max(8px,env(safe-area-inset-left));padding-right:max(8px,env(safe-area-inset-right))}
.rzm .mapw{flex:1 1 auto;height:auto;min-height:0}
.rzm #panel{flex:0 0 25%;height:auto;min-height:0;margin:0;padding:6px 8px;border-width:2px;border-radius:10px;font-size:12px}
}
</style>
${GOATCOUNTER}</head>
<body>
<div class="rzv">
<header class="top"><div class="in"><a class="btn" href="./">← もどる</a><h1>🗺️ ふりがな ろせんず</h1><p>えきを タッチすると、よみかたと とおる せんが でるよ！</p></div></header>
<div class="rzm">
<div class="mapw far toff" id="mw">
<svg id="rz" viewBox="0 0 ${RW} ${RH}" role="img" aria-label="ふりがなつきの路線図"><g id="cam"><g id="sl">${landSvg}</g><g id="bd">${bdSvg}</g><g id="ln">${lineSvg}</g><g id="bdl"></g><g id="tfg">${tfSvg}</g><g id="stg">${stLow}<g id="ov">${ovSvg}</g>${stSvg}</g><g id="cnt">${contSvg}</g><g id="trn"></g><g id="tgs">${tagSvg}</g><g id="lb">${lbSvg}</g></g></svg>
<div class="zb"><button id="zi" aria-label="おおきく">＋</button><button id="zo" aria-label="ちいさく">－</button><button id="tb" aria-label="でんしゃを うごかす／とめる" aria-pressed="false">🚃</button></div>
<div class="tnote" id="tn">🚃 でんしゃは イメージ（ほんものの いちでは ないよ）</div>
<div class="hint">ゆび 2ほんで おおきく できるよ</div>
</div>
<!--ver-->
<div id="panel"><p>えきの ○ を タッチしてね。</p></div>
</div>
</div>
<main>
<h2>この ろせんずの せん（${LEG.length}）</h2>
<ul class="lg">${legend}</ul>
<h2>おうちの人へ</h2>
<p>JR・東京メトロ・都営地下鉄・私鉄の駅名に、ひらがなの ふりがなをつけた路線図です（東京都・神奈川県・埼玉県・千葉県の駅。東京都の島と、新幹線はのせていません）。線の形と駅の位置は国の地図データをもとにしているので、実際の地図の形に近い路線図です。駅名の読みは、2つの資料（Wikidata と OpenStreetMap）で照らし合わせ、${RZ.stations.length}駅のうち${okN}駅は2つの資料で一致または公式の表記で確認しました。残り${RZ.stations.length - okN}駅は1つの資料だけによるものです。まちがいに気づいたら教えてください。線の色は各社の路線の色に合わせた目安です。JRの線は、同じ線路を通る線が重ならないよう少しずらして描いています。灰色の点線は区・市・町・村の境め（太い点線は都県の境め）で、その両がわに名前とふりがなを出しています（横浜市などの政令市は区ごと）。うすい水色は海と、大きな川・湖です。地図のはしで切れている線は、やじるしと「〇〇 ほうめん」で、その先の駅を示しています。地図の上を うごく でんしゃは、線の上を 駅で止まりながら、本物と同じ左側通行で走る「イメージ」で、実際の列車の位置・本数・時刻ではありません（🚃 のボタンを押すと走り出し、もう一度押すと止まります）。</p>
<nav class="pager"><a class="btn" href="./">いちらんへ もどる</a></nav>
</main>
<footer>線路と駅の位置：「国土数値情報（鉄道データ）」（国土交通省、2024年）を加工して作成。地図の範囲・区や市の境めと名前：「国土数値情報（行政区域データ）」（国土交通省、2024年）を加工して作成。川や湖の水面：© OpenStreetMap contributors（ODbL）。区や市の名前の読み：総務省「全国地方公共団体コード」。駅名の読み：Wikidata（CC0）、© OpenStreetMap contributors（ODbL）で照合。名前のちがう乗りかえ駅：各鉄道会社の公式ページ（東京メトロ・都営交通・JR東日本・りんかい線・ゆりかもめ・京成電鉄・東急電鉄・京急電鉄・京王電鉄・小田急電鉄・東武鉄道・西武鉄道・秩父鉄道・多摩都市モノレール・江ノ島電鉄）で乗りかえ駅とされているものだけ（2026年12月に確認）。ほかの線と同じ線路を走る区間の駅・駅名の書き方（ケ・ヶ）・いすみ鉄道の運休：JR東日本の時刻表の駅ページ、東急電鉄・東武鉄道・京急電鉄・京王電鉄・小田急電鉄の駅一覧や駅ページ、いすみ鉄道のおしらせ（2026年12月24日に確認）。<br>${DISCLAIMER}</footer>
<script>
(function(){
var D=${DATA};
var svg=document.getElementById('rz'),mw=document.getElementById('mw'),W=${RW},H=${RH};
var vb={x:0,y:0,w:W,h:H};
var FL=[],FT=[],pinch=null,CAM=document.getElementById('cam'),VBS='',KC=0,VC={x:0,y:0},RC=null,K0='',Q0='',LBG=document.getElementById('lb'),TGG=document.getElementById('tgs'),STG=document.getElementById('stg'),CNG=document.getElementById('cnt'),pend=0;function pinchText(px){var k=Math.min(1,Math.pow(2/px,0.8)).toFixed(3);LBG.style.setProperty('--k',k);TGG.style.setProperty('--k',k);STG.style.setProperty('--k',k);K0=k;var q=(px<1.6?1.7/px:+k).toFixed(3);CNG.style.setProperty('--q',q);Q0=q;
FL.forEach(function(e){e.style.setProperty('--k',(1.7/px).toFixed(3))});FT.forEach(function(e){e.style.setProperty('--k',(1.6/px).toFixed(3))});bdl.style.display='none';onK(px)}
function rect(){var m=mw.getBoundingClientRect(),l=m.left+mw.clientLeft,t=m.top+mw.clientTop,w=svg.clientWidth,h=svg.clientHeight;return {left:l,top:t,width:w,height:h,right:l+w,bottom:t+h}}
function fit(){var r=rect(),a=r.width/r.height;if(a<W/H){vb.h=H;vb.w=H*a;vb.x=(W-vb.w)/2;vb.y=0}else{vb.w=W;vb.h=W/a;vb.x=0;vb.y=(H-vb.h)/2}set()}
function set(){if(!pend){pend=1;requestAnimationFrame(function(){pend=0;apply()})}}
function apply(){var r=rect();if(r.width&&r.height){var cy=vb.y+vb.h/2;vb.h=vb.w*r.height/r.width;vb.y=cy-vb.h/2}var mn=60;if(vb.w<mn){var c=vb.x+vb.w/2,d=vb.y+vb.h/2,k=mn/vb.w;vb.w*=k;vb.h*=k;vb.x=c-vb.w/2;vb.y=d-vb.h/2}
var px=r.width/vb.w;if(pinch&&KC&&px/KC>0.7&&px/KC<1.5){svg.style.transform='translate('+((VC.x-vb.x)*px).toFixed(1)+'px,'+((VC.y-vb.y)*px).toFixed(1)+'px) scale('+(px/KC).toFixed(4)+')';pinchText(px);return}bdl.style.display='';svg.style.transform='';if(VBS!==r.width+' '+r.height){VBS=r.width+' '+r.height;svg.setAttribute('viewBox','0 0 '+VBS)}KC=px;VC={x:vb.x,y:vb.y};CAM.setAttribute('transform','matrix('+px+' 0 0 '+px+' '+(-vb.x*px).toFixed(2)+' '+(-vb.y*px).toFixed(2)+')');mw.classList.toggle('far',px<1.6);mw.classList.toggle('near',px>=2.6);K=Math.min(1,Math.pow(2/px,0.8)).toFixed(3);if(K!==K0){K0=K;LBG.style.setProperty('--k',K);TGG.style.setProperty('--k',K);STG.style.setProperty('--k',K)}mw.classList.toggle('vfar',px<0.12);var q=(px<1.6?1.7/px:+K).toFixed(3);if(q!==Q0){Q0=q;CNG.style.setProperty('--q',q)}showTags(px);showLabels(px);showBd(px);onK(px)}
var BL=D.b.map(function(b){var f=b[5],x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(var i=0;i<f.length;i+=2){x0=Math.min(x0,f[i]);x1=Math.max(x1,f[i]);y0=Math.min(y0,f[i+1]);y1=Math.max(y1,f[i+1])}return {t:b[0],n:[b[1],b[2]],p:[b[3],b[4]],k:[b[6]||'',b[7]||''],kp:[b[8]||'',b[9]||''],f:f,bb:[x0,y0,x1,y1]}}),bdl=document.getElementById('bdl'),NS0='http://www.w3.org/2000/svg',SLB=[];
function bt(x,y,s,fs,cls){var t=document.createElementNS(NS0,'text');t.setAttribute('x',x.toFixed(1));t.setAttribute('y',y.toFixed(1));t.setAttribute('font-size',fs.toFixed(2));t.setAttribute('stroke-width',(fs*0.3).toFixed(2));t.setAttribute('text-anchor','middle');t.setAttribute('class',cls);t.textContent=s;return t}
// 界の名前：見えている界の線ごとに、両がわの名前を1組だけ。画面のまん中に近いところから さがして、駅名・駅の○・乗りかえの点線・路線名のふだ・ほかの名前と かさならない ところに出す（なければ 出さない）。線路とも なるべく かさならない ところを 先に さがす
function showBd(px){while(bdl.firstChild)bdl.removeChild(bdl.firstChild);var far=px<0.12,cx=vb.x+vb.w/2,cy=vb.y+vb.h/2,X0=vb.x+vb.w*0.1,X1=vb.x+vb.w*0.9,Y0=vb.y+vb.h*0.12,Y1=vb.y+vb.h*0.9,fs=11/px,best={};
BL.forEach(function(b){if(far&&!b.t)return;if(b.bb[2]<X0||b.bb[0]>X1||b.bb[3]<Y0||b.bb[1]>Y1)return;var f=b.f,bd=1e18,bp=null,cs=[],acc=0;
var st=45/px;for(var i=0;i+3<f.length;i+=2){var ax=f[i],ay=f[i+1],dx=f[i+2]-ax,dy=f[i+3]-ay,L=dx*dx+dy*dy;if(!L)continue;if(Math.max(ax,ax+dx)<X0||Math.min(ax,ax+dx)>X1||Math.max(ay,ay+dy)<Y0||Math.min(ay,ay+dy)>Y1)continue;L=Math.sqrt(L);acc+=L;if(acc<st&&bp)continue;acc=0;var u0=Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/L/L)),n=Math.min(40,Math.floor(L/st));for(var m=-1;m<=n;m++){var u=m<0?u0:(m+.5)/(n+1),x=ax+u*dx,y=ay+u*dy;if(x<X0||x>X1||y<Y0||y>Y1)continue;var d=(x-cx)*(x-cx)+(y-cy)*(y-cy);cs.push([x,y,dy/L,-dx/L,d]);if(d<bd){bd=d;bp=1}}}
if(!bp)return;var nm=far?b.p:b.n,ky=far?b.kp:b.k,k=nm[0]+'|'+nm[1],k2=nm[1]+'|'+nm[0];if(best[k2]){k=k2;cs.forEach(function(c){c[2]=-c[2];c[3]=-c[3]})}else if(!best[k])best[k]={d:1e18,p:[],n:nm,y:ky,t:b.t};var o=best[k];o.d=Math.min(o.d,bd);o.p=o.p.concat(cs)});
var ok=SLB.concat(TB),sg=px>=0.4?segs():[];if(px>=1.6){var rr=2.7*K+2/px,q=2/px,mg=60/px;SC.forEach(function(c){if(c.x>vb.x-mg&&c.x<vb.x+vb.w+mg&&c.y>vb.y-mg&&c.y<vb.y+vb.h+mg)ok.push([c.x-rr,c.y-rr,c.x+rr,c.y+rr])});
LDS.forEach(function(l){if(Math.max(l[0],l[2])<vb.x||Math.min(l[0],l[2])>vb.x+vb.w||Math.max(l[1],l[3])<vb.y||Math.min(l[1],l[3])>vb.y+vb.h)return;var n=Math.ceil(Math.hypot(l[2]-l[0],l[3]-l[1])*px/8)||1;for(var i=0;i<=n;i++){var x=l[0]+(l[2]-l[0])*i/n,y=l[1]+(l[3]-l[1])*i/n;ok.push([x-q,y-q,x+q,y+q])}})}
Object.keys(best).map(function(k){return best[k]}).sort(function(u,v){return (v.t-u.t)||(u.d-v.d)}).forEach(function(o){var cs=o.p.sort(function(u,v){return u[4]-v[4]}).slice(0,40);function put(P,av){var bx=[];
[[o.n[0],1,o.y[0]],[o.n[1],-1,o.y[1]]].forEach(function(z){var rb=/[\u4e00-\u9fff々ヶ]/.test(z[0])?z[2]:'',w=Math.max(z[0].length*fs,rb.length*fs*0.5),hh=rb?fs*0.85:fs*0.55,nx=P[2]*z[1],ny=P[3]*z[1],g=fs*0.55,tx=P[0]+nx*(g+w/2*Math.abs(nx)),ty=P[1]+ny*(g+hh*Math.abs(ny));bx.push([tx-w/2,ty-hh,tx+w/2,ty+fs*0.55,tx,ty+fs*0.36+(rb?fs*0.3:0),z[0],rb])});
for(var i=0;i<2;i++){if(bx[i][0]<vb.x||bx[i][2]>vb.x+vb.w||bx[i][1]<vb.y||bx[i][3]>vb.y+vb.h)return false}for(var i=0;i<2;i++)for(var j=0;j<ok.length;j++){var q=bx[i],r=ok[j];if(q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1])return false}
if(av&&(cross(bx[0],sg,1/px)||cross(bx[1],sg,1/px)))return false;
bx.forEach(function(q){ok.push(q);bdl.appendChild(bt(q[4],q[5],q[6],fs,o.t?'bl p':'bl'));if(q[7])bdl.appendChild(bt(q[4],q[5]-fs*0.98,q[7],fs*0.5,o.t?'bl p':'bl'))});return true}
cs.some(function(P){return put(P,true)})||sg.length&&cs.some(function(P){return put(P,false)})})}
var LNS=[].slice.call(document.querySelectorAll('#ln .ln')).map(function(e){var f=e.getAttribute('points').trim().split(/[ ,]+/).map(Number),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(var i=0;i<f.length;i+=2){x0=Math.min(x0,f[i]);x1=Math.max(x1,f[i]);y0=Math.min(y0,f[i+1]);y1=Math.max(y1,f[i+1])}return {f:f,b:[x0,y0,x1,y1]}});
// 見えている はんいの 線路（まっすぐな きれはしごと）
function segs(){var o=[],X0=vb.x,Y0=vb.y,X1=X0+vb.w,Y1=Y0+vb.h;LNS.forEach(function(l){if(l.b[2]<X0||l.b[0]>X1||l.b[3]<Y0||l.b[1]>Y1)return;var f=l.f;for(var i=0;i+3<f.length;i+=2){var a=f[i],b=f[i+1],c=f[i+2],d=f[i+3];if(!(a<X0&&c<X0||a>X1&&c>X1||b<Y0&&d<Y0||b>Y1&&d>Y1))o.push([a,b,c,d])}});return o}
function cross(q,g,m){var x0=q[0]-m,y0=q[1]-m,x1=q[2]+m,y1=q[3]+m;for(var i=0;i<g.length;i++){var s=g[i],a=s[0],b=s[1],c=s[2],d=s[3];if(a<x0&&c<x0||a>x1&&c>x1||b<y0&&d<y0||b>y1&&d>y1)continue;var h=function(x,y){return (c-a)*(y-b)-(d-b)*(x-a)},u=h(x0,y0),v=h(x1,y0),w=h(x0,y1),z=h(x1,y1);if(!(u>0&&v>0&&w>0&&z>0||u<0&&v<0&&w<0&&z<0))return true}return false}
var LDS=[].slice.call(document.querySelectorAll('.ld')).map(function(e){return ['x1','y1','x2','y2'].map(function(n){return +e.getAttribute(n)})});
var TG=[].slice.call(document.querySelectorAll('.tgp')).map(function(e){var r=e.firstChild;return {e:e,l:e.getAttribute('data-l'),x:+e.getAttribute('data-x'),y:+e.getAttribute('data-y'),w:+r.getAttribute('width'),h:+r.getAttribute('height')}}),TB=[];
// 引いたときの駅名：のりかえの多い駅から、重ならないものだけ、読める大きさで出す
var LBL=[].slice.call(document.querySelectorAll('.lbl')).map(function(e,i){var a=e.getAttribute('data-a').split(',').map(Number),b=e.getAttribute('data-b').split(',').map(Number);return {e:e,i:i,a:a,b:b,p:+e.getAttribute('data-p')}}).sort(function(u,v){return v.p-u.p});
// 白いふちは、字とは べつの text にして うしろに かく（iPad の Safari で、ふちつきの字の 黒いところだけが 消えるため）。はじめて見えるときに 1回だけ つくる
function outline(g){if(g.ol)return;g.ol=1;var f=g.querySelector('text');[].slice.call(g.querySelectorAll('text')).forEach(function(t){var c=t.cloneNode(true);c.classList.add('ol');c.setAttribute('aria-hidden','true');g.insertBefore(c,f)})}
[].slice.call(document.querySelectorAll('g.cnt')).forEach(outline);
function showLabels(px){SLB=[];FL=[];if(px>=1.6){var K0=Math.min(1,Math.pow(2/px,0.8));var mg=Math.max(50,vb.w*0.25);LBL.forEach(function(t){t.e.style.removeProperty('--k');var a=t.a,b=t.b,v=a[0]>vb.x-mg&&a[0]<vb.x+vb.w+mg&&a[1]>vb.y-mg&&a[1]<vb.y+vb.h+mg;if(v)outline(t.e);t.e.classList.toggle('lh',!v);if(v)SLB.push([a[0]+(b[0]-a[0])*K0,a[1]+(b[1]-a[1])*K0,a[0]+(b[2]-a[0])*K0,a[1]+(b[3]-a[1])*K0])});return}
var k=1.7/px,ok=TB.slice(),x0=vb.x,x1=vb.x+vb.w,y0=vb.y,y1=vb.y+vb.h,pd=2/px;
LBL.forEach(function(t){var a=t.a,b=t.b,q=[a[0]+(b[0]-a[0])*k-pd,a[1]+(b[1]-a[1])*k-pd,a[0]+(b[2]-a[0])*k+pd,a[1]+(b[3]-a[1])*k+pd],v=q[2]>x0&&q[0]<x1&&q[3]>y0&&q[1]<y1;
if(v)for(var i=0;i<ok.length;i++){var o=ok[i];if(q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]){v=false;break}}
if(v){outline(t.e);ok.push(q);t.e.style.setProperty('--k',k.toFixed(3));FL.push(t.e)}t.e.classList.toggle('lh',!v)});SLB=ok}
// 路線名のふだは、いま見えている はんいに 1本の線につき1まいだけ（まん中にいちばん近いもの）
function showTags(px){FT=[];var cx=vb.x+vb.w/2,cy=vb.y+vb.h/2,mx=vb.w*0.08,my=vb.h*0.08,by={};TB=[];
TG.forEach(function(t){t.e.classList.add('hid');t.e.style.removeProperty('--k');if(t.x<vb.x+mx||t.x>vb.x+vb.w-mx||t.y<vb.y+my||t.y>vb.y+vb.h-my)return;t.d=(t.x-cx)*(t.x-cx)+(t.y-cy)*(t.y-cy);(by[t.l]=by[t.l]||[]).push(t)});
var L=Object.keys(by).map(function(l){return by[l].sort(function(u,v){return u.d-v.d})});
if(px>=1.6){var k1=Math.min(1,Math.pow(2/px,0.8));L.forEach(function(a){var t=a[0];t.e.classList.remove('hid');TB.push([t.x-t.w*k1/2,t.y-t.h*k1/2,t.x+t.w*k1/2,t.y+t.h*k1/2])});return}
// 引いたとき：ふだを 読める大きさのまま出し、重なるものは その線の べつの ふだに かえる
var k=1.6/px,pd=1.5/px;L.sort(function(u,v){return u[0].d-v[0].d}).forEach(function(a){for(var i=0;i<a.length;i++){var t=a[i],q=[t.x-t.w*k/2-pd,t.y-t.h*k/2-pd,t.x+t.w*k/2+pd,t.y+t.h*k/2+pd],v=q[0]>vb.x&&q[2]<vb.x+vb.w&&q[1]>vb.y&&q[3]<vb.y+vb.h;
if(v)for(var j=0;j<TB.length;j++){var o=TB[j];if(q[0]<o[2]&&q[2]>o[0]&&q[1]<o[3]&&q[3]>o[1]){v=false;break}}
if(v){TB.push(q);t.e.style.setProperty('--k',k.toFixed(3));t.e.classList.remove('hid');FT.push(t.e);return}}})}
function zoom(k,cx,cy){var r=rect();var mx=vb.x+(cx-r.left)/r.width*vb.w,my=vb.y+(cy-r.top)/r.height*vb.h;if(vb.w*k>W*1.6)k=W*1.6/vb.w;vb.w*=k;vb.h*=k;vb.x=mx-(cx-r.left)/r.width*vb.w;vb.y=my-(cy-r.top)/r.height*vb.h;set()}
var P={};pinch=null;
// 指が 10px より うごくまでは タッチとみなす（地図も うごかさない）
var ds=null,drag=false,multi=false;svg.addEventListener('pointerdown',function(e){if(e.isPrimary)P={};if(!Object.keys(P).length){ds=[e.clientX,e.clientY];drag=false;multi=false}else multi=true;svg.setPointerCapture(e.pointerId);P[e.pointerId]=[e.clientX,e.clientY]});
svg.addEventListener('pointermove',function(e){if(!P[e.pointerId])return;var ids=Object.keys(P);var o=P[e.pointerId];P[e.pointerId]=[e.clientX,e.clientY];var r=rect();
if(ids.length===1){var dx=e.clientX-o[0],dy=e.clientY-o[1];if(!drag&&!multi&&Math.hypot(e.clientX-ds[0],e.clientY-ds[1])<=10)return;drag=true;vb.x-=dx/r.width*vb.w;vb.y-=dy/r.height*vb.h;set()}
else if(ids.length===2){var a=P[ids[0]],b=P[ids[1]];var d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d}});
function up(e){delete P[e.pointerId];if(Object.keys(P).length<2&&pinch){pinch=null;set()}}
// タッチした所から いちばん近い駅：○は 指のはば（28px）まで、駅名は 字の上か すぐそばなら その駅
var SC=[].slice.call(document.querySelectorAll('.st')).map(function(e){return {x:+e.getAttribute('cx'),y:+e.getAttribute('cy'),i:+e.getAttribute('data-i')}});
function hit(cx,cy){var r=rect(),px=r.width/vb.w,x=vb.x+(cx-r.left)/px,y=vb.y+(cy-r.top)/px,bd=28,bi=-1;
SC.forEach(function(c){var d=Math.hypot(c.x-x,c.y-y)*px;if(d<bd){bd=d;bi=c.i}});
var k=px<1.6?1.7/px:+K;LBL.forEach(function(t){if(t.e.classList.contains('lh'))return;var a=t.a,b=t.b,dx=Math.max(a[0]+(b[0]-a[0])*k-x,x-a[0]-(b[2]-a[0])*k,0),dy=Math.max(a[1]+(b[1]-a[1])*k-y,y-a[1]-(b[3]-a[1])*k,0),d=Math.hypot(dx,dy)*px;if(d<8&&10+d<bd){bd=10+d;bi=t.i}});return bi}
svg.addEventListener('pointerup',function(e){var tap=P[e.pointerId]&&!drag&&!multi;up(e);if(tap){var i=hit(e.clientX,e.clientY);if(i>=0)show(i)}});
svg.addEventListener('pointercancel',up);
var wt=0;svg.addEventListener('wheel',function(e){e.preventDefault();if(!pinch)pinch=-1;zoom(e.deltaY>0?1.25:0.8,e.clientX,e.clientY);clearTimeout(wt);wt=setTimeout(function(){pinch=null;set()},180)},{passive:false});
document.getElementById('zi').onclick=function(){var r=rect();zoom(0.6,r.left+r.width/2,r.top+r.height/2)};
document.getElementById('zo').onclick=function(){var r=rect();zoom(1.6,r.left+r.width/2,r.top+r.height/2)};
var cur=null;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// えらんだ駅の ○は、引いたときも 黄色が見える大きさに
function onK(px){if(cur)cur.forEach(function(e){e.style.setProperty('--k',Math.max(Math.min(1,Math.pow(2/px,0.8)),2/px).toFixed(3))})}
function show(i){var s=D.s[i];if(cur)cur.forEach(function(e){e.classList.remove('on');e.style.removeProperty('--k')});cur=[].slice.call(document.querySelectorAll('.st[data-i="'+i+'"]'));cur.forEach(function(e){e.classList.add('on')});onK(svg.clientWidth/vb.w);
var h='<div class="sn">'+(s[1]?'<ruby>'+esc(s[0])+'<rt>'+esc(s[1])+'</rt></ruby>':esc(s[0]))+'</div>';
s[2].forEach(function(id){var l=D.l[id];var inner=(l[4]?'<b>'+esc(l[4])+'</b>':'')+(l[0]===l[1]?esc(l[0]):'<ruby>'+esc(l[0])+'<rt>'+esc(l[1])+'</rt></ruby>');h+=l[3]?'<a class="chip" style="--c:'+l[2]+'" href="train/'+l[3]+'.html">'+inner+' 📘</a>':'<span class="chip" style="--c:'+l[2]+'">'+inner+'</span>'});
s[2].forEach(function(id){if(D.l[id][5])h+='<p class="nt">⚠️ '+esc(D.l[id][0])+'：'+esc(D.l[id][5])+'</p>'});if(s[4].length){h+='<p class="xf">🚶 あるいて のりかえ できる えき<br>'+s[4].map(function(x){return '<b>'+(x[1]?'<ruby>'+esc(x[0])+'<rt>'+esc(x[1])+'</rt></ruby>':esc(x[0]))+'</b>'}).join('')+'</p>'}if(s[3].length){h+='<p class="ps">この えきの ○の うえを とおるけど、とまらない せん：'+s[3].map(function(id){var l=D.l[id];return '<span class="pc" style="--c:'+l[2]+'">'+esc(l[1])+'</span>'}).join('、')+'</p>'}document.getElementById('panel').innerHTML=h}
// うごく でんしゃ（イメージ）：線の上を、とまる駅で とまりながら 行ったり来たりする。ほんものの位置ではない
var K=1,TR=[],trg=document.getElementById('trn'),NS='http://www.w3.org/2000/svg',ton=false,raf=0,tl=0;
var made=false;function mkTrains(){if(made)return;made=true;D.r.forEach(function(r){var f=r[1],P=[],C=[0];for(var i=0;i<f.length;i+=2){P.push([f[i],f[i+1]]);if(i)C.push(C[C.length-1]+Math.hypot(f[i]-f[i-2],f[i+1]-f[i-1]))}
var R={c:r[0],P:P,C:C,L:C[C.length-1],S:r[2],o:r[3]},ns=R.S.length,n=Math.max(1,Math.min(ns-1,Math.round(R.L/380)));
(r[4]?[r[4]]:[1,-1]).forEach(function(dir){for(var j=0;j<n;j++){var k=Math.floor((j+(dir<0?.5:0))*ns/n)%ns;var g=document.createElementNS(NS,'g');g.setAttribute('class','tr');var h='';for(var q=0;q<3;q++){var sh=q===0?'M-3.4 -1.9H1.6Q3.6 -1.9 3.6 0Q3.6 1.9 1.6 1.9H-3.4Z':q===2?'M3.4 -1.9H-1.6Q-3.6 -1.9 -3.6 0Q-3.6 1.9 -1.6 1.9H3.4Z':'M-3.4 -1.9H3.4V1.9H-3.4Z';h+='<g><path class="b" d="'+sh+'" stroke="'+R.c+'"/><rect x="-3.4" y=".75" width="6.8" height=".75" fill="'+R.c+'"/>'+(q===0?'<rect class="w" x="1.7" y="-1.2" width="1.2" height="1.5" rx=".4"/>':'')+'<rect class="w" x="-2.7" y="-1.2" width="1.1" height="1.2"/><rect class="w" x="-.9" y="-1.2" width="1.1" height="1.2"/>'+(q!==0?'<rect class="w" x=".9" y="-1.2" width="1.1" height="1.2"/>':'')+'</g>'}g.innerHTML=h;g.style.display='none';trg.appendChild(g);
TR.push({R:R,d:dir,sd:r[4]?0:1,i:k,u:R.S[k],w:Math.random()*3,g:g,c:[].slice.call(g.children),vis:false})}})})}
function at(R,u){var C=R.C,lo=0,hi=C.length-1;if(R.o){u=((u%R.L)+R.L)%R.L}else{u=Math.max(0,Math.min(R.L,u))}while(hi-lo>1){var m=(lo+hi)>>1;if(C[m]<=u)lo=m;else hi=m}var a=R.P[lo],b=R.P[hi]||a,L=(C[hi]-C[lo])||1,t=(u-C[lo])/L;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]}
function nxt(t){var R=t.R,ns=R.S.length,j=t.i+t.d;if(R.o){j=(j+ns)%ns}else if(j<0||j>=ns){t.d=-t.d;j=t.i+t.d}return j}
function gap(t,j){var R=t.R,g=(R.S[j]-t.u)*t.d;if(R.o&&g<=0)g+=R.L;return g}
function step(ts){var dt=Math.min(.1,(ts-(tl||ts))/1000);tl=ts;var x0=vb.x-20,x1=vb.x+vb.w+20,y0=vb.y-20,y1=vb.y+vb.h+20,big=vb.w>3000;
TR.forEach(function(t){if(t.w>0){t.w-=dt}else{var j=nxt(t),g=gap(t,j),V=Math.min(32,Math.sqrt(2*30*Math.max(g,0))+2),mv=V*dt;if(mv>=g){t.u=t.R.S[j];t.i=j;t.w=1.2}else t.u+=mv*t.d}
var p=at(t.R,t.u),v=!big&&p[0]>x0&&p[0]<x1&&p[1]>y0&&p[1]<y1;
if(v!==t.vis){t.g.style.display=v?'':'none';t.vis=v}
if(v)for(var q=0;q<3;q++){var u=t.u-t.d*q*7.3*K,pp=q?at(t.R,u):p;if(!t.R.o&&(u<0||u>t.R.L)){pp=at(t.R,u<0?0:t.R.L)}var a=pp[2]+(t.d<0?Math.PI:0),ox=Math.sin(pp[2])*1.4*t.d*t.sd,oy=-Math.cos(pp[2])*1.4*t.d*t.sd;
t.c[q].setAttribute('transform','translate('+(pp[0]+ox).toFixed(1)+' '+(pp[1]+oy).toFixed(1)+') rotate('+(a*57.3).toFixed(0)+') scale('+K+')')}});raf=requestAnimationFrame(step)}
function tset(on){if(on)mkTrains();ton=on;document.getElementById('tb').setAttribute('aria-pressed',on);mw.classList.toggle('toff',!on);trg.style.display=on?'':'none';cancelAnimationFrame(raf);tl=0;if(on)raf=requestAnimationFrame(step)}
document.getElementById('tb').onclick=function(){tset(!ton)};
window.addEventListener('resize',set);if(window.ResizeObserver)new ResizeObserver(function(){set()}).observe(svg);fit();
var T=${JSON.stringify((({x,y})=>[x,y])(RZ.stations.find((s)=>s.name==='東京'&&s.lines.includes('JY'))))},r0=rect();vb.w=r0.width/2;vb.h=r0.height/2;vb.x=T[0]-vb.w/2;vb.y=T[1]-vb.h/2;set();tset(ton);
})();
</script>
</body></html>
`);
}
// でんしゃクイズ（quiz.html）。3つの むずかしさ、どれも3たく。広告・外へのリンクは置かない
//  やさしい: 写真を見て なまえ。ふつう: 会社・何両・形式（写真つき）。むずかしい: data/quiz-hard.json（図鑑の2ページめから作った問題）
// 見た目や走る線が重なって、写真や名前だけでは決められない組は、同じ問題の選択肢に並べない
const QUIZ_SAME = [['nozomi', 'hikari', 'kodama'], ['sei', 'seis'], ['ut', 'shonan'], ['yamanote', 'sobu'], ['oda', 'gse'], ['keio', 'ino']];
const qGroup = (slug) => (QUIZ_SAME.findIndex((g) => g.includes(slug)) + 1) || 0;
// 何両編成かの問題は、両数が1つに決まる車両だけ（8両と10両がある、つないで長くなる などは出さない）
// ひかり・こだまは 山陽新幹線に8両もあるので出さない（2026-12-23 ファクトチェックG）
const QUIZ_CARS = { yamanote: 11, hayabusa: 10, 'doctor-yellow': 7, sobu: 10, oda: 10, keio: 10, ino: 5, tama: 4, maru: 6, gin: 6, rk: 10, tozai: 10, dento: 10, nozomi: 16, komachi: 7, kagayaki: 12, tsubasa: 7, gse: 7, spacia: 6, 'skyliner-ae': 8, 'saphir-e261': 8, 'keikyu-2100': 8, 'tokyo-monorail-10000': 6, 'chiba-monorail-0': 2, 'hitachi-e657': 10, 'nambu-e233': 6, 'musashino-e231': 8, 'disney-resort-100': 6, 'koumi-kiha110': 2, toden: 1 };
const parts = (c) => c.split('・');
// ふつうの問題での よびかた。列車の名前と形式が1つに決まらないものは、写真の車両が分かる名前にする
const QUIZ_NAME = { gse: 'ロマンスカーGSE' };
// 会社の問題を出さない車両（こだまは JR東海と JR西日本の両方が走らせ、図鑑は東海道新幹線の こだまだけを書いているため）
const QUIZ_NO_COMPANY = ['kodama'];
// 会社の問題で形式をそえる車両（はやぶさは JR北海道の H5系もあるので、E5系の会社として聞く）
const QUIZ_COMPANY_OF = { hayabusa: 'はやぶさ（E5けい）' };
// 会社名・形式名に ふりがなを つける（答えの ボタンと けっかの 一覧で使う）
const QUIZ_YOMI = { 舞浜リゾートライン: 'まいはまリゾートライン', 千葉都市モノレール: 'ちばとしモノレール', 東京臨海高速鉄道: 'とうきょうりんかいこうそくてつどう', 東京都交通局: 'とうきょうとこうつうきょく', 都電荒川線: 'とでんあらかわせん', 小田急電鉄: 'おだきゅうでんてつ', 京王電鉄: 'けいおうでんてつ', 西武鉄道: 'せいぶてつどう', 東急電鉄: 'とうきゅうでんてつ', 東武鉄道: 'とうぶてつどう', 京成電鉄: 'けいせいでんてつ', 京急電鉄: 'けいきゅうでんてつ', 東京地下鉄: 'とうきょうちかてつ', 多摩都市: 'たまとし', 東日本: 'ひがしにほん', 西日本: 'にしにほん', 東海: 'とうかい', 東京: 'とうきょう', 小田急: 'おだきゅう', 京王: 'けいおう', 西武: 'せいぶ', 東急: 'とうきゅう', 東武: 'とうぶ', 京成: 'けいせい', 京急: 'けいきゅう', 番台: 'ばんだい', 編成: 'へんせい', 系: 'けい', 形: 'がた', 代: 'だい' };
const yomiRe = new RegExp(Object.keys(QUIZ_YOMI).sort((a, b) => b.length - a.length).join('|'), 'g');
const yomi = (str) => {
  const html = rb(String(str).replace(yomiRe, (w) => `[${w}|${QUIZ_YOMI[w]}]`));
  const bare = html.replace(/<ruby>.*?<\/ruby>/g, '').match(/[\u4e00-\u9fff]/);
  if (bare) throw new Error(`クイズの答えに ふりがなの ない 漢字: ${str}`);
  return html;
};
const quizTrains = data.trains.map((t) => {
  const p = photoMap[`${t.slug}/main.jpg`];
  if (!p) throw new Error(`クイズの写真の出典がない: ${t.slug}`);
  return { s: t.slug, k: t.kana, o: yomi(t.official), d: t.kind, c: t.color.line, a: p.author, l: p.license, g: qGroup(t.slug) };
});
const normalQ = [];
for (const t of data.trains) {
  const g = qGroup(t.slug);
  const ok = (u) => u.slug !== t.slug && !(g && qGroup(u.slug) === g);
  // 同じ組の車両の会社（こだま→JR西日本 など）も、まちがいの選択肢に入れない
  const mine = data.trains.filter((u) => u.slug === t.slug || (g && qGroup(u.slug) === g)).flatMap((u) => parts(u.company));
  const companies = [...new Set(data.trains.filter(ok).map((u) => u.company))].filter((c) => !parts(c).some((x) => mine.includes(x)));
  const nm = esc(QUIZ_NAME[t.slug] || t.kana);
  if (!QUIZ_NO_COMPANY.includes(t.slug)) normalQ.push({ s: t.slug, p: 1, q: `${QUIZ_COMPANY_OF[t.slug] || nm}は どの <ruby>会社<rt>かいしゃ</rt></ruby>の でんしゃ？`, a: yomi(t.company), x: companies.map(yomi) });
  if (QUIZ_CARS[t.slug]) {
    const n = QUIZ_CARS[t.slug];
    normalQ.push({ s: t.slug, p: 1, q: `${nm}は なん<ruby>両<rt>りょう</rt></ruby>で <ruby>走<rt>はし</rt></ruby>る？`, a: `${n}<ruby>両<rt>りょう</rt></ruby>`, x: [1, 4, 6, 8, 10, 12, 16].filter((m) => m !== n && Math.abs(m - n) <= 6).map((m) => `${m}<ruby>両<rt>りょう</rt></ruby>`) });
  }
  const same = data.trains.filter((u) => ok(u) && u.official !== t.official && u.kind === t.kind);
  const pool = same.length >= 2 ? same : data.trains.filter((u) => ok(u) && u.official !== t.official);
  normalQ.push({ s: t.slug, p: 1, q: `この しゃしんの ${nm}の <ruby>形式<rt>けいしき</rt></ruby>（<ruby>車両<rt>しゃりょう</rt></ruby>の なまえ）は？`, a: yomi(t.official), x: [...new Set(pool.map((u) => u.official))].map(yomi) });
}
for (const q of normalQ) if (q.x.length < 2) throw new Error(`ふつうの問題の選択肢が足りない: ${q.s} ${q.q}`);
const hardQ = JSON.parse(readFileSync(join(ROOT, 'data/quiz-hard.json'), 'utf8')).map((h) => {
  if (!data.trains.some((t) => t.slug === h.s)) throw new Error(`むずかしい問題の車両がない: ${h.s}`);
  if (h.x.length < 2 || h.x.includes(h.a) || new Set(h.x).size !== h.x.length) throw new Error(`むずかしい問題の選択肢がおかしい: ${h.q}`);
  return { s: h.s, p: 0, q: rb(h.q), a: rb(h.a), x: h.x.map(rb) };
});
const QUIZ_N = 10;
const LEVELS = [['easy', 'やさしい', 'しゃしんを みて なまえ'], ['normal', 'ふつう', 'かいしゃ・なんりょう・けいしき'], ['hard', 'むずかしい', 'ずかんの 2ページめから しゅつだい']];
writeFileSync(join(ROOT, 'quiz.html'), `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>でんしゃ クイズ（3たく・むずかしさ3つ）｜こども てつどうずかん</title>
${metaTags('でんしゃ クイズ（3たく・むずかしさ3つ）｜こども てつどうずかん', `電車や新幹線の3択クイズ。やさしい（写真を見て名前）・ふつう（会社・何両・形式）・むずかしい（子鉄向けのマニア問題${hardQ.length}問から出題）の3段階で、${data.trains.length}種類の電車から各${QUIZ_N}問。無料。`, `${SITE}quiz.html`, 'images/hayabusa/card.jpg')}
<style>${COMMON_CSS}
main{max-width:640px;margin:auto;padding:16px}
.big{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:64px;margin:10px 0;padding:10px 16px;border:4px solid #21382a;border-radius:18px;background:#fff;color:#21382a;font:inherit;font-size:22px;font-weight:900;line-height:1.5;cursor:pointer;box-shadow:0 5px 0 #21382a;touch-action:manipulation}
.big:active{transform:translateY(3px);box-shadow:0 2px 0 #21382a}
.big small{font-size:13px;font-weight:700;color:#4c5d52}
.go{background:#1f5fbf;border-color:#17478f;color:#fff;box-shadow:0 5px 0 #17478f}
.kinds{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.kinds .big{font-size:18px;min-height:56px}
.levels .big{min-height:72px}
.levels .big[data-level="hard"]{border-color:#7a2b2b;box-shadow:0 5px 0 #7a2b2b}
.sel .big[aria-pressed="true"]{background:#ffe27a}
.sel .big[aria-pressed="true"] small{color:#21382a}
.bar{display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:18px;margin:4px 0 8px;gap:8px}
.dots{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.dots i{width:12px;height:12px;border-radius:50%;background:#d5ddd8}
.dots i.ok{background:#2e9e48}.dots i.ng{background:#d64545}
.ph{position:relative;border-radius:16px;overflow:hidden;background:#dfe6e1;aspect-ratio:3/2;max-height:34vh;margin:auto}
.ph img{display:block;width:100%;height:100%;object-fit:cover}
.cr{font-size:11px;color:#6a786f;margin:4px 2px 0;overflow-wrap:anywhere}
.q{font-size:24px;font-weight:900;text-align:center;margin:12px 0 4px;line-height:1.7}
.hardq{font-size:22px;text-align:left;background:#fff;border-radius:16px;padding:14px 16px;border:3px solid #7a2b2b}
.ch .big{font-size:22px}
.ch .big.ok{background:#d9f5df;border-color:#2e9e48;box-shadow:0 5px 0 #1f7a35}
.ch .big.ng{background:#fbe0e0;border-color:#d64545;box-shadow:0 5px 0 #a33131}
.ch .big:disabled{cursor:default;color:#21382a;opacity:1}
.res{font-size:26px;font-weight:900;text-align:center;margin:8px 0;min-height:44px;line-height:1.6}
.res.ok{color:#1f7a35}.res.ng{color:#a33131}
.score{font-size:26px;font-weight:900;text-align:center;margin:18px 0 6px}
.stars{font-size:44px;text-align:center;letter-spacing:4px}
.list{display:grid;grid-template-columns:1fr;gap:8px;list-style:none;margin:10px 0;padding:0}
.list a{display:flex;justify-content:space-between;align-items:center;min-height:52px;padding:8px 12px;background:#fff;border-radius:10px;border-left:10px solid var(--c);color:inherit;font-weight:700;text-decoration:none}
.list small{font-size:12px;font-weight:400;color:#4c5d52}
.playing .top p,.playing .top .nav{display:none}
.playing .top h1{margin:0;font-size:22px}
.playing .top{padding:8px 16px}
.playing .ch .big{min-height:52px;margin:7px 0;padding:6px 12px;line-height:1.35}
.playing .q{font-size:20px;margin:6px 0 2px}
.playing .hardq{font-size:18px;padding:10px 12px}
.playing.lv-normal .ch .big,.playing.lv-hard .ch .big{font-size:18px}
.playing.lv-normal .ph{max-height:27vh}
.playing .ph{max-height:30vh}
.playing main>h2,.playing main>p,.playing main>ul{display:none}
.playing .res{font-size:22px;margin:4px 0}
[hidden]{display:none!important}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>❓ でんしゃ クイズ</h1><p>3つの なかから こたえを えらぼう！</p></div></header>
<main>
<noscript><p>このクイズは JavaScript を つかいます。</p></noscript>
<section id="start" hidden>
<p class="q">むずかしさを えらぼう</p>
<div class="levels sel" role="group" aria-label="むずかしさ">
${LEVELS.map(([k, label, sub]) => `<button type="button" class="big" data-level="${k}" aria-pressed="${k === 'easy'}">${label}<small>${sub}</small></button>`).join('\n')}
</div>
<p class="q">どの でんしゃで あそぶ？</p>
<div class="kinds sel" role="group" aria-label="でんしゃの しゅるい">
${KINDS.map(([k, label]) => `<button type="button" class="big" data-kind="${k}" aria-pressed="${k === 'all'}">${label}</button>`).join('\n')}
</div>
<button type="button" class="big go" id="go">▶ スタート</button>
</section>
<section id="play" hidden>
<div class="bar"><span id="num"></span><span class="dots" id="dots"></span></div>
<div id="phw"><div class="ph"><img id="img" alt="クイズの でんしゃの しゃしん" width="800" height="533"></div>
<p class="cr" id="cr"></p></div>
<p class="q" id="qt"></p>
<div class="ch" id="ch"></div>
<p class="res" id="res" aria-live="polite"></p>
<button type="button" class="big go" id="next" hidden>つぎへ ▶</button>
</section>
<section id="end" hidden>
<p class="score" id="score"></p>
<p class="stars" id="stars"></p>
<button type="button" class="big go" id="again">もういちど あそぶ</button>
<p class="q" style="font-size:20px">でてきた でんしゃの ずかん</p>
<ul class="list" id="seen"></ul>
<a class="big" href="./">ずかんの いちらんへ</a>
</section>
<h2 style="margin-top:36px">おうちの人へ</h2>
<p>電車の3択クイズです（各${QUIZ_N}問・無料）。むずかしさは3つあります。</p>
<ul>
<li><b>やさしい</b>：写真を見て名前を選びます。名前はひらがな・カタカナで出ます。</li>
<li><b>ふつう</b>：写真を見て、鉄道会社・何両編成か・形式（E5系など）を選びます。</li>
<li><b>むずかしい</b>：図鑑の2ページめ（基本からマニアまで）に書いてあることから出題する、子鉄向けの${hardQ.length}問です。図鑑を読んでから挑戦すると解けます。</li>
</ul>
<p>最後に、出てきた電車の図鑑ページへ進めます。広告はありません。</p>
</main>
<footer>写真は Wikimedia Commons の自由ライセンス写真（縮小・トリミング）。作者とライセンスは問題ごとに写真の下に表示し、<a href="credits.html">しゃしんの しゅってん（写真の出典）</a> にもまとめています。問題は、このサイトの図鑑の内容（調べた日：${esc(data.checkedAt)}ごろ）から作っています。<br>${DISCLAIMER}</footer>
<script>(function(){
var T=${JSON.stringify(quizTrains)},NQ=${JSON.stringify(normalQ)},HQ=${JSON.stringify(hardQ)},N=${QUIZ_N};
var BY={};T.forEach(function(t){BY[t.s]=t});
function $(i){return document.getElementById(i)}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
var level='easy',kind='all',qs=[],qi=0,ok=0,marks=[];
function sel(box,attr,set){var bs=document.querySelectorAll(box+' button');bs.forEach(function(b){b.addEventListener('click',function(){set(b.getAttribute(attr));bs.forEach(function(x){x.setAttribute('aria-pressed',String(x===b))})})})}
sel('.levels','data-level',function(v){level=v});
sel('.kinds','data-kind',function(v){kind=v});
function inKind(s){return kind==='all'||BY[s].d===kind}
function easyChoices(q){
var pool=T.filter(function(t){return inKind(t.s)});
function pick(list){var got=[q];shuffle(list).forEach(function(t){if(got.length<3&&got.every(function(x){return x.s!==t.s&&!(x.g&&x.g===t.g)}))got.push(t)});return got}
var got=pick(pool);if(got.length<3)got=pick(T);
return shuffle(got).map(function(t){return {h:t.k,ok:t.s===q.s}});
}
function build(){
if(level==='easy'){var p=T.filter(function(t){return inKind(t.s)});return shuffle(p).slice(0,N).map(function(t){return {s:t.s,p:1,q:'この でんしゃは どれかな？',ch:easyChoices(t)}})}
var bank=(level==='normal'?NQ:HQ).filter(function(q){return inKind(q.s)});
// 同じ車両が続かないように、1両1問ずつ まず えらぶ
var used={},out=[];shuffle(bank).forEach(function(q){if(out.length<N&&!used[q.s]){used[q.s]=1;out.push(q)}});
shuffle(bank).forEach(function(q){if(out.length<N&&out.indexOf(q)<0)out.push(q)});
return shuffle(out).map(function(q){var x=shuffle(q.x).slice(0,2);return {s:q.s,p:q.p,q:q.q,ch:shuffle([{h:q.a,ok:true},{h:x[0],ok:false},{h:x[1],ok:false}]),a:q.a}});
}
function dots(){$('dots').innerHTML=qs.map(function(_,i){return '<i class="'+(marks[i]||'')+'"></i>'}).join('')}
function begin(){
qs=build();qi=0;ok=0;marks=[];
qs.forEach(function(q){if(q.p)new Image().src='images/'+q.s+'/card.jpg'});
$('start').hidden=true;$('end').hidden=true;$('play').hidden=false;document.body.className='playing lv-'+level;show();
}
function show(){
var q=qs[qi],t=BY[q.s];
$('num').textContent=(qi+1)+' / '+qs.length+' もんめ';dots();
$('phw').hidden=!q.p;
if(q.p){$('img').src='images/'+q.s+'/card.jpg';$('cr').textContent='写真：'+t.a+'／'+t.l+'（Wikimedia Commons）'}
$('qt').innerHTML=q.q;$('qt').className='q'+(level==='hard'?' hardq':'');
$('res').textContent='';$('res').className='res';$('next').hidden=true;
var ch=$('ch');ch.innerHTML='';
q.ch.forEach(function(c){
var b=document.createElement('button');b.type='button';b.className='big';b.innerHTML='<span>'+c.h+'</span>';
b.addEventListener('click',function(){answer(q,c,b)});ch.appendChild(b);c.b=b;
});
window.scrollTo(0,0);
}
function answer(q,c,b){
q.ch.forEach(function(x){x.b.disabled=true;if(x.ok)x.b.classList.add('ok')});
if(c.ok){ok++;marks[qi]='ok';$('res').innerHTML='⭕ せいかい！';$('res').className='res ok'}
else{marks[qi]='ng';b.classList.add('ng');var a=q.ch.filter(function(x){return x.ok})[0];$('res').innerHTML='❌ ざんねん！<br>こたえは「'+a.h+'」';$('res').className='res ng'}
dots();
$('next').textContent=qi+1<qs.length?'つぎへ ▶':'けっかを みる ▶';$('next').hidden=false;$('next').focus();
}
$('next').addEventListener('click',function(){qi++;if(qi<qs.length)show();else end()});
function end(){
$('play').hidden=true;$('end').hidden=false;document.body.className='';
$('score').textContent=qs.length+'もん ちゅう '+ok+'もん せいかい！';
var r=ok/qs.length;$('stars').textContent=r===1?'⭐⭐⭐':r>=0.7?'⭐⭐':r>=0.4?'⭐':'🚃';
var seen=[],mk={};qs.forEach(function(q,i){if(!(q.s in mk)){mk[q.s]=marks[i];seen.push(q.s)}else if(marks[i]==='ng')mk[q.s]='ng'});
$('seen').innerHTML=seen.map(function(s){var t=BY[s];return '<li><a href="train/'+s+'.html" style="--c:'+t.c+'"><span><b>'+t.k+'</b><br><small>'+t.o+'</small></span><span>'+(mk[s]==='ok'?'⭕':'❌')+'</span></a></li>'}).join('');
window.scrollTo(0,0);
}
$('go').addEventListener('click',begin);
$('again').addEventListener('click',function(){$('end').hidden=true;$('start').hidden=false;window.scrollTo(0,0)});
$('start').hidden=false;
})();</script>
</body></html>
`);

// 以前の viewer.html?t=○○ は車両ページへ移す
const viewer = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>こども てつどうずかん</title>
<script>
const SLUGS = ${JSON.stringify(data.trains.map((t) => t.slug))};
const t = new URLSearchParams(location.search).get('t') || location.hash.slice(1);
location.replace(SLUGS.includes(t) ? 'train/' + t + '.html' : './');
</script></head>
<body><p><a href="./">ずかんの いちらん へ</a></p></body></html>
`;

const ouchiAds = JSON.parse(readFileSync(join(ROOT, 'data/ouchi.json'), 'utf8')).items
  .map((i, n) => join(ROOT, `data/ouchi/${n + 1}.html`))
  .filter((f) => existsSync(f))
  .map((f) => `<li>${readFileSync(f, 'utf8')}</li>`).join('\n');
const index = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>こども てつどうずかん｜無料の電車図鑑（ふりがな・路線図・PDF）</title>
<meta name="google-site-verification" content="3RHEWF7nqgOqViTkXZYH47cWRAKXhCx9xtWkesnp4hw">
<meta name="google-site-verification" content="5zcG9rdRk5Iznx8oY2rVjuhoA1pcpRG_Uql1rc084po">
${metaTags('こども てつどうずかん', `電車と新幹線 ${data.trains.length}種類を、写真・路線図・ふりがなつきで紹介する子ども向けの無料図鑑。印刷できるPDFもあります。`, SITE, `previews/${data.trains[0].slug}-1.jpg`)}
<style>${COMMON_CSS}
main{max-width:1080px;margin:auto;padding:20px 14px 10px}
h2{font-size:24px;margin:4px 0 14px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.card{position:relative;display:flex;flex-direction:column;background:#fff;color:inherit;text-decoration:none;border:4px solid var(--c);border-radius:22px;overflow:hidden;box-shadow:0 5px 0 var(--d);transition:transform .1s}
.card:active{transform:translateY(3px);box-shadow:0 2px 0 var(--d)}
.card img{display:block;width:100%;aspect-ratio:3/2;height:auto;object-fit:cover;background:#dde5df}
.card .no{position:absolute;top:10px;left:10px;background:var(--d);color:#fff;font-weight:900;font-size:14px;padding:4px 10px;border-radius:999px}
.card .txt{display:flex;flex-direction:column;padding:12px 16px 16px;border-top:8px solid var(--c)}
.card strong{font-size:30px;line-height:1.3}
.card[hidden]{display:none}
.card .txt{flex:1}
.card strong{word-break:keep-all;overflow-wrap:anywhere}
.filter{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
.filter[hidden]{display:none}
.filter button{min-height:48px;padding:8px 16px;border:3px solid #21382a;border-radius:999px;background:#fff;color:#21382a;font:inherit;font-weight:900;font-size:17px;line-height:1.3;cursor:pointer}
.filter button[aria-pressed="true"]{background:#21382a;color:#fff}
@media(max-width:599px){
.cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px}
.card{border-width:3px;border-radius:16px}
.card .no{top:6px;left:6px;font-size:12px;padding:2px 8px}
.card .txt{justify-content:center;padding:8px 6px 10px;border-top-width:6px;text-align:center}
.card strong{font-size:18px;line-height:1.4}
}
.sheet{display:flex;align-items:center;gap:14px;margin:26px 0 8px;padding:16px 18px;background:#fff;border:4px solid #1f5fbf;border-radius:22px;color:inherit;text-decoration:none;box-shadow:0 5px 0 #17478f}
.sheet b{display:block;font-size:24px}
.sheet small{font-size:15px;color:#4c5d52}
.sheet .ic{font-size:40px}
.ouchi-card{display:block;margin:18px 0 4px;padding:12px 16px;border:2px dashed #8a9a90;border-radius:14px;background:#fff;color:inherit;text-decoration:none;line-height:1.7}
.ouchi-card small{display:block;font-size:12px;color:#6a786f}
.ouchi-card b{font-size:18px}
.ouchi-card span{display:block;font-size:14px;color:#4c5d52}
.ads{margin-top:40px;padding-top:16px;border-top:2px solid #c9d2cc}
.ads .pr{background:#fff3cd;border:2px solid #d9a400;border-radius:10px;padding:10px 14px;font-weight:700;font-size:14px}
.rks{list-style:none;padding:0;margin:0}
.rks li{margin:0 0 16px;overflow-x:auto}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in">
  <h1>🚆 こども てつどうずかん</h1>
  <p>みたい でんしゃを タッチしてね！</p>
</div></header>
<main>
<h2>でんしゃを えらぼう（${data.trains.length}さつ）</h2>
${FILTER}
<div class="cards">${data.trains.map(card).join('')}
</div>
${FILTER_JS}
<a class="sheet" href="rosenzu.html" style="border-color:#21382a;box-shadow:0 5px 0 #0f1f15"><span class="ic">🗺️</span><span><b>ふりがな ろせんず</b><small>とうきょう・かながわ・さいたま・ちばの えきに ふりがな。えきを タッチ！</small></span></a>
<a class="sheet" href="quiz.html" style="border-color:#2e9e48;box-shadow:0 5px 0 #1f7a35"><span class="ic">❓</span><span><b>でんしゃ クイズ</b><small>3つから えらぶ クイズ。やさしい・ふつう・むずかしい（子鉄むけ）の 3つの レベル！</small></span></a>
<a class="sheet" href="n-gauge/" style="border-color:#157c86;box-shadow:0 5px 0 #0c5158"><span class="ic">🚃</span><span><b>Nゲージで あそぼう</b><small>でんしゃを うんてんして、うみと やまの 4つの えきに とまろう！</small></span></a>
<a class="sheet" href="sobu-drive/" style="border-color:#c9a000;box-shadow:0 5px 0 #8f7200"><span class="ic">🟨</span><span><b>そうぶせんを うんてん</b><small>りょうごく から すいどうばし まで。ほんものの まちを はしって 4つの えきに とまろう！（データが おおきいので Wi-Fi で）</small></span></a>
<a class="sheet" href="shinkansen-sheet.html"><span class="ic">📝</span><span><b>しんかんせん みつけたシート</b><small>印刷して つかう PDF（A4・1まい）。みつけたら □ に まるを かこう！</small></span></a>
<a class="sheet" href="stamp-book.html"><span class="ic">🎫</span><span><b>のったよ！ スタンプ帳</b><small>印刷して つかう PDF（A4・${Math.ceil(data.trains.length / 14)}まい）。のった でんしゃの ○ に スタンプか シールを はろう！</small></span></a>
<a class="sheet" href="nurie.html" style="border-color:#d6541c;box-shadow:0 5px 0 #a33c10"><span class="ic">🖍️</span><span><b>でんしゃの ぬりえ</b><small>印刷して つかう PDF（A4・1まい）。すきな いろを ぬって みよう！</small></span></a>
<section class="ads">
<h2>おうちの人へ</h2>
<p class="pr">PR：ここから下は楽天アフィリエイトの広告リンクです。リンク先で購入されると、このサイトに収入が入ることがあります。</p>
<ul class="rks">
${ouchiAds}
</ul>
</section>
</main>
<footer>
こども鉄道図鑑（A4横・各2ページのPDF）。調べた日：${esc(data.checkedAt)}。各PDFの裏面に資料と写真の出典を載せています。
写真はWikimedia Commonsの自由ライセンス写真（作者・ライセンスは各PDFと <a href="credits.html">しゃしんの しゅってん（写真の出典）</a> に記載）。広告リンクがあるのは、このページいちばん下の「おうちの人へ」と <a href="ouchi.html">おうちの人へ</a> ページだけです。
<br>${DISCLAIMER}</footer>
</body></html>
`;

const photos = JSON.parse(readFileSync(join(ROOT, 'sources/photos.json'), 'utf8'));
const photoItem = (p) => `<li><a href="${esc(p.page)}">${esc(p.file)}</a><br>作者：${esc(p.author)}／ライセンス：${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}">${esc(p.license)}</a>` : esc(p.license)}<br>加工：${esc(p.modification)}</li>`;
const credits = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>写真の出典｜こども てつどうずかん</title>
<style>${COMMON_CSS}
main{max-width:800px;margin:auto;padding:16px}
li{margin:0 0 14px;line-height:1.7;overflow-wrap:anywhere}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>写真の出典</h1></div></header>
<main>
<p>このサイトは、見られた回数（アクセス数）を GoatCounter で数えています。クッキーは使わず、見た人が誰かは分かりません。</p>
<p>写真は Wikimedia Commons で公開されているものを、下の加工をして使っています。加工した写真も、それぞれ元の写真と同じライセンスで公開しています。</p>
${data.trains.map((t) => `<h2 id="${esc(t.slug)}">No.${esc(t.no)}　${esc(t.name)}</h2>
<ul>${photos.filter((p) => p.train === t.slug).map(photoItem).join('\n')}</ul>`).join('\n')}
</main>
<footer>${DISCLAIMER}</footer>
</body></html>
`;

const ouchiData = JSON.parse(readFileSync(join(ROOT, 'data/ouchi.json'), 'utf8'));
const ouchi = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>おうちの人へ｜こども てつどうずかん</title>
<style>${COMMON_CSS}
main{max-width:800px;margin:auto;padding:16px;line-height:1.8}
.pr{background:#fff3cd;border:2px solid #d9a400;border-radius:10px;padding:10px 14px;font-weight:700}
li{margin:0 0 16px}
li a{font-size:18px;font-weight:700;overflow-wrap:anywhere}
.rk{list-style:none;margin-left:-24px}
.rk{overflow-x:auto}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>おうちの人へ</h1></div></header>
<main>
<p class="pr">PR：このページには楽天アフィリエイトの広告リンクがあります。リンク先で購入されると、このサイトに収入が入ることがあります。</p>
<p>こども鉄道図鑑は、お子さんが電車を好きになるきっかけになればと作っています。電車や鉄道に関する本やおもちゃのうち、ご家庭で気になるかもしれないものを紹介します。</p>
<ul>
${ouchiData.items.map((i, n) => existsSync(join(ROOT, `data/ouchi/${n + 1}.html`)) ? `<li class="rk">${readFileSync(join(ROOT, `data/ouchi/${n + 1}.html`), 'utf8')}${i.note ? `<br>${esc(i.note)}` : ''}</li>` : `<li><a href="${esc(i.url)}" target="_blank" rel="sponsored nofollow noopener">${esc(i.title)}</a><br>${esc(i.note)}</li>`).join('\n')}
</ul>
<p>リンク先は楽天市場の商品ページです。価格や在庫などの最新の情報は、リンク先でご確認ください。</p>
</main>
<footer>${DISCLAIMER}</footer>
</body></html>
`;
writeFileSync(join(ROOT, 'ouchi.html'), ouchi);
writeFileSync(join(ROOT, 'credits.html'), credits);
writeFileSync(join(ROOT, 'index.html'), index);
writeFileSync(join(ROOT, 'viewer.html'), viewer);
console.log('✓ index.html / viewer.html / credits.html / train/ / sitemap.xml');
