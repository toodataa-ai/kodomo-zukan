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

## 乗ったよ！スタンプ帳（2026-12-13 利用者が選択）
- data/trains.json の全車両を並べ、乗ったら丸を付ける欄がある印刷用 A4 PDF を作る。ふりがな付き。
- 写真を使う場合はライセンスとクレジットを紙面に入れる。
- 一覧ページからリンクする（scripts/site.mjs）。車両が増えたら再生成できる形にする。
- できた紙面を画像で利用者に見せ、OKをもらってから公開する。

## ぬりえ（2026-12-13 利用者が選択）
- まず 山手線・はやぶさ・ドクターイエロー の3枚を試作し、画像で利用者に見せる。OKまで公開しない。
- 線画は自作する。写真から線画を起こす場合は、元写真のライセンス条件（クレジット、BY-SA の継承）を守る。
