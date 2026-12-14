# 改修の依頼（Claude Code 向け）

サイトの改修は Claude Code で行う（2026-12-13 利用者の指定）。HANDOFF.md と README.md も読むこと。

## 未完了（2026-12-14 依頼）特急3両の追加（集客のため）
- 利用者の指定（2026-12-14）: アクセスを増やすため、検索されやすい車両を足す。図鑑にはまだ特急が1両もないので、子どもに人気の関東の特急から3両。
  1. 小田急ロマンスカー GSE（70000形）
  2. 東武 スペーシアX（N100系）
  3. 成田エクスプレス（E259系）
- 既存の27両と同じ作り方・同じ確認（写真のライセンス、出典、ふりがな、PDF、スタンプ帳への追加、sitemap）。事実は出典で確かめられたものだけ書く。
- 新しいページなので承認が必要: `preview/tokkyu` に push し、3両それぞれのページの画像を preview-shots/ に入れる。
- 写真や出典がそろわない車両は無理に作らず、理由を書いて残りを進める。

### 状態（2026-12-14 改修係）: 0件完了、1件未完了
- 3両（GSE・スペーシアX・成田エクスプレス）とも冊子は未作成。承認待ちのものはない。
- 理由: 写真を取得できない。この実行環境の通信設定が upload.wikimedia.org への接続を拒否した（403）。commons.wikimedia.org と ja.wikipedia.org にもコマンドからは接続できない。別の経路での取得はしていない。
- ブランチ: `preview/tokkyu`（下調べメモ TOKKYU-MEMO.md だけ。ページ・画像・preview-shots/ はまだない）。
- 再開に必要なこと: claude.ai をブラウザで開き、Settings > Capabilities の許可ドメインに upload.wikimedia.org と commons.wikimedia.org を足してから、改修係をもう一度動かす。
- 再実行（2026-12-14、手動起動）: 接続はまだ拒否されたまま（upload.wikimedia.org・commons.wikimedia.org）。0件完了、1件未完了で、理由は同じ。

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
