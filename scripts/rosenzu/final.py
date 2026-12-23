import json,re
m=json.load(open('map2.json'))
k2h=lambda s:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
FIX={'モノレール浜松町':('モノレールはままつちょう','Wikidataなし。OpenStreetMap'),'向原':('むこうはら','都営交通の停留場ページ（Mukohara）'),'本所吾妻橋':('ほんじょあづまばし','乗換案内（ジョルダン）の駅一覧')}
for s in m['stations']:
  wd=s['yomi_wd']; os_=s['yomi_osm']
  if s['name'] in FIX: s['yomi'],s['src']=FIX[s['name']]; s['ok']=2 if s['name']!='モノレール浜松町' else 1; continue
  if wd and os_ and set(map(k2h,wd))==set(map(k2h,os_)): s['yomi']=wd[0]; s['ok']=2
  elif wd: s['yomi']=wd[0]; s['ok']=1
  else: s['yomi']=os_[0]; s['ok']=1
  if '早稲田' == s['name']: s['yomi']='わせだ'
# カタカナ・ひらがなだけの駅名は ふりがな不要
for s in m['stations']:
  s['ruby']= bool(re.search(r'[\u4e00-\u9fff々]',s['name']))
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
used=set()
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
      c=sum(x in occ for x in cs)*2+sum(x in dotc for x in cs)*6+sum(x in used for x in cs)*40+dist*1.2
      if best is None or c<best[0]: best=(c,box,dist,sum(x in used for x in cs))
  c,box,dist,ov=best
  for x in cells((box[0]-1,box[1]-1,box[2]+1,box[3]+1)): used.add(x)
  bad+=ov>0
  st['lb']=[round(box[0],1),round(box[3]-0.8,1),round(w,1)]
  st['ld']=1 if (dist>3 or len(st['dots'])>1) else 0
  nld+=st['ld']
print('labels with overlap',bad,'of',len(m['stations']),'leaders',nld)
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
json.dump(m,open('../../data/rosenzu.json','w'),ensure_ascii=False,separators=(',',':'))
import collections; print(collections.Counter(s['ok'] for s in m['stations']))
print([ (s['name'],s['yomi']) for s in m['stations'] if s['ok']==1])
