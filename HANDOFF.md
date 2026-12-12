# 引継ぎ書：こども鉄道図鑑（2026-12-13）

## 利用者と進め方
- 日本語で報告する。利用者はスマホのみ。時刻は日本時間。
- 判断・承認は選択式の質問で聞く。報告は「何件完了、何件未完了、理由」を件数で書く。

## 現状
- 公開URL: https://toodataa-ai.github.io/kodomo-zukan/ （main を GitHub Pages で公開）
- 24冊。車両ページ train/、sitemap.xml、Search Console 登録済み（index.html の確認タグは消さない）。
- 図鑑にあそびタイマーへ戻るリンクは置かない（利用者の指定）。
- X（@kodomo_train）の投稿は利用者が行う。投稿文の定期作成（毎週金曜）は別に設定済み。

## 次の作業：新幹線3冊を追加
- こまち（E6系）、かがやき（E7系・W7系）、つばさ（E8系）を No.025〜027 で追加。
- README.md の「内容のきまり」に従う（公式資料で事実確認、ライセンスを確認した実車写真、ふりがな、A4横2ページ）。人の顔が分かる写真は使わない。
- 写真は Wikimedia Commons から取得し sources/photos.json に記録する。
  環境のネットワーク設定で commons.wikimedia.org と upload.wikimedia.org の許可が必要。
- 追加後: node scripts/build.mjs <slug> → node scripts/site.mjs → node --test tests/*.test.cjs
  （tests の「24車種」は冊数に合わせて直す）。テストが成功したことを確認してから push する。
