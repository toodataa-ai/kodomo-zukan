# ふりがな路線図（rosenzu.html）のデータの作り方

作業用のフォルダ（リポジトリの外）で、次の順に実行する。できた data/rosenzu.json だけをリポジトリに入れる。

範囲：東京都・神奈川県・埼玉県・千葉県（東京都の島＝支庁は除く）。線は範囲の中と、範囲の駅から1.5km以内だけ描く（橋や海の上もふくむ）。

0. 国土数値情報「行政区域データ」N03-2024 を、1都3県（11・12・13・14）ととなりの県（08・09・10・19・22）について raw/n03_XX/ に展開。
   https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2024.html
   `python3 units.py` → units.json（市区町村。政令市は区ごと。となりどうしの界の線 arcs もここで作る）
1. 国土数値情報「鉄道データ」N02-24 を raw/x/UTF-8/ に展開（N02-24_Station.geojson・N02-24_RailroadSection.geojson）。
   https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html （出典の表示が必要）
2. `./wdq.sh`：Wikidata から駅と読み（P1814）を4つの範囲に分けて取得 → wd_1〜4.json。まとめて wd2.json にする。
3. `python3 build_st.py`：範囲の中の駅（新幹線を除く）と Wikidata の読みを対応づけ → st.json（region.py で範囲の中かを判定）
4. `python3 prep.py`：JR は運転系統（jr_systems.json）ごとに、法令上の線路（allow）のグラフをたどって線を作る。
   st があれば その駅の順、auto:[はじめ,おわり] なら その間の道すじの上にある sl の線の駅を自動で並べる（skip で除外）。
   cont:{はしの駅:外の駅} は「〇〇 ほうめん」。JR 以外は線路の形をそのまま使い、範囲の外へ出るところで、外のいちばん近い同じ線の駅を「ほうめん」にする → map.json
5. OpenStreetMap から name:ja-Hira を取得（Overpass、4つの範囲。osm.json）し、`python3 cmp.py` で照合 → map2.json
6. `python3 final.py rz.json`：読みを決め（2つの資料で一致＝ok:2、1つだけ＝ok:1、公式で確認したものは FIX に）、駅名の置き場所・路線名のふだを決める。
   名前のちがう乗りかえ駅は xfer.json（公式ページで確認したものだけ）。
7. `python3 routes.py rz.json`：うごく でんしゃ（イメージ）の道すじ。
8. `python3 bnd.py rz.json`：区・市町村の界の線（bd：[都県境なら1, 左の名前, 右の名前, 左の都県, 右の都県, 点]）。
9. rz.json を data/rosenzu.json にコピー。
10. 区や市の名前の読み：総務省「全国地方公共団体コード」（https://www.soumu.go.jp/denshijiti/code.html の xlsx）の カナ をひらがなにして unit_kana.json（bnd.py が使う）。
11. `python3 land.py rz.json`：陸の形（1都3県ととなりの県の行政区域をあわせたもの。shapely が必要）。海は地図のまわりだけ水色にする。
12. 川や湖の水面：OpenStreetMap（Overpass）から natural=water（water=river/canal/lake/reservoir/lagoon）と waterway=riverbank を6つの範囲に分けて取り、`python3 water.py 取ったフォルダ` → water.pkl。land.py はこれを陸から ぬく（区や市のデータでは川も陸に入っているため。羽田空港などが島になる）。
13. `python3 loopfix.py rz.json`：ディズニーリゾートラインの切れはしを1つの輪にする。走る向き（左回りの一方通行）は site.mjs の ONEWAY。
14. `python3 tidy.py rz.json`：線の見た目を ととのえる（中目黒で東横線と日比谷線を ならべる、引き込み線の短い枝を けす、終点の○より先の はみ出しを ○で とめる、大江戸線の でんしゃを 都庁前で おりかえさせる）。いちばん最後に実行する。
