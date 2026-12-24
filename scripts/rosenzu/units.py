# 1都3県（東京の島は除く）の 市区町村（政令市は区）の形と、界の線を作る
# 出力: units.json  {units:{code:{name,pref,rings:[[[lon,lat]...]]}}, arcs:[{a:code,b:code|"P:茨城県"|null,pts:[[lon,lat]...]}]}
import json,collections
IN={'11':'埼玉県','12':'千葉県','13':'東京都','14':'神奈川県'}
NB={'08':'茨城県','09':'栃木県','10':'群馬県','19':'山梨県','22':'静岡県'}
units={}; owner=collections.defaultdict(set)
K=lambda c:(round(c[0],6),round(c[1],6))
def rings(geom):
  if geom['type']=='Polygon': return [geom['coordinates'][0]]
  return [p[0] for p in geom['coordinates']]
for c,pn in list(IN.items())+list(NB.items()):
  g=json.load(open(f'raw/n03_{c}/N03-20240101_{c}.geojson'))
  for f in g['features']:
    p=f['properties']
    if p['N03_004']=='所属未定地': continue
    if c=='13' and p.get('N03_002') and '支庁' in p['N03_002']: continue
    if c in IN:
      code=p['N03_007']; name=p['N03_004']+(p['N03_005'] or '')
      u=units.setdefault(code,dict(name=name,city=p['N03_004'],pref=pn,rings=[]))
    else:
      code='P:'+pn
    for r in rings(f['geometry']):
      if c in IN: units[code]['rings'].append(r)
      for a,b in zip(r,r[1:]):
        ka,kb=K(a),K(b)
        if ka==kb: continue
        owner[(min(ka,kb),max(ka,kb))].add(code)
# 界：2つの持ち主がある辺（片方は となりの県でもよい）
pair=collections.defaultdict(list)
for e,us in owner.items():
  us=sorted(us)
  if len(us)==2 and not (us[0].startswith('P:') and us[1].startswith('P:')):
    pair[tuple(us)].append(e)
# 辺をつないで 線にする
arcs=[]
for (a,b),es in pair.items():
  adj=collections.defaultdict(list)
  for u,v in es: adj[u].append(v); adj[v].append(u)
  seen=set()
  def walk(s):
    out=[s]; cur=s
    while True:
      nx=[v for v in adj[cur] if (min(cur,v),max(cur,v)) not in seen]
      if not nx: return out
      v=nx[0]; seen.add((min(cur,v),max(cur,v))); out.append(v); cur=v
  starts=[n for n in adj if len(adj[n])!=2]+list(adj)
  for s in starts:
    while any((min(s,v),max(s,v)) not in seen for v in adj[s]):
      pts=walk(s)
      if len(pts)>1: arcs.append(dict(a=a,b=b,pts=pts))
print('units',len(units),'arcs',len(arcs),'pairs',len(pair))
print(collections.Counter(u['pref'] for u in units.values()))
json.dump(dict(units=units,arcs=arcs),open('units.json','w'),ensure_ascii=False)
