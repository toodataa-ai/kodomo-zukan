"""変換した車線データが 使えるかを調べる：python3 scripts/sobu/kageyu/verify.py <版フォルダ> <変換後の区間.json> <同じ区間の geo29 の .json> [--json 出力]
  座標：配布元の 別ファイル（車線の GeoJSON）と、変換後の車線を くらべる（同じ元から出た2つの形。ずれ＝変換の誤り）
  重ね：今の道路（Overture）の中心線・横断歩道・PLATEAU の建物と 合うか（別々の資料どうし。位置の目安）
  つながり：車線の行き先が無い・向きが急に変わる・右折と左折の取りちがえ
合否の基準は LIMIT。ひとつでも外れたら 終了番号1（その区間は 今の道路のまま使う）"""
import json,math,sys
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString,Point,Polygon,shape
from shapely.ops import unary_union
from common import Geo,line
LIMIT={'座標のずれ 99%(m)':.1,'中心線が車道の中 %以上':92,'建物との重なり %以下':1.5,'行き先のない車線 %以下':12,'つなぎ目の段差 99%(m)':.3,'つなぎ目の折れが 元データより増えた分(度)':2,'曲がる向きの取りちがえ %以下':1}
M=.235
def dec(a,o,k):
    p=np.array(a,float).reshape(-1,2).cumsum(0)/k;return p+np.array(o)
if __name__=='__main__':
    V,F,G=[a for a in sys.argv[1:] if a[:2]!='--'][:3];d=json.load(open(F));g=json.load(open(G));src=json.load(open(V+'/lanes.geojson'));o,k=d['o'],d['k'];A=d['area'];L=line();R={}
    lon0,lat0=L['origin'];mx,mz=L['metresPerDegree'];U=L['unitsPerMetre'];W=lambda c:((c[0]-lon0)*mx*U,(lat0-c[1])*mz*U)
    P=[dec(r[10],o,k) for r in d['lanes']]
    S=[LineString([W(c) for c in f['geometry']['coordinates']]) for f in src['features'] if f['properties']['type'] in('lane','connector')];T=STRtree(S)
    e=[]
    for p in P:
        for q in(p[0],p[len(p)//2],p[-1]):
            i=T.nearest(Point(q));e.append(S[i].distance(Point(q))/U)
    R['座標のずれ 99%(m)']=round(float(np.percentile(e,99)),3)
    surf=[];
    for v,t in d['surf']:
        v=np.array(v,float).reshape(-1,2)/k+np.array(o)
        for i in range(0,len(t),3):
            q=Polygon([v[t[i]],v[t[i+1]],v[t[i+2]]])
            if q.area>1e-6:surf.append(q)
    road=unary_union([q.buffer(.002) for q in surf])
    inside=n=0;dist=[]
    hit=[v for v in d['cover']['roads']]
    for i in hit:
        r=g['roads'][i];c=np.array(r[8]).reshape(-1,3)[:,[0,2]]
        if r[2]>5:continue
        for q in c[1:-1:2]:
            if A[0]<q[0]<A[2] and A[1]<q[1]<A[3]:
                n+=1;x=road.distance(Point(q));inside+=x==0;dist.append(x/U)
    R['中心線が車道の中 %以上']=round(inside/max(1,n)*100,1);R['中心線の点']=n;R['中心線が外れた距離 99%(m)']=round(float(np.percentile(dist,99)),2)
    B=[Polygon(np.array(b[3]).reshape(-1,2)).buffer(0) for b in g['far'] if len(b[3])>=6 and b[2]<1];over=sum(b.intersection(road).area for b in B if b.intersects(road));R['建物との重なり %以下']=round(over/road.area*100,2);R['建物']=len(B)
    C=[((a[0]+a[2])/2,(a[1]+a[3])/2) for a in g['cross']];K=[Point(o[0]+c[0]/k,o[1]+c[1]/k) for c in d['cross']];Q=STRtree(K)
    near=[K[Q.nearest(Point(c))].distance(Point(c))/U for c in C if A[0]<c[0]<A[2] and A[1]<c[1]<A[3]]
    R['横断歩道（今の地図→Kageyu）中央(m)']=round(float(np.median(near)),2);R['横断歩道 10m以内 %']=round(float(np.mean(np.array(near)<10))*100,1)
    out={};
    for i,r in enumerate(d['lanes']):out.setdefault(r[1],[]).append(i)
    lanes=[i for i,r in enumerate(d['lanes']) if r[0]==0];dead=[i for i in lanes if not out.get(d['lanes'][i][2]) and not d['lanes'][i][8]&18]
    R['行き先のない車線 %以下']=round(len(dead)/len(lanes)*100,1);gap=[];kink=[];bad=turns=0
    u=lambda a,b:(b-a)/max(1e-9,np.hypot(*(b-a)))
    for i,r in enumerate(d['lanes']):
        for j in out.get(r[2],[]):
            p,q=P[i],P[j];gap.append(np.hypot(*(p[-1]-q[0]))/U);a,b=u(p[-2],p[-1]),u(q[0],q[1]);kink.append(math.degrees(math.acos(max(-1,min(1,float(a@b))))))
        if r[0]==1 and r[5] in(2,4):
            a,b=u(P[i][0],P[i][1]),u(P[i][-2],P[i][-1]);t=math.atan2(a[0]*b[1]-a[1]*b[0],a@b);turns+=1;bad+=(t>.35 if r[5]==2 else t<-.35)
    R['つなぎ目の段差 99%(m)']=round(float(np.percentile(gap,99)),3);FS=[(f['properties'],np.array([W(c) for c in f['geometry']['coordinates']])) for f in src['features'] if f['properties']['type'] in('lane','connector')];fo={}
    for q,c in FS:fo.setdefault(q['from'],[]).append(c)
    base=[math.degrees(math.acos(max(-1,min(1,float(u(c[-2],c[-1])@u(w[0],w[1])))))) for q,c in FS for w in fo.get(q['to'],[])]
    R['つなぎ目の折れ 99%(度) 元データ→変換後']=[round(float(np.percentile(v,99)),1) for v in(base,kink)];R['つなぎ目の折れが 元データより増えた分(度)']=round(max(0,float(np.percentile(kink,99)-np.percentile(base,99))),1);R['曲がる向きの取りちがえ %以下']=round(bad/max(1,turns)*100,2)
    # 車線の数：今の作り方（幅を 3.15m で割る）と くらべる（道の まん中で 横に線を引いて、向きの合う車線を 数える）
    LT=STRtree([LineString(P[i]) for i in lanes]);same=cnt=0;diff={}
    for i in hit:
        r=g['roads'][i];c=np.array(r[8]).reshape(-1,3)[:,[0,2]]
        if r[2]>4 or len(c)<4:continue
        m=len(c)//2;q=c[m]
        if not(A[0]<q[0]<A[2] and A[1]<q[1]<A[3]):continue
        t=u(c[m-1],c[m+1]);N=np.array([t[1],-t[0]]);z=r[3]+.6;cut=LineString([q-N*z,q+N*z]);have=0
        for j in LT.query(cut):
            l=LineString(P[lanes[j]])
            if l.intersects(cut):
                w=P[lanes[j]];a=u(w[0],w[-1]);have+=float(a@t)>.7 or (not r[4] and float(a@t)<-.7)
        if not have:continue
        guess=max(1,int((2*r[3] if r[4] else r[3])/.74))*(1 if r[4] else 2);cnt+=1;same+=guess==have;diff[have-guess]=diff.get(have-guess,0)+1
    R['車線数：今の推定と同じ %']=round(same/max(1,cnt)*100,1);R['車線数：くらべた道']=cnt;R['車線数の差（Kageyu−今の推定：道の数）']={str(a):b for a,b in sorted(diff.items())}
    ok={k:(R[k]>=v if '以上' in k else R[k]<=v) for k,v in LIMIT.items()};R['合否']={k:('合格' if v else '不合格') for k,v in ok.items()}
    s=json.dumps(R,ensure_ascii=False,indent=1);print(s)
    if '--json' in sys.argv:open(sys.argv[sys.argv.index('--json')+1],'w').write(s)
    sys.exit(0 if all(ok.values()) else 1)
