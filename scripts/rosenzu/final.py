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
# ラベル配置（貪欲法）：文字の大きさは地図の単位（10m）。○の集まりの外側に置く
FS=7.0; KS=4.2
def ext(s):
  xs=[d[1] for d in s['dots']]; ys=[d[2] for d in s['dots']]
  return min(xs)-3,min(ys)-3,max(xs)+3,max(ys)+3
def bb(s,pos):
  w=len(s['name'])*FS*0.95; h=FS+(KS+1 if s['ruby'] else 0)
  x1,y1,x2,y2=ext(s); cx,cy=(x1+x2)/2,(y1+y2)/2
  if pos=='r': return (x2+2,cy-h/2,x2+2+w,cy+h/2)
  if pos=='l': return (x1-2-w,cy-h/2,x1-2,cy+h/2)
  if pos=='u': return (cx-w/2,y1-2-h,cx+w/2,y1-2)
  return (cx-w/2,y2+2,cx+w/2,y2+2+h)
def hit(a,b): return not (a[2]<b[0] or b[2]<a[0] or a[3]<b[1] or b[3]<a[1])
dots=[(d[1]-3,d[2]-3,d[1]+3,d[2]+3) for s in m['stations'] for d in s['dots']]
boxes=[]; bad=0
for s in sorted(m['stations'],key=lambda s:-len(s['lines'])):
  best=None
  for pos in 'rlud':
    b=bb(s,pos); c=sum(hit(b,o) for o in boxes)*3+sum(hit(b,d) for d in dots)
    if best is None or c<best[0]: best=(c,pos,b)
    if c==0: break
  b=best[2]; boxes.append(b); bad+=best[0]>0
  s['lb']=[round(b[0],1),round(b[3]-0.8,1),round(b[2]-b[0],1)]  # 漢字の左端・下端・幅
print('labels with overlap',bad,'of',len(m['stations']))
BOOK={'JY':'yamanote','JB':'sobu','JC':'chuo','JJ':'joban','SA':'toden','JS':'shonan','JT':'ut','JU':'ut','OH':'oda','KO':'keio','IN':'ino','M':'maru','Mb':'maru','G':'gin','R':'rk','SI':'sei','SS':'seis','T':'tozai','TY':'toyoko','DT':'dento','KK':'keikyu-2100','KS':'skyliner-ae','TS':'spacia','MO':'tokyo-monorail-10000'}
for l in m['lines']: l['book']=BOOK.get(l['id'])
for s in m['stations']:
  for k in ['yomi_wd','yomi_osm','wd','arts','check']: s.pop(k,None)
json.dump(m,open('../../data/rosenzu.json','w'),ensure_ascii=False,separators=(',',':'))
import collections; print(collections.Counter(s['ok'] for s in m['stations']))
print([ (s['name'],s['yomi']) for s in m['stations'] if s['ok']==1])
