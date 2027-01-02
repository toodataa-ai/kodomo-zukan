"""実際の交通量と人口から、道ごとの車の数と 歩く人の数を決める：python3 scripts/sobu/flow.py <統計の作業フォルダ> <fetch.py の作業フォルダ> [--fetch]
  車：国土交通省「令和3年度 全国道路・街路交通情勢調査」の台数（平日の昼12時間の平均と 21時台）・大型車の割合・昼の速さ
      道の上の台数（1kmあたり）＝ 1時間の台数 ÷ 速さ
  人：総務省統計局の500m四方の統計（2020年国勢調査の人口、2021年経済センサスの従業者）と、国土数値情報の 駅別乗降客数（2023年度）
  出力：sobu-drive/flow38.json。道の番号は geo29/<区間>.json の roads の順（n と sum で 一致を確かめる。地図を作り直したら これも動かし直す）
町を足す時は flow-rules.json に 通りと調査番号を足す。割合や 対象外の道の台数は推定"""
import csv,io,json,math,os,re,sys,urllib.request,zipfile
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString,Point
HERE=os.path.dirname(os.path.abspath(__file__));APP=os.path.join(HERE,'../../sobu-drive')
S,OV=[a for a in sys.argv[1:] if a[:2]!='--'][:2];L=json.load(open(HERE+'/line.json'));R=json.load(open(HERE+'/flow-rules.json'));E=R['estimate'];U=L['unitsPerMetre']
W=lambda lo,la:((lo-L['origin'][0])*L['metresPerDegree'][0]*U,(L['origin'][1]-la)*L['metresPerDegree'][1]*U)
M=R['mesh'];EST='https://www.e-stat.go.jp/gis/statmap-search/data?statsId=%s&code='+M+'&downloadType=2'
SRC={R['csv']+'.csv':f"https://www.mlit.go.jp/road/census/r3/data/csv/{R['csv']}.csv",R['hourly']+'.csv':f"https://www.mlit.go.jp/road/census/r3/data/csv/{R['hourly']}.csv",'pop.zip':EST%'T001141','work.zip':EST%'T001162','station.zip':'https://nlftp.mlit.go.jp/ksj/gml/data/S12/S12-24/S12-24_GML.zip'}
if '--fetch' in sys.argv:
    os.makedirs(S,exist_ok=True)
    for f,u in SRC.items():
        if not os.path.exists(S+'/'+f):open(S+'/'+f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 map-tools'}),timeout=90).read());print('保存',f)
rows=lambda f:list(csv.reader(io.StringIO(open(S+'/'+f,'rb').read().decode('cp932'))))
num=lambda s:float(s) if s and re.fullmatch(r'-?[\d.]+',s) else None
# ---- 交通量：区間番号 → [昼の1時間, 夜21時台, 大型車%, 速さ]
H=rows(R['csv']+'.csv');h=H[0];col=lambda s:h.index(s);I=dict(city=col('交通量／都道府県指定市コード'),id=col('交通量／調査単位区間番号'),d=col('昼間１２時間自動車類交通量（上下合計）／合計（台）'),a=col('２４時間自動車類交通量（上下合計）／合計（台）'),b=col('昼間１２時間大型車混入率（％）'),u=col('昼間（非混雑時）／上り／旅行速度／合計（ｋｍ／ｈ）'),v=col('昼間（非混雑時）／下り／旅行速度／合計（ｋｍ／ｈ）'),km=col('区間延長（ｋｍ）'),o=col('上り／令和３年度調査交通量観測・非観測の別'))
Q=rows(R['hourly']+'.csv');q21={};c21=Q[0].index('時間帯別自動車類交通量（台／時）／２１時台')
for r in Q[1:]:
    if r[0]==R['city'] and num(r[c21]) is not None:q21[int(r[1])]=q21.get(int(r[1]),0)+num(r[c21])
C={}
for r in H[1:]:
    i=num(r[I['id']])
    if r[I['city']]!=R['city'] or i is None or num(r[I['d']]) is None:continue   # 番号は 都県・指定市ごとに付くので 混ぜない
    sp=[num(r[I[k]]) for k in 'uv'];sp=[x for x in sp if x];C.setdefault(int(i),[]).append((num(r[I['d']]),num(r[I['a']]),num(r[I['b']]) or 0,sum(sp)/len(sp) if sp else None,num(r[I['km']]) or .1,r[I['o']]))
def census(ids):
    o=[]
    for i in ids:
        v=C[i];assert len({x[0] for x in v})==1,('同じ番号に 違う台数',i);km=sum(x[4] for x in v);d,a=v[0][0]/12,(v[0][1]-v[0][0])/12;sp=[(x[3],x[4]) for x in v if x[3]];o.append((d,q21.get(i) or a*1.35,v[0][2],sum(s*k for s,k in sp)/sum(k for _,k in sp) if sp else 16))
    return [sum(x[j] for x in o)/len(o) for j in range(4)]
# ---- 地図の道に 通りの名前を付ける
seg=[]
for f in json.load(open(OV+'/ov/segment.geojson'))['features']:
    p=f['properties'];n=(p.get('names') or {}).get('primary')
    if p.get('subtype')=='road' and f['geometry']['type']=='LineString':seg.append((LineString([W(*c[:2]) for c in f['geometry']['coordinates']]),n or '',','.join(str(r.get('ref')) for r in p.get('routes') or []),p.get('class')))
T=STRtree([s[0] for s in seg]);CL=['motorway','trunk','primary','secondary','tertiary']
def name(c,P):
    m=P[len(P)//2];q=Point(m);b=None
    for j in T.query(q.buffer(1.2)):
        g,n,r,k=seg[j]
        if (CL.index(k) if k in CL else 9)!=(c if c<5 else 9):continue
        d=g.distance(q)+g.distance(Point(P[len(P)//4]))
        if b is None or d<b[0]-.02 or (d<b[0]+.02 and n and not b[1]):b=(d,n,r)
    return (b[1],b[2]) if b else ('','')
def rule(n,r,x,z):
    if n:
        for k in R['roads']:
            if re.search(k['name'],n) and ('ref' not in k or k['ref'] in r.split(',')) and ('x' not in k or k['x'][0]<=x<k['x'][1]) and ('z' not in k or k['z'][0]<=z<k['z'][1]):return k
kinds=[];key={};out={};rep={}
def kind(t,v,label):
    if t not in key:key[t]=len(kinds);kinds.append([round(v[0]),round(v[1]),round(v[2],1),round(v[3],1),label])
    return key[t]
# ---- 地図を作る時に 外れた 大通りの切れはし（道路の面が無い交差点の中など）を、車が通る線として 元のデータから補う。見た目の道路は 変えない
GEO={s['id']:json.load(open(f"{APP}/geo29/{s['id']}.json")) for s in L['sections']};ends={};lines=[];LINKS={s['id']:[] for s in L['sections']};cnt=dict(補った線=0,つながらない=0,長さm=0)
for sid,d in GEO.items():
    for r in d['roads']:
        if 0<r[2]<7:
            p=[(r[8][j],r[8][j+2]) for j in range(0,len(r[8]),3)];lines.append((LineString(p),r));ends[r[0]]=(p[0],r[8][1],sid);ends[r[1]]=(p[-1],r[8][-2],sid)
LT=STRtree([l[0] for l in lines]);EN=list(ends);ET=STRtree([Point(ends[n][0]) for n in EN])
CORE=lambda x,z:abs(x)<120.3 and abs(z)<120.3
def along(l,M,P,way):   # ならんで 同じ向きに走るか
    t=l.project(M);a,b=(l.interpolate(max(0,min(l.length,t+d))).coords[0] for d in(-.4,.4));u=(b[0]-a[0],b[1]-a[1]);v=(P[-1][0]-P[0][0],P[-1][1]-P[0][1]);c=(u[0]*v[0]+u[1]*v[1])/((math.hypot(*u)*math.hypot(*v)) or 1)
    return c*way>.8 if way else abs(c)>.8
def missing():
    for f in json.load(open(OV+'/ov/segment.geojson'))['features']:
        p=f['properties'];k=p.get('class')
        if p.get('subtype')!='road' or k not in CL[1:4] or f['geometry']['type']!='LineString':continue
        q=LineString([W(*c[:2]) for c in f['geometry']['coordinates']]);cs=sorted(p.get('connectors') or [],key=lambda c:c['at']);way=0
        for a in p.get('access_restrictions') or []:
            w=a.get('when') or {}
            if a['access_type']=='denied' and not any(w.get(x) for x in('mode','vehicle','using','during')):way={'backward':1,'forward':-1}.get(w.get('heading'),way)
        for a,b in zip(cs,cs[1:]):
            m=(a['at']+b['at'])/2;at=lambda R:[v for e in R or [] if (e.get('between') or [0,1])[0]<=m<=(e.get('between') or [0,1])[1] for v in (e.get('values') or [e.get('value')])]
            if any((v or 0)<0 for v in at(p.get('level_rules'))) or {'is_tunnel','is_under_construction'}&set(at(p.get('road_flags'))):continue
            n=max(2,int((b['at']-a['at'])*q.length/.8)+1);P=[q.interpolate(a['at']+(b['at']-a['at'])*i/(n-1),normalized=True).coords[0] for i in range(n)];M=Point(P[n//2]) if n>2 else Point((P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2)
            if abs(M.y+15)>218 or math.dist(P[0],P[-1])<.05:continue
            if any(lines[j][0].distance(M)<.45 and lines[j][1][2]<=3 for j in LT.query(M.buffer(.45))):continue
            if CORE(M.x,M.y) and any(lines[j][0].distance(M)<1.6 and lines[j][1][2]==CL.index(k) and lines[j][1][4]==(1 if way else 0) and along(lines[j][0],M,P,way) for j in LT.query(M.buffer(1.6))):continue   # 中心部は build.mjs が 線を車道のまん中へ寄せている
            A,B=(a,b) if way>=0 else (b,a);yield A['connector_id'],B['connector_id'],P if way>=0 else P[::-1],CL.index(k),1 if way else 0,(p.get('names') or {}).get('primary') or '',','.join(str(r.get('ref')) for r in p.get('routes') or [])
def anchor(q):
    j=ET.nearest(Point(q));return (EN[j],math.dist(q,ends[EN[j]][0]))
new={};G={};todo=list(missing())
def node(c,q):
    if c not in new:
        n,d=anchor(q);new[c]=(n,ends[n][0],ends[n][1]) if d<(1.6 if CORE(*q) else .5) else (900000+len(new),q,ends[n][1])
    return new[c]
for a,b,P,c,one,n,ref in todo:
    A,B=node(a,P[0]),node(b,P[-1])
    if A[0]==B[0]:continue
    hw=sorted(l[1][3] for l in (lines[j] for j in LT.query(LineString(P).buffer(3))) if l[1][2]==c and l[1][4]==one);hw=min(1.5,hw[len(hw)//2]) if hw else .8
    P=[A[1],*P[1:-1],B[1]];ln=LineString(P).length;m=P[len(P)//2];g=rule(n,ref,*m);sid=ends[anchor(m)[0]][2];j=kind(('c',*g['id']),census(g['id'])+[0],f"{g['name'].split('|')[0]} 調査 {'・'.join(map(str,g['id']))}") if g and 'id' in g else kind(c,[E['hour'][c],E['hour'][c]*E['night'],E['big'][c],E['speed'][c]],f'種類{c}（推定）')
    LINKS[sid].append([A[0],B[0],c,hw,one,j,[round(v,2) for i,q in enumerate(P) for v in(q[0],A[2]+(B[2]-A[2])*i/(len(P)-1),q[1])]]);cnt['補った線']+=1;cnt['長さm']+=ln/U
print(cnt)
walk=[]
for s in L['sections']:
    d=json.load(open(f"{APP}/geo29/{s['id']}.json"));k=[]
    for i,r in enumerate(d['roads']):
        P=np.array(r[8]).reshape(-1,3)[:,[0,2]];x,z=P[len(P)//2];c=r[2];n,ref=name(c,P) if c<5 else ('','');g=rule(n,ref,x,z);ln=float(np.hypot(*np.diff(P,axis=0).T).sum())
        if g and 'id' in g:j=kind(('c',*g['id']),census(g['id'])+[0],f"{g['name'].split('|')[0]} 調査 {'・'.join(map(str,g['id']))}")
        elif g:j=kind('ramp',[E['ramp'],E['ramp']*E['night'],8,30],'出入口（推定）')
        elif c<7:j=kind(c,[E['hour'][c],E['hour'][c]*E['night'],E['big'][c],E['speed'][c]],f'種類{c}（推定）')
        else:j=-1
        k.append(j);e=rep.setdefault('調査' if g and 'id' in g else '推定',{});e[c]=e.get(c,0)+ln/U/1000
        if c>0:walk.append((s['id'],i,x,z,ln,1 if c==7 else 1.5 if c<=3 else 1 if c==4 else .8 if c==5 else .25,P))
    out[s['id']]=dict(n=len(d['roads']),sum=round(float(sum(r[8][0]+r[8][2] for r in d['roads'])),1),car=k,links=LINKS[s['id']])
# ---- 人：500m四方ごと
def table(f,keycol=0):
    z=zipfile.ZipFile(S+'/'+f);t=[l.split(',') for l in z.read(z.namelist()[0]).decode('cp932').splitlines()];return t
pop={r[0]:num(r[4]) or 0 for r in table('pop.zip')[2:]};t=table('work.zip');lab=t[1];k0=[i for i,c in enumerate(lab) if 'Ａ～Ｓ全産業' in c];work={r[0]:num(r[k0[1]]) or 0 for r in t[2:]}
def box(c):
    la=int(c[:2])/1.5+int(c[4])/12+int(c[6])/120;lo=int(c[2:4])+100+int(c[5])/8+int(c[7])/80;q=int(c[8])-1;la+=(q//2)/240;lo+=(q%2)/160;a,b=W(lo,la),W(lo+1/160,la+1/240);return a[0],b[1],b[0],a[1]
B=[(c,box(c)) for c in sorted(set(pop)|set(work)) if len(c)==9];xs=[w[2] for w in walk];B=[(c,b) for c,b in B if b[2]>min(xs)-5 and b[0]<max(xs)+5 and b[3]>-240 and b[1]<210]
G=R['walk'];day=np.zeros(len(walk));nig=np.zeros(len(walk));wt=np.array([w[4]*w[5] for w in walk]);X=np.array([[w[2],w[3]] for w in walk]);mesh=[]
for c,b in B:
    m=(X[:,0]>=b[0])&(X[:,0]<b[2])&(X[:,1]>=b[1])&(X[:,1]<b[3]);a=[work.get(c,0)*G['workers'][j]+pop.get(c,0)*G['residents'][j] for j in(0,1)];zs=max(0,min(b[3],205)-max(b[1],-235))/(b[3]-b[1])
    mesh.append([c,round(pop.get(c,0)),round(work.get(c,0))])
    if m.any():day[m]+=a[0]*zs*wt[m]/wt[m].sum();nig[m]+=a[1]*zs*wt[m]/wt[m].sum()
z=zipfile.ZipFile(S+'/station.zip');f=[n for n in z.namelist() if n.endswith('.geojson') and 'UTF' in n][0];st=[];x0,x1=X[:,0].min(),X[:,0].max()
for g in json.loads(z.read(f))['features']:
    p=g['properties'];c=g['geometry']['coordinates'];a=W(*np.mean(c,axis=0)[:2])
    # 2023年度。重複コード1（ほかの路線の行に含まれない）だけを数える
    if p.get('S12_054')!=1 or not p.get('S12_057') or not(x0-G['reach']<a[0]<x1+G['reach'] and -235-G['reach']<a[1]<205+G['reach']):continue
    n=p['S12_057'];st.append([p['S12_001'],p['S12_002'],n,round(a[0]),round(a[1])]);D=np.hypot(X[:,0]-a[0],X[:,1]-a[1]);f0=np.exp(-D/(G['reach']*.35))*(D<G['reach'])
    # 地図の範囲の外へ 歩く人の分は 入れない（駅を中心に 道が一様にあると見た面積の割合）
    gx,gz=np.meshgrid(np.linspace(a[0]-G['reach'],a[0]+G['reach'],60),np.linspace(a[1]-G['reach'],a[1]+G['reach'],60));r=np.hypot(gx-a[0],gz-a[1]);e=np.exp(-r/(G['reach']*.35))*(r<G['reach']);ins=(e*((gx>x0)&(gx<x1)&(gz>-235)&(gz<205))).sum()/e.sum()
    w=f0*wt
    if w.sum()>0:
        for v,j in((day,0),(nig,1)):v+=n*G['hourShare'][j]*G['minutes']/60*ins*w/w.sum()
for (s,i,*_),d,n,w in zip(walk,day,nig,walk):
    o=out[s];o.setdefault('walk',[0]*o['n']);o.setdefault('walkN',[0]*o['n']);o['walk'][i]=round(d/w[4]*1000) if w[4]>.3 else 0;o['walkN'][i]=round(n/w[4]*1000) if w[4]>.3 else 0   # 長さ1あたりの人数の1000倍
json.dump(dict(v=1,note='車：[昼の1時間の台数（両方向）, 夜21時台, 大型車%, 速さkm/h, 根拠]。walk：道の長さ1（約4.26m）あたりの 歩く人の数×1000（昼、夜）',source=['国土交通省「令和3年度 全国道路・街路交通情勢調査 一般交通量調査」','総務省統計局「令和2年国勢調査」「令和3年経済センサス」地域メッシュ統計（e-Stat）','国土数値情報（駅別乗降客数データ）国土交通省（CC BY 4.0）'],kinds=kinds,sections=out),open(APP+'/flow38.json','w'),ensure_ascii=False,separators=(',',':'))
print('道の延長km（根拠→種類）',{k:{a:round(b,1) for a,b in sorted(v.items())} for k,v in rep.items()});[print('  ',k) for k in kinds]
print('歩く人 昼',round(day.sum()),'夜',round(nig.sum()),'駅',len(st),sorted(st,key=lambda s:-s[2])[:12]);print('住む人',sum(m[1] for m in mesh),'働く人',sum(m[2] for m in mesh),'500m四方',len(mesh))
for s in L['sections']:
    w=[j for j,a in enumerate(walk) if a[0]==s['id']];cars=0
    d=json.load(open(f"{APP}/geo29/{s['id']}.json"))
    for r,k in zip(d['roads'],out[s['id']]['car']):
        if k>=0:P=np.array(r[8]).reshape(-1,3)[:,[0,2]];ln=np.hypot(*np.diff(P,axis=0).T).sum();cars+=ln/U/1000*kinds[k][0]/kinds[k][3]*(.5 if r[4] and r[2]<5 else 1)
    print('  ',s['name'],'歩く人',round(day[w].sum()),'夜',round(nig[w].sum()),'車',round(cars))
