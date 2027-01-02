# geo29 の中身を z16 の升目に切って PMTiles 1本にする（中身は gzip した JSON）
# 使い方: python scripts/sobu/pmtiles-make.py <出力.pmtiles>（pip install pmtiles が要る。検証用で、公開ページでは使わない）
import sys,json,gzip,glob,os,math,collections
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid,TileType,Compression
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../sobu-drive/geo29/');Z=16;T=collections.defaultdict(lambda:collections.defaultdict(list))
def t(x,z):
    lo=x/.235/90500+139.77306;la=35.69833-z/.235/110950;n=2**Z;r=math.radians(la);return int((lo+180)/360*n),int((1-math.asinh(math.tan(r))/math.pi)/2*n)
P={'roads':lambda v:(v[8][0],v[8][2]),'far':lambda v:(v[3][0],v[3][1]),'parks':lambda v:(v[1][0],v[1][1]),'water':lambda v:(v[0],v[1]),'deck':lambda v:(v[1][0],v[1][1]),'farRoads':lambda v:(v[2][0],v[2][1]),'patch':lambda v:(v[2][0],v[2][2]),'nodes':lambda v:(v[1],v[2])}
for f in glob.glob(G+'*.json'):
    if 'index' in f:continue
    d=json.load(open(f))
    for k,L in d.items():
        if isinstance(L,list):
            for v in L:T[t(*(P[k](v) if k in P else (v[0],v[2])))][k].append(v)
out=sys.argv[1]
with open(out,'wb') as h:
    w=Writer(h);S=sorted((zxy_to_tileid(Z,*k),json.dumps(v,separators=(',',':')).encode()) for k,v in T.items())
    for i,b in S:w.write_tile(i,gzip.compress(b,9,mtime=0))
    w.finalize({'tile_type':TileType.UNKNOWN,'tile_compression':Compression.GZIP,'min_zoom':Z,'max_zoom':Z,'min_lon_e7':1397430000,'min_lat_e7':356830000,'max_lon_e7':1398030000,'max_lat_e7':357145000,'center_zoom':Z,'center_lon_e7':1397730000,'center_lat_e7':356983000},{'attribution':'© OpenStreetMap contributors, Overture Maps Foundation / PLATEAU / GSI'})
print('升目',len(S),'PMTiles KB',os.path.getsize(out)//1024,'区間JSON gzip KB',sum(len(gzip.compress(open(f,'rb').read(),9)) for f in glob.glob(G+'*.json'))//1024)
