# うごく でんしゃ（イメージ）用の 走る道すじを作る。data/rosenzu.json の各路線に rt を足す。
# rt = [{"p":[[x,y]...], "s":[とまる駅の、道すじの はじめからの きょり...], "o":1(山手線のような わ)}]
import json,math,heapq,sys
F=sys.argv[1]
d=json.load(open(F))
def dist(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def rdp(pts,eps):
  if len(pts)<3: return pts
  a,b=pts[0],pts[-1];L=dist(a,b) or 1e-9;mi,md=0,0
  for i in range(1,len(pts)-1):
    p=pts[i];dd=abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L
    if dd>md: mi,md=i,dd
  if md>eps: return rdp(pts[:mi+1],eps)[:-1]+rdp(pts[mi:],eps)
  return [a,b]
def proj(pts,cum,x,y):
  best=(1e18,0)
  for i,(a,b) in enumerate(zip(pts,pts[1:])):
    dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy
    t=0 if L==0 else max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L))
    q=(a[0]+t*dx,a[1]+t*dy);dd=dist(q,(x,y))
    if dd<best[0]: best=(dd,cum[i]+t*math.sqrt(L))
  return best
def cumlen(p):
  c=[0]
  for a,b in zip(p,p[1:]): c.append(c[-1]+dist(a,b))
  return c
dots={}
for s in d['stations']:
  for ids,x,y in s['dots']:
    for i in ids.split(','): dots.setdefault(i,[]).append((x,y))
tot=0
for l in d['lines']:
  D=dots.get(l['id'],[])
  if len(D)<2: l['rt']=[]; continue
  routes=[]
  if l.get('jr'):
    p=l['paths'][0]; routes.append((p,l['id']=='JY'))
  else:
    # 線路の点をグラフにする（はしの点は、ほかの道の いちばん近い点に つなぐ）
    G={};K=lambda p:(round(p[0],1),round(p[1],1))
    def add(a,b):
      w=dist(a,b);G.setdefault(a,[]).append((b,w));G.setdefault(b,[]).append((a,w))
    paths=[[K(q) for q in p] for p in l['paths']]
    for p in paths:
      for a,b in zip(p,p[1:]): add(a,b)
    for i,p in enumerate(paths):
      for e in (p[0],p[-1]):
        best=None
        for j,q in enumerate(paths):
          if j==i: continue
          for r in q:
            dd=dist(e,r)
            if dd<25 and (best is None or dd<best[0]): best=(dd,r)
        if best and best[0]>0: add(e,best[1])
    nodes=list(G)
    def near(x,y): return min(nodes,key=lambda n:(n[0]-x)**2+(n[1]-y)**2)
    def dij(a):
      dd={a:0};prev={};h=[(0,a)]
      while h:
        c,u=heapq.heappop(h)
        if c>dd[u]: continue
        for v,w in G[u]:
          if c+w<dd.get(v,1e18): dd[v]=c+w;prev[v]=u;heapq.heappush(h,(c+w,v))
      return dd,prev
    segs=[(a,b) for a in G for b,w in G[a]]
    dn=[]
    for x,y in D:  # 駅の○の場所を、いちばん近い線の上に 点として足す
      best=None
      for a,b in segs:
        dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy
        t=0 if L==0 else max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L))
        q=(round(a[0]+t*dx,2),round(a[1]+t*dy,2));dd=dist(q,(x,y))
        if best is None or dd<best[0]: best=(dd,q,a,b)
      _,q,a,b=best
      if q not in G: add(q,a); add(q,b)
      dn.append(q)
    unc=set(range(len(D)))
    for _ in range(4):
      if not unc: break
      if not routes:
        dd,_p=dij(dn[min(unc)])
        A=max((dn[i] for i in range(len(D)) if dn[i] in dd),key=lambda n:dd[n])
      else: A=dn[min(unc)]
      dd,prev=dij(A)
      B=max((dn[i] for i in range(len(D)) if dn[i] in dd),key=lambda n:dd[n])
      if A==B: break
      p=[B]
      while p[-1]!=A: p.append(prev[p[-1]])
      p=p[::-1]
      c=cumlen(p);before=len(unc)
      for i in list(unc):
        if proj(p,c,*D[i])[0]<4: unc.discard(i)
      if len(unc)==before: unc.discard(min(unc)); continue
      routes.append((p,False))
  out=[]
  for p,loop in routes:
    p=[tuple(q) for q in p]
    if loop: h=len(p)//2; p=rdp(p[:h+1],0.6)[:-1]+rdp(p[h:],0.6)
    else: p=rdp(p,0.6)
    c=cumlen(p)
    ss=sorted(set(round(sv,1) for dd,sv in (proj(p,c,x,y) for x,y in D) if dd<4))
    if len(ss)<2: continue
    if not loop:  # 道すじの はしは、はしの駅まで
      a,b=ss[0],ss[-1]
    out.append(dict(p=[[round(x,1),round(y,1)] for x,y in p],s=ss,o=1 if loop else 0))
    tot+=len(p)
  l['rt']=out
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'))
print('route points',tot,'lines without route',[l['name'] for l in d['lines'] if not l['rt']])
for l in d['lines']: print(l['id'],len(l['rt']),[len(r['s']) for r in l['rt']],sum(1 for s in d['stations'] for ids,x,y in s['dots'] if l['id'] in ids.split(',')))
