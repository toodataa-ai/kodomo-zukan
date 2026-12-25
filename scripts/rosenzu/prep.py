import json,math,heapq,collections,re
W,E,S,N=138.9,140.95,34.85,36.35
LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def P(x,y): return (round((x-W)*KX/10,1), round((N-y)*KY/10,1))  # 10m単位
st=json.load(open('st.json'))
rs=[f for f in json.load(open('raw/x/UTF-8/N02-24_RailroadSection.geojson'))['features'] if any(W<=c[0]<=E and S<=c[1]<=N for c in f['geometry']['coordinates'])]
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
 ('京成電鉄','成田空港線'):('KSa','成田スカイアクセス線','なりたスカイアクセスせん','#f06a00','京成電鉄'),
 ('北総鉄道','北総線'):('HS','北総線','ほくそうせん','#1c4ea2','北総鉄道'),
 ('京浜急行電鉄','空港線'):('KKa','京急空港線','けいきゅうくうこうせん','#e5171f','京急電鉄'),
 ('埼玉高速鉄道','埼玉高速鉄道線'):('SR','埼玉高速鉄道線','さいたまこうそくてつどうせん','#e60073','埼玉高速鉄道'),
 ('東急電鉄','世田谷線'):('SG','世田谷線','せたがやせん','#fcc70d','東急電鉄'),
 ('東急電鉄','東急多摩川線'):('TM','東急多摩川線','とうきゅうたまがわせん','#ae0378','東急電鉄'),
 ('東武鉄道','亀戸線'):('TSk','東武亀戸線','とうぶかめいどせん','#0f6cc3','東武鉄道'),
 ('東武鉄道','大師線'):('TSd','東武大師線','とうぶだいしせん','#0f6cc3','東武鉄道'),
 ('西武鉄道','豊島線'):('SIt','西武豊島線','せいぶとしません','#f39800','西武鉄道'),
 ('京成電鉄','千葉線'):('KSc','京成千葉線','けいせいちばせん','#005aaa','京成電鉄'),
 ('京成電鉄','千原線'):('KSh','京成千原線','けいせいちはらせん','#005aaa','京成電鉄'),
 ('京成電鉄','東成田線'):('KSn','京成東成田線','けいせいひがしなりたせん','#005aaa','京成電鉄'),
 ('芝山鉄道','芝山鉄道線'):('SY','芝山鉄道線','しばやまてつどうせん','#2fa84f','芝山鉄道'),
 ('京浜急行電鉄','久里浜線'):('KKk','京急久里浜線','けいきゅうくりはません','#e5171f','京急電鉄'),
 ('京浜急行電鉄','逗子線'):('KKz','京急逗子線','けいきゅうずしせん','#e5171f','京急電鉄'),
 ('京浜急行電鉄','大師線'):('KKd','京急大師線','けいきゅうだいしせん','#e5171f','京急電鉄'),
 ('京王電鉄','相模原線'):('KOs','京王相模原線','けいおうさがみはらせん','#dd0077','京王電鉄'),
 ('京王電鉄','高尾線'):('KOt','京王高尾線','けいおうたかおせん','#dd0077','京王電鉄'),
 ('京王電鉄','動物園線'):('KOd','京王動物園線','けいおうどうぶつえんせん','#dd0077','京王電鉄'),
 ('京王電鉄','競馬場線'):('KOk','京王競馬場線','けいおうけいばじょうせん','#dd0077','京王電鉄'),
 ('小田急電鉄','多摩線'):('OHt','小田急多摩線','おだきゅうたません','#2288cc','小田急電鉄'),
 ('小田急電鉄','江ノ島線'):('OHe','小田急江ノ島線','おだきゅうえのしません','#2288cc','小田急電鉄'),
 ('小田急箱根','鉄道線'):('OD','箱根登山電車','はこねとざんでんしゃ','#e4007f','小田急箱根'),
 ('小田急箱根','鋼索線'):('ODc','箱根登山ケーブルカー','はこねとざんケーブルカー','#e4007f','小田急箱根'),
 ('東急電鉄','こどもの国線'):('KD','こどもの国線','こどものくにせん','#06a0dc','東急電鉄'),
 ('東急電鉄','東急新横浜線'):('SH','東急新横浜線','とうきゅうしんよこはません','#0b76c0','東急電鉄'),
 ('相模鉄道','相鉄本線'):('SO','相鉄本線','そうてつほんせん','#1b3a8a','相模鉄道'),
 ('相模鉄道','相鉄いずみ野線'):('SOi','相鉄いずみ野線','そうてついずみのせん','#1b3a8a','相模鉄道'),
 ('相模鉄道','相鉄新横浜線'):('SOs','相鉄新横浜線','そうてつしんよこはません','#1b3a8a','相模鉄道'),
 ('横浜市','1号線'):('B','ブルーライン','ブルーライン','#0070c0','横浜市営地下鉄'),
 ('横浜市','3号線'):('B','ブルーライン','ブルーライン','#0070c0','横浜市営地下鉄'),
 ('横浜市','4号線'):('GL','グリーンライン','グリーンライン','#00a960','横浜市営地下鉄'),
 ('横浜高速鉄道','みなとみらい21線'):('MM','みなとみらい線','みなとみらいせん','#09357f','横浜高速鉄道'),
 ('横浜シーサイドライン','金沢シーサイドライン'):('LS','シーサイドライン','シーサイドライン','#00a6e4','横浜シーサイドライン'),
 ('江ノ島電鉄','江ノ島電鉄線'):('EN','江ノ電','えのでん','#00a040','江ノ島電鉄'),
 ('湘南モノレール','江の島線'):('SMo','湘南モノレール','しょうなんモノレール','#c8161d','湘南モノレール'),
 ('伊豆箱根鉄道','大雄山線'):('ID','大雄山線','だいゆうざんせん','#f08300','伊豆箱根鉄道'),
 ('大山観光電鉄','大山鋼索線'):('OYc','大山ケーブルカー','おおやまケーブルカー','#7d7d7d','大山観光電鉄'),
 ('御岳登山鉄道','ケーブルカー'):('MTc','御岳登山ケーブル','みたけとざんケーブル','#7d7d7d','御岳登山鉄道'),
 ('高尾登山電鉄','高尾鋼索線'):('TKc','高尾山ケーブルカー','たかおさんケーブルカー','#7d7d7d','高尾登山電鉄'),
 ('多摩都市モノレール','多摩都市モノレール線'):('TT','多摩モノレール','たまモノレール','#f39700','多摩都市モノレール'),
 ('西武鉄道','国分寺線'):('SSk','西武国分寺線','せいぶこくぶんじせん','#00a0de','西武鉄道'),
 ('西武鉄道','多摩川線'):('SSt','西武多摩川線','せいぶたまがわせん','#00a0de','西武鉄道'),
 ('西武鉄道','多摩湖線'):('SSm','西武多摩湖線','せいぶたまこせん','#00a0de','西武鉄道'),
 ('西武鉄道','拝島線'):('SSh','西武拝島線','せいぶはいじません','#00a0de','西武鉄道'),
 ('西武鉄道','西武園線'):('SSe','西武園線','せいぶえんせん','#00a0de','西武鉄道'),
 ('西武鉄道','山口線'):('SIg','西武山口線','せいぶやまぐちせん','#f39800','西武鉄道'),
 ('西武鉄道','狭山線'):('SIs','西武狭山線','せいぶさやません','#f39800','西武鉄道'),
 ('西武鉄道','西武秩父線'):('SIc','西武秩父線','せいぶちちぶせん','#f39800','西武鉄道'),
 ('東武鉄道','野田線'):('TD','東武アーバンパークライン','とうぶアーバンパークライン','#00a0e9','東武鉄道'),
 ('東武鉄道','越生線'):('TJo','東武越生線','とうぶおごせせん','#004098','東武鉄道'),
 ('東武鉄道','日光線'):('TN','東武日光線','とうぶにっこうせん','#0f6cc3','東武鉄道'),
 ('埼玉新都市交通','伊奈線'):('NS','ニューシャトル','ニューシャトル','#00a85a','埼玉新都市交通'),
 ('千葉都市モノレール','1号線'):('CM','千葉都市モノレール','ちばとしモノレール','#1d6fb8','千葉都市モノレール'),
 ('千葉都市モノレール','2号線'):('CM','千葉都市モノレール','ちばとしモノレール','#1d6fb8','千葉都市モノレール'),
 ('新京成電鉄','新京成線'):('KSm','京成松戸線','けいせいまつどせん','#e4458d','京成電鉄'),
 ('東葉高速鉄道','東葉高速線'):('TR','東葉高速線','とうようこうそくせん','#00a99d','東葉高速鉄道'),
 ('流鉄','流山線'):('RT','流鉄流山線','りゅうてつながれやません','#f5a200','流鉄'),
 ('山万','ユーカリが丘線'):('YK','ユーカリが丘線','ユーカリがおかせん','#7a8a3a','山万'),
 ('舞浜リゾートライン','ディズニーリゾートライン'):('DR','ディズニーリゾートライン','ディズニーリゾートライン','#00a0e9','舞浜リゾートライン'),
 ('銚子電気鉄道','銚子電気鉄道線'):('CD','銚子電鉄','ちょうしでんてつ','#a6192e','銚子電気鉄道'),
 ('小湊鐵道','小湊鐵道線'):('KM','小湊鐵道','こみなとてつどう','#c58a2a','小湊鐵道'),
 ('いすみ鉄道','いすみ線'):('IS','いすみ鉄道','いすみてつどう','#f2c200','いすみ鉄道'),
 ('秩父鉄道','秩父本線'):('CB','秩父鉄道','ちちぶてつどう','#127a3c','秩父鉄道'),
 ('東海旅客鉄道','御殿場線'):('CG','御殿場線','ごてんばせん','#2bbbe8','JR東海'),
}
# 1都3県の中（と、駅から 1.5km 以内：橋や海の上も含む）だけ 線を引く
import region
keep_=region.buffer_mask([(r['x'],r['y']) for r in st],1500)
def keep(c): return keep_(c[0],c[1])
CUTS=[]
lines=[]  # {id,name,kana,color,op,paths:[[[x,y]...]]}
byid={}
for f in rs:
  p=f['properties']; k=(p['N02_004'],p['N02_003'])
  if k in OTHER:
    i,nm,kn,col,op=OTHER[k]
    if i not in byid: byid[i]=dict(id=i,name=nm,kana=kn,color=col,op=op,paths=[]); lines.append(byid[i])
    run=[]; cs=f['geometry']['coordinates']; prevk=None
    for ci,c in enumerate(cs):
      kc=keep(c)
      if kc:
        if prevk is False: CUTS.append((i,k,P(*c),cs[ci-1],c))  # 外から 入ってくる
        run.append(P(*c))
      else:
        if prevk: CUTS.append((i,k,P(*cs[ci-1]),c,cs[ci-1]))  # 外へ 出ていく
        if len(run)>1: byid[i]['paths'].append(run)
        run=[]
      prevk=kc
    if len(run)>1: byid[i]['paths'].append(run)
# 東急新横浜線は 大倉山〜日吉のあたりで 東横線の 真下を トンネルで走る（国土数値情報・OpenStreetMap とも）。
# 東横線が かくれないように 少し横に ずらして かく（向きは 東横線から はなれるほう）
def _side_off(gid,hid,d):
  hp=[q for pp in byid[hid]['paths'] for q in pp]
  def score(sg):
    tot=0
    for pp in byid[gid]['paths']:
      for q in _offp(pp,sg*d): tot+=min(4,min(math.hypot(q[0]-h[0],q[1]-h[1]) for h in hp))
    return tot
  sg=1 if score(1)>=score(-1) else -1
  # 東横線と 重なるところ（120m以内）だけ ずらす。はなれたところ（新横浜で相鉄線と つながる所など）は もとの位置
  def wts(pp):
    w=[max(0,min(1,(12-min(math.hypot(q[0]-h[0],q[1]-h[1]) for h in hp))/6)) for q in pp]
    for _ in range(4): w=[(w[max(i-1,0)]+w[i]+w[min(i+1,len(w)-1)])/3 for i in range(len(w))]
    return w
  # 切れはしを 1本に つなぐ（はしどうしが 400m以内なら つなぐ）
  segs=[list(pp) for pp in byid[gid]['paths']]
  ch=segs.pop(0)
  while segs:
    best=None
    for i,sg2 in enumerate(segs):
      for rev in (False,True):
        q=sg2[::-1] if rev else sg2
        for atend in (True,False):
          e=ch[-1] if atend else ch[0]; f=q[0] if atend else q[-1]
          dd=math.hypot(e[0]-f[0],e[1]-f[1])
          if best is None or dd<best[0]: best=(dd,i,q,atend)
    dd,i,q,atend=best
    if dd>40: break
    segs.pop(i)
    if atend: ch=ch+(q[1:] if dd<0.5 else q)
    else: ch=(q[:-1] if dd<0.5 else q)+ch
  byid[gid]['paths']=[ch]+segs
  out=[]
  for pp in byid[gid]['paths']:
    op=_offp(pp,sg*d); w=wts(pp)
    out.append([(round(q[0]+(o[0]-q[0])*k,1),round(q[1]+(o[1]-q[1])*k,1)) for q,o,k in zip(pp,op,w)])
  byid[gid]['paths']=out
def _offp(pts,d):
  out=[]
  for i,p in enumerate(pts):
    a=pts[max(i-1,0)]; b=pts[min(i+1,len(pts)-1)]
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy) or 1
    out.append((round(p[0]-dy/L*d,1),round(p[1]+dx/L*d,1)))
  return out
_side_off('SH','TY',5)
# 同じ線路を 2つの線が走る区間（法令上は 片方の線だけのところ）：
# 走る線（guest）にも、その区間の線と駅を足す（各社の公式の駅一覧で確認、2026-12-24）
SHARE=[('F','Y',['和光市','地下鉄成増','地下鉄赤塚','平和台','氷川台','小竹向原'],4.5),
       ('MG','TY',['田園調布','多摩川','新丸子','武蔵小杉','元住吉','日吉'],4.5),
       ('OM','DT',['二子玉川','二子新地','高津','溝の口'],4.5)]
def _subpath(host,a,b):
  G=collections.defaultdict(list); nodes=[]
  for pp in host['paths']:
    for u,v in zip(pp,pp[1:]):
      u=tuple(u);v=tuple(v);d=math.hypot(u[0]-v[0],u[1]-v[1]);G[u].append((v,d));G[v].append((u,d))
  ns=list(G)
  for i,u in enumerate(ns):
    for v in ns[i+1:]:
      d=math.hypot(u[0]-v[0],u[1]-v[1])
      if 0<d<3: G[u].append((v,d));G[v].append((u,d))
  na=min(ns,key=lambda n:(n[0]-a[0])**2+(n[1]-a[1])**2); nb=min(ns,key=lambda n:(n[0]-b[0])**2+(n[1]-b[1])**2)
  dist={na:0};prev={};h=[(0,na)]
  while h:
    d,u=heapq.heappop(h)
    if u==nb: break
    if d>dist[u]: continue
    for v,w in G[u]:
      if d+w<dist.get(v,1e18): dist[v]=d+w;prev[v]=u;heapq.heappush(h,(d+w,v))
  out=[nb]
  while out[-1]!=na: out.append(prev[out[-1]])
  return out[::-1]
def _off(pts,d):
  out=[]
  for i,p in enumerate(pts):
    a=pts[max(i-1,0)]; b=pts[min(i+1,len(pts)-1)]
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy) or 1
    out.append((round(p[0]-dy/L*d,1),round(p[1]+dx/L*d,1)))
  return out
SHARED={}
for g,hcode,names,od in SHARE:
  hk=[k for k,v in OTHER.items() if v[0]==hcode]
  pos={r['name']:P(r['x'],r['y']) for r in st if (r['op'],r['line']) in hk and r['name'] in names}
  sp=_subpath(byid[hcode],pos[names[0]],pos[names[-1]])
  # 自分の線と つながる はしでは ずらしを 0 から だんだん大きく（線が とぎれないように）
  own=[q for pp in byid[g]['paths'] for q in pp]
  dn=lambda q:min(math.hypot(q[0]-o[0],q[1]-o[1]) for o in own)
  if dn(sp[-1])<dn(sp[0]): sp=sp[::-1]
  acc=[0]
  for a,b in zip(sp,sp[1:]): acc.append(acc[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
  op=_off(sp,od)
  tp=[(round(q[0]+(o[0]-q[0])*min(1,acc[i]/60),1),round(q[1]+(o[1]-q[1])*min(1,acc[i]/60),1)) for i,(q,o) in enumerate(zip(sp,op))]
  byid[g]['paths'].append(tp)
  for n in names: SHARED.setdefault((hcode,n),[]).append(g)
  print('share',g,hcode,len(sp))
# 東武：東武動物公園より北は「伊勢崎線」（スカイツリーラインは 浅草・押上〜東武動物公園）
_dob=[P(r['x'],r['y']) for r in st if r['name']=='東武動物公園' and r['line']=='伊勢崎線'][0]
TI=dict(id='TI',name='東武伊勢崎線',kana='とうぶいせさきせん',color=byid['TS']['color'],op='東武鉄道',paths=[]); lines.append(TI); byid['TI']=TI
_np=[]
for pp in byid['TS']['paths']:
  north=[q for q in pp if q[1]<_dob[1]-1]; south=[q for q in pp if q[1]>=_dob[1]-1]
  if not north: _np.append(pp); continue
  if not south: TI['paths'].append(pp); continue
  # 境目で 2つに わける（境目の点は 両方に入れる）
  cur=[pp[0]];side=pp[0][1]<_dob[1]
  for q in pp[1:]:
    s2=q[1]<_dob[1]
    if s2!=side:
      (TI['paths'] if side else _np).append(cur+[q]); cur=[cur[-1]]; side=s2
    cur.append(q)
  (TI['paths'] if side else _np).append(cur)
byid['TS']['paths']=[pp for pp in _np if len(pp)>1]; TI['paths']=[pp for pp in TI['paths'] if len(pp)>1]
CUTS=[(('TI' if i=='TS' and pt[1]<_dob[1] else i),k,pt,o,n) for i,k,pt,o,n in CUTS]
# JR：線路のグラフ
ALLOW={x['id']:x['allow'] for x in jrsys}
key=lambda c:(round(c[0],5),round(c[1],5))
# 埼京線の線路も 法令上は「東北線」。京浜東北線・宇都宮線・湘南新宿ラインは この線路を通らないので、埼京線だけの駅の近くの線路は使わない
SAIKYO=['与野本町','南与野','中浦和','武蔵浦和','北戸田','戸田','戸田公園','浮間舟渡','北赤羽']
AVOID={'JK':SAIKYO,'JU':SAIKYO,'JS':SAIKYO}
def _avoidfn(names):
  pts=[(r['x'],r['y']) for r in st if r['name'] in names and r['op']=='東日本旅客鉄道']
  return lambda c: any(math.hypot((c[0]-x)*KX,(c[1]-y)*KY)<250 for x,y in pts)
def build(allow,avoid=None):
 G=collections.defaultdict(list)
 bad=_avoidfn(avoid) if avoid else (lambda c:False)
 for f in rs:
  p=f['properties']
  if p['N02_004']=='東日本旅客鉄道' and p['N02_003'] in allow:
    cs=f['geometry']['coordinates']
    for a,b in zip(cs,cs[1:]):
      if bad(a) or bad(b): continue
      d=math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY); G[key(a)].append((key(b),d)); G[key(b)].append((key(a),d))
 ends=[key(f['geometry']['coordinates'][i]) for f in rs if f['properties']['N02_004']=='東日本旅客鉄道' and f['properties']['N02_003'] in allow for i in (0,-1) if not bad(f['geometry']['coordinates'][i])]
 for i,a in enumerate(ends):
  for b in ends[i+1:]:
    d=math.hypot((a[0]-b[0])*KX,(a[1]-b[1])*KY)
    if 0<d<80: G[a].append((b,d)); G[b].append((a,d))
 if avoid:
  # 埼京線の線路を ぬいたので、とちゅうの点どうしでも 近い（70m以内）ものは つなぐ
  B=collections.defaultdict(list)
  for n in list(G): B[(int(n[0]*1000),int(n[1]*1000))].append(n)
  for (bx,by),ns in list(B.items()):
    for dx in (-1,0,1):
      for dy in (-1,0,1):
        for u in ns:
          for v in B.get((bx+dx,by+dy),[]):
            if u<v:
              d=math.hypot((u[0]-v[0])*KX,(u[1]-v[1])*KY)
              if 0<d<70: G[u].append((v,d)); G[v].append((u,d))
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
for x in jrsys:
  if x.get('sl'): PREF[x['id']]=x['sl'][0]
OFF={'JY':0,'JK':4.5,'JT':-4.5,'JU':-4.5,'JUt':-4.5,'JC':-9,'JO':-9,'JA':4.5,'JS':9,'JB':-4.5,'JJ':-9,'JL':0,'JE':0}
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
def autostops(s):
  G=build(s['allow']); A,B=s['auto']
  if A not in jrst or B not in jrst: print('AUTO MISSING',s['id'],A,B); return []
  pa=near(G,*jrpos(A,s['id'])); pb=near(G,*jrpos(B,s['id']))
  pp=path(G,pa,pb); pm=[(c[0]*KX,c[1]*KY) for c in pp]
  cand=[]
  for n,rr in jrst.items():
    if n in s.get('skip',[]): continue
    for r in rr:
      if r['line'] not in s['sl']: continue
      x,y=r['x']*KX,r['y']*KY
      bi,bd=min(((i,(q[0]-x)**2+(q[1]-y)**2) for i,q in enumerate(pm)),key=lambda t:t[1])
      if bd<450**2: cand.append((bi,n)); break
  cand.sort(); out=[]
  for _,n in cand:
    if n not in out: out.append(n)
  return out
for s in jrsys:
  if s.get('auto'): s['st']=autostops(s); print(s['id'],s['name'],len(s['st']),s['st'][:3],s['st'][-3:])
  seq=[n.rstrip('*') for n in s['st'] if n.rstrip('*') in jrst]
  stops=[n for n in s['st'] if not n.endswith('*') and n in jrst]
  if s.get('loop'): seq=seq+[seq[0]]
  pts=[]; G=build(ALLOW[s['id']],AVOID.get(s['id']))
  for a,b in zip(seq,seq[1:]):
    pa=near(G,*jrpos(a,s['id'])); pb=near(G,*jrpos(b,s['id']))
    try: seg=path(G,pa,pb)
    except Exception: print('NO PATH',s['id'],a,b); seg=[jrpos(a,s['id']),jrpos(b,s['id'])]
    pts+= [P(*c) for c in seg]
  pts=despike(pts)
  # 駅のところに できる 小さな わっか（とげ）を けす：少し先の点が すぐ近く（30m以内）に もどってきたら あいだを ぬく
  i=0
  while i<len(pts):
    for j in range(min(len(pts)-1,i+25),i+1,-1):
      if math.hypot(pts[j][0]-pts[i][0],pts[j][1]-pts[i][1])<6 and not s.get('loop'):
        del pts[i+1:j]; break
    i+=1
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
# MERGE：はなれていても 1つの駅（浅草：東武の公式ページで 都営・メトロ・TX が乗り換え）
# SPLIT：同じ名前でも べつの駅（弘明寺：京急の公式の駅一覧で 乗り換えの記載なし）
MERGE={'浅草'}; SPLIT={'弘明寺'}
groups=[]
for r in st:
  code=None
  if r['op']=='東日本旅客鉄道':
    code=[s['id'] for s in jrsys if r['name'] in s['st']]
  else:
    k=(r['op'],r['line']); code=[OTHER[k][0]] if k in OTHER else []
    if code: code=code+SHARED.get((code[0],r['name']),[])
    if code==['TS'] and P(r['x'],r['y'])[1]<_dob[1]-1: code=['TI']
    if code==['TS'] and r['name']=='東武動物公園': code=['TS','TI']
  if not code: continue
  x,y=P(r['x'],r['y'])
  ds=[]
  for c in code:
    if r['op']=='東日本旅客鉄道': bx,by=P(*jrpos(r['name'],c))
    else: bx,by=x,y
    ds.append((c,)+snap(c,bx,by))
  for g in groups:
    if r['name'] in SPLIT and g['op0']!=(r['op'],r['line']): continue
    if g['name']==r['name'] and (math.hypot(g['x']-x,g['y']-y)<60 or r['name'] in MERGE):  # 600m以内
      g['lines']|=set(code); g['pts'].append((x,y)); g['wd']|=set(r['wd']); g['arts']|=set(r['arts']); g['dd']+=ds; break
  else: groups.append(dict(op0=(r['op'],r['line']),name=r['name'],x=x,y=y,lines=set(code),pts=[(x,y)],wd=set(r['wd']),arts=set(r['arts']),dd=ds))
for g in groups:
  g['x']=round(sum(p[0] for p in g['pts'])/len(g['pts']),1); g['y']=round(sum(p[1] for p in g['pts'])/len(g['pts']),1)
  g.pop('op0',None); g['lines']=sorted(g['lines']); g['wd']=sorted(g['wd']); g['arts']=sorted(g['arts']); del g['pts']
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
# 直通運転の駅：直通する線の はしを 相手の線の ○に つないで、1つの○にする
CONNECT=[('日吉','SH','TY'),('日吉','MG','TY'),('和光市','F','TJ'),('立川','JCo','JC'),('羽沢横浜国大','JAs','SOs')]
for nm,gc,hc in CONNECT:
  g=[g for g in groups if g['name']==nm and gc in g['lines'] and hc in g['lines']][0]
  T=[d for d in g['dots'] if hc in d[0].split(',')][0]
  D=[d for d in g['dots'] if gc in d[0].split(',')][0]
  if D is not T:
    rest=[c for c in D[0].split(',') if c!=gc]
    if rest: D[0]=','.join(rest)
    else: g['dots'].remove(D)
    T[0]+=','+gc
  t=(T[1],T[2]); best=None
  for pp in byid.get(gc,{}).get('paths',[]) or [l for l in lines if l['id']==gc][0]['paths']:
    for end in (0,-1):
      dd=math.hypot(pp[end][0]-t[0],pp[end][1]-t[1])
      if best is None or dd<best[0]: best=(dd,pp,end)
  dd,pp,end=best
  if dd>0.5 and dd<40:
    # 駅の近く（250m以内）の はしの点は けずってから つなぐ（おりかえしの とげが できないように）
    while len(pp)>2 and math.hypot(pp[end][0]-t[0],pp[end][1]-t[1])<25: pp.pop(end)
    if end==0: pp.insert(0,t)
    else: pp.append(t)
  print('connect',nm,gc,hc,round(dd*10),'m')
# 地図の外へ つづく線：外の いちばん近い駅（同じ会社・同じ線）を「○○ほうめん」にする
import region as _rg
allst=json.load(open('raw/x/UTF-8/N02-24_Station.geojson'))['features']
outst=collections.defaultdict(list)
for f in allst:
  p=f['properties'];co=f['geometry']['coordinates'];x=sum(q[0] for q in co)/len(co);y=sum(q[1] for q in co)/len(co)
  if not _rg.inside(x,y): outst[(p['N02_004'],p['N02_003'])].append((p['N02_005'],x,y))
cont=[]
for i,k,pt,outc,inc in CUTS:
  # すぐ もどってくる（川ぞいなど）ものは のぞく
  if any(j==i and q is not pt and math.hypot(q[0]-pt[0],q[1]-pt[1])<400 for j,_,q,_,_ in CUTS): continue
  c=[(math.hypot((x-outc[0])*KX,(y-outc[1])*KY),n) for n,x,y in outst.get(k,[])]
  if not c: continue
  d,n=min(c)
  if d>30000: continue
  if any(cc['l']==i and cc['to']==n for cc in cont): continue
  dx,dy=P(*outc)[0]-pt[0],P(*outc)[1]-pt[1]; L=math.hypot(dx,dy) or 1
  cont.append(dict(l=i,x=pt[0],y=pt[1],dx=round(dx/L,3),dy=round(dy/L,3),to=n))
# JR は 決めておいた はしの駅から
for s in jrsys:
  for end,to in (s.get('cont') or {}).items():
    l=[l for l in lines if l['id']==s['id']][0]; p=l['paths'][0]
    a,b=(p[0],p[3]) if l['stops'][0]==end else (p[-1],p[-4])
    dx,dy=a[0]-b[0],a[1]-b[1]; L=math.hypot(dx,dy) or 1
    cont.append(dict(l=s['id'],x=a[0],y=a[1],dx=round(dx/L,3),dy=round(dy/L,3),to=to))
print('cont',len(cont),[(c['l'],c['to']) for c in cont])
json.dump(dict(lines=lines,stations=groups,size=P(E,S),cont=cont),open('map.json','w'),ensure_ascii=False)
print(len(lines),'lines',len(groups),'stations', P(E,S))
