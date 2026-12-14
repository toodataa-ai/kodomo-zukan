# 改修の依頼（Claude Code 向け）

サイトの改修は Claude Code で行う（2026-12-13 利用者の指定）。HANDOFF.md と README.md も読むこと。

## 完了（2026-12-13）
- 車両ページ（train/）の共有ボタン「LINEで送る」（scripts/site.mjs。LINE公式の共有URL `social-plugins.line.me/lineit/share` にその車両ページのURLを渡す）。
- 新幹線チェックシート sheets/shinkansen-sheet.pdf を一覧ページ（一番下）からリンクし、sitemap.xml にも載せた。
  路線の12区間はWikipediaとその出典で確認済み（公式サイトは読めないものがある）。ドクターイエローは「みられたら ラッキー！」のまま。T5編成は2027年1月に検測を終える予定なので、そのころシートの書き方を見直す。

## 完了（2026-12-13）アクセス計測（GoatCounter、サイトコード kodomo-zukan）
- 計測タグ: 一覧・全車両ページ・出典ページ（scripts/site.mjs の GOATCOUNTER）。viewer.html には入れていない。
- 本人の除外: URL に `?me=1` が付くと localStorage の `skipgc=t`（count.js が読み込み時に見る公式のキー）を毎回保存し、その表示も数えない。保存が使えなくてもエラーにしない。`#toggle-goatcounter` も使える。
- credits.html に計測していることを書いた。Google の確認タグはそのまま。
- 確認: tests 65件。本物の count.js を実ブラウザで動かし、通常は数えられ、?me=1 の端末はページを移っても数えられないことを確かめた。
- 数字を見るURL: https://kodomo-zukan.goatcounter.com/ （利用者がログインして見る）。ホーム画面に置くURLは https://toodataa-ai.github.io/kodomo-zukan/?me=1
- X・LINE などのアプリ内ブラウザは保存が別になるので、?me=1 で開いても本人の表示が数えられることがある。

## 完了（2026-12-13）スタンプ帳
- sheets/stamp-book.pdf（A4たて・全車両・14マス/ページ）。生成は `node scripts/stamp.mjs`（車両を data/trains.json に足して再実行、続けて `node scripts/site.mjs`）。
- 各マスに写真・No.・よみがな・正式名（ふりがな）・作者とライセンス・「のった！」の丸。一覧ページの下からリンク、sitemap にも掲載。
- 利用者が画像でOK済み。

## 完了（2026-12-13）「おうちの人へ」ページ
- ouchi.html（scripts/site.mjs が data/ouchi.json から作る）。一覧ページの一番下の「おうちの人へ」からリンク。一番上にPR表記。リンクURLは data/ouchi.json（元の文字列そのまま）。
- スケーター お弁当箱: 利用者のスマホ画像（2026-12-13）で、柄の一覧に「A47-722905 プラレール26」があることを確認。ページにはその旨だけ書く（楽天ページはこの環境から読めない）。
- 一覧のフッターの「広告はありません」は「広告リンクがあるのは おうちの人へ ページだけ」に変更。
- 利用者が画像でOK済み。


## 完了（2026-12-13）第三者ファクトチェック指摘 A-01〜A-04・B-01〜B-04
- 修正の一覧と根拠は FACTCHECK.md。10冊を再生成。D（全27冊の追加確認）は一部のみ。未確認事項は FACTCHECK.md に書いた。

## 未完了（2026-12-14）特急3両の追加（予定ブランチ preview/tokkyu、未作成）
- 理由: 改修係の起動時に依頼名だけが伝えられ、依頼の本文（対象の3車両など）が TASKS.md にも他のブランチにも push されていなかった。推測では作っていない。
- 次に必要なこと: 対象の3車両と指定を、この項目に書いて main に push してから、改修係をもう一度起動する。
