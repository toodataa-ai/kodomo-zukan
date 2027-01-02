"""Kageyu の 版どうしの違いを調べる：python3 scripts/sobu/kageyu/diff.py <古い lanes.geojson> <新しい lanes.geojson> [--json 出力] [--svg 出力] [--list 20]
車線（id）ごとに、増えた・消えた・動いた(m)・幅・矢印・つながりの変化を出す。線路の区間（line.json）ごとの数も出すので、どの区間を作り直せばよいか分かる"""
import json,math,sys
from shapely.geometry import LineString
from common import line
arg=lambda k,d=None:sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
def load(f,L):
    lo,la=L['origin'];mx,mz=L['metresPerDegree'];d=json.load(open(f));o={}
    for q in d['features']:o[q['properties']['id']]=(q['properties'],LineString([((c[0]-lo)*mx,(la-c[1])*mz) for c in q['geometry']['coordinates']]))
    return d.get('version'),o
if __name__=='__main__':
    a=[v for i,v in enumerate(sys.argv[1:],1) if v[:2]!='--' and sys.argv[i-1] not in('--json','--svg','--list')];L=line();va,A=load(a[0],L);vb,B=load(a[1],L);U=L['unitsPerMetre']
    add=[k for k in B if k not in A];gone=[k for k in A if k not in B];ch=[]
    KEY={'width':'幅','arrow':'矢印','turn':'向き','oneway':'一方通行','speed_kmh':'速さ','left':'左となり','right':'右となり','from':'始点','to':'終点','from_state':'始まり','to_state':'終わり','junction':'交差点','source':'根拠'}
    keys=set(KEY)|{k for p,_ in list(B.values())[:3000] for k in p if k not in('id','length','xodr_from','xodr_to')}
    for k in B:
        if k not in A:continue
        (p,g),(q,h)=A[k],B[k];m=g.hausdorff_distance(h);c=[f'{KEY.get(x,x)} {p.get(x)}→{q.get(x)}' for x in sorted(keys) if p.get(x)!=q.get(x)]
        if m>.05 or c:ch.append((k,round(m,2),c))
    sec={};
    def where(g):
        x,z=g.centroid.x*U,g.centroid.y*U
        if not -177<z<150:return '沿線の外（南北に はなれている）'
        return next((s['id'] for s in L['sections'] if s['x'][0]<=x<s['x'][1]),'沿線の外（東西に はなれている）')
    for n,ks,S in(('増えた',add,B),('消えた',gone,A),('変わった',[c[0] for c in ch],B)):
        for k in ks:sec.setdefault(where(S[k][1]),{}).setdefault(n,0);sec[where(S[k][1])][n]+=1
    R={'版':[va,vb],'線の数':[len(A),len(B)],'増えた':len(add),'消えた':len(gone),'変わった':len(ch),'うち5cm以上動いた':sum(c[1]>.05 for c in ch),'うち1m以上':sum(c[1]>1 for c in ch),'区間ごと':sec}
    print(json.dumps(R,ensure_ascii=False,indent=1))
    for k in add[:int(arg('--list',10))]:print('＋',k,B[k][0].get('name') or B[k][0].get('junction_name'),f"{B[k][0]['length']}m")
    for k in gone[:int(arg('--list',10))]:print('−',k,A[k][0].get('name') or A[k][0].get('junction_name'),f"{A[k][0]['length']}m")
    for c in sorted(ch,key=lambda c:-c[1])[:int(arg('--list',10))]:print('変',c[0],f'{c[1]}m',' / '.join(c[2])[:160])
    if arg('--json'):json.dump(R|{'add':add,'gone':gone,'change':ch},open(arg('--json'),'w'),ensure_ascii=False)
    if arg('--svg'):
        I=set(add)|{c[0] for c in ch};bs=[g.bounds for _,g in B.values()];x0=min(b[0] for b in bs);y0=min(b[1] for b in bs);x1=max(b[2] for b in bs);y1=max(b[3] for b in bs)
        p=lambda g,c,w:f'<polyline fill="none" stroke="{c}" stroke-width="{w}" points="'+' '.join(f'{x-x0:.1f},{y-y0:.1f}' for x,y in g.simplify(.3).coords)+'"/>'
        open(arg('--svg'),'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {x1-x0:.0f} {y1-y0:.0f}"><rect width="100%" height="100%" fill="#fff"/>'+''.join(p(g,'#bbb',.8) for k,(_,g) in B.items() if k not in I)+''.join(p(B[k][1],'#e08a00',5) for k in I)+''.join(p(A[k][1],'#d02020',5) for k in gone)+'</svg>')
