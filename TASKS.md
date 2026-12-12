# 改修の依頼（Claude Code 向け）

サイトの改修は Claude Code で行う（2026-12-13 利用者の指定）。HANDOFF.md と README.md も読むこと。

## 完了（2026-12-13）
- 車両ページ（train/）の共有ボタン「LINEで送る」（scripts/site.mjs。LINE公式の共有URL `social-plugins.line.me/lineit/share` にその車両ページのURLを渡す）。
- 新幹線チェックシート sheets/shinkansen-sheet.pdf を一覧ページ（一番下）からリンクし、sitemap.xml にも載せた。
  路線の12区間はWikipediaとその出典で確認済み（公式サイトは読めないものがある）。ドクターイエローは「みられたら ラッキー！」のまま。T5編成は2027年1月に検測を終える予定なので、そのころシートの書き方を見直す。

## アクセス計測（GoatCounter、図鑑のみ。2026-12-13 利用者が選択）
目的：利用者本人の分を除いたアクセス数を知る。競馬サイトには入れない。
前提：利用者が GoatCounter（goatcounter.com）で登録し、サイトコードを伝える。コードが分かるまで着手しない。

- scripts/site.mjs を直して再生成し、index・train/・credits に計測タグを入れる（viewer.html の転送ページは不要）。
- 本人の除外：URL に `?me=1` が付いていたら、毎回この端末を除外に設定し直し、その表示も数えない。
  count.js の除外キー（localStorage の skipgc）の仕様は公式のスクリプトで確認する。
  サイト内のページ移動後も除外が続くこと。保存が使えない場合もエラーにしない。
- `#toggle-goatcounter` による切り替えも使えるままにする。
- credits.html に「アクセス数の計測をしている」ことを短く書く。
- Google の所有権確認タグは消さない。tests を追加して成功させてから push する。
- 報告では、利用者がホーム画面に置くURL（?me=1 付き）と、数字を見るURLを伝える。
  X・LINE などのアプリ内ブラウザで開いた本人の表示は、除外されない場合があることも伝える。
