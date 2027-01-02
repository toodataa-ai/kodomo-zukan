"""沿線の地図データを取ってくる（開発用。公開ページからは使わない）
  python3 -m venv venv && venv/bin/pip install overturemaps shapely numpy DracoPy
  venv/bin/python scripts/sobu/fetch.py <作業フォルダ>
範囲は scripts/sobu/line.json の bbox。次のものを作る。
  ov/*.geojson   Overture Maps（道路・交差点・水面・公園・街の備品）
  far.json       PLATEAU LOD1 から作った建物の外形と高さ [[高さm,[lon,lat,...]],...]（実測の高さ）
取得ずみのファイルは取り直さない。作業フォルダはリポジトリに入れない。
"""
import concurrent.futures as cf,hashlib,json,math,os,struct,subprocess,sys,urllib.request
from urllib.parse import urljoin
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
WORK=sys.argv[1];LINE=json.load(open(os.environ.get('SOBU_LINE') or os.path.join(HERE,'line.json')));B=LINE['bbox']
os.makedirs(WORK+'/ov',exist_ok=True);os.makedirs(WORK+'/pl',exist_ok=True)

def overture(kind):
    out=f'{WORK}/ov/{kind}.geojson'
    if os.path.exists(out) and os.path.getsize(out):return
    subprocess.run([os.path.join(os.path.dirname(sys.executable),'overturemaps'),'download','--bbox='+','.join(map(str,B)),'-f','geojson','--type='+kind,'-o',out],check=True)

def get(u):
    f=f'{WORK}/pl/'+hashlib.md5(u.encode()).hexdigest()
    if not os.path.exists(f):
        d=urllib.request.urlopen(u,timeout=90).read()
        open(f+'.part','wb').write(d);os.replace(f+'.part',f)
    return f

def leaves(u):
    jobs=[]
    def walk(base,n):
        r=n['boundingVolume'].get('region')
        if r:
            w,s,e,t=(math.degrees(v) for v in r[:4])
            if w>B[2] or e<B[0] or s>B[3] or t<B[1]:return
        kids=n.get('children') or [];c=n.get('content')
        if c:
            v=urljoin(base,c.get('uri') or c.get('url'))
            if v.split('?')[0].endswith('.json'):walk(v,json.load(open(get(v)))['root'])
            elif not kids:jobs.append(v)
        for k in kids:walk(base,k)
    walk(u,json.load(open(get(u)))['root']);return jobs

def lonlat(p):
    a=6378137.;f=1/298.257222101;e2=f*(2-f);b=a*(1-f);x,y,z=p.T;r=np.hypot(x,y);t=np.arctan2(z*a,r*b)
    la=np.arctan2(z+(e2/(1-e2))*b*np.sin(t)**3,r-e2*a*np.cos(t)**3);N=a/np.sqrt(1-e2*np.sin(la)**2)
    return np.degrees(np.arctan2(y,x)),np.degrees(la),r/np.cos(la)-N

def buildings(f):
    import DracoPy
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    d=open(f,'rb').read();i=d.find(b'glTF');n=struct.unpack('<I',d[i+12:i+16])[0]
    g=json.loads(d[i+20:i+20+n]);blob=d[i+28+n:];out=[]
    rtc=g.get('extensions',{}).get('CESIUM_RTC',{}).get('center')
    node=next(k for k in g['nodes'] if 'mesh' in k);M=np.array(node.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T
    if 'translation' in node:M[:3,3]=node['translation']
    for m in g['meshes']:
        for p in m['primitives']:
            x=p['extensions']['KHR_draco_mesh_compression'];v=g['bufferViews'][x['bufferView']];o=v.get('byteOffset',0)
            q=DracoPy.decode(blob[o:o+v['byteLength']]);P=np.asarray(q.points,float).reshape(-1,3);F=np.asarray(q.faces).reshape(-1,3)
            key=x['attributes'].get('_BATCHID',x['attributes'].get('_FEATURE_ID_0'))
            ids=np.asarray(q.get_attribute_by_unique_id(key)['data']).ravel().astype(int)
            P=P@M[:3,:3].T+M[:3,3];P=np.c_[P[:,0],-P[:,2],P[:,1]]     # glTF は y が上、3D Tiles は z が上
            if rtc:P=P+np.array(rtc)
            lo,la,h=lonlat(P);fid=ids[F[:,0]];order=np.argsort(fid,kind='stable');cut=np.flatnonzero(np.diff(fid[order]))+1
            for T in np.split(F[order],cut):
                hh=h[T];top=hh.max();H=top-hh.min()
                cx,cy=lo[T].mean(),la[T].mean()
                if H<2.5 or not(B[0]<cx<B[2] and B[1]<cy<B[3]):continue
                roof=T[(hh>top-.3).all(1)]
                if not len(roof):continue
                X=(lo[roof]-cx)*90500;Y=(la[roof]-cy)*110950
                u=unary_union([t for t in(Polygon(np.c_[a,b]) for a,b in zip(X,Y)) if t.area>.01])
                if u.geom_type!='Polygon':u=max(getattr(u,'geoms',[u]),key=lambda s:s.area)
                if u.area<12:continue
                s=u.simplify(1.2)
                out.append([round(float(H),1),[round(k,7) for a,b in list(s.exterior.coords)[:-1] for k in(cx+a/90500,cy+b/110950)]])
    return out

def supplement(far):
    # PLATEAU に無い建物を Overture（おもに OSM）の外形で足す。線路ぞい（約550m以内）は PLATEAU と作り込みを優先して 足さない。
    # 高さは 記録→階数×3.2m→床面積からの推定 の順
    from shapely.geometry import Polygon,shape
    from shapely.strtree import STRtree
    W=lambda lo,la:((lo-LINE['origin'][0])*90500,(LINE['origin'][1]-la)*110950)
    P=[Polygon([W(c[i],c[i+1]) for i in range(0,len(c),2)]).buffer(0) for _,c in far];T=STRtree(P);out=[];src=[0,0,0]
    for f in json.load(open(WORK+'/ov/building.geojson'))['features']:
        g=shape(f['geometry']);g=g if g.geom_type=='Polygon' else max(g.geoms,key=lambda q:q.area)
        p=Polygon([W(*c[:2]) for c in g.exterior.coords]).buffer(0);q=f['properties']
        if p.geom_type!='Polygon' or p.area<25 or abs(p.centroid.y)<550 or q.get('is_underground'):continue
        if sum(p.intersection(P[i]).area for i in T.query(p))>.3*p.area:continue
        h,k=(q['height'],0) if q.get('height') else (q['num_floors']*3.2,1) if q.get('num_floors') else (6.5 if p.area<120 else 11,2)
        src[k]+=1;s=p.simplify(1.2);out.append([round(h,1),[round(v,7) for a,b in list(s.exterior.coords)[:-1] for v in(LINE['origin'][0]+a/90500,LINE['origin'][1]-b/110950)]])
    print('Overture で補った建物',len(out),'高さの出どころ 記録/階数/推定',src);return out

if __name__=='__main__':
    with cf.ThreadPoolExecutor(8) as ex:list(ex.map(overture,['building','segment','water','land_use','infrastructure','land']))
    cat=WORK+'/plateau-catalog.json'
    if not os.path.exists(cat):os.replace(get('https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets'),cat)
    urls=[x['url'] for x in json.load(open(cat))['datasets'] if x.get('type_en')=='bldg' and str(x.get('lod'))=='1' and (x.get('ward_code') or x.get('city_code')) in LINE['plateau']]
    with cf.ThreadPoolExecutor(12) as ex:files=list(ex.map(get,[j for u in urls for j in leaves(u)]))
    with cf.ProcessPoolExecutor(4) as ex:far=[b for r in ex.map(buildings,files,chunksize=4) for b in r]
    n=len(far);far+=supplement(far)
    json.dump(far,open(WORK+'/far.json','w'),separators=(',',':'));print('PLATEAU LOD1',len(files),'ファイル',n,'棟')
