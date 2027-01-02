#!/bin/bash
# 街を作り直したあとの点検を まとめて動かす：bash scripts/sobu/all.sh [出力フォルダ] [URL]
# つじつま（check）・首都高・地面の穴・テスト・通し運転・自動撮影を 同時に動かす。URL を省くと 画面の点検は しない
# 両国〜錦糸町の地図（midori.json）を作り直した時は 先に park.py（大横川親水公園）と poles33.mjs --write を動かす
cd "$(dirname "$0")/../..";O=${1:-/tmp/sobu-check};U=$2;mkdir -p "$O"
node scripts/sobu/check.mjs --out "$O/check" >"$O/check.log" 2>&1 &
node scripts/sobu/holes.mjs >"$O/holes.log" 2>&1 &
node scripts/sobu/poles33.mjs >"$O/poles33.log" 2>&1 &
node --test tests/sobu-drive.test.cjs >"$O/test.log" 2>&1 &
wait
if [ -n "$U" ];then
 node scripts/sobu/ride.mjs --url "$U" --query phone --step 700 >"$O/ride.log" 2>&1 &
 node scripts/sobu/shoot.mjs --url "$U" --query phone --wait 2500 --w 640 --h 400 --out "$O/shots" --views kincab,chaseR,kinyotsu >"$O/shoot.log" 2>&1 &
 node scripts/sobu/highway.mjs --url "$U" >"$O/highway.log" 2>&1 &
 wait
fi
for f in "$O"/*.log;do echo "== $(basename $f)";grep -E '"total"|干渉|^# (pass|fail)|^not ok|エラー|"errors"' "$f" | cut -c1-200;tail -2 "$f" | cut -c1-240;done
