import json,math,re,collections
m=json.load(open('map.json'))
osm=json.load(open('osm.json'))['elements']
W,N=139.68,35.75; LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def P(x,y): return ((x-W)*KX/10,(N-y)*KY/10)
nz=lambda t:t.replace('ヶ','ケ').replace('ヵ','カ')
on=collections.defaultdict(list)
for e in osm:
  t=e['tags']; n=t.get('name:ja') or t.get('name')
  if not n: continue
  n=re.sub(r'(駅|停留場)$','',n)
  h=t.get('name:ja-Hira')
  if h: on[nz(n)].append((P(e['lon'],e['lat']),h))
def strip(k): return re.sub(r'(えき|ていりゅうじょう|ていりゅうしょ)$','',k)
res=collections.Counter(); rows=[]
for s in m['stations']:
  wd=sorted(set(strip(k) for k in s['wd']))
  os_=sorted(set(re.sub(r'(えき|ていりゅうじょう)$','',h) for (p,h) in on.get(nz(s['name']),[]) if math.hypot(p[0]-s['x'],p[1]-s['y'])<100))
  if wd and os_ and set(wd)==set(os_): st='一致'
  elif wd and os_ and set(wd)&set(os_): st='一部一致'
  elif wd and os_: st='不一致'
  elif wd: st='WDのみ'
  elif os_: st='OSMのみ'
  else: st='なし'
  res[st]+=1; s['yomi_wd']=wd; s['yomi_osm']=os_; s['check']=st
  if st!='一致': rows.append((st,s['name'],wd,os_))
print(res)
for r in sorted(rows): print(r)
json.dump(m,open('map2.json','w'),ensure_ascii=False)
