#!/bin/bash
# 4つに分けて Wikidata から駅と読みを取る
cd "$(dirname "$0")"
i=0
for b in "138.8 34.8 139.85 35.6" "139.85 34.8 140.95 35.6" "138.8 35.6 139.85 36.4" "139.85 35.6 140.95 36.4"; do
 set -- $b
 Q=$(sed "s/Point(139.53 35.50)/Point($1 $2)/; s/Point(139.95 35.85)/Point($3 $4)/" wd2.rq)
 i=$((i+1))
 curl -s -G https://query.wikidata.org/sparql --data-urlencode "query=$Q" -H "Accept: application/sparql-results+json" -A "kodomo-zukan-rosenzu/1.0 (personal non-commercial)" -o wd_$i.json -w "$i %{http_code} %{size_download}\n"
 sleep 3
done
