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
const urls = ['', ...data.trains.map((t) => `train/${t.slug}.html`), 'credits.html', 'ouchi.html', 'quiz.html', 'stamp-book.html', 'shinkansen-sheet.html', 'nurie.html', ...data.trains.filter((t) => t.nurie).map((t) => `nurie/${t.slug}.pdf`), 'sheets/shinkansen-sheet.pdf', 'sheets/stamp-book.pdf'];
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

// 3たくクイズ（quiz.html）。写真を見て でんしゃの なまえを 3つから えらぶ。広告・外へのリンクは置かない
// 見た目がほとんど同じで写真だけでは見分けられない組は、同じ問題の選択肢に並べない
const QUIZ_SAME = [['nozomi', 'hikari', 'kodama'], ['sei', 'seis'], ['ut', 'shonan']];
const quizData = data.trains.map((t) => {
  const p = photoMap[`${t.slug}/main.jpg`];
  if (!p) throw new Error(`クイズの写真の出典がない: ${t.slug}`);
  return { s: t.slug, k: t.kana, o: t.official, d: t.kind, c: t.color.line, dk: t.color.dark, a: p.author, l: p.license, g: (QUIZ_SAME.findIndex((g) => g.includes(t.slug)) + 1) || 0 };
});
const QUIZ_N = 10;
writeFileSync(join(ROOT, 'quiz.html'), `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>でんしゃ クイズ（3たく）｜こども てつどうずかん</title>
${metaTags('でんしゃ クイズ（3たく）｜こども てつどうずかん', `写真を見て、電車や新幹線の名前を3つの中から選ぶ、子ども向けの無料クイズです。${data.trains.length}種類の電車から${QUIZ_N}問。ひらがななので小さな子どもでも遊べます。`, `${SITE}quiz.html`, 'images/hayabusa/card.jpg')}
<style>${COMMON_CSS}
main{max-width:640px;margin:auto;padding:16px}
.big{display:flex;align-items:center;justify-content:center;width:100%;min-height:64px;margin:10px 0;padding:10px 16px;border:4px solid #21382a;border-radius:18px;background:#fff;color:#21382a;font:inherit;font-size:22px;font-weight:900;cursor:pointer;box-shadow:0 5px 0 #21382a;touch-action:manipulation}
.big:active{transform:translateY(3px);box-shadow:0 2px 0 #21382a}
.go{background:#1f5fbf;border-color:#17478f;color:#fff;box-shadow:0 5px 0 #17478f}
.kinds{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.kinds .big{font-size:18px;min-height:56px}
.kinds .big[aria-pressed="true"]{background:#ffe27a}
.bar{display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:18px;margin:4px 0 8px}
.dots{display:flex;gap:4px}
.dots i{width:12px;height:12px;border-radius:50%;background:#d5ddd8}
.dots i.ok{background:#2e9e48}.dots i.ng{background:#d64545}
.ph{position:relative;border-radius:16px;overflow:hidden;background:#dfe6e1;aspect-ratio:3/2;max-height:34vh;margin:auto}
.playing .top p,.playing .top .nav{display:none}
.playing .top h1{margin:0;font-size:22px}
.playing .top{padding:8px 16px}
.playing .ch .big{min-height:56px;margin:8px 0}
.playing .q{font-size:20px;margin:6px 0 2px}
.ph img{display:block;width:100%;height:100%;object-fit:cover}
.cr{font-size:11px;color:#6a786f;margin:4px 2px 0;overflow-wrap:anywhere}
.q{font-size:24px;font-weight:900;text-align:center;margin:12px 0 4px}
.ch .big{font-size:24px}
.ch .big.ok{background:#d9f5df;border-color:#2e9e48;box-shadow:0 5px 0 #1f7a35}
.ch .big.ng{background:#fbe0e0;border-color:#d64545;box-shadow:0 5px 0 #a33131}
.ch .big:disabled{cursor:default;color:#21382a;opacity:1}
.res{font-size:30px;font-weight:900;text-align:center;margin:8px 0;min-height:44px}
.res.ok{color:#1f7a35}.res.ng{color:#a33131}
.score{font-size:26px;font-weight:900;text-align:center;margin:18px 0 6px}
.stars{font-size:44px;text-align:center;letter-spacing:4px}
.list{display:grid;grid-template-columns:1fr;gap:8px;list-style:none;margin:10px 0;padding:0}
.list a{display:flex;justify-content:space-between;align-items:center;min-height:52px;padding:8px 12px;background:#fff;border-radius:10px;border-left:10px solid var(--c);color:inherit;font-weight:700;text-decoration:none}
.list small{font-size:12px;font-weight:400;color:#4c5d52}
[hidden]{display:none!important}
</style>
${GOATCOUNTER}</head>
<body>
<header class="top"><div class="in"><nav class="nav"><a class="btn" href="./">← ずかんの いちらん</a></nav><h1>❓ でんしゃ クイズ</h1><p>しゃしんを みて、でんしゃの なまえを 3つから えらぼう！</p></div></header>
<main>
<noscript><p>このクイズは JavaScript を つかいます。</p></noscript>
<section id="start" hidden>
<p class="q">どの でんしゃで あそぶ？</p>
<div class="kinds" role="group" aria-label="でんしゃの しゅるい">
${KINDS.map(([k, label]) => `<button type="button" class="big" data-kind="${k}" aria-pressed="${k === 'all'}">${label}</button>`).join('\n')}
</div>
<button type="button" class="big go" id="go">▶ スタート</button>
</section>
<section id="play" hidden>
<div class="bar"><span id="num"></span><span class="dots" id="dots"></span></div>
<div class="ph"><img id="img" alt="クイズの でんしゃの しゃしん" width="800" height="533"></div>
<p class="cr" id="cr"></p>
<p class="q">この でんしゃは どれかな？</p>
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
<p>電車の写真を見て、名前を3つの中から選ぶクイズです（${QUIZ_N}問・無料）。名前はひらがな・カタカナで出るので、字を読みはじめたお子さんでも遊べます。最後に、出てきた電車の図鑑ページへ進めます。広告はありません。</p>
</main>
<footer>写真は Wikimedia Commons の自由ライセンス写真（縮小・トリミング）。作者とライセンスは問題ごとに写真の下に表示し、<a href="credits.html">しゃしんの しゅってん（写真の出典）</a> にもまとめています。<br>${DISCLAIMER}</footer>
<script>(function(){
var T=${JSON.stringify(quizData)},N=${QUIZ_N};
function $(i){return document.getElementById(i)}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
var kind='all',qs=[],qi=0,ok=0,marks=[];
var kb=document.querySelectorAll('#start .kinds button');
kb.forEach(function(b){b.addEventListener('click',function(){kind=b.getAttribute('data-kind');kb.forEach(function(x){x.setAttribute('aria-pressed',String(x===b))})})});
function pool(){return kind==='all'?T:T.filter(function(t){return t.d===kind})}
function begin(){
var p=pool();qs=shuffle(p).slice(0,Math.min(N,p.length));qi=0;ok=0;marks=[];
qs.forEach(function(q){new Image().src='images/'+q.s+'/card.jpg'});
$('start').hidden=true;$('end').hidden=true;$('play').hidden=false;document.body.classList.add('playing');show();
}
function choices(q){
function pick(list){var got=[q];shuffle(list).forEach(function(t){if(got.length<3&&got.every(function(x){return x.s!==t.s&&!(x.g&&x.g===t.g)}))got.push(t)});return got}
var got=pick(pool());if(got.length<3)got=pick(T);
return shuffle(got);
}
function show(){
var q=qs[qi];
$('num').textContent=(qi+1)+' / '+qs.length+' もんめ';
$('dots').innerHTML=qs.map(function(_,i){return '<i class="'+(marks[i]||'')+'"></i>'}).join('');
$('img').src='images/'+q.s+'/card.jpg';
$('cr').textContent='写真：'+q.a+'／'+q.l+'（Wikimedia Commons）';
$('res').textContent='';$('res').className='res';$('next').hidden=true;
var ch=$('ch');ch.innerHTML='';
choices(q).forEach(function(c){
var b=document.createElement('button');b.type='button';b.className='big';b.textContent=c.k;
b.addEventListener('click',function(){answer(q,c,b)});ch.appendChild(b);
});
window.scrollTo(0,0);
}
function answer(q,c,b){
var bs=$('ch').querySelectorAll('button');bs.forEach(function(x){x.disabled=true;if(x.textContent===q.k)x.classList.add('ok')});
if(c.s===q.s){ok++;marks[qi]='ok';$('res').textContent='⭕ せいかい！';$('res').className='res ok'}
else{marks[qi]='ng';b.classList.add('ng');$('res').textContent='❌ ざんねん！ こたえは「'+q.k+'」';$('res').className='res ng'}
$('dots').innerHTML=qs.map(function(_,i){return '<i class="'+(marks[i]||'')+'"></i>'}).join('');
$('next').textContent=qi+1<qs.length?'つぎへ ▶':'けっかを みる ▶';$('next').hidden=false;$('next').focus();
}
$('next').addEventListener('click',function(){qi++;if(qi<qs.length)show();else end()});
function end(){
$('play').hidden=true;$('end').hidden=false;document.body.classList.remove('playing');
$('score').textContent=qs.length+'もん中 '+ok+'もん せいかい！';
var r=ok/qs.length;$('stars').textContent=r===1?'⭐⭐⭐':r>=0.7?'⭐⭐':r>=0.4?'⭐':'🚃';
$('seen').innerHTML=qs.map(function(q,i){return '<li><a href="train/'+q.s+'.html" style="--c:'+q.c+'"><span><b>'+q.k+'</b><br><small>'+q.o+'</small></span><span>'+(marks[i]==='ok'?'⭕':'❌')+'</span></a></li>'}).join('');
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
<a class="sheet" href="quiz.html" style="border-color:#2e9e48;box-shadow:0 5px 0 #1f7a35"><span class="ic">❓</span><span><b>でんしゃ クイズ</b><small>しゃしんを みて、でんしゃの なまえを 3つから えらぼう！（${QUIZ_N}もん）</small></span></a>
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
