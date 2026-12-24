# 川や湖の水面（OpenStreetMap）を まとめて water.geojson 相当（地図の単位）にする
import json,math,sys,glob
from shapely.geometry import Polygon,LineString,MultiPolygon,box
from shapely.ops import unary_union,polygonize,linemerge
from shapely import affinity
W,N=138.9,36.35; LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
polys=[];seen=set()
for fn in sorted(glob.glob(sys.argv[1]+'/w_*.json')):
  for e in json.load(open(fn))['elements']:
    k=(e['type'],e['id'])
    if k in seen: continue
    seen.add(k)
    try:
      if e['type']=='way':
        g=[(p['lon'],p['lat']) for p in e.get('geometry',[])]
        if len(g)>3 and g[0]==g[-1]: polys.append(Polygon(g).buffer(0))
      else:
        outs=[LineString([(p['lon'],p['lat']) for p in m['geometry']]) for m in e.get('members',[]) if m.get('role')=='outer' and m.get('geometry')]
        ins=[LineString([(p['lon'],p['lat']) for p in m['geometry']]) for m in e.get('members',[]) if m.get('role')=='inner' and m.get('geometry')]
        o=unary_union(list(polygonize(unary_union(outs)))) if outs else None
        if o is None or o.is_empty: continue
        if ins:
          i=unary_union(list(polygonize(unary_union(ins))))
          if not i.is_empty: o=o.difference(i)
        polys.append(o.buffer(0))
    except Exception as ex: pass
u=unary_union(polys)
u=affinity.affine_transform(u,[KX/10,0,0,-KY/10,-W*KX/10,N*KY/10])
parts=[p for p in (u.geoms if hasattr(u,'geoms') else [u]) if p.area>600]
w=unary_union(parts)
print('water parts',len(parts),'area km2',round(w.area/1e4,1))
import pickle;pickle.dump(w,open('water.pkl','wb'))
