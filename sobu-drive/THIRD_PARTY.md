# 第28版の出典・利用表示

地図、建物、写真のクレジット、加工した箇所と推定の範囲は dist/index.html の「出典・再現状況」に収録しています。Cloudflare Pages 等へ組み込む際にも表示を維持してください。以下は同梱の dist/three.js に適用されます。

## 第29版で足した地図データ（geo29/）

Overture Maps Foundation（© OpenStreetMap contributors, ODbL 1.0。建物の一部は Microsoft ML Buildings ODbL 1.0、doi:10.5281/zenodo.8174931 CC BY 4.0）、国土交通省 PLATEAU LOD1、国土地理院の道路面を加工。加工後のデータは ODbL 1.0。くわしくは geo29/README.md。画面の「出典・再現状況」の表示を消さないこと。

開発だけに使う道具（公開ページには入らない）：overturemaps-py（MIT）、Turf.js（MIT）、PMTiles（BSD-3-Clause、検証のみ）。

## 第37版の車線データ（kageyu/、試験ページ lane-test.html だけで使用）

Kageyu Map「東京駅・日本橋・銀座周辺」（0.2.9版）、© OpenStreetMap contributors、Kageyu、ODbL 1.0。国土地理院「地理院タイル」、国土交通省 Project PLATEAU、JARTIC「交通規制情報」を加工。加工後のデータも ODbL 1.0。くわしくは kageyu/README.md。走り方と描画（drive37.js、lanes37.js）は自作で、Kageyu のプログラムは入っていない。

## 第31版の川の表（water31.bin）

Overture Maps Foundation（© OpenStreetMap contributors）の水面と国土地理院の道路面を加工。ODbL 1.0。光・水・材質（look31.js）と屋形船（boat31.js）は自作で、外部のコードは入っていない。

## Three.js r170

MIT License

Copyright 2010-2024 Three.js Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 第38版：車と人の量（sobu-drive/flow38.json）
- 国土交通省「令和3年度 全国道路・街路交通情勢調査 一般交通量調査」を加工 https://www.mlit.go.jp/road/census/r3/index.html
- 総務省統計局「令和2年国勢調査」「令和3年経済センサス‐活動調査」地域メッシュ統計（政府統計の総合窓口 e-Stat）を加工 https://www.e-stat.go.jp/gis
- 「国土数値情報（駅別乗降客数データ）」（国土交通省）を加工 CC BY 4.0 https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-S12-2024.html
- 補った車の線38本は Overture Maps（© OpenStreetMap contributors、ODbL 1.0）から
