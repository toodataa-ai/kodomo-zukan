'use strict';
// こども鉄道図鑑の公開物チェック。PDF・サイト・タイマーとの行き来を確かめる。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const book = root;
const data = JSON.parse(fs.readFileSync(path.join(book, 'data/trains.json'), 'utf8'));
const read = (p) => fs.readFileSync(path.join(book, p), 'utf8');

test('図鑑は41車種', () => {
  assert.equal(data.trains.length, 41);
  assert.deepEqual(data.trains.map((t) => t.no), ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '011', '012', '013', '014', '015', '016', '017', '018', '019', '020', '021', '022', '023', '024', '025', '026', '027', '028', '029', '030', '031', '032', '033', '034', '035', '036', '037', '038', '039', '040', '041']);
});

for (const t of data.trains) {
  test(`${t.no} ${t.slug}: PDFはA4横・2ページ`, () => {
    const buf = fs.readFileSync(path.join(book, 'pdf', t.pdf));
    const s = buf.toString('latin1');
    assert.equal(s.slice(0, 5), '%PDF-');
    assert.match(s, /\/Type\s*\/Pages\s*\/Count 2\b/);
    const boxes = [...s.matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/g)];
    assert.equal(boxes.length, 2);
    for (const [, w, h] of boxes) {
      assert.ok(Math.abs(Number(w) - 841.89) < 1, `幅 ${w}pt`);
      assert.ok(Math.abs(Number(h) - 595.28) < 1, `高さ ${h}pt`);
    }
  });

  test(`${t.no} ${t.slug}: 写真・ページ画像・データがそろっている`, () => {
    for (const f of [`images/${t.slug}/card.jpg`, `images/${t.slug}/main.jpg`, `previews/${t.slug}-1.jpg`, `previews/${t.slug}-2.jpg`, `data/trains/${t.slug}.json`]) {
      assert.ok(fs.existsSync(path.join(book, f)), f);
    }
  });
}

test('写真はすべてライセンスと作者の記録がある', () => {
  const photos = JSON.parse(read('sources/photos.json'));
  assert.ok(photos.length >= 5);
  for (const p of photos) {
    for (const k of ['id', 'file', 'page', 'author', 'license']) assert.ok(p[k], `${p.id} ${k}`);
    assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(fs.existsSync(path.join(book, 'images', p.id)), p.id);
  }
});

test('一覧の各カードから車両ページへ、車両ページから実物のPDFへ行ける', () => {
  const index = read('index.html');
  const sitemap = read('sitemap.xml');
  for (const t of data.trains) {
    const page = read(`train/${t.slug}.html`);
    assert.ok(index.includes(`href="train/${t.slug}.html"`), `card ${t.slug}`);
    assert.ok(index.includes(`images/${t.slug}/card.jpg`), `photo ${t.slug}`);
    assert.ok(page.includes(`href="../pdf/${t.pdf}"`), `pdf ${t.slug}`);
    assert.match(page, /<meta name="description" content="[^"]+">/);
    assert.ok(!page.includes('train-timer'));
    assert.ok(sitemap.includes(`train/${t.slug}</loc>`), `sitemap ${t.slug}`);
  }
});

test('図鑑にタイマーへ戻るリンクは置かない（利用者の指定）', () => {
  assert.ok(!read('index.html').includes('train-timer'));
  assert.ok(read('viewer.html').includes("'train/' + t + '.html'"));
});

test('写真の出典ページに全写真の元ページがあり、一覧と閲覧ページから行ける', () => {
  const credits = read('credits.html');
  for (const p of JSON.parse(read('sources/photos.json'))) assert.ok(credits.includes(`href="${p.page.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`), p.id);
  assert.ok(read('index.html').includes('href="credits.html"'));
  assert.ok(read('train/yamanote.html').includes('href="../credits.html#'));
});

test('Search Console の所有権確認タグは消さない', () => {
  assert.ok(read('index.html').includes('name="google-site-verification" content="3RHEWF7nqgOqViTkXZYH47cWRAKXhCx9xtWkesnp4hw"'));
  assert.ok(read('index.html').includes('name="google-site-verification" content="5zcG9rdRk5Iznx8oY2rVjuhoA1pcpRG_Uql1rc084po"')); // pages.dev 用（2026-12-18）
});

test('車両ページに LINE の共有ボタンを置かない（子どもが押して送ってしまうため。2026-12-15 利用者の指定）', () => {
  for (const t of data.trains) {
    const html = read(`train/${t.slug}.html`);
    assert.ok(!/line\.me|LINEで/.test(html), `${t.slug}: LINE共有リンクが残っている`);
  }
});

test('新幹線チェックシートのPDFが実在し、一覧からリンクされ、sitemapに載っている', () => {
  const pdf = fs.readFileSync(path.join(book, 'sheets/shinkansen-sheet.pdf'));
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  assert.ok(read('shinkansen-sheet.html').includes('href="sheets/shinkansen-sheet.pdf"'));
  assert.ok(read('sitemap.xml').includes('.pages.dev/sheets/shinkansen-sheet.pdf</loc>'));
});

test('アクセス計測（GoatCounter）のタグが一覧・車両ページ・出典ページにあり、転送ページにはない', () => {
  const tag = 'data-goatcounter="https://kodomo-zukan.goatcounter.com/count" async src="https://gc.zgo.at/count.js"';
  const pages = ['index.html', 'credits.html', ...data.trains.map((t) => `train/${t.slug}.html`)];
  for (const f of pages) assert.ok(read(f).includes(tag), `${f}: 計測タグがない`);
  assert.ok(!read('viewer.html').includes('goatcounter'));
  assert.match(read('credits.html'), /アクセス数）を GoatCounter で数えています/);
});

test('?me=1 で開くとこの端末を除外に設定し、付けなくても設定は消えず、保存が使えなくても落ちない', () => {
  const vm = require('node:vm');
  const html = read('index.html');
  const snippet = html.match(/<script>(try\{if\(\/\[\?&\]me=1[^<]*)<\/script>/)[1];
  const run = (search, ls) => vm.runInNewContext(snippet, { location: { search }, localStorage: ls });
  const mk = () => { const m = new Map(); return { m, setItem: (k, v) => m.set(k, v), getItem: (k) => (m.has(k) ? m.get(k) : null) }; };
  for (const q of ['?me=1', '?a=1&me=1', '?me=1&a=1']) { const ls = mk(); run(q, ls); assert.equal(ls.getItem('skipgc'), 't', q); }
  for (const q of ['', '?a=1', '?me=10', '?name=1']) { const ls = mk(); run(q, ls); assert.equal(ls.getItem('skipgc'), null, q); }
  const ls = mk(); ls.setItem('skipgc', 't'); run('', ls); assert.equal(ls.getItem('skipgc'), 't');   // 付けない表示でも除外は続く
  assert.doesNotThrow(() => vm.runInNewContext(snippet, { location: { search: '?me=1' }, get localStorage() { throw new Error('denied'); } }));
});

test('Google の確認タグは一覧に残っている（計測タグを足したあとも）', () => {
  assert.ok(read('index.html').includes('google-site-verification'));
});

test('スタンプ帳のPDFが実在し、全車両ぶんのページ数で、一覧からリンクされ、sitemapに載っている', () => {
  const pdf = fs.readFileSync(path.join(book, 'sheets/stamp-book.pdf'));
  assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  assert.equal(pages, Math.ceil(data.trains.length / 14));
  assert.ok(read('stamp-book.html').includes('href="sheets/stamp-book.pdf"'));
  assert.ok(read('sitemap.xml').includes('.pages.dev/sheets/stamp-book.pdf</loc>'));
});

test('おうちの人へページ: PR表記が一番上、広告リンクは属性つき・行き先は data/ouchi.json の商品と同じ、画像は楽天公式のものだけ、LINEボタンなし', () => {
  const html = read('ouchi.html');
  const ouchi = JSON.parse(read('data/ouchi.json'));
  assert.equal(ouchi.items.length, 5);
  assert.ok(html.indexOf('PR：このページには楽天アフィリエイトの広告リンクがあります') < html.indexOf('<ul>'));
  const dest = (u) => decodeURIComponent(new URL(u.replace(/&amp;/g, '&')).searchParams.get('pc')).replace(/\?.*$/, '');
  const links = [...html.matchAll(/<a href="(https:\/\/hb\.afl\.rakuten\.co\.jp\/[^"]+)"([^>]*)>/g)];
  assert.ok(links.length >= 3);
  const want = ouchi.items.map((i) => dest(i.url));
  for (const m of links) {
    assert.ok(/rel="[^"]*sponsored[^"]*"/.test(m[2]) && /rel="[^"]*nofollow[^"]*"/.test(m[2]) && /rel="[^"]*noopener[^"]*"/.test(m[2]) && m[2].includes('target="_blank"'));
    assert.ok(want.includes(dest(m[1])), '想定外の商品へのリンク: ' + dest(m[1]));
  }
  for (const w of want) assert.ok(links.some((m) => dest(m[1]) === w), '商品へのリンクがない: ' + w);
  for (const m of html.matchAll(/<img[^>]*src="([^"]+)"/g)) assert.match(m[1], /^https:\/\/(hbb\.afl|static\.affiliate)\.rakuten\.co\.jp\//, '商品画像は楽天公式の配信だけ');
  assert.ok(!/line\.me|LINEで送る/.test(html));
  assert.ok(html.includes('data-goatcounter='));
  assert.ok(read('index.html').includes('href="ouchi.html"'));
  assert.ok(read('sitemap.xml').includes('.pages.dev/ouchi</loc>'));
  for (const t of data.trains) {
    const h = read(`train/${t.slug}.html`);
    assert.ok(h.includes('href="../ouchi.html"') && h.includes('PR（広告をふくむ）'), '車両ページからは PR 表示つきで おうちの人へ ページに入る');
    assert.ok(!h.includes('rakuten'), '車両ページに広告リンクそのものは置かない');
  }
});

test('一覧の絞り込み: 分類は指定どおりで、どのカードも data の分類を持つ', () => {
  const want = {
    shinkansen: ['hayabusa', 'doctor-yellow', 'nozomi', 'hikari', 'kodama', 'komachi', 'kagayaki', 'tsubasa'],
    tokkyu: ['gse', 'spacia', 'nex', 'skyliner-ae', 'saphir-e261', 'azusa-e353', 'hitachi-e657'],
    chikatetsu: ['toden', 'tama', 'maru', 'gin', 'tozai', 'tokyo-monorail-10000', 'chiba-monorail-0', 'disney-resort-100'],
  };
  for (const [kind, slugs] of Object.entries(want)) {
    assert.deepEqual(data.trains.filter((t) => t.kind === kind).map((t) => t.slug).sort(), [...slugs].sort(), kind);
  }
  assert.equal(data.trains.filter((t) => t.kind === 'densha').length, 41 - 23);
  const index = read('index.html');
  for (const t of data.trains) assert.ok(index.includes(`<a class="card" data-kind="${t.kind}" href="train/${t.slug}.html"`), t.slug);
});

test('一覧のカードは写真・No.・よみがなだけで、aria-label は残る', () => {
  const cards = read('index.html').match(/<a class="card"[\s\S]*?<\/a>/g);
  assert.equal(cards.length, data.trains.length);
  cards.forEach((c, i) => {
    const t = data.trains[i];
    assert.ok(c.includes(`aria-label="${t.kana}（${t.official}）の ずかんを みる"`), t.slug);
    assert.ok(!/<small|class="go"|<ruby/.test(c), t.slug);
    assert.equal(c.replace(/<[^>]+>/g, '').replace(/\s+/g, ''), `No.${t.no}${t.kana}`.replace(/\s+/g, ''));
  });
});

test('絞り込みボタン: JavaScript なしでは出さずに全部見せ、押すと同じ分類だけ残る', () => {
  const vm = require('node:vm');
  const index = read('index.html');
  assert.match(index, /<div class="filter" role="group"[^>]* hidden>/);
  assert.ok(!/<a class="card"[^>]*\shidden/.test(index));
  assert.ok(index.includes('.card[hidden]{display:none}'));
  assert.ok(index.indexOf('class="filter"') < index.indexOf('class="cards"'));
  const min = Number(index.match(/\.filter button\{min-height:(\d+)px/)[1]);
  assert.ok(min >= 44);
  const el = (kind) => ({ kind, hidden: false, attrs: {}, getAttribute: () => kind, setAttribute(k, v) { this.attrs[k] = v; }, closest() { return this; } });
  const buttons = ['all', 'shinkansen', 'tokkyu', 'densha', 'chikatetsu'].map(el);
  assert.deepEqual([...index.matchAll(/<button type="button" data-kind="([a-z]+)"/g)].map((m) => m[1]), buttons.map((b) => b.kind));
  const cards = data.trains.map((t) => el(t.kind));
  let click;
  const bar = { hidden: true, querySelectorAll: () => buttons, addEventListener: (_, f) => { click = f; } };
  const script = index.match(/<script>(\(function\(\)\{[\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, { document: { querySelector: () => bar, querySelectorAll: () => cards } });
  assert.equal(bar.hidden, false);
  for (const b of buttons) {
    click({ target: b });
    assert.deepEqual(cards.map((c) => !c.hidden), data.trains.map((t) => b.kind === 'all' || t.kind === b.kind), b.kind);
    assert.deepEqual(buttons.map((x) => x.attrs['aria-pressed']), buttons.map((x) => String(x === b)));
  }
});

test('印刷物の専用ページ（スタンプ帳・新幹線チェックシート）', () => {
  for (const [file, pdf, kw] of [['stamp-book.html', 'sheets/stamp-book.pdf', 'スタンプ帳 無料 印刷'], ['shinkansen-sheet.html', 'sheets/shinkansen-sheet.pdf', 'チェックシート 無料 印刷']]) {
    const h = read(file);
    assert.match(h, /<title>[^<]*/);
    assert.ok(h.match(/<title>([^<]*)/)[1].includes(kw), `${file} title`);
    assert.match(h, /<meta name="description" content="[^"]{20,}"/);
    assert.ok(h.includes(`<link rel="canonical" href="https://kodomo-zukan-e4m.pages.dev/${file.replace(/\.html$/, '')}">`));
    assert.ok(h.includes('og:title') && h.includes('og:image'));
    assert.ok(h.includes('data-goatcounter="https://kodomo-zukan.goatcounter.com/count"'));
    assert.ok(h.includes(`href="${pdf}"`) && h.includes('PDFを ひらく（A4）'));
    assert.ok(h.includes('href="./"'), '一覧へ戻る');
    assert.ok(read('sitemap.xml').includes(`.pages.dev/${file.replace(/\.html$/, '')}</loc>`));
    assert.ok(read('index.html').includes(`href="${file}"`));
    assert.ok(!read('index.html').includes(`href="${pdf}"`), '一覧からPDFへ直接リンクしない');
    for (const m of h.matchAll(/(?:href|src)="((?:train\/|previews\/)[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(book, m[1])), m[1]);
  }
  const st = read('stamp-book.html');
  for (const t of data.trains) assert.ok(st.includes(`href="train/${t.slug}.html"`), `スタンプ帳ページに ${t.slug}`);
  const sh = read('shinkansen-sheet.html');
  for (const slug of ['hayabusa', 'komachi', 'tsubasa', 'kagayaki', 'nozomi', 'hikari', 'kodama', 'doctor-yellow']) assert.ok(sh.includes(`href="train/${slug}.html"`), slug);
});

test('ぬりえ（試作）: 対象車両のPDFはA4たて1枚、専用ページ・車両ページ・一覧・sitemapからつながる', () => {
  const targets = data.trains.filter((t) => t.nurie);
  assert.deepEqual(targets.map((t) => t.slug), ['yamanote', 'hayabusa', 'doctor-yellow']);
  const h = read('nurie.html');
  const title = h.match(/<title>([^<]*)/)[1];
  assert.ok(title.includes('ぬりえ') && title.includes('無料 印刷'), title);
  assert.match(h, /<meta name="description" content="[^"]{20,}"/);
  assert.ok(h.includes('<link rel="canonical" href="https://kodomo-zukan-e4m.pages.dev/nurie">'));
  assert.ok(h.includes('og:title') && h.includes('data-goatcounter="https://kodomo-zukan.goatcounter.com/count"'));
  assert.ok(h.includes('href="./"'), '一覧へ戻る');
  assert.ok(read('index.html').includes('href="nurie.html"'));
  assert.ok(read('sitemap.xml').includes('.pages.dev/nurie</loc>'));
  for (const t of targets) {
    const buf = fs.readFileSync(path.join(book, 'nurie', `${t.slug}.pdf`)).toString('latin1');
    assert.equal(buf.slice(0, 5), '%PDF-');
    assert.match(buf, /\/Type\s*\/Pages\s*\/Count 1\b/);
    const m = buf.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/);
    assert.ok(Math.abs(Number(m[1]) - 595.28) < 1 && Math.abs(Number(m[2]) - 841.89) < 1, 'A4たて');
    assert.ok(fs.existsSync(path.join(book, 'nurie', `${t.slug}.jpg`)));
    assert.ok(h.includes(`href="nurie/${t.slug}.pdf"`) && h.includes(`href="train/${t.slug}.html"`));
    assert.ok(read(`train/${t.slug}.html`).includes(`href="../nurie/${t.slug}.pdf"`) && read(`train/${t.slug}.html`).includes('ぬりえ（印刷）'));
    assert.ok(read('sitemap.xml').includes(`.pages.dev/nurie/${t.slug}.pdf</loc>`));
  }
  for (const t of data.trains.filter((x) => !x.nurie)) assert.ok(!read(`train/${t.slug}.html`).includes('ぬりえ（印刷）'), `${t.slug} にはまだリンクを出さない`);
});

test('でんしゃクイズ: 全車両が入り、写真の出典を表示し、広告・LINE・外部リンクなし、トップとサイトマップから入れる', () => {
  const html = read('quiz.html');
  const trains = JSON.parse(read('data/trains.json')).trains;
  const m = html.match(/var T=(\[.*?\]),NQ=/s);
  assert.ok(m, 'クイズのデータがある');
  const T = JSON.parse(m[1]);
  assert.equal(T.length, trains.length);
  for (const t of T) {
    assert.ok(t.a && t.l, `出典がある: ${t.s}`);
    assert.ok(fs.existsSync(path.join(book, 'images', t.s, 'card.jpg')), `写真がある: ${t.s}`);
  }
  const hq = JSON.parse(html.match(/,HQ=(\[.*?\]),N=/s)[1]);
  assert.ok(hq.length >= 50, 'むずかしい問題が50問以上');
  for (const q of hq) assert.ok(T.some((t) => t.s === q.s) && q.x.length >= 2 && !q.x.includes(q.a), `むずかしい問題: ${q.s}`);
  const nq = JSON.parse(html.match(/,NQ=(\[.*?\]),HQ=/s)[1]);
  for (const q of nq) assert.ok(q.x.length >= 2 && !q.x.includes(q.a), `ふつうの問題: ${q.s}`);
  const bare = (v) => /[\u4e00-\u9fff]/.test(v.replace(/<ruby>.*?<\/ruby>/g, ''));
  for (const q of nq.concat(hq)) for (const v of [q.q, q.a, ...q.x]) assert.ok(!bare(v), `ふりがなの ない 漢字: ${v}`);
  assert.ok(!/rakuten|line\.me|LINEで/.test(html), '広告・LINE がない');
  const ext = [...html.matchAll(/href="(https?:[^"]+)"/g)].map((x) => x[1]).filter((u) => !u.startsWith('https://kodomo-zukan-e4m.pages.dev/'));
  assert.deepEqual(ext, [], '外へのリンクがない');
  assert.ok(read('index.html').includes('href="quiz.html"'));
  assert.ok(read('sitemap.xml').includes('.pages.dev/quiz</loc>'));
});

test('全ページの下に「鉄道会社の公式のものではありません」、出典ページに同じライセンスで公開の一文', () => {
  const pages = fs.readdirSync(book).filter((f) => f.endsWith('.html') && f !== 'viewer.html')
    .concat(fs.readdirSync(path.join(book, 'train')).filter((f) => f.endsWith('.html')).map((f) => `train/${f}`));
  assert.ok(pages.length >= 40);
  for (const p of pages) assert.ok(read(p).includes('鉄道会社の公式のものではありません'), p);
  assert.ok(read('credits.html').includes('加工した写真も、それぞれ元の写真と同じライセンスで公開しています。'));
});

test('ふりがな路線図：漢字の駅名には読みがあり、読みに漢字がなく、出典を書いている', () => {
  const rz = JSON.parse(fs.readFileSync(path.join(book, 'data/rosenzu.json'), 'utf8'));
  assert.ok(rz.stations.length >= 200);
  for (const s of rz.stations) {
    if (/[\u4e00-\u9fff々]/.test(s.name)) { assert.ok(s.yomi, s.name); assert.ok(!/[\u4e00-\u9fff々]/.test(s.yomi), s.name); }
    assert.ok(s.lines.length >= 1, s.name);
  }
  const html = read('rosenzu.html');
  assert.ok(html.includes('国土数値情報（鉄道データ）'));
  assert.ok(html.includes('OpenStreetMap contributors'));
  assert.ok(html.includes('鉄道会社の公式のものではありません'));
  assert.ok(!html.includes('rakuten'));
  assert.ok(read('index.html').includes('href="rosenzu.html"'));
  assert.ok(read('sitemap.xml').includes('rosenzu'));
});

test('ふりがな路線図：名前のちがう乗りかえ駅は 公式で確認した組だけで、両方の駅がある', () => {
  const rz = JSON.parse(fs.readFileSync(path.join(book, 'data/rosenzu.json'), 'utf8'));
  const x = JSON.parse(fs.readFileSync(path.join(book, 'scripts/rosenzu/xfer.json'), 'utf8'));
  const names = new Set(rz.stations.map((s) => s.name));
  for (const [a, b, src] of x.pairs) { assert.ok(names.has(a), a); assert.ok(names.has(b), b); assert.ok(src, a + b); }
  const k = rz.stations.find((s) => s.name === '国会議事堂前');
  assert.ok(k.xf.includes('溜池山王'));
  assert.ok(read('rosenzu.html').includes('名前のちがう乗りかえ駅'));
});
