import numpy as np,json
from PIL import Image,ImageDraw
from skimage.morphology import skeletonize,binary_closing,binary_opening,disk,remove_small_objects,remove_small_holes
from scipy import ndimage as ndi
a=np.load('rd.npy');R=.2;X0,X1,Z0,Z1=-565,545,-130,130
W=int((X1-X0)/R);H=int((Z1-Z0)/R)
im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
dark={0x53595b,0x434a4f,0x444b51,0x41474d}
for t in a:
    if int(t[0]) in dark:
        d.polygon([((t[1]-X0)/R,(t[3]-Z0)/R),((t[4]-X0)/R,(t[6]-Z0)/R),((t[7]-X0)/R,(t[9]-Z0)/R)],fill=255)
m=np.array(im)>0
imy=Image.new('F',(W,H),0.);dy=ImageDraw.Draw(imy)
for t in a:
    if int(t[0]) in dark:
        dy.polygon([((t[1]-X0)/R,(t[3]-Z0)/R),((t[4]-X0)/R,(t[6]-Z0)/R),((t[7]-X0)/R,(t[9]-Z0)/R)],fill=float((t[2]+t[5]+t[8])/3))
YG=np.array(imy)
m=binary_closing(m,disk(2));m=remove_small_holes(m,200);m=binary_opening(m,disk(3));m=remove_small_objects(m,2000)
dist=ndi.distance_transform_edt(m)*R
sk=skeletonize(m)
Image.fromarray((m*120+sk*135).astype(np.uint8)).save('mask.png')
# graph
ys,xs=np.nonzero(sk);S=set(zip(ys,xs))
nb=lambda p:[(p[0]+dy,p[1]+dx) for dy in(-1,0,1) for dx in(-1,0,1) if (dy or dx) and (p[0]+dy,p[1]+dx) in S]
deg={p:len(nb(p)) for p in S}
nodes=[p for p in S if deg[p]!=2]
nid={}
# merge adjacent node pixels
for p in nodes:
    if p in nid:continue
    k=len(set(nid.values()));stack=[p];nid[p]=k
    while stack:
        q=stack.pop()
        for r in nb(q):
            if r not in nid and deg[r]!=2:nid[r]=k;stack.append(r)
vis=set();edges=[]
for p in nodes:
    for r in nb(p):
        if deg[r]!=2 and nid.get(r)==nid[p]:continue
        path=[p,r];prev=p;cur=r
        if (p,r) in vis:continue
        while deg.get(cur,0)==2:
            n=[q for q in nb(cur) if q!=prev and q not in path[-3:]]
            if not n:break
            prev,cur=cur,n[0];path.append(cur)
        vis.add((cur,path[-2]) if len(path)>1 else (cur,p))
        vis.add((p,r))
        edges.append((nid[p],nid.get(cur,-1),path))
def rdp(P,e):
    if len(P)<3:return P
    a,b=np.array(P[0]),np.array(P[-1]);ab=b-a;L=np.hypot(*ab)
    dd=[abs(ab[0]*(q[1]-a[1])-ab[1]*(q[0]-a[0]))/L if L>0 else np.hypot(*(np.array(q)-a)) for q in P]
    i=int(np.argmax(dd))
    if dd[i]>e:return rdp(P[:i+1],e)[:-1]+rdp(P[i:],e)
    return [P[0],P[-1]]
out=[];ncoord={}
for p,k in nid.items():ncoord.setdefault(k,[]).append(p)
seen=set()
for a_,b_,path in edges:
    key=(min(a_,b_),max(a_,b_),len(path))
    if key in seen:continue
    seen.add(key)
    pts=[(X0+(x+.5)*R,Z0+(y+.5)*R) for y,x in path]
    L=sum(np.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]) for i in range(len(pts)-1))
    hw=float(np.median([dist[y,x] for y,x in path]))
    if b_<0 or L<2.5:continue
    if hw<.55:continue
    s=rdp(pts,.15)
    if any(abs(x-(-35.95-.096*(z+34.62)))<3.2 and -92<z<14 for x,z in pts):continue
    s3=[]
    for x,z in s:
        i=min(H-1,max(0,int((z-Z0)/R)));j=min(W-1,max(0,int((x-X0)/R)))
        win=YG[max(0,i-3):i+4,max(0,j-3):j+4];mm=np.array(im)[max(0,i-3):i+4,max(0,j-3):j+4]>0
        y=float(win[mm].mean()) if mm.any() else 0.
        s3+= [round(x,2),round(y+.01,3),round(z,2)]
    out.append([a_,b_,round(hw,2),s3])
used=set([e[0] for e in out]+[e[1] for e in out])
print('edges',len(out),'nodes',len(used),'len',round(sum(sum(np.hypot(e[3][i+3]-e[3][i],e[3][i+5]-e[3][i+2]) for i in range(0,len(e[3])-3,3)) for e in out)))
hws=sorted(e[2] for e in out);print('hw pct',[hws[int(len(hws)*p)] for p in [.1,.5,.9]])
json.dump(out,open('lanes28.json','w'),separators=(',',':'))
