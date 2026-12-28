# 線の見た目を ととのえる（くりかえし実行しても 同じ結果）
#  1) 中目黒：東横線と日比谷線が 同じ位置に かさなるので、日比谷線を 横に ならべて 駅の○へ つなぐ
#  2) 駅でも乗りかえでもない 短い枝（引き込み線など）を けす
#  3) 終点の○より先に はみ出した線が、ほかの線の上に かさなっているとき、○のところで とめる
#  4) 大江戸線の うごく でんしゃ：「6」の字の とおりに、光が丘→都庁前→六本木→両国→新宿西口→都庁前 で おりかえす
# 使い方: python3 tidy.py rosenzu.json
import json,math,sys
from collections import defaultdict
fn=sys.argv[1]; d=json.load(open(fn)); L={l['id']:l for l in d['lines']}
dist=lambda a,b:math.hypot(a[0]-b[0],a[1]-b[1])
def proj(a,b,p):
  vx,vy=b[0]-a[0],b[1]-a[1]; n=vx*vx+vy*vy
  t=0 if n==0 else max(0,min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/n))
  q=(a[0]+t*vx,a[1]+t*vy); return dist(q,p),t,q
def at(p,s):
  for a,b in zip(p,p[1:]):
    n=dist(a,b)
    if s<=n: return (a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n) if n else a
    s-=n
  return p[-1]
def along(p,q):
  best=(1e9,0); s=0
  for a,b in zip(p,p[1:]):
    e,t,_=proj(a,b,q); n=dist(a,b)
    if e<best[0]: best=(e,s+t*n)
    s+=n
  return round(best[1],1)
def reroute(r,new):
  old=[at(r['p'],s) for s in r['s']]; r['p']=new; r['s']=[along(new,q) for q in old]

# 1) 中目黒
ty,h=L['TY'],L['H']
DOT=[7224.1,7804.5]
bend=[[7242.1,7783.1],[7243.7,7781.1]]
ty['paths']=[[q for q in p if q not in bend] for p in ty['paths'] if p!=[[7245.7,7781.1],[7241.0,7787.3]]]
for r in ty['rt']:
  if any(q in bend for q in r['p']): reroute(r,[q for q in r['p'] if q not in bend])
side=[[7252.8,7778.5],[7242.7,7789.0],[7227.2,7804.8],DOT]
shared=[[[7217.2,7811.8],[7229.6,7798.9]],[[7239.7,7788.7],[7229.6,7798.9]]]
if any(p in shared for p in h['paths']):
  h['paths']=[p for p in h['paths'] if p not in shared]
  for p in h['paths']:
    if p[0]==[7239.7,7788.7]: p[:3]=side[::-1]
  for r in h['rt']:
    p=r['p']
    if [7239.7,7788.7] in p:
      i=p.index([7239.7,7788.7]); j=p.index([7252.8,7778.5]); assert i<j
      reroute(r,side[::-1]+p[j+1:])
  h['tags']=[t for t in h['tags'] if t!=[7239.7,7788.7]]
# 路線名のふだが 分かれめを かくさないように
ty['tags']=[[7285.0,7727.7] if t==[7239.7,7788.7] else t for t in ty['tags']]

# 2)3)
own=defaultdict(list)
for s in d['stations']:
  for i,x,y in s['dots']:
    for c in i.split(','): own[c].append((x,y))
KEEP={'OD','TS'} # OD：箱根登山電車の枝は スイッチバック（本物の行きどまり）。TS：押上と曳舟を つなぐ線
ends=[(c['x'],c['y']) for c in d['cont']]
def covered(pl,me):
  n=0
  for l in d['lines']:
    if l['id']==me: continue
    segs=[(a,b) for p in l['paths'] for a,b in zip(p,p[1:]) if min(a[0],b[0])<pl[0][0]+60 and max(a[0],b[0])>pl[0][0]-60 and min(a[1],b[1])<pl[0][1]+60 and max(a[1],b[1])>pl[0][1]-60]
    if not segs: continue
    tot=sum(dist(a,b) for a,b in zip(pl,pl[1:])); k=max(2,int(tot))
    if all(min(proj(a,b,at(pl,tot*i/k))[0] for a,b in segs)<1.2 for i in range(k+1)): return l['id']
  return None
for l in d['lines']:
  i=l['id']
  while True:
    deg=defaultdict(list)
    for k,p in enumerate(l['paths']):
      for a,b in zip(p,p[1:]): deg[tuple(a)].append((tuple(b),k)); deg[tuple(b)].append((tuple(a),k))
    done=True
    for e in [n for n in deg if len(deg[n])==1]:
      if any(dist(e,c)<6 for c in ends): continue
      w=[e]; tot=0
      while tot<30:
        nx=[n for n,_ in deg[w[-1]] if len(w)<2 or n!=w[-2]]
        if len(nx)!=1: break
        tot+=dist(w[-1],nx[0]); w.append(nx[0])
      junction=len(deg[w[-1]])>2
      near=min((dist(e,o) for o in own[i]),default=1e9)
      hit=None
      for j,(a,b) in enumerate(zip(w,w[1:])):
        for o in own[i]:
          q=proj(a,b,o)
          if q[0]<1.5 and hit is None: hit=(j,o)
      cut=None
      if hit and dist(e,hit[1])>2:
        j,o=hit; tail=w[:j+1]+[o]
        c=covered(tail,i)
        if c: cut=(tail,w[j],w[j+1],o,'はみ出し('+L[c]['name']+')')
      elif i not in KEEP and not hit and junction and tot<30 and near>12:
        cut=(w,None,None,None,'枝')
      if not cut: continue
      tail,a,b,o,why=cut
      gone={frozenset((tail[x],tail[x+1])) for x in range(len(tail)-1)}
      if a: gone.add(frozenset((a,b)))
      out=[]
      for p in l['paths']:
        cur=[p[0]]
        for x,y in zip(p,p[1:]):
          if frozenset((tuple(x),tuple(y))) in gone:
            if len(cur)>1: out.append(cur)
            cur=[y]
          else: cur.append(y)
        if len(cur)>1: out.append(cur)
      if o and dist(o,b)>.05: out.append([list(o),list(b)])
      l['paths']=out; print(l['name'],i,why,e); done=False; break
    if done: break
# 4) 大江戸線（新宿西口から 西新宿五丁目へ 都庁前を とおりぬける 電車は ない）
E=L['E']
if len(E['rt'])>1:
  xy=lambda n:next((x,y) for s in d['stations'] if s['name']==n for i,x,y in s['dots'] if 'E' in i.split(','))
  r0=next(r for r in E['rt'] if dist(at(r['p'],r['s'][0]),xy('光が丘'))<5 and dist(at(r['p'],r['s'][-1]),xy('門前仲町'))<9)
  r2=next(r for r in E['rt'] if dist(at(r['p'],r['s'][0]),xy('清澄白河'))<9)
  t=min(r2['s'],key=lambda s:dist(at(r2['p'],s),xy('都庁前'))) # 清澄白河から 都庁前まで
  half=[]; c=0
  for k,q in enumerate(r2['p']):
    if k: c+=dist(r2['p'][k-1],q)
    if c>=t: break
    half.append(q)
  half.append([round(v,1) for v in at(r2['p'],t)])
  link=[[8096.7,7483.2],[8101.2,7472.1],[8103.1,7463.1],[8102.8,7457.1],[8104.9,7450.7],[8129.6,7412.7],[8126.8,7383.9]]
  ln=lambda p:sum(dist(a,b) for a,b in zip(p,p[1:]))
  head=ln(r0['p']+link+half[:1])
  E['rt']=[dict(p=r0['p']+link+half,s=r0['s']+[round(head+s,1) for s in r2['s'] if s<=t],o=0)]
json.dump(d,open(fn,'w'),ensure_ascii=False,separators=(',',':'))
