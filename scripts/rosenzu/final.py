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
# ラベル配置（貪欲法）：文字の大きさは地図の単位（10m）で
FS=7.0; KS=4.2
boxes=[]
def bb(s,pos):
  w=len(s['name'])*FS*0.95; h=FS+(KS+1 if s['ruby'] else 0)
  x,y=s['x'],s['y']
  if pos=='r': return (x+5,y-h/2-1,x+5+w,y+h/2)
  if pos=='l': return (x-5-w,y-h/2-1,x-5,y+h/2)
  if pos=='u': return (x-w/2,y-5-h,x+w/2,y-5)
  return (x-w/2,y+5,x+w/2,y+5+h)
def hit(a,b): return not (a[2]<b[0] or b[2]<a[0] or a[3]<b[1] or b[3]<a[1])
dots=[(s['x']-3,s['y']-3,s['x']+3,s['y']+3) for s in m['stations']]
order=sorted(m['stations'],key=lambda s:-len(s['lines']))
bad=0
for s in order:
  best=None
  for pos in 'rlud':
    b=bb(s,pos); c=sum(hit(b,o) for o in boxes)+sum(hit(b,d) for d in dots)
    if best is None or c<best[0]: best=(c,pos,b)
    if c==0: break
  s['lp']=best[1]; boxes.append(best[2]); bad+= best[0]>0
print('labels with overlap',bad,'of',len(m['stations']))
BOOK={'JY':'yamanote','JB':'sobu','JC':'chuo','JJ':'joban','SA':'toden','JS':'shonan','JT':'ut','JU':'ut','OH':'oda','KO':'keio','IN':'ino','M':'maru','Mb':'maru','G':'gin','R':'rk','SI':'sei','SS':'seis','T':'tozai','TY':'toyoko','DT':'dento','KK':'keikyu-2100','KS':'skyliner-ae','TS':'spacia','MO':'tokyo-monorail-10000'}
for l in m['lines']: l['book']=BOOK.get(l['id'])
for s in m['stations']:
  for k in ['yomi_wd','yomi_osm','wd','arts','check']: s.pop(k,None)
json.dump(m,open('../../data/rosenzu.json','w'),ensure_ascii=False,separators=(',',':'))
import collections; print(collections.Counter(s['ok'] for s in m['stations']))
print([ (s['name'],s['yomi']) for s in m['stations'] if s['ok']==1])
