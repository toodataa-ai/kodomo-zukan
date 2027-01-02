"""Kageyu Map を 区間ごとの小さなデータにする（iPhone では XML も GeoJSON も 読まない）
  python3 scripts/sobu/kageyu/convert.py <版のフォルダ> <出力フォルダ> [--line test-line.json] [--signals <infrastructure.geojson>] [--geo <geo29 のフォルダ>]
要るもの：shapely numpy mapbox_earcut。区間は line.json の sections と、z の範囲（near）。
--geo を付けると、その区間の 今の道路（Overture）のうち 置きかえる番号 cover も書く（二重描きを防ぐ）。くわしくは docs/sobu-drive/lanes37.md"""
import json,math,os,re,sys
from collections import Counter,defaultdict
import numpy as np,mapbox_earcut,shapely
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree
from common import *
arg=lambda k:sys.argv[sys.argv.index(k)+1] if k in sys.argv else None
SRC,OUT=sys.argv[1],sys.argv[2];L=line(arg('--line'));G=Geo(L);U=G.U;K=200;os.makedirs(OUT,exist_ok=True)   # K=1単位を 200 に刻む（約2cm）
META=json.load(open(SRC+'/dataset.json'));TURN=dict(through=1,left=2,right=4,reverse=8,slight_left=16,slight_right=32);JA={'直進':1,'左':2,'右':4,'転回':8,'斜め左':16,'斜め右':32}
bits=lambda v:sum(TURN.get(x,0) for x in set((v or '').split(';')) if x)
# ---- 車線の線（GeoJSON）
F=[];HW={}
for f in json.load(open(SRC+'/lanes.geojson'))['features']:
    p=f['properties'];c=np.array(f['geometry']['coordinates'],float);X,Z=G.ll(c[:,0],c[:,1]);F.append(dict(p=p,P=np.c_[X,Z],h=c[:,2]))
    if p['type']=='lane':HW[p['road']]=p['highway']
ELEV=re.compile('^motorway')
# 地面の高さの目安：高速でない車線の高さの まん中の値（40m の升目）。ここから 2.2m より高い・低い所は 高架・掘割なので 使わない
cell=defaultdict(list)
for f in F:
    if f['p']['type']=='lane' and not ELEV.match(f['p']['highway']):
        for (x,z),h in zip(f['P'],f['h']):cell[int(x//40),int(z//40)].append(h)
cell={k:float(np.median(v)) for k,v in cell.items()};CK=np.array(list(cell));CV=np.array(list(cell.values()))
def ground(x,z):
    k=(int(x//40),int(z//40))
    return cell[k] if k in cell else float(CV[np.argmin(((CK-np.array(k))**2).sum(1))])
flat=lambda P,h:all(abs(hh-ground(x,z))<2.2 for (x,z),hh in zip(P[::max(1,len(P)//6)],h[::max(1,len(P)//6)]))
for f in F:f['ok']=flat(f['P'],f['h']) and not(f['p']['type']=='lane' and ELEV.match(f['p']['highway']))
# ---- 図面（OpenDRIVE）
head,ROADS,JUNC=read(SRC+'/map.xodr');BY={r.id:r for r in ROADS}
def surface(r):
    if ELEV.match(HW.get(r.id,'')) or '首都高速' in r.name:return False
    s=np.linspace(0,r.len,max(2,int(r.len/15)+1));X,Z=G.en(*r.at(s)[:2]);return flat(np.c_[X,Z],r.height(s))
for r in ROADS:
    X,Z=G.en(*r.at(np.linspace(0,r.len,max(2,int(r.len/20)+1)))[:2]);r.box=(X.min()-20,Z.min()-20,X.max()+20,Z.max()+20);r.ok=None
def wpts(r,s,t):return np.c_[G.en(*r.offset(s,t))]
def tri(g):
    V,I=[],[]
    for p in(getattr(g,'geoms',[g])):
        if p.geom_type!='Polygon' or p.area<.02:continue
        p=shapely.geometry.polygon.orient(p);rings=[list(p.exterior.coords)[:-1]]+[list(h.coords)[:-1] for h in p.interiors];v=np.array([q for a in rings for q in a],float)
        e=np.cumsum([len(a) for a in rings]).astype(np.uint32);i=mapbox_earcut.triangulate_float64(v,e);I+=(i+len(V)).tolist();V+=v.tolist()
    return V,I
def enc(V,o):return [int(round((v*U-o[k%2])*K)) for k,v in enumerate(np.asarray(V,float).ravel())]
def dl(P,o):                                                    # 折れ線：はじめの点と 差
    a=np.round((np.asarray(P,float)*U-np.array(o))*K).astype(int);return [int(v) for v in np.r_[a[:1],np.diff(a,axis=0)].ravel()]
def simp(P,tol=.03):return np.array(LineString(P).simplify(tol).coords) if len(P)>2 else np.asarray(P)
SIG=[]
if arg('--signals'):
    for f in json.load(open(arg('--signals')))['features']:
        if f['geometry']['type']=='Point' and ('traffic_signals' in json.dumps(f['properties'])):SIG.append(np.array([float(v) for v in G.ll(*f['geometry']['coordinates'][:2])]))
NEAR=L.get('near',[-177,150]);BB=META['bbox'];(ax,az),(bx,bz)=G.ll(BB[0],BB[3]),G.ll(BB[2],BB[1]);DATA=box(ax+30,az+30,bx-30,bz-30)   # 収録範囲のはし 30m は 道が切れているので使わない
index=[]
for S in L['sections']:
    A=box(S['x'][0]/U,NEAR[0]/U,S['x'][1]/U,NEAR[1]/U).intersection(DATA)
    if arg('--area'):A=A.intersection(box(*[float(v)/U for v in arg('--area').split(',')]))   # 使う範囲を しぼる（世界座標 x0,z0,x1,z1）
    if A.is_empty or A.area<1e4:print(S['id'],'収録範囲の外');continue
    b=A.bounds;o=[math.floor(b[0]*U),math.floor(b[1]*U)];pa=prep(A);N=Counter();rep={}
    rs=[r for r in ROADS if r.box[0]<b[2] and r.box[2]>b[0] and r.box[1]<b[3] and r.box[3]>b[1]]
    for r in rs:
        if r.ok is None:r.ok=surface(r)
    sf=[r for r in rs if r.ok];N['高架や掘割で使わない道']=len(rs)-len(sf)
    # ---- 舗装の面
    asp=[];paint=[];marks=[];own=[];cnt=Counter()
    for r in sf:
        for sec in r.sec:
            if sec['e']-sec['s']<.02:continue
            s=r.ss(sec['s'],sec['e']);off,bo=r.borders(sec,s)
            use=[(t0,t1,l) for l,t0,t1 in bo if l['type']!='none']
            if use:
                lo=np.min([np.minimum(a,c) for a,c,_ in use],0);hi=np.max([np.maximum(a,c) for a,c,_ in use],0);q=Polygon(np.r_[wpts(r,s,hi),wpts(r,s,lo)[::-1]]).buffer(0)
                if q.area>.05:asp.append(q);own.append((q,r))
            if r.junction!='-1':continue
            # 区画線：中央の線と、車線ごとの 外がわの線
            for l,t in([(sec['C'],off)] if sec['C'] else [])+[(l,t1) for l,_,t1 in bo]:
                for i,m in enumerate(l['marks']):
                    a=sec['s']+m['s'];e=sec['s']+l['marks'][i+1]['s'] if i+1<len(l['marks']) else sec['e'];cnt['線 '+m['type']+(' 仮' if m['weak'] else '')]+=e-a
                    if m['type']=='none' or e-a<.3:continue
                    u=np.unique(np.r_[a,s[(s>a+.05)&(s<e-.05)],e]);tt=np.interp(u,s,t);D=m['dash'] or ((5,5) if m['type']!='solid' else None)
                    marks.append((LineString(wpts(r,u,tt)),m['w'],1 if m['color']=='yellow' else 0,D if m['type']!='solid' else None,1 if m['weak'] else 0,r.id,l['id'],a if D else 0))
        for x in r.obj:
            n=x['name'];E,Nn=r.offset(x['s'],x['t']);h=float(r.at(x['s'])[2][0]+x['hdg']);E,Nn=float(E[0]),float(Nn[0]);x['E'],x['N'],x['h']=E,Nn,h
            w=lambda u,v,E=E,Nn=Nn,h=h:tuple(float(k) for k in G.en(E+u*math.cos(h)-v*math.sin(h),Nn+u*math.sin(h)+v*math.cos(h)))
            x['w']=w;x['P']=Point(w(0,0));x['poly']=[Polygon([w(*q) for q in c]).buffer(0) for c in x['out'] if len(c)>2]
            if n in('交差点の面','交差点の角'):asp+=x['poly']
            x['road']=r
    obj=[x for r in sf for x in r.obj if pa.contains(x['P'])]
    asp=unary_union([q.buffer(.04,join_style=2) for q in asp if q.area>0]).buffer(-.04,join_style=2).simplify(.05);full=asp;asp=asp.intersection(A)
    # 小さなすき間（0.6m2未満の穴）は うめる
    asp=unary_union([Polygon(p.exterior,[h for h in p.interiors if Polygon(h).area>.6]) for p in getattr(asp,'geoms',[asp]) if p.geom_type=='Polygon'])
    # 導流帯・誘導線・停止禁止：ぬる面。導流帯は ななめのしま
    for x in obj:
        for q in x['poly']:
            if x['name'] in('交差点内の誘導線','交差点内停止線（補助）'):paint.append(q)
            elif x['name'] in('導流帯','停止禁止部分'):
                c=q.centroid;R=q.length;a=x['h']+math.pi/4;st=[]
                for k in range(-int(R/1.0),int(R/1.0)+1):
                    m=(c.x-math.sin(a)*k*1.0,c.y-math.cos(a)*k*1.0);st.append(LineString([(m[0]-math.cos(a)*R,m[1]+math.sin(a)*R),(m[0]+math.cos(a)*R,m[1]-math.sin(a)*R)]).buffer(.225,cap_style=2))
                paint+=[q.intersection(unary_union(st)),q.boundary.buffer(.075)]
    paint=unary_union([p for p in paint if not p.is_empty]).intersection(asp) if paint else Polygon()
    # ---- 60きざみの升目に分けて 三角形にする（見えない升目は描かない）
    def tiles(g):
        T=[];x0,z0,x1,z1=g.bounds if not g.is_empty else (0,0,0,0);T0=60/U
        for i in range(int(x0//T0),int(x1//T0)+1):
            for j in range(int(z0//T0),int(z1//T0)+1):
                V,I=tri(g.intersection(box(i*T0,j*T0,(i+1)*T0,(j+1)*T0)))
                if I:T.append([enc(V,o),I])
        return T
    edge=[]                                                       # 縁石：舗装の外わく（範囲の切り口は 除く）
    for p in getattr(asp,'geoms',[asp]):
        p=shapely.geometry.polygon.orient(p)                         # 向きをそろえる：外がわは いつも 進む向きの 右（z が南なので）
        for ring in [p.exterior,*p.interiors]:
            g=LineString(ring.coords).difference(A.exterior.buffer(.3))
            if g.geom_type=='MultiLineString':g=shapely.line_merge(g,directed=True)
            edge+=[q for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString' and q.length>1]
    walk=asp.buffer(2.6,join_style=2,mitre_limit=2).difference(asp.buffer(.02)).intersection(A).simplify(.1)
    D=dict(v=1,id=S['id'],o=o,k=K,src=dict(name=META['title'],version=META['version'],date=META['date'],sha256=META['download']['sha256'],license=META['license']['id']),area=[round(v*U,2) for v in A.bounds])
    D['surf']=tiles(asp);D['walk']=tiles(walk);D['kerb']=[dl(simp(q.coords),o) for q in edge];D['paint']=tiles(paint)
    # 区画線 [太さcm, 色, 塗りcm, 間cm, 仮, 点…]
    D['line']=[]
    for g,w,c,dash,weak,_,_,_ in marks:
        if not pa.intersects(g):continue
        q=g if pa.contains(g) else g.intersection(A)
        for q in getattr(q,'geoms',[q]):
            if q.geom_type=='LineString' and q.length>.3:D['line'].append([round(w*100),c,*([round(v*100) for v in dash] if dash else [0,0]),weak,dl(simp(q.coords),o)])
    # 矢印・停止線・横断歩道・止まれ・ひし形：[x,z,向き(進む向き。1000分の1),長さcm,はばcm,…]
    rot=lambda x:round((math.atan2(*[(lambda a,b:(b[1]-a[1],b[0]-a[0]))(x['w'](0,0),x['w'](1,0))][0]))*1000)
    pos=lambda x:enc([x['w'](0,0)],o)
    def turn_at(x):
        r=x['road'];sec=next((q for q in r.sec if q['s']-1e-6<=x['s']<=q['e']+1e-6),r.sec[-1])
        for l,a,c in r.borders(sec,np.array([x['s']]))[1]:
            if min(a[0],c[0])-.3<=x['t']<=max(a[0],c[0])+.3 and l['type']=='driving':
                if bits(l['data'].get('kageyu:turn')):return bits(l['data']['kageyu:turn']),1
        m=re.search('「(.+?)」',x['data'].get('kageyu:note',''));return (sum(JA.get(k,0) for k in re.split('[・＋+、 ]+',m[1])) if m else 0),0
    D['arrow']=[];D['stop']=[];D['cross']=[];D['tomare']=[];D['dia']=[]
    for x in obj:
        n=x['name']
        if n=='矢印':
            k,s=turn_at(x);N['矢印の向きが不明']+=not k
            if k:D['arrow'].append([*pos(x),rot(x),k,s])
        elif n=='停止線':D['stop'].append([*pos(x),rot(x),round(x['len']*100),round(x['wid']*100)])
        elif n=='横断歩道':D['cross'].append([*pos(x),rot(x),round(x['len']*100),round(x['wid']*100)])
        elif n=='止まれ':D['tomare'].append([*pos(x),rot(x),round(x['len']*100)])
        elif n.startswith('横断歩道又は'):D['dia'].append([*pos(x),rot(x),round(x['len']*100)])
    # ---- 車線の網
    lanes=[]
    for f in F:
        if not f['ok'] or f['p'].get('closed') or f['p'].get('facility'):continue
        g=LineString(f['P'])
        if not pa.intersects(g):continue
        if f['p']['type']=='access':N['使わない出入口（駐車場など）']+=1;continue
        if pa.contains(g):lanes.append(f);continue
        if f['p']['type']!='lane':continue
        # 範囲のはしをまたぐ車線は はしで切る。切った所は 今の道路と つなぐ口になる
        for n,q in enumerate(getattr(g.intersection(A),'geoms',[g.intersection(A)])):
            if q.geom_type!='LineString' or q.length<3:continue
            c=np.array(q.coords);p=dict(f['p'],id=f"{f['p']['id']}|{n}",left=None,right=None)
            if np.hypot(*(c[0]-f['P'][0]))>.01:p['from']=p['id']+'s';p['from_state']='cut'
            if np.hypot(*(c[-1]-f['P'][-1]))>.01:p['to']=p['id']+'e';p['to_state']='cut'
            lanes.append(dict(f,p=p,P=c))
    nid={};ids={f['p']['id']:i for i,f in enumerate(f2 for f2 in lanes)};node=lambda v:nid.setdefault(v,len(nid))
    # 端のずれ（配布データの説明では 最大2m）：車線の端を正しい点とし、つなぎ線の方を なめらかに寄せる
    end={}
    for f in lanes:
        if f['p']['type']=='lane':end.setdefault(f['p']['from'],f['P'][0]);end.setdefault(f['p']['to'],f['P'][-1])
    gap=[]
    for f in lanes:
        P=f['P'];s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];T=max(s[-1],.01);a=end.get(f['p']['from'],P[0])-P[0];c=end.get(f['p']['to'],P[-1])-P[-1];gap+=[float(np.hypot(*a)),float(np.hypot(*c))]
        if f['p']['type']!='lane' and len(P)>1:
            k=s/T;k=k*k*(3-2*k);f['P']=P+a*(1-k)[:,None]+c*k[:,None]
    J=defaultdict(list)
    for f in lanes:
        if f['p']['type']=='connector' and f['p'].get('junction'):J[f['p']['junction']].append(ids[f['p']['id']])
    jn={k:i for i,k in enumerate(J)};rows_=[]
    for f in lanes:
        p=f['p'];arrow=sum(JA.get(k,0) for k in(p.get('arrow') or []));t={'through':1,'left':2,'right':4}.get(p.get('turn'),0)
        kind={'lane':0,'connector':1,'access':2}[p['type']];flag=(1 if p.get('from_state')=='lane_change' else 0)|(2 if p.get('to_state')=='lane_change' else 0)|(4 if p.get('source')=='assumed' else 0)|(8 if p.get('from_state')=='cut' else 0)|(16 if p.get('to_state')=='cut' else 0)
        # [種類, 始点, 終点, 左どなり, 右どなり, 矢印（つなぎ線は曲がる向き）, 速さ, はばcm, 印（1=途中で生まれる 2=途中で消える 4=つながりは仮）, 交差点, 点…]
        rows_.append([kind,node(p['from']),node(p['to']),ids.get(p.get('left'),-1),ids.get(p.get('right'),-1),arrow if kind==0 else t,p.get('speed_kmh') or 0,round((p.get('width') or 3)*100),flag,jn.get(p.get('junction'),-1),dl(simp(f['P'],.04),o)])
    D['lanes']=rows_
    # 交差点：[x,z,信号,基準の向き（度）]。どの線どうしが ぶつかるかは 走らせる時に 形から調べる
    def hd(P,e):a,b=(P[-2],P[-1]) if e else (P[0],P[1]);return math.atan2(b[1]-a[1],b[0]-a[0])
    D['junc']=[]
    for k,m in J.items():
        C=np.mean([lanes[i]['P'].mean(0) for i in m],0);ln={i:LineString(lanes[i]['P']) for i in m}
        r=max(12,max(np.hypot(*(lanes[i]['P']-C).T).max() for i in m)+8);sg=any(np.hypot(*(q-C))<r for q in SIG)
        v=Counter();[v.update({round(math.degrees(hd(lanes[i]['P'],0))%180/15)%12:ln[i].length}) for i in m if lanes[i]['p'].get('turn')=='through'];ax_=v.most_common(1)[0][0]*15 if v else 0
        D['junc'].append([*enc([C],o),1 if sg else 0,ax_])
    # 右左折専用レーン：矢印が 曲がる向きだけの車線を さかのぼり、途中で生まれた点（または交差点の出口）を 始まりとする
    into=defaultdict(list);[into[r[2]].append(i) for i,r in enumerate(rows_) if r[0]==0];bays=[]
    for i,r in enumerate(rows_):
        if r[0] or not r[5] or r[5]&1:continue
        q=i;LN=0;seen=set()
        while q not in seen:
            seen.add(q);LN+=LineString(lanes[q]['P']).length
            if rows_[q][8]&1:break
            n=[j for j in into[rows_[q][1]] if not rows_[j][5]&1 or rows_[j][5]==0]
            if len(n)!=1:break
            q=n[0]
        if not any(x[0]==q for x in bays):bays.append([q,i,round(LN*10),rows_[q][8]&1])
    D['bay']=bays
    # ---- 今の道路（Overture）のうち 置きかえる番号
    if arg('--geo'):
        g=json.load(open(arg('--geo')+'/'+S['id']+'.json'));M=prep(full.buffer(1.5));dup=[];of=[];T=STRtree([q for q,_ in own]);cmpn=Counter();inn=0
        cov=[];extra=[];fe=[];cut=0
        # 範囲のはしをまたぐ道は 外に出ている分だけ 残す（row の点の列を 切りなおす）。返り値は [[点…],始まりが切り口,終わりが切り口]
        def outside(P,dim):
            s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,[0,dim-1]],axis=0).T))];ls=LineString(P[:,[0,dim-1]]/U);h=ls.difference(A);o=[]
            for q in getattr(h,'geoms',[h]):
                if q.geom_type!='LineString' or q.length<4:continue
                a,b=sorted(ls.project(Point(c))*U for c in(q.coords[0],q.coords[-1]));u=np.r_[a,s[(s>a+.02)&(s<b-.02)],b];o.append([np.c_[[np.interp(u,s,P[:,k]) for k in range(dim)]].T,a>.05,b<s[-1]-.05])
            return o
        for i,r in enumerate(g['roads']):
            P=np.array(r[8]).reshape(-1,3)[:,[0,2]]/U;ls=LineString(P);n=max(2,int(ls.length/3)+1);q=[ls.interpolate(k/(n-1),normalized=True) for k in range(n)];a=[v for v in q if pa.contains(v)]
            if r[2] in(0,7) or not a:continue
            f_=sum(M.contains(v) for v in a)/len(a);inn+=1
            if f_>=.6:
                cov.append(i)
                if len(a)<n:
                    for Q,c0,c1 in outside(np.array(r[8]).reshape(-1,3),3):
                        q=list(r);cut+=1
                        if c0:q[0]=f'x{i}a{cut}'
                        if c1:q[1]=f'x{i}b{cut}'
                        q[8]=[round(float(v),3) for v in Q.ravel()];extra.append(q)
            elif f_<.6:cmpn[r[2]]+=1
        # 地面の帯（farRoads）と 横断歩道も同じ扱い
        def over(P):
            ls=LineString(P);n=max(2,int(ls.length/3)+1);q=[ls.interpolate(k/(n-1),normalized=True) for k in range(n)];return sum(pa.contains(v) and M.contains(v) for v in q)/max(1,sum(pa.contains(v) for v in q))>=.6
        fo=[i for i,r in enumerate(g['farRoads']) if over(np.array(r[2]).reshape(-1,2)/U)]
        for i in fo:
            for Q,_,_ in outside(np.array(g['farRoads'][i][2]).reshape(-1,2),2):fe.append([*g['farRoads'][i][:2],[round(float(v),2) for v in Q.ravel()]])
        D['cover']=dict(n=len(g['roads']),sum=round(sum(r[8][0]+r[8][2] for r in g['roads']),1),roads=cov,extra=extra,far=fo,farExtra=fe,cross=[i for i,c in enumerate(g['cross']) if over(np.array([c[:2],c[2:4]])/U)])
        rep['置きかえる道']=f'{len(cov)}/{inn}（範囲の中の 車の道）';rep['Kageyuに無く 今のまま残す道（種類:数）']=dict(cmpn)
    if arg('--name'):D['id']=S['id']+arg('--name')
    t=json.dumps(D,separators=(',',':'),ensure_ascii=False);open(f"{OUT}/{D['id']}.json",'w').write(t)
    import gzip
    rep|={'区間':D['id'],'KB':round(len(t)/1024),'gzipKB':round(len(gzip.compress(t.encode(),9))/1024),'舗装m2':round(asp.area),'三角形':sum(len(i)//3 for k in('surf','walk','paint') for _,i in D[k]),'車線':sum(r[0]==0 for r in rows_),'つなぎ線':sum(r[0]==1 for r in rows_),'つなぎ線のうち仮':sum(r[0]==1 and r[8]&4>0 for r in rows_),'交差点':len(D['junc']),'信号つき':sum(j[2] for j in D['junc']),'専用レーン':len(bays),'うち途中から始まる':sum(x[3] for x in bays),'専用レーンの長さm':sorted(x[2]/10 for x in bays)[len(bays)//2] if bays else 0,**{k:len(D[k]) for k in('arrow','stop','cross','tomare','dia','line')},'仮の線':sum(x[4] for x in D['line']),'端のずれm 中央/最大':[round(float(np.median(gap)),3),round(max(gap),2)],**N}
    print(json.dumps(rep,ensure_ascii=False));index.append({'id':D['id'],'area':D['area'],'bytes':len(t)})
if not arg('--name'):json.dump(dict(v=1,src=dict(name=META['title'],version=META['version'],date=META['date'],license=META['license'],credit=META['credit']),sections=index),open(OUT+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
