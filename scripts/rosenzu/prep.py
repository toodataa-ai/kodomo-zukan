import json,math,heapq,collections,re
W,E,S,N=139.55,139.93,35.52,35.83
LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def P(x,y): return (round((x-W)*KX/10,1), round((N-y)*KY/10,1))  # 10m単位
st=json.load(open('st.json'))
rs=json.load(open('rs_bbox.json'))['features']
jrsys=json.load(open('jr_systems.json'))
OTHER={ # (会社, 法令上の線名) -> 表示
 ('東京地下鉄','3号線銀座線'):('G','銀座線','ぎんざせん','#ff9500','東京メトロ'),
 ('東京地下鉄','4号線丸ノ内線'):('M','丸ノ内線','まるのうちせん','#f62e36','東京メトロ'),
 ('東京地下鉄','4号線丸ノ内線分岐線'):('Mb','丸ノ内線（方南町支線）','まるのうちせん（ほうなんちょうしせん）','#f62e36','東京メトロ'),
 ('東京地下鉄','2号線日比谷線'):('H','日比谷線','ひびやせん','#b5b5ac','東京メトロ'),
 ('東京地下鉄','5号線東西線'):('T','東西線','とうざいせん','#009bbf','東京メトロ'),
 ('東京地下鉄','9号線千代田線'):('C','千代田線','ちよだせん','#00bb85','東京メトロ'),
 ('東京地下鉄','8号線有楽町線'):('Y','有楽町線','ゆうらくちょうせん','#c1a470','東京メトロ'),
 ('東京地下鉄','11号線半蔵門線'):('Z','半蔵門線','はんぞうもんせん','#8f76d6','東京メトロ'),
 ('東京地下鉄','7号線南北線'):('N','南北線','なんぼくせん','#00ac9b','東京メトロ'),
 ('東京地下鉄','13号線副都心線'):('F','副都心線','ふくとしんせん','#9c5e31','東京メトロ'),
 ('東京都','1号線浅草線'):('A','浅草線','あさくさせん','#e85298','都営地下鉄'),
 ('東京都','6号線三田線'):('I','三田線','みたせん','#0079c2','都営地下鉄'),
 ('東京都','10号線新宿線'):('S','新宿線','しんじゅくせん','#6cbb5a','都営地下鉄'),
 ('東京都','12号線大江戸線'):('E','大江戸線','おおえどせん','#b6007a','都営地下鉄'),
 ('東京都','荒川線'):('SA','都電荒川線','とでんあらかわせん','#d6337f','都電'),
 ('東京都','日暮里・舎人ライナー'):('NT','日暮里・舎人ライナー','にっぽり・とねりライナー','#e44d93','都営'),
 ('ゆりかもめ','東京臨海新交通臨海線'):('U','ゆりかもめ','ゆりかもめ','#1b5fa8','ゆりかもめ'),
 ('東京臨海高速鉄道','臨海副都心線'):('R','りんかい線','りんかいせん','#00418e','東京臨海高速鉄道'),
 ('東京モノレール','東京モノレール羽田線'):('MO','東京モノレール','とうきょうモノレール','#0d5aa7','東京モノレール'),
 ('京王電鉄','京王線'):('KO','京王線','けいおうせん','#dd0077','京王電鉄'),
 ('京王電鉄','井の頭線'):('IN','井の頭線','いのかしらせん','#1c2c8a','京王電鉄'),
 ('小田急電鉄','小田原線'):('OH','小田急線','おだきゅうせん','#2288cc','小田急電鉄'),
 ('東急電鉄','東横線'):('TY','東横線','とうよこせん','#da0442','東急電鉄'),
 ('東急電鉄','目黒線'):('MG','目黒線','めぐろせん','#009cd2','東急電鉄'),
 ('東急電鉄','田園都市線'):('DT','田園都市線','でんえんとしせん','#20a288','東急電鉄'),
 ('東急電鉄','大井町線'):('OM','大井町線','おおいまちせん','#f18c43','東急電鉄'),
 ('東急電鉄','池上線'):('IK','池上線','いけがみせん','#ee86a7','東急電鉄'),
 ('京浜急行電鉄','本線'):('KK','京急線','けいきゅうせん','#e5171f','京急電鉄'),
 ('京成電鉄','本線'):('KS','京成線','けいせいせん','#005aaa','京成電鉄'),
 ('東武鉄道','伊勢崎線'):('TS','東武スカイツリーライン','とうぶスカイツリーライン','#0f6cc3','東武鉄道'),
 ('東武鉄道','東上本線'):('TJ','東武東上線','とうぶとうじょうせん','#004098','東武鉄道'),
 ('西武鉄道','池袋線'):('SI','西武池袋線','せいぶいけぶくろせん','#f39800','西武鉄道'),
 ('西武鉄道','西武有楽町線'):('SIy','西武有楽町線','せいぶゆうらくちょうせん','#f39800','西武鉄道'),
 ('西武鉄道','新宿線'):('SS','西武新宿線','せいぶしんじゅくせん','#00a0de','西武鉄道'),
 ('首都圏新都市鉄道','常磐新線'):('TX','つくばエクスプレス','つくばエクスプレス','#2e3192','首都圏新都市鉄道'),
 ('京成電鉄','押上線'):('KSo','京成押上線','けいせいおしあげせん','#005aaa','京成電鉄'),
 ('京成電鉄','金町線'):('KSk','京成金町線','けいせいかなまちせん','#005aaa','京成電鉄'),
 ('京成電鉄','成田空港線'):('HS','北総線','ほくそうせん','#1c4ea2','北総鉄道'),
 ('北総鉄道','北総線'):('HS','北総線','ほくそうせん','#1c4ea2','北総鉄道'),
 ('京浜急行電鉄','空港線'):('KKa','京急空港線','けいきゅうくうこうせん','#e5171f','京急電鉄'),
 ('埼玉高速鉄道','埼玉高速鉄道線'):('SR','埼玉高速鉄道線','さいたまこうそくてつどうせん','#e60073','埼玉高速鉄道'),
 ('東急電鉄','世田谷線'):('SG','世田谷線','せたがやせん','#fcc70d','東急電鉄'),
 ('東急電鉄','東急多摩川線'):('TM','東急多摩川線','とうきゅうたまがわせん','#ae0378','東急電鉄'),
 ('東武鉄道','亀戸線'):('TSk','東武亀戸線','とうぶかめいどせん','#0f6cc3','東武鉄道'),
 ('東武鉄道','大師線'):('TSd','東武大師線','とうぶだいしせん','#0f6cc3','東武鉄道'),
 ('西武鉄道','豊島線'):('SIt','西武豊島線','せいぶとしません','#f39800','西武鉄道'),
}
# 23区の中（と、23区の駅から 1.5km 以内：橋や海の上も含む）だけ 線を引く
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
_kc={}
def keep(c):
  k=(round(c[0],5),round(c[1],5))
  if k not in _kc:
    _kc[k]=inside(*c) or any(math.hypot((c[0]-r['x'])*KX,(c[1]-r['y'])*KY)<1500 for r in st)
  return _kc[k]
lines=[]  # {id,name,kana,color,op,paths:[[[x,y]...]]}
byid={}
for f in rs:
  p=f['properties']; k=(p['N02_004'],p['N02_003'])
  if k in OTHER:
    i,nm,kn,col,op=OTHER[k]
    if i not in byid: byid[i]=dict(id=i,name=nm,kana=kn,color=col,op=op,paths=[]); lines.append(byid[i])
    run=[]
    for c in f['geometry']['coordinates']:
      if keep(c): run.append(P(*c))
      else:
        if len(run)>1: byid[i]['paths'].append(run)
        run=[]
    if len(run)>1: byid[i]['paths'].append(run)
# JR：線路のグラフ
ALLOW={'JY':['山手線','東海道線','東北線'],'JK':['東海道線','東北線'],'JC':['中央線','東北線'],'JB':['中央線','総武線'],'JO':['総武線','東海道線'],'JA':['山手線','赤羽線','東北線'],'JS':['山手線','東海道線','東北線','赤羽線'],'JE':['京葉線'],'JJ':['常磐線','東北線'],'JL':['常磐線'],'JT':['東海道線','東北線'],'JU':['東北線']}
key=lambda c:(round(c[0],5),round(c[1],5))
def build(allow):
 G=collections.defaultdict(list)
 for f in rs:
  p=f['properties']
  if p['N02_004']=='東日本旅客鉄道' and p['N02_003'] in allow:
    cs=f['geometry']['coordinates']
    for a,b in zip(cs,cs[1:]):
      d=math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY); G[key(a)].append((key(b),d)); G[key(b)].append((key(a),d))
 ends=[key(f['geometry']['coordinates'][i]) for f in rs if f['properties']['N02_004']=='東日本旅客鉄道' and f['properties']['N02_003'] in allow for i in (0,-1)]
 for i,a in enumerate(ends):
  for b in ends[i+1:]:
    d=math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY)
    if 0<d<80: G[a].append((b,d)); G[b].append((a,d))
 return G
def near(G,x,y): return min(G,key=lambda n:(n[0]-x)**2*KX*KX+(n[1]-y)**2*KY*KY)
def despike(pts):
  out=[]
  for p in pts:
    if len(out)>=2 and out[-2]==p: out.pop(); continue
    if out and out[-1]==p: continue
    out.append(p)
  return out
def _ang(a,b,c):
  v1=(b[0]-a[0],b[1]-a[1]);v2=(c[0]-b[0],c[1]-b[1]);L1=math.hypot(*v1);L2=math.hypot(*v2)
  if L1*L2==0: return 180
  return math.degrees(math.acos(max(-1,min(1,(v1[0]*v2[0]+v1[1]*v2[1])/L1/L2))))
def smooth(pts):
  # 線路データのつなぎ目にできる「折り返し」や「角」を なくす
  pts=[p for i,p in enumerate(pts) if i==0 or p!=pts[i-1]]
  ch=True
  while ch:
    ch=False
    for i in range(1,len(pts)-1):
      if _ang(pts[i-1],pts[i],pts[i+1])>100: del pts[i]; ch=True; break
  for _ in range(3):
    out=[pts[0]]
    for i in range(1,len(pts)-1):
      a,b,c=pts[i-1],pts[i],pts[i+1]
      if _ang(a,b,c)>35:
        out.append((b[0]*0.75+a[0]*0.25,b[1]*0.75+a[1]*0.25)); out.append((b[0]*0.75+c[0]*0.25,b[1]*0.75+c[1]*0.25))
      else: out.append(b)
    out.append(pts[-1]); pts=out
  return pts
def path(G,a,b):
  dist={a:0};prev={};h=[(0,a)]
  while h:
    d,u=heapq.heappop(h)
    if u==b: break
    if d>dist[u]: continue
    for v,w in G[u]:
      if d+w<dist.get(v,1e18): dist[v]=d+w; prev[v]=u; heapq.heappush(h,(d+w,v))
  if b not in dist: raise Exception('no path')
  out=[b]
  while out[-1]!=a: out.append(prev[out[-1]])
  return out[::-1]
PREF={'JE':'京葉線','JO':'総武線'}
OFF={'JY':0,'JK':4.5,'JT':-4.5,'JU':-4.5,'JC':-9,'JO':-9,'JA':4.5,'JS':9,'JB':-4.5,'JJ':-9,'JL':0,'JE':0}
def offset(pts,d):
  if not d: return pts
  out=[]
  for i,p in enumerate(pts):
    a=pts[max(i-1,0)]; b=pts[min(i+1,len(pts)-1)]
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy) or 1
    out.append((round(p[0]-dy/L*d,1),round(p[1]+dx/L*d,1)))
  return out
jrst=collections.defaultdict(list)
for r in st:
  if r['op']=='東日本旅客鉄道': jrst[r['name']].append(r)
def jrpos(n,sid):
  rr=jrst[n]; pr=[r for r in rr if r['line']==PREF.get(sid)]
  r=(pr or rr)[0]; return r['x'],r['y']
for s in jrsys:
  seq=[n.rstrip('*') for n in s['st'] if n.rstrip('*') in jrst]
  stops=[n for n in s['st'] if not n.endswith('*') and n in jrst]
  if s.get('loop'): seq=seq+[seq[0]]
  pts=[]; G=build(ALLOW[s['id']])
  for a,b in zip(seq,seq[1:]):
    pa=near(G,*jrpos(a,s['id'])); pb=near(G,*jrpos(b,s['id']))
    try: seg=path(G,pa,pb)
    except Exception: print('NO PATH',s['id'],a,b); seg=[jrpos(a,s['id']),jrpos(b,s['id'])]
    pts+= [P(*c) for c in seg]
  pts=despike(pts)
  pts=smooth(pts)
  pts=offset(pts,OFF.get(s['id'],0))
  lines.append(dict(id=s['id'],name=s['name'],kana=s['kana'],color=s['color'],op='JR東日本',paths=[pts],jr=True,stops=stops))
# 駅の○は、その路線の線の上に置く（線にいちばん近い点）
LBY={}
for l in lines: LBY.setdefault(l['id'],[]).extend(l['paths'])
def snap(c,x,y):
  best=None
  for p in LBY.get(c,[]):
    for a,b in zip(p,p[1:]):
      dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy
      t=0 if L==0 else max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L))
      q=(a[0]+t*dx,a[1]+t*dy); d=(q[0]-x)**2+(q[1]-y)**2
      if best is None or d<best[0]: best=(d,q)
  return (round(best[1][0],1),round(best[1][1],1)) if best else (x,y)
# 駅：同じ名前で近いものをまとめる
groups=[]
for r in st:
  code=None
  if r['op']=='東日本旅客鉄道':
    code=[s['id'] for s in jrsys if r['name'] in s['st']]
  else:
    k=(r['op'],r['line']); code=[OTHER[k][0]] if k in OTHER else []
  if not code: continue
  x,y=P(r['x'],r['y'])
  ds=[]
  for c in code:
    if r['op']=='東日本旅客鉄道': bx,by=P(*jrpos(r['name'],c))
    else: bx,by=x,y
    ds.append((c,)+snap(c,bx,by))
  for g in groups:
    if g['name']==r['name'] and math.hypot(g['x']-x,g['y']-y)<60:  # 600m以内
      g['lines']|=set(code); g['pts'].append((x,y)); g['wd']|=set(r['wd']); g['arts']|=set(r['arts']); g['dd']+=ds; break
  else: groups.append(dict(name=r['name'],x=x,y=y,lines=set(code),pts=[(x,y)],wd=set(r['wd']),arts=set(r['arts']),dd=ds))
for g in groups:
  g['x']=round(sum(p[0] for p in g['pts'])/len(g['pts']),1); g['y']=round(sum(p[1] for p in g['pts'])/len(g['pts']),1)
  g['lines']=sorted(g['lines']); g['wd']=sorted(g['wd']); g['arts']=sorted(g['arts']); del g['pts']
  # 同じ路線の○は1つ、ほかの○と ほぼ重なる○は まとめる
  dots=[]
  for c,x,y in g['dd']:
    if any(d[0]==c for d in dots): continue
    dots.append([c,x,y])
  m2=[]
  for d in dots:
    for e in m2:
      if math.hypot(e[1]-d[1],e[2]-d[2])<3.5: e[0]+=','+d[0]; break
    else: m2.append(d)
  g['dots']=m2; del g['dd']
  g['x']=round(sum(d[1] for d in m2)/len(m2),1); g['y']=round(sum(d[2] for d in m2)/len(m2),1)
json.dump(dict(lines=lines,stations=groups,size=P(E,S)),open('map.json','w'),ensure_ascii=False)
print(len(lines),'lines',len(groups),'stations', P(E,S))
