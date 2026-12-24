import json,re,math,collections
W,E,S,N=139.55,139.93,35.52,35.83
st=json.load(open('raw/x/UTF-8/N02-24_Station.geojson'))['features']
def cen(f):
  c=f['geometry']['coordinates']; return (sum(p[0] for p in c)/len(c), sum(p[1] for p in c)/len(c))
polys=json.load(open('ku23all.json'))
def inside(x,y):
  c=False
  for r in polys:
    j=len(r)-1
    for i in range(len(r)):
      xi,yi=r[i]; xj,yj=r[j]
      if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
      j=i
  return c
rows=[]
for f in st:
  x,y=cen(f)
  if W<=x<=E and S<=y<=N and inside(x,y):
    p=f['properties']; rows.append(dict(name=p['N02_005'],op=p['N02_004'],line=p['N02_003'],g=p['N02_005g'],x=x,y=y))
# 新幹線は除く（在来線の路線図）
rows=[r for r in rows if '新幹線' not in r['line']]
wd=json.load(open('wd2.json'))['results']['bindings']
nz=lambda t:t.replace('ヶ','ケ').replace('ヵ','カ')
cands=collections.defaultdict(list)
for b in wd:
  l=b['l']['value']; m=re.match(r'^(.*?)(?:駅|停留場|停留所)(?:\s*\(.*\))?$',l)
  if not m: continue
  c=re.findall(r'[-\d.]+',b['c']['value']); 
  cands[nz(m.group(1))].append(dict(k=b.get('k',{}).get('value'),x=float(c[0]),y=float(c[1]),art=b.get('art',{}).get('value'),q=b['s']['value']))
def dist(a,b): return math.hypot((a['x']-b['x'])*91,(a['y']-b['y'])*111)  # km
out=[]

for r in rows:
  cs=[c for c in cands.get(nz(r['name']),[]) if dist(r,c)<1.5]
  ks=sorted(set(c['k'] for c in cs if c['k']))
  arts=sorted(set(c['art'] for c in cs if c['art']))
  out.append({**r,'wd':ks,'arts':arts})
json.dump(out,open('st.json','w'),ensure_ascii=False,indent=0)
names=sorted(set(r['name'] for r in out))
print('rows',len(out),'unique names',len(names))
print('no wd reading:',sorted(set(r['name'] for r in out if not r['wd'])))
print('multiple wd readings:',[(r['name'],r['wd']) for r in out if len(r['wd'])>1][:30])
