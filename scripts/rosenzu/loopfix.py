# 輪になって走る線（ディズニーリゾートライン）を、切れはしをつないで 1つの輪の道すじにする
import json,math,sys
F=sys.argv[1]; d=json.load(open(F))
def join(paths):
  ps=[list(map(tuple,p)) for p in paths]; ring=ps.pop(0)
  while ps:
    best=None
    for i,p in enumerate(ps):
      for rev in (0,1):
        q=p[::-1] if rev else p; dd=math.dist(ring[-1],q[0])
        if best is None or dd<best[0]: best=(dd,i,q)
    ring+=best[2][1:] if best[0]<1e-6 else best[2]; ps.pop(best[1])
  if math.dist(ring[0],ring[-1])<1e-6: ring=ring[:-1]
  return ring
for l in d['lines']:
  if l['id']!='DR': continue
  ring=join(l['paths'])
  C=[0]
  for a,b in zip(ring,ring[1:]+ring[:1]): C.append(C[-1]+math.dist(a,b))
  S=[]
  for s in d['stations']:
    for ids,x,y in s['dots']:
      if 'DR' not in ids.split(','): continue
      best=None
      for i,(a,b) in enumerate(zip(ring,ring[1:]+ring[:1])):
        dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy;t=0 if L==0 else max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L))
        q=(a[0]+t*dx,a[1]+t*dy);dd=math.dist(q,(x,y))
        if best is None or dd<best[0]: best=(dd,C[i]+t*math.sqrt(L))
      S.append(round(best[1],1))
  l['rt']=[dict(p=[[round(a,1),round(b,1)] for a,b in ring],s=sorted(S),o=1)]
  print('DR ring points',len(ring),'length',round(C[-1]),'stops',sorted(S))
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'))
