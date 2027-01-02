"""新しい町の「地面」と「線路ぎわの写真つき建物」を作る（開発用。fetch.py のあとに動かす）
  venv/bin/pip install mapbox-vector-tile mapbox_earcut pillow
  venv/bin/python scripts/sobu/town.py <作業フォルダ> <町の id>
町は line.json の towns に1行足すだけ。
  地面：PLATEAU の道路 LOD2（車道・歩道・島）と LOD1（道路全体）、Overture の水面 → town29/<id>-ground.json
  建物：PLATEAU LOD2 の形と写真。線路から photo 以内と 駅から stationPhoto 以内 → town29/<id>-bldg.bin と <id>-N.webp / <id>-Ns.webp
"""
import gzip,io,json,math,os,struct,sys,collections
import concurrent.futures as cf
import numpy as np,mapbox_vector_tile as MVT,mapbox_earcut as earcut,DracoPy
from PIL import Image
from shapely.geometry import shape,box,Polygon,LineString,Point
from shapely.ops import unary_union,transform
from shapely import set_precision,make_valid
import fetch
WORK,ID=sys.argv[1],sys.argv[2];LINE=fetch.LINE;TOWN=next(t for t in LINE['towns'] if t['id']==ID)
LON,LAT=LINE['origin'];MX,MZ=LINE['metresPerDegree'];U=LINE['unitsPerMetre']
OUT=os.path.join(fetch.HERE,'../../sobu-drive/town29');os.makedirs(OUT,exist_ok=True)
W=lambda lo,la:((lo-LON)*MX*U,(LAT-la)*MZ*U)
BACK=lambda x,z:(x/U/MX+LON,LAT-z/U/MZ)
X0,X1=TOWN['x'];Z0,Z1=TOWN['z'];AREA=box(X0,Z0,X1,Z1)
CAT=json.load(open(WORK+'/plateau-catalog.json'))['datasets']
def dataset(ward,typ,lod,tex=None):
    return [x['url'] for x in CAT if (x.get('ward_code') or x.get('city_code'))==ward and x['type_en']==typ and str(x['lod'])==lod and (tex is None or bool(x['texture'])==tex)]
_R=json.load(open(os.path.join(fetch.HERE,'rail29.json')));RAIL=LineString(_R['local']);_at=TOWN['station'][0]
def _near(l,a,b):return LineString([q for q in l if _at-a<q[0]<_at+b])
# 線路の通り道（高架の幅。駅は ホームの分だけ広い）。建物は ここに入れない
CORRIDOR=unary_union([RAIL.buffer(1.46),LineString(_R['rapid']).buffer(1.46),_near(_R['local'],32,52).buffer(2.6),_near(_R['rapid'],32,55).buffer(2.75)])

# ---- 地面
def polys(g):
    g=make_valid(g) if not g.is_valid else g
    if g.geom_type=='Polygon':return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def tile(lon,lat,z=16):
    n=2**z;return int((lon+180)/360*n),int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n)
def mvt(url):
    (a,b),(c,d)=BACK(X0,Z1),BACK(X1,Z0);x0,y1=tile(a,b);x1,y0=tile(c,d);out=collections.defaultdict(list);n=2**16
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            try:raw=open(fetch.get(url.format(z=16,x=x,y=y)),'rb').read()
            except Exception:continue
            if raw[:2]==b'\x1f\x8b':raw=gzip.decompress(raw)
            if not raw:continue
            for k,l in MVT.decode(raw).items():
                E=l['extent']
                def w(px,py,z=None):
                    lo=(x+np.asarray(px)/E)/n*360-180;la=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+1-np.asarray(py)/E)/n))));return W(lo,la)
                for f in l['features']:
                    g=transform(w,shape(f['geometry']))
                    if g.intersects(AREA):out[f['properties'].get('tran_function') or k].append(make_valid(g))
    return out
def surfaces():
    lod1,lod2=[],collections.defaultdict(list);seen=set()
    for c in TOWN['wards']:
        for u in dataset(c,'tran','1'):
            for v in mvt(u).values():lod1+=v
        for u in dataset(c,'tran','2'):
            for k,v in mvt(u).items():lod2[k]+=v
    print('道路の区分',{k:len(v) for k,v in lod2.items()},'LOD1',len(lod1))
    un=lambda l:unary_union([p.buffer(.004) for g in l for p in polys(g)]).intersection(AREA) if l else Polygon()
    full=un(lod1)
    walk=un([g for k,v in lod2.items() if '歩道' in k or '自転車' in k or '植' in k for g in v])
    isle=un([g for k,v in lod2.items() if '島' in k or '分離' in k for g in v])
    car=un([g for k,v in lod2.items() if '車道' in k and '自転車' not in k for g in v])
    car=full.union(car).difference(walk).difference(isle)          # 区分の無い細い道は 全部 車道あつかい
    water=un([transform(lambda a,b,z=None:W(np.asarray(a),np.asarray(b)),shape(f['geometry'])) for f in json.load(open(WORK+'/ov/water.geojson'))['features'] if 'Polygon' in f['geometry']['type'] and f['properties'].get('class') not in('swimming_pool','fountain')])
    water=water.difference(full.buffer(.1))
    return full,walk,isle,car,water
def ground():
    full,walk,isle,car,water=surfaces();walk=walk.union(isle)
    land=AREA.difference(water).difference(car).difference(walk)
    layers=[]
    for name,color,y,g in(('land',0xbfb7a9,-.028,land),('water',0x528897,-.06,water),('walk',0xaaa69b,.005,walk),('road',0x53595b,.022,car)):
        V,I=[],[]
        g=set_precision(g.simplify(.012),.01)
        for p in polys(g):
            if p.area<.02:continue
            rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors if Polygon(r).area>.004]
            pts=np.array([v[:2] for r in rings for v in r]);ends=np.cumsum([len(r) for r in rings]).astype(np.uint32)
            t=earcut.triangulate_float64(pts,ends);I+=[int(i)+len(V) for i in t];V+=[(round((a-X0)*100),round((b-Z0)*100)) for a,b in pts]
        layers.append({'name':name,'color':color,'y':y,'v':[c for v in V for c in v],'i':I});print(name,'面積',round(g.area),'三角形',len(I)//3)
    open(f'{OUT}/{ID}-ground.json','w').write(json.dumps({'v':1,'x0':X0,'z0':Z0,'x1':X1,'z1':Z1,'scale':100,'layers':layers},separators=(',',':')))

# ---- 写真つき建物
def decode(f):
    d=open(f,'rb').read();i=d.find(b'glTF');n=struct.unpack('<I',d[i+12:i+16])[0];g=json.loads(d[i+20:i+20+n]);blob=d[i+28+n:]
    fj,fb,bj,bb=struct.unpack('<4I',d[12:28]);bt=json.loads(d[28+fj+fb:28+fj+fb+bj] or b'{}')
    rtc=g.get('extensions',{}).get('CESIUM_RTC',{}).get('center');node=next(k for k in g['nodes'] if 'mesh' in k);M=np.array(node.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T
    if 'translation' in node:M[:3,3]=node['translation']
    def img(mat):
        t=(g['materials'][mat].get('pbrMetallicRoughness') or {}).get('baseColorTexture') if mat is not None else None
        if not t:return None
        x=g['textures'][t['index']];s=x.get('source',x.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=g['bufferViews'][g['images'][s]['bufferView']];o=v.get('byteOffset',0);return blob[o:o+v['byteLength']]
    out=[]
    for m in g['meshes']:
        for p in m['primitives']:
            x=p['extensions']['KHR_draco_mesh_compression'];v=g['bufferViews'][x['bufferView']];o=v.get('byteOffset',0);q=DracoPy.decode(blob[o:o+v['byteLength']])
            A=x['attributes'];P=np.asarray(q.points,float).reshape(-1,3);F=np.asarray(q.faces).reshape(-1,3)
            ids=np.asarray(q.get_attribute_by_unique_id(A.get('_BATCHID',A.get('_FEATURE_ID_0')))['data']).ravel().astype(int)
            uv=np.asarray(q.get_attribute_by_unique_id(A['TEXCOORD_0'])['data'],float).reshape(-1,2) if 'TEXCOORD_0' in A else None
            P=P@M[:3,:3].T+M[:3,3];P=np.c_[P[:,0],-P[:,2],P[:,1]]
            if rtc:P=P+np.array(rtc)
            lo,la,h=fetch.lonlat(P);x_,z_=W(lo,la);out.append((np.c_[x_,h*U,z_],F,ids,uv,img(p.get('material'))))
    return out,bt
def photos():
    a,b=BACK(X0,Z1);c,d=BACK(X1,Z0);fetch.B[:]=[a,b,c,d]
    jobs=[j for w in TOWN['wards'] for u in dataset(w,'bldg','2',True) for j in fetch.leaves(u)]
    with cf.ThreadPoolExecutor(10) as ex:files=list(ex.map(fetch.get,jobs))
    B={};st=Point(*TOWN['station']);imgs={}
    for f in files:
        prims,bt=decode(f);gid=bt.get('gml_id') or []
        for k,(P,F,ids,uv,im) in enumerate(prims):
            fid=ids[F[:,0]];order=np.argsort(fid,kind='stable');cut=np.flatnonzero(np.diff(fid[order]))+1
            for T in np.split(F[order],cut):
                i=ids[T[0,0]];c=P[T].reshape(-1,3);m=c.mean(0);p=Point(m[0],m[2])
                if not AREA.contains(p):continue
                if p.distance(RAIL)>TOWN['photo'] and p.distance(st)>TOWN['stationPhoto']:continue
                key=gid[i] if i<len(gid) else f'{f}-{i}'
                e=B.setdefault(key,{'src':f,'tri':[]})
                if e['src']!=f:continue                 # 区の境目で 2回出てくる建物
                if im is not None:imgs[(f,k)]=im
                e['tri'].append((P[T],uv[T] if uv is not None and im is not None else None,(f,k)))
    print('写真つき候補',len(B),'棟 タイル',len(files));return B,imgs
def build():
    B,raw=photos();cache={}
    def image(k):
        if k not in cache:cache[k]=Image.open(io.BytesIO(raw[k])).convert('RGB')
        return cache[k]
    flat=0;arrays={};BARY=np.array([[.8,.1,.1],[.1,.8,.1],[.1,.1,.8],[.34,.33,.33],[.45,.45,.1],[.45,.1,.45],[.1,.45,.45],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]);recs=[];rects=[];DEN=TOWN.get('pixels',15)          # 1世界単位（約4.3m）あたりの画素
    for key,e in B.items():
        V=np.concatenate([t[0] for t in e['tri']]);lo=V[:,:,1].min();hi=V[:,:,1].max()
        if hi-lo<.5:continue
        V=V.copy();V[:,:,1]-=lo;out=[];j=0
        roof=[Polygon(t[:,[0,2]]) for t in V if abs(np.cross(t[1]-t[0],t[2]-t[0])[1])>1e-4];fp=unary_union([p.buffer(.002) for p in roof if p.area>1e-5])
        fp=max(polys(fp),key=lambda p:p.area,default=None)
        if fp is None or fp.area<.4:continue
        over=fp.intersection(CORRIDOR).area
        if over>.02:                                    # 少しなら 線路から離す。大きく重なるもの（ホームの屋根など）は 駅の部品で作るので使わない
            moved=None
            if over/fp.area<.15:
                q=RAIL.interpolate(RAIL.project(fp.centroid));dx,dz=fp.centroid.x-q.x,fp.centroid.y-q.y;L=math.hypot(dx,dz)
                for k in range(1,15):
                    a,b2=dx/L*k*.05,dz/L*k*.05
                    if transform(lambda x,y:(np.asarray(x)+a,np.asarray(y)+b2),fp).intersection(CORRIDOR).area<.001:moved=(a,b2);break
            print('線路に重なる建物',[round(v) for v in fp.bounds],'高さ',round(hi-lo,2),f'{over/fp.area:.0%}','→','線路から%.2f離した'%math.hypot(*moved) if moved else '使わない')
            if not moved:continue
            V[:,:,0]+=moved[0];V[:,:,2]+=moved[1];fp=transform(lambda x,y:(np.asarray(x)+moved[0],np.asarray(y)+moved[1]),fp)
        b={'key':key,'h':hi-lo,'poly':list(fp.simplify(.12).exterior.coords)[:-1],'tri':V,'uv':np.full((len(V),3,2),-1.),'page':0};recs.append(b)
        for P,uv,k in e['tri']:
            n=len(P)
            if uv is not None:
                im=image(k);w,h=im.size;px=uv*[w,h]
                # 写真が無い所は 1色の灰色で うめてある：三角形の中の10点が ほぼ同じ灰色なら 写真なし（窓を計算で描く）
                A=arrays.setdefault(k,None)
                if A is None:A=arrays[k]=np.asarray(im,np.int16)
                q=np.einsum('sc,acd->asd',BARY,px);col=A[np.clip(q[...,1],0,h-1).astype(int),np.clip(q[...,0],0,w-1).astype(int)]
                none=(col.max(1)-col.min(1)).max(1)<7;none&=(col.mean(1).max(1)-col.mean(1).min(1))<6;flat+=int(none.sum())
                # 写真の上で つながった三角形を ひとかたまりにする
                par=list(range(n));d={}
                def find(a):
                    while par[a]!=a:par[a]=par[par[a]];a=par[a]
                    return a
                for a in range(n):
                    for c in range(3):
                        q=(round(px[a,c,0]*4),round(px[a,c,1]*4),round(P[a,c,0]*50),round(P[a,c,2]*50));o=d.setdefault(q,a);par[find(a)]=find(o)
                G=collections.defaultdict(list)
                for a in range(n):
                    if not none[a]:G[find(a)].append(a)
                for g in G.values():
                    q=px[g].reshape(-1,2);l=np.floor(q.min(0)).clip(0);r=np.ceil(q.max(0)).clip(max=[w,h])
                    if (r-l).min()<1.5:continue
                    t=P[g];a3=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum();u=px[g];a2=abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0])).sum()
                    if a3<.01 or a2<4:continue
                    s=min(1,DEN/math.sqrt(a2/a3));W2,H2=max(3,round((r[0]-l[0])*s)),max(3,round((r[1]-l[1])*s))
                    rects.append((H2,W2,k,l,r,b,[j+a for a in g],u))
            j+=n
    # 背の高い順に 棚づめ
    N=2048;rects.sort(key=lambda r:-r[0]);pages=[];PAD=2
    for H2,W2,k,l,r,b,ix,u in rects:
        W2=min(W2,N-2*PAD);H2=min(H2,N-2*PAD)
        for pg in pages:
            sh=next((s for s in pg['sh'] if s[1]>=H2+2*PAD and s[2]+W2+2*PAD<=N and s[1]<(H2+2*PAD)*1.6+6),None)
            if sh:break
            if pg['y']+H2+2*PAD<=N:sh=[pg['y'],H2+2*PAD,0];pg['sh'].append(sh);pg['y']+=H2+2*PAD;break
        else:
            pg={'im':Image.new('RGB',(N,N),(126,122,116)),'sh':[],'y':0};pages.append(pg);sh=[0,H2+2*PAD,0];pg['sh'].append(sh);pg['y']=H2+2*PAD
        x,y=sh[2],sh[0];sh[2]+=W2+2*PAD
        c=image(k).crop((int(l[0]),int(l[1]),int(r[0]),int(r[1])));pg['im'].paste(c.resize((W2+2*PAD,H2+2*PAD),Image.LANCZOS),(x,y));pg['im'].paste(c.resize((W2,H2),Image.LANCZOS),(x+PAD,y+PAD))
        n=pages.index(pg);q=(u-l)/(r-l);q=np.stack([(x+PAD+q[...,0]*W2)/N,(y+PAD+q[...,1]*H2)/N],-1);b['uv'][ix]=q+[2*n,0]      # ページ番号は u の整数部に入れる
    for i,pg in enumerate(pages):
        im=pg['im'];im.save(f'{OUT}/{ID}-{i}.webp',quality=72,method=6);im.resize((1024,1024),Image.LANCZOS).save(f'{OUT}/{ID}-{i}s.webp',quality=70,method=6)
    # [建物ごと] 番号・高さ・外形・三角形の数。三角形は 位置 int16（0.02単位）と 写真 uint16
    recs.sort(key=lambda b:b['tri'][:,:,0].mean());head=[];pos=[];uvs=[]
    for i,b in enumerate(recs):
        order=np.argsort(np.floor(np.maximum(b['uv'][:,0,0],-2)/2),kind='stable');V=b['tri'][order];Q=b['uv'][order]
        keep=np.linalg.norm(np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]),axis=1)>2e-3
        # 下を向いた底の面は見えない
        nrm=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);keep&=~((V[:,:,1].max(1)<.06));V=V[keep];Q=Q[keep]
        page=np.where(Q[:,0,0]<0,255,np.floor(Q[:,:,0].mean(1)/2)).astype(int);f=Q.copy();f[:,:,0]-=2*page[:,None]*(page[:,None]<255)
        runs=[[int(p),int((page==p).sum())] for p in dict.fromkeys(page.tolist())];order=np.concatenate([np.flatnonzero(page==p) for p,_ in runs]) if runs else []
        V=V[order];f=f[order]
        head.append([round(float(b['h']),2),[round(c,2) for v in b['poly'] for c in v],runs]);pos.append(np.round((V-[X0,0,Z0])*50).astype('<i2').reshape(-1,3));uvs.append(np.round(np.clip(f,0,1)*65535).astype('<u2').reshape(-1,2))
    H=json.dumps({'v':1,'x0':X0,'z0':Z0,'scale':50,'pages':len(pages),'b':head},separators=(',',':')).encode();H+=b' '*(-len(H)%4);P=np.concatenate(pos).tobytes();P+=b'\0'*(-len(P)%4);Q=np.concatenate(uvs).tobytes()
    z=gzip.compress(struct.pack('<II',len(H),len(P))+H+P+Q,9,mtime=0);open(f'{OUT}/{ID}-bldg.bin','wb').write(z)
    print('写真の無い三角形',flat,'建物',len(recs),'三角形',sum(len(p) for p in pos)//3,'写真のかたまり',len(rects),'ページ',len(pages),'bldg.bin',len(z)//1024,'KB')
if __name__=='__main__':
    {'ground':ground,'bldg':build}.get(sys.argv[3] if len(sys.argv)>3 else '',lambda:(ground(),build()))()
