# ふりがな路線図（rosenzu.html）のデータの作り方

作業用のフォルダ（リポジトリの外）で、次の順に実行する。できた data/rosenzu.json だけをリポジトリに入れる。

1. 国土数値情報「鉄道データ」N02-24 を取得して展開（raw/x/UTF-8/ に N02-24_Station.geojson・N02-24_RailroadSection.geojson）。
   https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html （2020年度以降はオープンデータ。出典の表示が必要）
2. Wikidata から範囲内の駅と読み（P1814）を取得：wd2.rq を query.wikidata.org で実行し wd2.json に保存。
0. 国土数値情報「行政区域データ」N03-2024（東京都）から23区の境界を取り出して ku23all.json を作る（N03_004 が「〜区」のポリゴンと東京都の所属未定地の外周。小さな島もふくめる）。
   https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2024.html
3. `python3 build_st.py`：23区の中の駅（新幹線を除く）と Wikidata の読みを名前と距離（1.5km以内）で対応づけ → st.json
4. 線路の区間を範囲で切り出して rs_bbox.json を作る（prep.py の前に、N02_RailroadSection のうち範囲に1点でも入る区間）。
5. `python3 prep.py`：JR は運転系統（jr_systems.json）ごとに、法令上の線路のグラフをたどって線を作る。JR 以外は線路の形をそのまま使う → map.json
6. OpenStreetMap から範囲内の駅の name:ja-Hira を取得（Overpass。osm.json）し、`python3 cmp.py` で Wikidata の読みと照合 → map2.json
7. `python3 final.py`：名前のちがう乗りかえ駅は xfer.json（公式ページで確認したものだけ）を読む。読みを決め（2つの資料で一致＝ok:2、1つだけ＝ok:1、公式で確認したものは FIX に）、駅名の置き場所を決めて data/rosenzu.json を書く。
8. `python3 routes.py ../../data/rosenzu.json`：うごく でんしゃ（イメージ）の走る道すじ（rt）を各路線に足す。

範囲：東京23区の中の駅（線は23区の中と、23区の駅から1.5km以内だけ描く。橋や海の上もふくむ）。
読みの確認（2026-12-24）：489駅のうち463駅は2つの資料で一致または公式等で確認、26駅は1つの資料のみ。
