"""大横川親水公園を 地図の線から作る（第35版）：venv/bin/python scripts/sobu/park.py <fetch.py の作業フォルダ>
Overture Maps（OpenStreetMap 由来）の 公園の外わく・小川・池・遊歩道・階段・コートの線を使い、geo29/midori.json に
  park34  面（重ならないように切り分けた三角形）と 置く物（岩・藤棚・ベンチ・柵・遊具など）
  tree    公園の木（4番目の値が 34）
を書く。build.mjs で midori.json を作り直したら もう一度動かす（何回動かしても同じ結果）。
岩・木・ベンチの1つずつの位置、噴水と遊具の形、舗装の色は推定。"""
import json,math,os,random,sys
import numpy as np,shapely,mapbox_earcut as earcut
from shapely.geometry import shape,Polygon,LineString,Point,box
from shapely.ops import unary_union
W=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));APP=os.path.join(H,'../../sobu-drive');L=json.load(open(H+'/line.json'))
(ox,oy),(mx,mz),U=L['origin'],L['metresPerDegree'],L['unitsPerMetre'];R=random.Random(34)
world=lambda g:shapely.transform(shape(g),lambda p:np.c_[(p[:,0]-ox)*mx*U,(oy-p[:,1])*mz*U])
F={k:[(world(q['geometry']),q['properties']) for q in json.load(open(f'{W}/ov/{k}.geojson'))['features']] for k in('land_use','water','segment','infrastructure')}
name=lambda p:(p.get('names')or{}).get('primary')
P=next(g for g,p in F['land_use'] if name(p)=='大横川親水公園')
cls=lambda k,*c:[g for g,p in F[k] if p.get('class') in c and g.intersects(P)]
# ---- 車道（橋）は 公園の面から のぞく
M=json.load(open(APP+'/geo29/midori.json'));road=[]
for l in json.load(open(APP+'/town29/kinshicho-ground.json'))['layers']:
    if l['color']!=0x53595b:continue
    g=json.load(open(APP+'/town29/kinshicho-ground.json'));v=np.array(l['v']).reshape(-1,2)/g['scale']+[g['x0'],g['z0']]
    for t in np.array(l['i']).reshape(-1,3):
        q=Polygon(v[t])
        if q.area>1e-5 and q.intersects(P):road.append(q)
for r in M['roads']:
    if 0<r[2]<7:
        q=LineString([(r[8][i],r[8][i+2]) for i in range(0,len(r[8]),3)]).buffer(max(r[3],min(r[9] or 0,r[3]+1.3)),cap_style='flat') if len(r[8])>3 else None
        if q and q.intersects(P) and (q.bounds[1]<-112 or q.bounds[3]>148):road.append(q)
road=unary_union(road).buffer(.02);area=P.difference(road)
foot=[g for g in cls('segment','footway','path','cycleway')];steps=cls('segment','steps');band=lambda z0,z1:box(700,z0,800,z1)
ring=lambda x,z,r:Point(x,z).buffer(r,32)
# ---- 面（上の物から順に 切り取る）
stream=unary_union([g if g.geom_type!='LineString' else Polygon(g.coords) if g.is_closed else g.buffer(.18) for g in cls('water','ditch','river') if g.length<400]).buffer(.05).intersection(P)
pond=ring(758.75,34.7,.95);bed=[ring(758.6,32.35,.55),ring(758.95,36.95,.55)]
courts=[g for g in cls('land_use','pitch') if g.bounds[1]>85];spray=next(g for g in cls('land_use','recreation_ground') if g.bounds[1]>100);plaza=next(g for g in cls('land_use','recreation_ground') if g.bounds[1]<0)
lawn=Polygon([(759.35,58),(762.35,57.95),(762.6,66.2),(759.75,66.35)]).buffer(-.25).buffer(.35)
path=unary_union([g.buffer(.3,cap_style='square') for g in foot]);stair=unary_union([g.buffer(.3,cap_style='flat') for g in steps])
cobble=band(-300,-24)                      # 花紅葉より北：石だたみの遊歩道と 緑
brick=band(-24,56);south=band(56,150)
Z=[('water',stream.union(pond)),('bed',unary_union(bed)),('court',unary_union(courts)),('spray',spray),('lawn',lawn),('stair',stair),
 ('courtside',unary_union(courts).buffer(.45)),
 ('cobble',path.intersection(cobble)),('sand',plaza.union(band(126,150))),
 ('brick',path.buffer(.25).intersection(band(-24,18)).union(band(22,56))),('pave',band(56,85).union(path.buffer(.35).intersection(south))),
 ('grass',P)]
COL=dict(bed=0x5d7f48,court=0x3f7f58,spray=0x5fa3a8,lawn=0x6a8250,stair=0xa9a59c,cobble=0xb0a590,sand=0xb9ae98,brick=0x9f8b7e,pave=0xa39e96,courtside=0xa06f5c,grass=0x67784f)
layers=[];left=area;got={}
def tri(g):
    V=[];I=[]
    for q in(getattr(g,'geoms',[g])):
        if q.geom_type!='Polygon' or q.area<.004:continue
        q=q.simplify(.015);rings=[np.array(r.coords)[:-1] for r in(q.exterior,*q.interiors) if len(r.coords)>3]
        v=np.concatenate(rings);e=np.cumsum([len(r) for r in rings]).astype(np.uint32);o=len(V);V+=v.tolist();I+=[int(i)+o for i in earcut.triangulate_float64(v,e)]
    return [round(c*100) for p in V for c in p],I
for k,g in Z:
    g=g.intersection(left);got[k]=g;left=left.difference(g);v,i=tri(g)
    if i:layers.append({'k':k,'c':COL.get(k,0),'v':v,'i':i})
green=got['grass'].union(got['bed']);rail=unary_union([g for g in cls('segment','standard_gauge')]).buffer(2.9)
# ---- 置く物
r2=lambda *a:[round(v,2) for v in a];rocks=[];shrub=[];bench=[];lamp=[];tree=[]
def along(g,step,f):
    for l in(getattr(g,'geoms',[g])):
        if l.length<.2:continue
        s=R.random()*step
        while s<l.length:
            a,b=l.interpolate(s),l.interpolate(min(l.length,s+.05));f(a.x,a.y,math.atan2(b.y-a.y,b.x-a.x));s+=step*(.7+.6*R.random())
water=got['water'];natural=water.intersection(band(-300,-24))
for q in getattr(natural,'geoms',[natural]):
    if q.geom_type=='Polygon' and q.area>.02:along(q.exterior,.26,lambda x,z,a:rocks.append(r2(x+R.uniform(-.07,.07),z+R.uniform(-.07,.07),R.choice([.14,.19,.25,.32,.42]),R.random()*6.28)) if area.contains(Point(x,z)) else None)
bldg=[Polygon(list(zip(b[3][::2],b[3][1::2]))).buffer(.25) for b in M['far'] if abs(b[3][0]-755)<40];bldg=unary_union([b for b in bldg if b.is_valid and b.intersects(P)])
def scatter(g,gap,n,out,make,keep=()):
    a=g.bounds
    if g.is_empty:return
    pts=list(keep)
    for _ in range(n):
        x,z=R.uniform(a[0],a[2]),R.uniform(a[1],a[3])
        if g.contains(Point(x,z)) and all(abs(x-p[0])>gap or abs(z-p[1])>gap or math.hypot(x-p[0],z-p[1])>gap for p in pts[-400:]):pts.append((x,z));out.append(make(x,z))
free=green.difference(unary_union([path.buffer(.12),water.buffer(.2),bldg,rail,road.buffer(.35)]))
old=[(t[0],t[2]) for t in M['tree'] if len(t)<4 and Point(t[0],t[2]).within(P)]
scatter(free,1.15,9000,tree,lambda x,z:[*r2(x),0,*r2(z),34],old);scatter(free,.5,5000,shrub,lambda x,z:r2(x,z,R.choice([.22,.28,.36])),[(t[0],t[2]) for t in tree])
# 広場と芝生のまわり：両がわの植えますに 木を並べる
side=P.buffer(-.75).exterior;plant=[]
def row(x,z,a):
    p=Point(x,z)
    if (18<z<47 or 62<z<76 or -20<z<14) and not road.buffer(.5).contains(p) and not rail.contains(p) and not water.buffer(.3).contains(p) and not bldg.contains(p):plant.append(r2(x,z));tree.append([*r2(x),0,*r2(z),34])
along(side,1.9,row)
for b in bed:tree.append([*r2(b.centroid.x),0,*r2(b.centroid.y),34])
noseat=unary_union([got['brick'],got['sand'],unary_union(courts).buffer(.6),spray.buffer(.2)])
def seat(x,z,a):
    for s in(1,-1):
        X,Z=x-math.sin(a)*.42*s,z+math.cos(a)*.42*s
        if area.buffer(-.1).contains(Point(X,Z)) and not path.contains(Point(X,Z)) and not water.buffer(.15).contains(Point(X,Z)) and not noseat.contains(Point(X,Z)):bench.append(r2(X,Z,-a));return
for g in foot:
    if g.length>2.5:
        along(g.intersection(P),6.5,seat)
        along(g.intersection(P),7.5,lambda x,z,a:lamp.append(r2(x-math.sin(a)*.36,z+math.cos(a)*.36)) if area.contains(Point(x-math.sin(a)*.36,z+math.cos(a)*.36)) and not unary_union([*courts,spray]).buffer(.5).contains(Point(x-math.sin(a)*.36,z+math.cos(a)*.36)) and not water.buffer(.1).contains(Point(x-math.sin(a)*.36,z+math.cos(a)*.36)) and not any(math.hypot(x-l[0],z-l[1])<3.5 for l in lamp) else None)
ringxy=lambda g:[round(v,2) for p in g.simplify(.03).exterior.coords for v in p]
bridges=[[round(v,2) for p in g.coords for v in p] for g,p in F['infrastructure'] if p.get('class')=='bridge' and g.geom_type=='LineString' and g.length<4 and g.within(area) and g.intersects(water.buffer(.4))]
M['park34']=dict(layers=layers,rocks=rocks,shrub=shrub,bench=bench,lamp=lamp,plant=plant,bridges=bridges,
 rim=[ringxy(pond),*map(ringxy,bed),*[ringxy(q) for q in getattr(water.intersection(band(-24,150)),'geoms',[water.intersection(band(-24,150))]) if q.area>.3 and not q.intersects(pond)]],
 court=[ringxy(c.minimum_rotated_rectangle) for c in courts],fence=[ringxy(c.buffer(.4,join_style='mitre')) for c in courts],spray=ringxy(spray),
 stairs=[[round(v,2) for p in g.coords for v in p] for g in steps if g.within(P.buffer(.5)) and g.length>.15],
 # 藤棚：PLATEAU の建物 774・775（平たい箱になっていた）と同じ場所の 外わく。town29.js で 箱の方は描かない
 pergola=[[[756.6,31.24],[756.49,34.73],[757.11,37.76]],[[760.96,31.38],[760.9,32.95],[761.1,34.7],[760.9,37.8]]],
 pond=r2(758.75,34.7),play=r2(750.1,-5.6))
M['tree']=[t for t in M['tree'] if len(t)<4]+tree
M['parks']=[p for p in M['parks'] if not(len(p[1])>300 and 725<min(p[1][::2])<735 and max(p[1][1::2])<145)]
json.dump(M,open(APP+'/geo29/midori.json','w'),separators=(',',':'),ensure_ascii=False)
print({k:round(g.area,1) for k,g in got.items()},'三角形',sum(len(l['i'])//3 for l in layers),'岩',len(rocks),'木',len(tree),'低木',len(shrub),'ベンチ',len(bench),'灯',len(lamp),'小橋',len(bridges),'階段',len(M['park34']['stairs']),'KB',os.path.getsize(APP+'/geo29/midori.json')//1024)
