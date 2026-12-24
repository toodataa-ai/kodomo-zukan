# 1都3県（東京の島は除く）の中かどうか：50mの方眼に ぬりつぶした地図で しらべる
import json
from PIL import Image,ImageDraw
W,E,S,N=138.9,140.95,34.85,36.35; R=0.0005
_U=json.load(open('units.json'))['units']
_w=int((E-W)/R)+1; _h=int((N-S)/R)+1
_m=Image.new('1',(_w,_h),0); _d=ImageDraw.Draw(_m)
for u in _U.values():
  for r in u['rings']:
    if len(r)>2: _d.polygon([((x-W)/R,(N-y)/R) for x,y in r],fill=1)
_px=_m.load()
def inside(x,y):
  i=int((x-W)/R); j=int((N-y)/R)
  return 0<=i<_w and 0<=j<_h and _px[i,j]==1
def buffer_mask(pts,meters):
  m=_m.copy(); d=ImageDraw.Draw(m)
  rx=meters/(111320*0.8124)/R; ry=meters/110574/R
  for x,y in pts:
    cx=(x-W)/R; cy=(N-y)/R; d.ellipse([cx-rx,cy-ry,cx+rx,cy+ry],fill=1)
  px=m.load()
  def f(x,y):
    i=int((x-W)/R); j=int((N-y)/R)
    return 0<=i<_w and 0<=j<_h and px[i,j]==1
  return f
_UR=None
def unit_at(x,y):
  # その点が どの市区町村（コード）の中か。どこでもなければ None
  global _UR
  import numpy as np
  if _UR is None:
    _UR=[]
    for code,u in _U.items():
      for r in u['rings']:
        a=np.array(r,dtype=float); _UR.append((code,a[:,0].min(),a[:,0].max(),a[:,1].min(),a[:,1].max(),a[:,0],a[:,1],np.roll(a[:,0],1),np.roll(a[:,1],1)))
  for code,x0,x1,y0,y1,xi,yi,xj,yj in _UR:
    if x<x0 or x>x1 or y<y0 or y>y1: continue
    m=((yi>y)!=(yj>y))
    if m.any() and ((xj[m]-xi[m])*(y-yi[m])/(yj[m]-yi[m])+xi[m]>x).sum()%2: return code
  return None
