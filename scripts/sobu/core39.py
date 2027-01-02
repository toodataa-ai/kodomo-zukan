"""秋葉原の中心部（±120.4）の道路面を 国の都市データから作り直す（第39版）
  <作業フォルダ>/../venv/bin/python scripts/sobu/core39.py <作業フォルダ>
入力：PLATEAU 道路 LOD1/LOD2（車道・歩道・島）、Overture の水面、前の小物 street15.json
出力：sobu-drive/core39.bin（gzip。1行10個＝色と三角形の3点。roads15.bin と同じ形）と core39-street.json
白線・横断歩道・信号・車は ほかの町と同じ streets29.js が作る。建物・駅・店は さわらない
"""
import gzip,json,math,os,sys
import numpy as np,mapbox_earcut as earcut
from shapely.geometry import Point,Polygon,box
from shapely.ops import nearest_points,unary_union
from shapely import set_precision,prepare,contains_xy
HERE=os.path.dirname(os.path.abspath(__file__));APP=os.path.join(HERE,'../../sobu-drive');H=120.4
import fetch
fetch.LINE['towns']=[{'id':'core','x':[-H,H],'z':[-H,H],'wards':['13101','13106','13102'],'station':[0,0]}]
sys.argv=[sys.argv[0],sys.argv[1],'core']
import town
polys=town.polys
full,walk,isle,car,water=town.surfaces()
ROAD,WALK,ISLE,CURB,CAP,TILE=0x444b51,0xb6b1a7,0x6f7d5c,0x949691,0xddd9cb,0xd7ac4a
clean=lambda g,s=.01:set_precision(g.simplify(s),.005)
# 細かすぎる島・歩道のかけらは 車道にもどす
big=lambda g,a:unary_union([p for p in polys(g) if p.area>a]) if not g.is_empty else g
walk=big(clean(walk),.12);isle=big(clean(isle),.05).difference(walk);car=big(clean(full.union(car)),.05).difference(walk).difference(isle)
out=[]
def flat(g,c,y):
    n=0
    for p in polys(g):
        if p.area<.01:continue
        rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors if Polygon(r).area>.003]
        pts=np.array([v[:2] for r in rings for v in r]);ends=np.cumsum([len(r) for r in rings]).astype(np.uint32)
        for a,b,d in earcut.triangulate_float64(pts,ends).reshape(-1,3):
            out.append([c,pts[a][0],y,pts[a][1],pts[b][0],y,pts[b][1],pts[d][0],y,pts[d][1]]);n+=1
    return n
lines=lambda g:[g] if g.geom_type in('LineString','LinearRing') else [q for p in getattr(g,'geoms',[]) for q in lines(p)]
side=car.buffer(.03)
def curb(g,y):
    for p in polys(g):
        for r in [p.exterior,*p.interiors]:
            for l in lines(r.intersection(side)):
                for (a,b,*_),(c,d,*_) in zip(l.coords,l.coords[1:]):
                    if math.hypot(c-a,d-b)<.004:continue
                    for s in((a,b,c,d),(c,d,a,b)):
                        x,z,u,v=s;out.append([CURB,x,.001,z,u,.001,v,u,y,v]);out.append([CURB,x,.001,z,u,y,v,x,y,z])
n={'車道':flat(car,ROAD,.002),'歩道':flat(walk,WALK,.041),'島':flat(isle,ISLE,.041)}
curb(walk,.041);curb(isle,.041)
n['縁石の上']=flat(walk.union(isle).intersection(car.buffer(.045)),CAP,.045)
# 黄色い点字ブロック：車道から 約1.9m 内がわの 広い歩道
wide=walk.buffer(-.34).buffer(.36).intersection(walk)
edge=car.buffer(.44,join_style=2).boundary.intersection(wide.buffer(-.1))
n['点字ブロック']=flat(unary_union([l.simplify(.03).buffer(.036,cap_style=2) for l in lines(edge) if l.length>2.4]).intersection(walk),TILE,.043)
# 小物：車道の中のマンホールは残す。排水口は いちばん近い縁石へ、街灯と車止めは 歩道の車道寄りへ
lids,drains,lights,posts=json.load(open(APP+'/street15.json'));kb=walk.union(isle).boundary.intersection(side)
prepare(car);prepare(walk)
def near(x,z,far):
    q=nearest_points(Point(x,z),kb)[1];d=math.hypot(q.x-x,q.y-z)
    if d>far:return None
    w=np.array([[math.cos(a),math.sin(a)] for a in np.arange(0,2*math.pi,math.pi/12)])
    c=sum((v for v in w if contains_xy(car,q.x+v[0]*.12,q.y+v[1]*.12)),np.zeros(2));l=np.hypot(*c)      # 車道の方
    return None if l<1 else (q.x,q.y,c[0]/l,c[1]/l)
def seat(rows,far,back,gap,f):
    done,o=[],[]
    for r in rows:
        k=near(r[0],r[1],far)
        if not k:continue
        x,z,cx,cz=k;X,Z=x-cx*back,z-cz*back
        if back>0 and not contains_xy(walk,X,Z) or any(math.hypot(X-a,Z-b)<gap for a,b in done):continue
        done.append((X,Z));o.append([round(v,4) for v in f(X,Z,cx,cz)])
    return o
new=[[r for r in lids if contains_xy(car,r[0],r[1])],seat(drains,2.6,-.06,1.2,lambda x,z,a,b:[x,z,-b,a]),
     seat(lights,2.6,.14,3.2,lambda x,z,a,b:[x,z,-b,a,1]),                         # 腕は s*(v,-u) の方へ出る
     seat(posts,2,.12,.45,lambda x,z,a,b:[x,z])]
for x,z,u,v,s in new[2][:40]:assert not contains_xy(walk,x+s*v*.3,z-s*u*.3),'街灯の腕が 車道の方を向いていない'
b=np.array(out,'<f4').tobytes();open(APP+'/core39.bin','wb').write(gzip.compress(b,9,mtime=0))
json.dump(new,open(APP+'/core39-street.json','w'),separators=(',',':'))
print(n,'三角形',len(out),'KB',os.path.getsize(APP+'/core39.bin')//1024);print('小物 前→後',[(len(a),len(b)) for a,b in zip((lids,drains,lights,posts),new)])
