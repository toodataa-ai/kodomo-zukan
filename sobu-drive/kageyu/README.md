# 車線データの試験場（第37版）

東京駅・日本橋・銀座の**一部**の車線データ。総武線の沿線の街では使っていない（沿線は まだ収録の対象外）。見るページは `../lane-test.html`。

- `tokyo.json`：Kageyu Map を加工した車線・舗装・標示。`tokyo-half.json`：東半分だけ（今の道路との境目の確かめ用）
- `base/`：同じ場所を 今までの作り方（Overture Maps）で作ったもの
- `index.json`：版と、変換の結果の数

## 出典と利用条件
- `tokyo.json`・`tokyo-half.json`：Kageyu Map「東京駅・日本橋・銀座周辺」（0.2.9版、2027-01-02）を加工。© OpenStreetMap contributors、Kageyu ｜ **ODbL 1.0**
  国土地理院「地理院タイル（全国最新写真（シームレス）、標高タイル（基盤地図情報数値標高モデル））」、国土交通省 Project PLATEAU（千代田区・中央区・港区、2025年度）、JARTIC「交通規制情報」を加工して作成
- `base/`：Overture Maps Foundation、© OpenStreetMap contributors（ODbL 1.0）ほか。くわしくは `../geo29/README.md`
- https://www.openstreetmap.org/copyright ／ https://opendatacommons.org/licenses/odbl/1-0/ ／ https://kageyu.szn.jp/

**このフォルダの加工後のデータも ODbL 1.0 で提供する。** そのまま機械で読める JSON で、だれでも取得できる。作り方は `scripts/sobu/kageyu/`（`fetch.py` → `convert.py` → `verify.py`）、形式は `docs/sobu-drive/lanes37.md`。

## 加工した内容
範囲の切り出し、座標の変換（平面直角座標 第IX系 → この作品の座標、2cm 単位に丸め）、舗装と歩道と標示の面への変換、交差点ごとのまとめ、今の道路と重なる分の一覧。
Kageyu に無い物で足した推定：信号のある交差点（Overture の信号の位置から）、信号機の柱の位置、歩道の幅。
元のデータ自体も 人の確認前（unreviewed）で、交差点の中のつながりの多くは「仮」。現地の規制や案内には使わないこと。
