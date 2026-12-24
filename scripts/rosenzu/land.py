# 陸の形（海と陸を ぬりわけるため）：1都3県ととなりの県の 行政区域をあわせて、地図の四角で切りとる
import json,math,sys,glob
from shapely.geometry import shape,box,Polygon,MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
F=sys.argv[1]; d=json.load(open(F))
W,N=138.9,36.35; LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
RW,RH=d['size']
polys=[]
for c in ['08','09','10','11','12','13','14','19','22']:
  g=json.load(open(glob.glob(f'raw/n03_{c}/N03-*_{c}.geojson')[0]))
  for f in g['features']:
    s=shape(f['geometry'])
    if not s.is_valid: s=s.buffer(0)
    polys.append(s)
u=unary_union(polys)
# 経緯度 → 地図の単位（10m）
u=affinity.affine_transform(u,[KX/10,0,0,-KY/10,-W*KX/10,N*KY/10])
u=u.intersection(box(-1500,-1500,RW+1500,RH+1500))
# 川や湖の水面（water.py で作ったもの）を ぬく
import os,pickle
if os.path.exists('water.pkl'): u=u.difference(pickle.load(open('water.pkl','rb')))
u=u.simplify(2.5)
parts=[p for p in (u.geoms if hasattr(u,'geoms') else [u]) if isinstance(p,Polygon) and p.area>300]
def ring(r): return [[round(x),round(y)] for x,y in r.coords][:-1]
out=[]
for p in parts:
  out.append(ring(p.exterior))
  out+= [ring(h) for h in p.interiors if Polygon(h).area>300]
d['land']=[[v for q in r for v in q] for r in out if len(r)>2]
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'))
print('parts',len(parts),'rings',len(d['land']),'points',sum(len(r)//2 for r in d['land']))
