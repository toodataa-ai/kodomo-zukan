#!/bin/bash
# 街を作り直したあとの点検を まとめて動かす：bash scripts/sobu/all.sh [出力フォルダ] [URL]
# つじつま（check）・首都高・地面の穴・テスト・通し運転・自動撮影を 同時に動かす。URL を省くと 画面の点検は しない
# 車の動き（motion・traffic）・台数と人数（flow）・車線データの新しい版（kageyu）も見て、最後に 基準から外れた項目を出す（judge.py）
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
 # メモリを使うので 2つずつ
 M(){ node scripts/sobu/motion.mjs "$1|$U|$2|$3|60" >"$O/motion-$2.log" 2>&1;}
 T(){ node scripts/sobu/traffic.mjs --url "$U" --x $1 --z $2 --sec 60 >"$O/traffic-$1.log" 2>&1;}
 F(){ node scripts/sobu/flow.mjs --url "$U" --x $1 --z $2 --sec 200 $3 >"$O/flow-$1$3.log" 2>&1;}
 M 秋葉原 30 60 & M 両国 560 20 & wait
 T 60 20 & T 330 -10 & wait;T 560 20 & T 890 20 & wait;T -310 -20 & F 60 20 & wait
 F 60 20 --night & F 330 -10 & wait;F 560 20 & F 890 20 & wait;F -310 -20 & wait
fi
mkdir -p "$O/kageyu";python3 scripts/sobu/kageyu/fetch.py "$O/kageyu" --check >"$O/kageyu.log" 2>&1
for f in "$O"/*.log;do echo "== $(basename $f)";grep -E '"total"|干渉|^# (pass|fail)|^not ok|エラー|"errors"' "$f" | cut -c1-200;tail -2 "$f" | cut -c1-240;done
python3 scripts/sobu/judge.py "$O"
