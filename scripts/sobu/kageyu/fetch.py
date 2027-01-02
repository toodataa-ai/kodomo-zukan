"""Kageyu Map の 最新版を 調べて取ってくる：python3 scripts/sobu/kageyu/fetch.py <作業フォルダ> [--use] [--check]
  1) dataset.json で 版・日付・収録範囲・利用条件を読む
  2) line.json の 各区間（と planned）が 収録範囲に入るかを 調べて表にする（coverage.json）
  3) 版が新しければ ZIP と 車線の線（GeoJSON）を落とし、SHA-256 を照合して <作業フォルダ>/<版>/ に置く
  --check は 1)2) だけ（落とさない）。--use を付けると lock.json（使う版）を その版に書きかえる。
版は lock.json で固定する。勝手に新しい版へ 変わらない。作業フォルダは リポジトリに入れない"""
import hashlib,json,os,sys,urllib.request,zipfile
from common import HERE,line
URL='https://kageyu.szn.jp/dataset.json'
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'map-tools'}),timeout=90).read()
def coverage(L,box):
    lo,la=L['origin'];mx,mz=L['metresPerDegree'];U=L['unitsPerMetre'];G=(-177,150);o=[]
    x=lambda v:(v-lo)*mx*U
    for s in L['sections']:
        w=max(0,min(s['x'][1],x(box[2]))-max(s['x'][0],x(box[0])))/(s['x'][1]-s['x'][0])
        north=(la-box[3])*mz;south=(la-box[1])*mz                         # 収録範囲の 北のはし・南のはし（線路の原点から 南へ何m）
        near=max(0,min(G[1]/U,south)-max(G[0]/U,north))/((G[1]-G[0])/U)   # 作りこんである 南北の範囲と 重なる割合
        o.append(dict(id=s['id'],name=s['name'],lonOverlap=round(w,2),nearOverlap=round(w*near,2),gapM=round(max(0,north-G[1]/U))))
    for p in L.get('planned',[]):
        b=p['bbox'];a=max(0,min(b[2],box[2])-max(b[0],box[0]))*max(0,min(b[3],box[3])-max(b[1],box[1]));o.append(dict(id='planned/'+p['id'],name=p['name'][:20]+'…',areaOverlap=round(a/((b[2]-b[0])*(b[3]-b[1])),3)))
    return o
if __name__=='__main__':
    a=[v for v in sys.argv[1:] if v[:2]!='--'];D=json.loads(get(URL));lock=json.load(open(HERE+'/lock.json')) if os.path.exists(HERE+'/lock.json') else {}
    C=coverage(line(),D['bbox']);print('公開中',D['version'],D['date'],D['area'],D['bbox'],D['license']['id'],'| 使っている版',lock.get('version'),'' if lock.get('version')==D['version'] else '← 新しい版があります')
    for c in C:print('  ',json.dumps(c,ensure_ascii=False))
    print('→ 沿線で使える区間：',[c['id'] for c in C if c.get('nearOverlap',0)>0 or c.get('areaOverlap',0)>0] or 'なし（収録範囲の拡大待ち）')
    if D['license']['id']!='ODbL-1.0':raise SystemExit('利用条件が変わっています。確かめるまで使わないこと: '+json.dumps(D['license']))
    if '--check' in sys.argv:sys.exit()
    W=a[0];T=f"{W}/{D['version']}";os.makedirs(T,exist_ok=True)
    for name,u,h in(('map.zip',D['download']['url'],D['download']['sha256']),('lanes.geojson',D['laneLines']['url'],D['laneLines']['sha256'])):
        f=T+'/'+name
        if not(os.path.exists(f) and hashlib.sha256(open(f,'rb').read()).hexdigest()==h):
            b=get(u)
            if hashlib.sha256(b).hexdigest()!=h:raise SystemExit('SHA-256 が合わない '+name)
            open(f,'wb').write(b)
    with zipfile.ZipFile(T+'/map.zip') as z:
        for n in(D['drawing']['file'],'README.txt'):open(T+'/'+('map.xodr' if n.endswith('xodr') else n),'wb').write(z.read(n))
    json.dump(D,open(T+'/dataset.json','w'),ensure_ascii=False,indent=1);json.dump(dict(version=D['version'],coverage=C),open(T+'/coverage.json','w'),ensure_ascii=False,indent=1);print('保存',T)
    if '--use' in sys.argv:json.dump({k:D[k] for k in('version','date','area','bbox','license','credit')}|{'zip':D['download'],'lanes':{k:D['laneLines'][k] for k in('url','sha256','bytes')}},open(HERE+'/lock.json','w'),ensure_ascii=False,indent=1)
