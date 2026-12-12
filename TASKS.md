# 改修の依頼（Claude Code 向け）

サイトの改修は Claude Code で行う（2026-12-13 利用者の指定）。HANDOFF.md と README.md も読むこと。

## 新幹線3冊の追加の次に行うこと
1. 車両ページ（train/）に共有ボタン「LINEで送る」を付ける。scripts/site.mjs を直して再生成する。
2. 新幹線チェックシート sheets/shinkansen-sheet.pdf をサイトに載せる（一覧ページからリンク、sitemap も確認）。
   公開前に、路線の区間を公式資料で確認する。違っていれば直してから載せる。

完了後は tests を成功させてから push し、件数で報告する。
