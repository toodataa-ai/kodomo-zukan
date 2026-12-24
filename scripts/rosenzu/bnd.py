# 市区町村（政令市は区）の界・都県境の線と、界の両側に書く名前を rz.json に足す
import json,math,sys
import region
F=sys.argv[1]
d=json.load(open(F)); U=json.load(open('units.json'))
W,N=138.9,36.35; LAT0=35.68; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def P(x,y): return ((x-W)*KX/10,(N-y)*KY/10)
def iP(x,y): return (x*10/KX+W, N-y*10/KY)
def rdp(pts,eps):
  if len(pts)<3: return pts
  a,b=pts[0],pts[-1];L=math.hypot(b[0]-a[0],b[1]-a[1]);mi,md=0,0
  for i in range(1,len(pts)-1):
    p=pts[i];dd=abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L if L>0 else math.hypot(p[0]-a[0],p[1]-a[1])
    if dd>md: mi,md=i,dd
  if md>eps: return rdp(pts[:mi+1],eps)[:-1]+rdp(pts[mi:],eps)
  return [a,b]
units=U['units']
KN=json.load(open('unit_kana.json'))
def kn(code,other):
  if code.startswith('P:'): return KN[code]
  op=pref(other)
  return (KN['P:'+units[code]['pref']]+' '+KN[code]) if op!=units[code]['pref'] else KN[code]
def nm(code,other):
  if code.startswith('P:'): return code[2:]
  u=units[code]
  op=units[other]['pref'] if not other.startswith('P:') else other[2:]
  return (u['pref']+' '+u['name']) if op!=u['pref'] else u['name']
def pref(code): return code[2:] if code.startswith('P:') else units[code]['pref']
bd=[];bad=0
for arc in U['arcs']:
  a,b=arc['a'],arc['b']
  pts=[P(*c) for c in arc['pts']]
  closed=pts[0]==pts[-1] and len(pts)>3
  if closed: h=len(pts)//2; sp=rdp(pts[:h+1],3)[:-1]+rdp(pts[h:],3)
  else: sp=rdp(pts,3)
  if len(sp)<2: continue
  t=1 if pref(a)!=pref(b) else 0
  # 線の すすむ向きの 左がわが どちらか（まん中あたりの いくつかの点で しらべて 多いほう）
  va=vb=0
  for k in range(max(1,len(pts)//12)//1 and 0, 0): pass
  step=max(1,(len(pts)-1)//9)
  for k in range(0,len(pts)-1,step):
    p,q=pts[k],pts[k+1];L=math.hypot(q[0]-p[0],q[1]-p[1])
    if L==0: continue
    nx,ny=(q[1]-p[1])/L,-(q[0]-p[0])/L  # 画面（yは下向き）で 左
    x,y=(p[0]+q[0])/2,(p[1]+q[1])/2
    s1=region.unit_at(*iP(x+nx*3,y+ny*3)); s2=region.unit_at(*iP(x-nx*3,y-ny*3))
    if s1==a or s2==b: va+=1
    if s1==b or s2==a: vb+=1
    if s1 is None and a.startswith('P:') or s2 is None and b.startswith('P:'): va+=1
    if s1 is None and b.startswith('P:') or s2 is None and a.startswith('P:'): vb+=1
  if va==vb: bad+=1; continue
  A,B=(a,b) if va>vb else (b,a)
  bd.append([t,nm(A,B),nm(B,A),pref(A),pref(B),[round(v) for q in sp for v in q],kn(A,B),kn(B,A),KN['P:'+pref(A)],KN['P:'+pref(B)]])
d['bd']=bd; d.pop('bl',None)
json.dump(d,open(F,'w'),ensure_ascii=False,separators=(',',':'))
print('boundary lines',len(bd),'points',sum(len(x[5])//2 for x in bd),'side unknown',bad)
