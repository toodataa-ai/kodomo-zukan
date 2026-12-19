// 図鑑サイト（index.html・train/・sitemap.xml など）を data/trains.json から作る。
// 使い方: node scripts/site.mjs   （PDF とプレビュー画像は先に scripts/build.mjs で作っておく）
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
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
<footer>調べた日：${esc(t.checkedAt || data.checkedAt)}。資料は図鑑の2ページめに載せています。</footer>
</body></html>
`;
}
mkdirSync(join(ROOT, 'train'), { recursive: true });
data.trains.forEach((t, i) => writeFileSync(join(ROOT, 'train', `${t.slug}.html`), trainPage(t, i)));
const urls = ['', ...data.trains.map((t) => `train/${t.slug}.html`), 'credits.html', 'ouchi.html', 'stamp-book.html', 'shinkansen-sheet.html', 'nurie.html', ...data.trains.filter((t) => t.nurie).map((t) => `nurie/${t.slug}.pdf`), 'sheets/shinkansen-sheet.pdf', 'sheets/stamp-book.pdf'];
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
<footer>写真はWikimedia Commonsの自由ライセンス写真です（作者・ライセンスは <a href="credits.html">写真の出典</a> に記載）。調べた日：${esc(data.checkedAt)}。</footer>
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
<footer>ぬりえの線は、このサイトで描いたオリジナルのイラストです。調べた日：${esc(data.checkedAt)}。</footer>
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
<a class="sheet" href="shinkansen-sheet.html"><span class="ic">📝</span><span><b>しんかんせん みつけたシート</b><small>印刷して つかう PDF（A4・1まい）。みつけたら □ に まるを かこう！</small></span></a>
<a class="sheet" href="stamp-book.html"><span class="ic">🎫</span><span><b>のったよ！ スタンプ帳</b><small>印刷して つかう PDF（A4・${Math.ceil(data.trains.length / 14)}まい）。のった でんしゃの ○ に スタンプか シールを はろう！</small></span></a>
<a class="sheet" href="nurie.html" style="border-color:#d6541c;box-shadow:0 5px 0 #a33c10"><span class="ic">🖍️</span><span><b>でんしゃの ぬりえ</b><small>印刷して つかう PDF（A4・1まい）。すきな いろを ぬって みよう！</small></span></a>
<section class="ads">
<h2>おうちの人へ</h2>
<p class="pr">PR：ここから下は楽天アフィリエイトの広告リンクです。リンク先で購入されると、このサイトに収入が入ることがあります。</p>
<ul class="rks">
${ouchiAds}
</ul>
<a class="ouchi-card" href="ouchi.html"><small>PR（広告をふくむ）</small><b>おうちの人へ</b><span>電車の本や おもちゃの しょうかい</span></a>
</section>
</main>
<footer>
こども鉄道図鑑（A4横・各2ページのPDF）。調べた日：${esc(data.checkedAt)}。各PDFの裏面に資料と写真の出典を載せています。
写真はWikimedia Commonsの自由ライセンス写真（作者・ライセンスは各PDFと <a href="credits.html">しゃしんの しゅってん（写真の出典）</a> に記載）。広告リンクがあるのは、このページいちばん下の「おうちの人へ」と <a href="ouchi.html">おうちの人へ</a> ページだけです。
</footer>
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
<p>写真は Wikimedia Commons で公開されているものを、下の加工をして使っています。</p>
${data.trains.map((t) => `<h2 id="${esc(t.slug)}">No.${esc(t.no)}　${esc(t.name)}</h2>
<ul>${photos.filter((p) => p.train === t.slug).map(photoItem).join('\n')}</ul>`).join('\n')}
</main>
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
</body></html>
`;
writeFileSync(join(ROOT, 'ouchi.html'), ouchi);
writeFileSync(join(ROOT, 'credits.html'), credits);
writeFileSync(join(ROOT, 'index.html'), index);
writeFileSync(join(ROOT, 'viewer.html'), viewer);
console.log('✓ index.html / viewer.html / credits.html / train/ / sitemap.xml');
