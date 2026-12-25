import json,re,sys
m=json.load(open('map2.json'))
k2h=lambda s:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
FIX={'モノレール浜松町':('モノレールはままつちょう','Wikidataなし。OpenStreetMap'),'向原':('むこうはら','都営交通の停留場ページ（Mukohara）'),'本所吾妻橋':('ほんじょあづまばし','乗換案内（ジョルダン）の駅一覧'),'笹塚':('ささづか','京王電鉄の公式ページ（駅ページ sasazuka）'),'下井草':('しもいぐさ','西武鉄道の公式ページ（駅ページ shimo-igusa）'),'笠上黒生':('かさがみくろはえ','銚子電鉄の公式ページ'),'大山ケーブル':('おおやまケーブル','大山観光電鉄の公式ページ（阿夫利＝あふり）'),'阿夫利神社':('あふりじんじゃ','大山観光電鉄の公式ページ（阿夫利＝あふり）'),'東京ディズニーランド･ステーション':('とうきょうディズニーランド・ステーション','駅名のとおり'),'東京ディズニーシー･ステーション':('とうきょうディズニーシー・ステーション','駅名のとおり')}
import unicodedata
for s in m['stations']:
  if unicodedata.normalize('NFKC',s['name'])=='笹塚': s['name']='笹塚'
  wd=s['yomi_wd']; os_=s['yomi_osm']
  if s['name'] in FIX: s['yomi'],s['src']=FIX[s['name']]; s['ok']=1 if s['name'] in ('モノレール浜松町','大山ケーブル','阿夫利神社') else 2; continue
  wd=[w.replace('・','') for w in wd]; os_=[o.replace('・','') for o in os_]
  if wd and os_ and set(map(k2h,wd))==set(map(k2h,os_)): s['yomi']=wd[0]; s['ok']=2
  elif wd: s['yomi']=wd[0]; s['ok']=1
  elif os_: s['yomi']=os_[0]; s['ok']=1
  elif not re.search(r'[\u4e00-\u9fff々]',s['name']): s['yomi']=s['name']; s['ok']=2
  else: raise Exception('no reading '+s['name'])
  if '早稲田' == s['name']: s['yomi']='わせだ'
# カタカナ・ひらがなだけの駅名は ふりがな不要
for s in m['stations']:
  s['ruby']= bool(re.search(r'[\u4e00-\u9fff々]',s['name']))
# ちがう駅の○が かさなるときは、それぞれの線に そって 少し はなす
import math
LP={}
for l in m['lines']: LP.setdefault(l['id'],[]).extend(l['paths'])
def along(c,x,y,t):
  # 線 c の上で (x,y) から 長さ t だけ すすんだ点
  best=None
  for p in LP.get(c.split(',')[0],[]):
    acc=0; pos=[0]
    for a,b in zip(p,p[1:]): acc+=math.hypot(b[0]-a[0],b[1]-a[1]); pos.append(acc)
    for i,(a,b) in enumerate(zip(p,p[1:])):
      dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy
      u=0 if L==0 else max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/L))
      d=math.hypot(a[0]+u*dx-x,a[1]+u*dy-y)
      if best is None or d<best[0]: best=(d,p,pos,pos[i]+u*math.sqrt(L))
  if not best: return (x,y)
  _,p,pos,s0=best; s1=max(0,min(pos[-1],s0+t))
  for i in range(len(p)-1):
    if pos[i]<=s1<=pos[i+1]:
      f=0 if pos[i+1]==pos[i] else (s1-pos[i])/(pos[i+1]-pos[i])
      return (round(p[i][0]+f*(p[i+1][0]-p[i][0]),1),round(p[i][1]+f*(p[i+1][1]-p[i][1]),1))
  return (x,y)
alld=[(si,d) for si,st in enumerate(m['stations']) for d in st['dots']]
moved=0
for rnd in range(3):
 for i,(si,d) in enumerate(alld):
  for sj,e in alld[i+1:]:
    if si==sj or math.hypot(d[1]-e[1],d[2]-e[2])>=7: continue
    T=(-6,-4,-2,0,2,4,6); best=None
    cd={t:along(d[0],d[1],d[2],t) for t in T}; ce={t:along(e[0],e[1],e[2],t) for t in T}
    for t1 in T:
      for t2 in T:
        q1,q2=cd[t1],ce[t2]; dist=min(7,math.hypot(q1[0]-q2[0],q1[1]-q2[1]))
        # ほかの○に ちかづきすぎない
        if any(o is not d and o is not e and (math.hypot(o[1]-q1[0],o[2]-q1[1])<4 and o[0]!=d[0] or math.hypot(o[1]-q2[0],o[2]-q2[1])<4 and o[0]!=e[0]) for _,o in alld if abs(o[1]-q1[0])<10): continue
        sc=(dist,-(abs(t1)+abs(t2)))
        if best is None or sc>best[0]: best=(sc,q1,q2)
    if best and best[0][0]>math.hypot(d[1]-e[1],d[2]-e[2]):
      d[1],d[2]=best[1]; e[1],e[2]=best[2]; moved+=1
print('separated pairs',moved)
# ラベル配置：線の通っていない白いところを さがして置く。はなれたら点線でさす
import math
FS=7.0; KS=4.2; C=2.0
W,H=m['size']
occ=set()
def mark(x,y,r):
  for i in range(int((x-r)//C),int((x+r)//C)+1):
    for j in range(int((y-r)//C),int((y+r)//C)+1): occ.add((i,j))
for l in m['lines']:
  for p in l['paths']:
    for (x1,y1),(x2,y2) in zip(p,p[1:]):
      n=max(1,int(math.hypot(x2-x1,y2-y1)/1.0))
      for k in range(n+1): mark(x1+(x2-x1)*k/n,y1+(y2-y1)*k/n,1.2)
dotc=set()
for st in m['stations']:
  for d in st['dots']:
    for i in range(int((d[1]-3.5)//C),int((d[1]+3.5)//C)+1):
      for j in range(int((d[2]-3.5)//C),int((d[2]+3.5)//C)+1): dotc.add((i,j))
used=set(); ldc=set()
def cells(b):
  return [(i,j) for i in range(int(b[0]//C),int(b[2]//C)+1) for j in range(int(b[1]//C),int(b[3]//C)+1)]
bad=0; nld=0
for st in sorted(m['stations'],key=lambda s:-len(s['dots'])*10-len(s['lines'])):
  w=len(st['name'])*FS*0.95; h=FS+(KS+1 if st['ruby'] else 0)
  cx=sum(d[1] for d in st['dots'])/len(st['dots']); cy=sum(d[2] for d in st['dots'])/len(st['dots'])
  xs=[d[1] for d in st['dots']]; ys=[d[2] for d in st['dots']]
  ex=(min(xs)-3,min(ys)-3,max(xs)+3,max(ys)+3)
  best=None
  for dist in (0,3,6,10,15,21,28,36):
    for k in range(16):
      a=k*math.pi/8
      if dist==0:
        if k>=4: break
        b=[(ex[2]+1.5,cy-h/2),(ex[0]-1.5-w,cy-h/2),(cx-w/2,ex[1]-1.5-h),(cx-w/2,ex[3]+1.5)][k]
      else:
        # 外がわの はこの辺から dist はなす
        ux,uy=math.cos(a),math.sin(a)
        bx=cx+ux*((ex[2]-ex[0])/2+dist+w/2)-w/2; by=cy+uy*((ex[3]-ex[1])/2+dist+h/2)-h/2
        b=(bx,by)
      box=(b[0],b[1],b[0]+w,b[1]+h)
      if box[0]<1 or box[1]<1 or box[2]>W-1 or box[3]>H-1: continue
      cs=cells(box)
      ax=max(box[0],min(box[2],cx)); ay=max(box[1],min(box[3],cy))
      lc=set()
      if dist>3 or len(st['dots'])>1:
        for d in st['dots']:
          L=math.hypot(d[1]-ax,d[2]-ay); n=max(1,int(L/1.0))
          for k in range(n+1):
            x=ax+(d[1]-ax)*k/n; y=ay+(d[2]-ay)*k/n
            if math.hypot(x-d[1],y-d[2])>3.5: lc.add((int(x//C),int(y//C)))
      c=(sum(x in occ for x in cs)*2+sum(x in dotc for x in cs)*6+sum(x in used for x in cs)*40
         +sum(x in ldc for x in cs)*25+sum(x in used for x in lc)*30+sum(x in dotc for x in lc)*8+dist*2.0)
      if best is None or c<best[0]: best=(c,box,dist,sum(x in used for x in cs),lc)
  c,box,dist,ov,lc=best
  for x in cells((box[0]-1,box[1]-1,box[2]+1,box[3]+1)): used.add(x)
  ldc|=lc
  bad+=ov>0
  st['lb']=[round(box[0],1),round(box[3]-0.8,1),round(w,1)]
  st['ld']=1 if (dist>3 or len(st['dots'])>1) else 0
  nld+=st['ld']
print('labels with overlap',bad,'of',len(m['stations']),'leaders',nld)
# 路線名のふだ：線の上の、駅名や○のない ところに 間をあけて置く
TF=5.0; TK=3.2
ntag=0
def place(l,gap,strict):
  w=len(l['name'])*TF*0.98+4; h=TF+TK+3
  tags=[]
  for p in l['paths']:
    acc=0; last=-gap
    for (x1,y1),(x2,y2) in zip(p,p[1:]):
      L=math.hypot(x2-x1,y2-y1); n=max(1,int(L/6))
      for k in range(n):
        x=x1+(x2-x1)*k/n; y=y1+(y2-y1)*k/n; acc+=L/n
        if acc-last<gap: continue
        if any(math.hypot(x-t[0],y-t[1])<gap for t in tags): continue
        box=(x-w/2,y-h/2,x+w/2,y+h/2)
        if box[0]<1 or box[1]<1 or box[2]>W-1 or box[3]>H-1: continue
        cs=cells(box)
        if any(c in used or (strict and c in dotc) for c in cs): continue
        tags.append([round(x,1),round(y,1)]); last=acc
        for c in cells((box[0]-1,box[1]-1,box[2]+1,box[3]+1)): used.add(c)
  return tags
for l in sorted(m['lines'],key=lambda l:-sum(len(p) for p in l['paths'])):
  l['tags']=place(l,220,True) or place(l,90,True) or place(l,40,True) or place(l,20,False); ntag+=len(l['tags'])
print('line tags',ntag,'lines without tag',[l['id'] for l in m['lines'] if not l['tags']])
# とおるけど とまらない 線（○の上を ほかの線が とおる）
def dseg(px,py,a,b):
  dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy
  t=0 if L==0 else max(0,min(1,((px-a[0])*dx+(py-a[1])*dy)/L))
  return math.hypot(a[0]+t*dx-px,a[1]+t*dy-py)
npass=0
for st in m['stations']:
  ps=set()
  for l in m['lines']:
    if l['id'] in st['lines']: continue
    for d in st['dots']:
      if any(dseg(d[1],d[2],a,b)<3.2 for p in l['paths'] for a,b in zip(p,p[1:]) if abs(a[0]-d[1])<40 and abs(a[1]-d[2])<40): ps.add(l['id'])
  st['pass']=sorted(ps); npass+=bool(ps)
print('stations with passing lines',npass)
BOOK={'JY':'yamanote','JB':'sobu','JC':'chuo','JJ':'joban','SA':'toden','JS':'shonan','JT':'ut','JU':'ut','OH':'oda','KO':'keio','IN':'ino','M':'maru','Mb':'maru','G':'gin','R':'rk','SI':'sei','SS':'seis','T':'tozai','TY':'toyoko','DT':'dento','KK':'keikyu-2100','KS':'skyliner-ae','TS':'spacia','MO':'tokyo-monorail-10000'}
for l in m['lines']: l['book']=BOOK.get(l['id'])
for s in m['stations']:
  for k in ['yomi_wd','yomi_osm','wd','arts','check']: s.pop(k,None)
# 名前のちがう 乗りかえ駅（公式のものだけ。xfer.json）
import os
X=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'xfer.json')))
for st in m['stations']: st['xf']=[]
for p,q,_ in X['pairs']:
  for st in m['stations']:
    if st['name']==p and q not in st['xf']: st['xf'].append(q)
    if st['name']==q and p not in st['xf']: st['xf'].append(p)
# あるいて乗りかえる駅の線は「とおるけど とまらない」に 入れない（溝の口と南武線 など）
_lb={}
for st in m['stations']: _lb.setdefault(st['name'],set()).update(st['lines'])
for st in m['stations']:
  if st.get('pass') and st['xf']:
    near=set().union(*[_lb.get(n,set()) for n in st['xf']])
    st['pass']=[x for x in st['pass'] if x not in near]
print('stations with walking transfers',sum(1 for st in m['stations'] if st['xf']))
def _rdp(pts,eps):
  if len(pts)<3: return pts
  a,b=pts[0],pts[-1];L=math.hypot(b[0]-a[0],b[1]-a[1])
  mi,md=0,0
  for i in range(1,len(pts)-1):
    p=pts[i]
    d=abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L if L>0 else math.hypot(p[0]-a[0],p[1]-a[1])
    if d>md: mi,md=i,d
  if md>eps: return _rdp(pts[:mi+1],eps)[:-1]+_rdp(pts[mi:],eps)
  return [a,b]
for l in m['lines']:
  l['paths']=[_rdp([tuple(p) for p in pp],0.6) if pp[0]!=pp[-1] else _rdp([tuple(p) for p in pp[:len(pp)//2+1]],0.6)[:-1]+_rdp([tuple(p) for p in pp[len(pp)//2:]],0.6) for pp in l['paths']]
# 外へ つづく線の 行き先の読み（Wikidata）
_wd=json.load(open('wd2.json'))['results']['bindings']
_yk={}
for b in _wd:
  l=b['l']['value']; mm=re.match(r'^(.*?)(?:駅|停留場)(?:\s*\(.*\))?$',l)
  if mm and b.get('k'): _yk.setdefault(mm.group(1),set()).add(re.sub(r'(えき|ていりゅうじょう)$','',b['k']['value']))
for c in m.get('cont',[]):
  ys=sorted(_yk.get(c['to'],[]))
  c['yomi']=ys[0] if len(ys)==1 else ''
  print('cont',c['l'],c['to'],ys)
# 駅名の正式な書き方（国土数値情報は「ヶ」にそろえてある）。JR東日本の時刻表の駅ページ・東武の駅一覧で「ケ」のもの（2026-12-24 確認）
KE={'茅ヶ崎','北茅ヶ崎','阿佐ヶ谷','千駄ヶ谷','保土ヶ谷','袖ヶ浦','姉ヶ崎','箱根ヶ崎','鐘ヶ淵','鶴ヶ島','鎌ヶ谷'}
for st in m['stations']:
  if st['name'] in KE or (st['name']=='霞ヶ関' and st['lines']==['TJ']): st['name']=st['name'].replace('ヶ','ケ')
  st['xf']=[x.replace('ヶ','ケ') if x in KE else x for x in st['xf']]
json.dump(m,open(sys.argv[1] if len(sys.argv)>1 else 'rz.json','w'),ensure_ascii=False,separators=(',',':'))
import collections; print(collections.Counter(s['ok'] for s in m['stations']))
print([ (s['name'],s['yomi']) for s in m['stations'] if s['ok']==1])
