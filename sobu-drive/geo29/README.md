# geo29（沿線の街のデータ）

`scripts/sobu/fetch.py` → `build.mjs` が作る。手で直さない。形式は `docs/sobu-drive/streets29.md`。

- 道路・信号・横断歩道・水面・公園・街の備品・建物の一部：Overture Maps Foundation 2026-12-16.0 を加工。© OpenStreetMap contributors, ODbL 1.0。
  建物の一部：Microsoft ML Buildings（ODbL 1.0）、doi:10.5281/zenodo.8174931（CC BY 4.0）
- 遠くの建物の外形・高さ：国土交通省 Project PLATEAU 建築物モデル LOD1（13101, 13102, 13105, 13106, 13107）を加工
- 道の幅の測定：国土地理院 最適化ベクトルタイルの道路面を加工

このフォルダのデータベースは **Open Database License (ODbL) 1.0** で提供する。 https://opendatacommons.org/licenses/odbl/1-0/
