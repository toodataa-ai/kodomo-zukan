"""Kageyu Map（OpenDRIVE と 車線の線）を読む 共通の部品。座標はすべて 総武線の街と同じ世界座標の「m」で扱う。
X=東（m）, Z=南（m）。描くときの単位は これに line.json の unitsPerMetre を かける。"""
import json,math,os
import xml.etree.ElementTree as ET
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
def line(path=None):return json.load(open(path or os.path.join(HERE,'../line.json')))
class Geo:
    """平面直角座標 第IX系（GRS80、k=0.9999）→ 経度緯度 → 世界のm。式は 国土地理院の公開している級数（n の4次まで）"""
    def __init__(s,L):
        s.L=L;s.lon,s.lat=L['origin'];s.mx,s.mz=L['metresPerDegree'];s.U=L['unitsPerMetre']
        a,f=6378137.,1/298.257222101;n=f/(2-f);s.n=n;s.A=a/(1+n)*(1+n*n/4+n**4/64)*.9999
        s.al=[n/2-2*n*n/3+5*n**3/16+41*n**4/180,13*n*n/48-3*n**3/5+557*n**4/1440,61*n**3/240-103*n**4/140,49561*n**4/161280]
        s.be=[n/2-2*n*n/3+37*n**3/96-n**4/360,n*n/48+n**3/15-437*n**4/1440,17*n**3/480-37*n**4/840,4397*n**4/161280]
        s.de=[2*n-2*n*n/3-2*n**3+116*n**4/45,7*n*n/3-8*n**3/5-227*n**4/45,56*n**3/15-136*n**4/35,4279*n**4/630]
        s.la0,s.lo0=math.radians(36),math.radians(139+50/60);s.N0=s.fwd(np.array([139+50/60]),np.array([36.]),raw=True)[1][0]
    def fwd(s,lo,la,raw=False):
        la,lo=np.radians(la),np.radians(lo)-s.lo0;q=2*math.sqrt(s.n)/(1+s.n);t=np.sinh(np.arctanh(np.sin(la))-q*np.arctanh(q*np.sin(la)))
        xi,et=np.arctan2(t,np.cos(lo)),np.arctanh(np.sin(lo)/np.sqrt(1+t*t));X,Y=xi.copy(),et.copy()
        for j,a in enumerate(s.al,1):X=X+a*np.sin(2*j*xi)*np.cosh(2*j*et);Y=Y+a*np.cos(2*j*xi)*np.sinh(2*j*et)
        return s.A*Y,s.A*X-(0 if raw else s.N0)
    def inv(s,E,N):
        xi,et=(np.asarray(N)+s.N0)/s.A,np.asarray(E)/s.A;x,y=xi.copy(),et.copy()
        for j,b in enumerate(s.be,1):x=x-b*np.sin(2*j*xi)*np.cosh(2*j*et);y=y-b*np.cos(2*j*xi)*np.sinh(2*j*et)
        c=np.arcsin(np.sin(x)/np.cosh(y));la=c.copy()
        for j,d in enumerate(s.de,1):la=la+d*np.sin(2*j*c)
        return np.degrees(s.lo0+np.arctan2(np.sinh(y),np.cos(x))),np.degrees(la)
    def ll(s,lo,la):return (np.asarray(lo)-s.lon)*s.mx,(s.lat-np.asarray(la))*s.mz
    def en(s,E,N):return s.ll(*s.inv(E,N))
def poly(rows,s,key='s'):
    """OpenDRIVE の a+b·ds+c·ds²+d·ds³ の列を s で計算（rows は [始まり,a,b,c,d]）"""
    if not len(rows):return np.zeros_like(s)
    i=np.clip(np.searchsorted(rows[:,0],s+1e-9,side='right')-1,0,len(rows)-1);d=s-rows[i,0];return rows[i,1]+d*(rows[i,2]+d*(rows[i,3]+d*rows[i,4]))
def rows(els,key):return np.array(sorted([[float(e.get(key))]+[float(e.get(k)) for k in 'abcd'] for e in els])) if els else np.zeros((0,5))
def ud(e):return {u.get('code'):u.get('value') for u in e.findall('userData')}
class Road:
    def __init__(r,e):
        r.id=e.get('id');r.name=e.get('name') or '';r.len=float(e.get('length'));r.junction=e.get('junction');r.data=ud(e)
        r.geo=[]
        for g in e.find('planView'):
            p=g.find('paramPoly3');k=[float(g.get(x)) for x in('s','x','y','hdg','length')]
            if p is not None:
                if p.get('pRange')!='normalized':raise SystemExit('pRange が normalized でない paramPoly3 には 未対応 road '+r.id)
                r.geo.append((k,[float(p.get(x)) for x in('aU','bU','cU','dU','aV','bV','cV','dV')]))
            elif g.find('line') is not None:r.geo.append((k,None))
            else:raise SystemExit('未対応の形 '+g[0].tag+' road '+r.id)
        r.s0=np.array([g[0][0] for g in r.geo]);el=e.find('elevationProfile');r.el=rows(el.findall('elevation') if el is not None else [],'s')
        ln=e.find('lanes');r.off=rows(ln.findall('laneOffset'),'s');r.sec=[]
        for x in ln.findall('laneSection'):
            o={'s':float(x.get('s')),'L':[],'R':[],'C':None}
            for side,key in(('left','L'),('center','C'),('right','R')):
                q=x.find(side)
                if q is None:continue
                for l in q.findall('lane'):
                    m=[dict(s=float(k.get('sOffset')),type=k.get('type'),w=float(k.get('width') or .15),color=k.get('color'),chg=k.get('laneChange'),
                            dash=next(((float(z.get('length')),float(z.get('space'))) for z in k.iter('line')),None),weak='#情報不足' in ud(k).get('kageyu:tags','')) for k in l.findall('roadMark')]
                    d=dict(id=int(l.get('id')),type=l.get('type'),w=rows(l.findall('width'),'sOffset'),marks=m,data=ud(l))
                    if key=='C':o['C']=d
                    else:o[key].append(d)
            o['L'].sort(key=lambda l:l['id']);o['R'].sort(key=lambda l:-l['id']);r.sec.append(o)
        for a,b in zip(r.sec,r.sec[1:]+[None]):a['e']=b['s'] if b else r.len
        r.obj=[];ob=e.find('objects')
        for x in(ob.findall('object') if ob is not None else []):
            r.obj.append(dict(name=x.get('name') or '',type=x.get('type'),s=float(x.get('s')),t=float(x.get('t')),hdg=float(x.get('hdg') or 0),len=float(x.get('length') or 0),wid=float(x.get('width') or 0),data=ud(x),
                out=[[(float(c.get('u')),float(c.get('v'))) for c in o.findall('cornerLocal')] for o in x.iter('outline')]))
        t=e.find('type/speed');r.speed=float(t.get('max')) if t is not None and (t.get('max') or '').replace('.','').isdigit() else None
    def at(r,s):
        """参照線の点 E,N と 向き"""
        s=np.clip(np.atleast_1d(np.asarray(s,float)),0,r.len);i=np.clip(np.searchsorted(r.s0,s+1e-9,side='right')-1,0,len(r.geo)-1);E,N,H=np.zeros_like(s),np.zeros_like(s),np.zeros_like(s)
        for k in np.unique(i):
            (s0,x,y,h,L),p=r.geo[k];m=i==k;q=np.clip((s[m]-s0)/L if L else 0*s[m],0,1)
            if p is None:u,v,du,dv=q*L,0*q,1+0*q,0*q
            else:
                a,b,c,d,A,B,C,D=p;u=a+q*(b+q*(c+q*d));v=A+q*(B+q*(C+q*D));du=b+q*(2*c+3*q*d);dv=B+q*(2*C+3*q*D)
            E[m]=x+u*math.cos(h)-v*math.sin(h);N[m]=y+u*math.sin(h)+v*math.cos(h);H[m]=h+np.arctan2(dv,du)
        return E,N,H
    def height(r,s):return poly(r.el,np.atleast_1d(np.asarray(s,float)))
    def offset(r,s,t):
        E,N,H=r.at(s);return E-np.sin(H)*t,N+np.cos(H)*t
    def ss(r,a,b,step=1.):
        """a〜b を こまかく区切った s。まっすぐな所は 長く"""
        q=[a,b]
        for (s0,x,y,h,L),p in r.geo:
            if s0+L<a or s0>b:continue
            q+=[v for v in(s0,s0+L) if a<v<b]
            if p is not None:
                n=max(1,math.ceil(L/step));q+=[s0+L*k/n for k in range(1,n) if a<s0+L*k/n<b]
        for R in(r.off,r.el):q+=[v for v in R[:,0] if a<v<b]
        q=sorted(q);o=[q[0]]
        for v in q[1:]:
            if v-o[-1]>.05:o.append(v)
        o[-1]=b if len(o)>1 else o[-1]
        if len(o)==1:o.append(b)
        for i in range(len(o)-1,0,-1):
            n=math.ceil((o[i]-o[i-1])/4)
            if n>1:o[i:i]=[o[i-1]+(o[i]-o[i-1])*k/n for k in range(1,n)]
        return np.array(o)
    def borders(r,sec,s):
        """その区間の 車線ごとの 内がわ・外がわの t。[(車線,t内,t外)]"""
        o=poly(r.off,s);out=[]
        for key,sg in(('L',1),('R',-1)):
            t=o.copy()
            for l in sec[key]:
                w=np.maximum(0,poly(l['w'],s-sec['s']));out.append((l,t,t+sg*w));t=t+sg*w
        return o,out
def read(path,want=None):
    """xodr を 少しずつ読む（全部を 一度に メモリへ置かない）。want(Road) が偽なら捨てる"""
    R,J,head=[],[],None
    for ev,e in ET.iterparse(path,events=('end',)):
        if e.tag=='header':head=dict(e.attrib,geo=(e.findtext('geoReference') or '').strip())
        elif e.tag=='road':
            r=Road(e);e.clear()
            if want is None or want(r):R.append(r)
        elif e.tag=='junction':
            J.append(dict(id=e.get('id'),name=e.get('name') or '',virtual=e.get('type')=='virtual',con=[(c.get('incomingRoad'),c.get('connectingRoad'),[(l.get('from'),l.get('to')) for l in c.findall('laneLink')]) for c in e.findall('connection')]));e.clear()
    if '+lon_0=139.833333333333' not in head['geo'] or '+lat_0=36 ' not in head['geo']:raise SystemExit('座標系が 第IX系ではない: '+head['geo'])
    return head,R,J
