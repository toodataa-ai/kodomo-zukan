# 線の見た目を ととのえる（くりかえし実行しても 同じ結果）
#  1) 中目黒：東横線と日比谷線が 同じ位置に かさなるので、日比谷線を 横に ならべて 駅の○へ つなぐ
#  2) 駅でも乗りかえでもない 短い枝（引き込み線など）を けす
#  3) 終点の○より先に はみ出した線が、ほかの線の上に かさなっているとき、○のところで とめる
#  4) 大江戸線の うごく でんしゃ：「6」の字の とおりに、光が丘→都庁前→六本木→両国→新宿西口→都庁前 で おりかえす
#  5) 枝分かれ・スイッチバックのある路線の うごく でんしゃ：本当に 走る 駅の順に
#  6) JRの線を 横に ずらしたときに できた 小さな折れ（とげ）を けす。田端の近くの 湘南新宿ラインは なめらかに まげる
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
# 5) 駅の順を きめて、線の上の いちばん短い道で つなぐ（毎回 作りなおす）。座標は 駅ではないが 止まって向きを変える 信号場
import heapq
def rdp(p,eps):
  if len(p)<3: return p
  a,b=p[0],p[-1]
  m,k=max((proj(a,b,q)[0],k) for k,q in enumerate(p[1:-1],1))
  return rdp(p[:k+1],eps)[:-1]+rdp(p[k:],eps) if m>eps else [a,b]
def route(i,names,loop=0):
  pos={s['name']:(x,y) for s in d['stations'] for c,x,y in s['dots'] if i in c.split(',')}
  way=[pos[n] if isinstance(n,str) else n for n in names]
  G=defaultdict(dict); segs=[(tuple(a),tuple(b)) for p in L[i]['paths'] for a,b in zip(p,p[1:]) if a!=b]
  on=defaultdict(list); W=[]
  for w in way:
    e,k=min((proj(a,b,w)[0],k) for k,(a,b) in enumerate(segs))
    assert e<4,(i,w,e)
    q=proj(*segs[k],w)[2]; q=(round(q[0],1),round(q[1],1)); on[k].append(q); W.append(q)
  for k,(a,b) in enumerate(segs):
    c=[a]+sorted(set(on[k])-{a,b},key=lambda q:dist(a,q))+[b]
    for u,v in zip(c,c[1:]): G[u][v]=G[v][u]=dist(u,v)
  # はしが ほんの少し はなれている ところを つなぐ
  for e in [n for n in G if len(G[n])==1]:
    for m in list(G):
      if m!=e and dist(e,m)<1.5: G[e][m]=G[m][e]=dist(e,m)
  P=[list(W[0])]; S=[0]; c=0
  for A,B in zip(W,W[1:]):
    D={A:0}; pre={}; h=[(0,A)]
    while h:
      w,u=heapq.heappop(h)
      if u==B: break
      if w>D[u]: continue
      for v,x in G[u].items():
        if w+x<D.get(v,1e18): D[v]=w+x; pre[v]=u; heapq.heappush(h,(w+x,v))
    q=[B]
    while q[-1]!=A: q.append(pre[q[-1]])
    q=rdp([list(z) for z in q[::-1]],0.6)
    c+=sum(dist(u,v) for u,v in zip(q,q[1:])); P+=q[1:]; S.append(round(c,1))
  return dict(p=P,s=S[:-1] if loop else S,o=loop)
CB='千葉みなと 市役所前 千葉 '
L['CM']['rt']=[route('CM',(CB+'栄町 葭川公園 県庁前').split()),route('CM',(CB+'千葉公園 作草部 天台 穴川 スポーツセンター 動物公園 みつわ台 都賀 桜木 小倉台 千城台北 千城台').split())]
# ユーカリが丘線は 公園から先の輪を 左回りだけ（向きは site.mjs の ONEWAY）
L['YK']['rt']=[route('YK','ユーカリが丘 地区センター 公園 女子大 中学校 井野 公園 地区センター ユーカリが丘'.split(),1)]
L['OHe']['rt']=[route('OHe','相模大野 東林間 中央林間 南林間 鶴間 大和 桜ヶ丘 高座渋谷 長後 湘南台 六会日大前 善行 藤沢本町 藤沢 本鵠沼 鵠沼海岸 片瀬江ノ島'.split())]
L['SI']['rt']=[route('SI','池袋 椎名町 東長崎 江古田 桜台 練馬 中村橋 富士見台 練馬高野台 石神井公園 大泉学園 保谷 ひばりヶ丘 東久留米 清瀬 秋津 所沢 西所沢 小手指 狭山ヶ丘 武蔵藤沢 稲荷山公園 入間市 仏子 元加治 飯能 東飯能 高麗 武蔵横手 東吾野 吾野'.split())]
L['TD']['rt']=[route('TD','大宮 北大宮 大宮公園 大和田 七里 岩槻 東岩槻 豊春 八木崎 春日部 藤の牛島 南桜井 川間 七光台 清水公園 愛宕 野田市 梅郷 運河 江戸川台 初石 流山おおたかの森 豊四季 柏 新柏 増尾 逆井 高柳 六実 新鎌ヶ谷 鎌ケ谷 馬込沢 塚田 新船橋 船橋'.split())]
L['OD']['rt']=[route('OD','小田原 箱根板橋 風祭 入生田 箱根湯本 塔ノ沢'.split()+[(1701.7,12358.1),'大平台',(1591.1,12328.4)]+'宮ノ下 小涌谷 彫刻の森 強羅'.split())]
# 6) [路線, はじめの点, おわりの点, あいだに 入れなおす点]（はじめと おわりは のこす）
def curve(a,c,b,n=8): return [[round((1-t)**2*a[k]+2*t*(1-t)*c[k]+t*t*b[k],1) for k in(0,1)] for t in [j/n for j in range(n+1)]]
FIX=[
 ['JS',[7687.2,6702.9],[7654.2,6777.6],curve([7714.3,6718.8],[7733.3,6730.0],[7714.4,6741.4])], # 田端
 ['JS',[7501.7,8105.4],[7494.3,8120.2],[[7503.0,8109.5],[7499.4,8114.6]]], # 大崎
 ['JS',[6549.1,4951.9],[6572.8,4977.1],[]],['JK',[6552.7,4949.2],[6576.4,4974.4],[]], # 大宮
 ['JS',[6537.1,9755.0],[6510.3,9788.6],[[6525.2,9773.5],[6518.5,9778.4]]],['JO',[6515.0,9783.5],[6537.1,9755.0],[[6522.8,9779.6]]], # 横浜
 ['JK',[7584.5,7966.2],[7585.2,7990.8],[[7586.0,7969.3]]], # 品川
 ['JO',[5691.9,11043.9],[5695.2,11019.8],[[5694.7,11025.3]]], # 大船
 ['JA',[7340.9,6847.4],[7347.4,6838.7],[[7345.4,6841.7]]], # 池袋
 ['JC',[4635.4,7218.2],[4615.5,7218.4],[[4629.5,7220.8]]], # 立川
]
# 日暮里：山手線の○が 京成線の○と 1つに なっていて、山手線が 京成線のほうへ ふくらんでいた。鶯谷と同じく 京浜東北線と ならべて 同じ○に
FIX+=[
 ['JK',[7838.4,6843.6],[7881.4,6888.1],[[7844.5,6850.5],[7857.5,6863.6],[7874.4,6881.0]]],
 ['JY',[7842.4,6841.5],[7903.0,6908.2],[[7848.5,6848.5],[7858.9,6862.3],[7875.7,6879.7],[7882.7,6886.8]]],
 ['JJ',[7892.0,6910.1],[7861.5,6874.0],[[7880.5,6896.0],[7871.2,6884.1]]],
]
FIX+=[
 ['JY',[7764.3,7538.6],[7763.8,7597.4],[[7762.5,7549.0],[7762.4,7558.9],[7762.9,7575.0]]],['JK',[7759.6,7548.4],[7759.3,7599.2],[[7760.5,7558.9],[7760.4,7580.0]]], # 新橋
 ['JK',[7591.1,7929.5],[7585.2,7990.8],[[7585.6,7956.0],[7585.8,7975.0]]], # 品川
 ['JS',[5932.8,10142.6],[5927.3,10160.7],[[5929.2,10152.5]]], # 東戸塚
 ['JO',[7822.4,7376.5],[7837.0,7357.3],[]], # 大手町
 ['JK',[7906.5,6914.8],[7946.0,6964.9],[[7939.2,6952.5],[7943.0,6959.6]]], # 鶯谷
]
FIX=[f for f in FIX if f[:2]!=['JK',[7584.5,7966.2]]] # 品川は 上の新しい直しに まとめた
# 1ほどの 小さな段差（地下鉄・東武）：段の点を ぬく
STEP={'Y':[[8012.3,7596.4]],'TS':[[8287.4,6996.5]],'S':[[7705.8,7234.3],[7686.3,7238.3]],'Z':[[7706.1,7235.9],[7686.7,7239.7]]} # 月島・曳舟・九段下
for i,ps in STEP.items(): L[i]['paths']=[[q for q in p if q not in ps] for p in L[i]['paths']]
for t in d['stations']:
  if t['name']=='新橋': t['dots']=[['JY,JK',7761.4,7558.9] if q[0]=='JY,JK' else q for q in t['dots']]
for t in d['stations']:
  if t['name']=='日暮里':
    t['dots']=[['KS']+q[1:] if q[0]=='KS,JY' else ['JY,JK',7875.0,6880.4] if q[0]=='JK' else q for q in t['dots']]
L['NT']['paths']=[[[7877.4,6868.9],p[1]] if p==[[7874.6,6871.7],[7880.1,6866.1]] else p for p in L['NT']['paths']] # 京成線に くっつく はみ出し
def idx(p,q): return min((k for k in range(len(p)) if dist(p[k],q)<.12),default=None)
# 京急線：品川の北の 小さなずれ
kk=lambda p:[[7578.6,7966.0] if q==[7579.9,7978.9] else q for q in p if q!=[7579.2,7983.2]]
L['KK']['paths']=[kk(p) for p in L['KK']['paths']]
for r in L['KK']['rt']:
  if kk(r['p'])!=r['p']: reroute(r,kk(r['p']))
for i,A,B,mid in FIX:
  p=L[i]['paths'][0]; u,v=idx(p,A),idx(p,B); assert u<v,(i,A)
  if p[u+1:v]==mid: continue
  assert v-u<12,(i,A,v-u)
  p[u+1:v]=mid
  r=L[i]['rt'][0]; assert len(L[i]['rt'])==1
  reroute(r,rdp([list(q) for q in p],0.6)); assert r['s']==sorted(set(r['s'])),i
json.dump(d,open(fn,'w'),ensure_ascii=False,separators=(',',':'))
