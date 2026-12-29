export function soft(T){
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false}),M=new T.Matrix4(),p=new T.Matrix4()
let cacheKey,w,h,img,z,pixels,groups=[],last=-100;const ROCK=new T.Color(0x857f70)
function setSize(W,H){cacheKey=null;let k=Math.min(1.5,860/W);w=canvas.width=Math.round(W*k);h=canvas.height=Math.round(H*k);img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer);z=new Float32Array(w*h)}
function tri(A,B,C,color){
let ax=A[0],ay=A[1],bx=B[0],by=B[1],cx=C[0],cy=C[1],u=bx-ax,v=by-ay,s=cx-ax,t=cy-ay,det=u*t-v*s
if(det>=-.045)return
let l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bot=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
if(l>r||top>bot)return
let d=A[2],e=B[2]-d,f=C[2]-d,dx=(t*e-v*f)/det,dy=(u*f-s*e)/det
for(let y=top;y<=bot;y++){
let a=(l-ax)*t-(y-ay)*s,b=(y-ay)*u-(l-ax)*v,q=d+dx*(l-ax)+dy*(y-ay)
for(let x=l,i=y*w+l;x<=r;x++,i++,a+=t,b-=v,q+=dx)if(a<=.001&&b<=.001&&a+b>=det-.001&&q>z[i]){pixels[i]=color;z[i]=q}
}}
function prepare(scene){
// 描画するもの：InstancedMesh と、道路などの頂点色つきのふつうの Mesh
scene.traverse(o=>{
if(o.isInstancedMesh||o.isMesh&&o.geometry?.attributes?.position&&o.userData.masks)groups.push({o,list:null})
})
}
function unpack(o,wide=false){
let list=[],c=new T.Color(),v=new T.Vector3(),g=o.geometry,geo=g.type==='IcosahedronGeometry'?new T.IcosahedronGeometry(.5,0):g.type==='CylinderGeometry'?new T.CylinderGeometry(g.parameters.radiusTop,g.parameters.radiusBottom,1,6):g
let pos=geo.attributes.position,idx=geo.index?.array||Array.from({length:pos.count},(_,i)=>i),vc=!o.isInstancedMesh&&geo.attributes.color
// ふつうの Mesh（道路・路地）：大きな面は小さな区画に分けて、区画ごとに見える・見えないを決める
if(!o.isInstancedMesh){let cells=new Map(),P=pos.array,C=vc?.array,cc=new T.Color()
for(let j=0;j<idx.length;j+=3){let a=idx[j],b=idx[j+1],e=idx[j+2],cx=(P[a*3]+P[b*3]+P[e*3])/3,cz=(P[a*3+2]+P[b*3+2]+P[e*3+2])/3,k=Math.floor(cx/24)+','+Math.floor(cz/24)
if(!cells.has(k))cells.set(k,{vm:new Map(),verts:[],faces:[]});let cl=cells.get(k),ids=[a,b,e].map(q=>{if(!cl.vm.has(q)){cl.vm.set(q,cl.verts.length);cl.verts.push([P[q*3],P[q*3+1],P[q*3+2]])}return cl.vm.get(q)})
let col=null;if(C){cc.setRGB((C[a*3]+C[b*3]+C[e*3])/3,(C[a*3+1]+C[b*3+1]+C[e*3+1])/3,(C[a*3+2]+C[b*3+2]+C[e*3+2])/3).convertLinearToSRGB();col=cc.clone()}
let ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],wx=P[e*3]-P[a*3],wy=P[e*3+1]-P[a*3+1],wz=P[e*3+2]-P[a*3+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,nl=Math.hypot(nx,ny,nz)||1
if(ny<0){nx=-nx;ny=-ny;nz=-nz;let t=ids[1];ids[1]=ids[2];ids[2]=t}
cl.faces.push([ids[0],ids[1],ids[2],.64+.34*Math.max(0,(-.52*nx+.79*ny+.34*nz)/nl)+.065*ny/nl,col])}
for(let cl of cells.values())list.push(bound({mask:null,verts:cl.verts,faces:cl.faces,col:null}))
return list}
for(let i=0;i<o.count;i++){
let mask=o.userData.masks[i];if(mask?.hidden)M.copy(mask.parts.find(q=>q[0]===o&&q[1]===i)[2]);else o.getMatrixAt(i,M);let m=M.elements,verts=[],faces=[]
if(wide&&Math.hypot(...m.slice(0,11))<1.22)continue
for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(M);verts.push([v.x,v.y,v.z])}
let col=null
if(o.instanceColor){o.getColorAt(i,c);col=c.clone().convertLinearToSRGB()}
let N=new T.Matrix3().getNormalMatrix(M);const GC=o.userData.ground&&geo.attributes.color?geo.attributes.color.array:null
for(let j=0;j<idx.length;j+=3){
v.fromBufferAttribute(geo.attributes.normal,idx[j]).applyMatrix3(N).normalize()
let fc=null
// 地面：頂点の色（草・砂・畑など）を使い、急な斜面は岩はだ、面ごとに少し色むら（大きな三角が一色に見えないように）
if(GC){let A=idx[j],B=idx[j+1],E=idx[j+2];fc=new T.Color((GC[A*3]+GC[B*3]+GC[E*3])/3,(GC[A*3+1]+GC[B*3+1]+GC[E*3+1])/3,(GC[A*3+2]+GC[B*3+2]+GC[E*3+2])/3).convertLinearToSRGB()
let cx=verts[A][0]+verts[B][0],cz=verts[A][2]+verts[B][2],hh=((Math.imul(Math.floor(cx*1.7),73856093)^Math.imul(Math.floor(cz*1.9),19349663))>>>0)%1000/1000,sl=v.y
if(sl<.72)fc.lerp(ROCK,Math.min(1,(.72-sl)*2.4)*(.5+.35*hh));fc.multiplyScalar(.92+.13*hh)}
faces.push([idx[j],idx[j+1],idx[j+2],.64+.34*Math.max(0,-.52*v.x+.79*v.y+.34*v.z)+.065*v.y,fc])
}
list.push(bound({mask:o.userData.masks[i],verts,faces,col}))
}
return list
}
// 見える・見えないの判定に使う球：実際の頂点から中心と半径を求める（大きな地面が原点だけで判定されて消えないように）
function bound(it){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let [X,Y,Z] of it.verts){if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;if(Z<z0)z0=Z;if(Z>z1)z1=Z}
it.x=(x0+x1)/2;it.y=(y0+y1)/2;it.z=(z0+z1)/2;it.r=Math.hypot(x1-x0,y1-y0,z1-z0)/2+.01;it.big=it.r>30;return it}
let projected=Array.from({length:20000},()=>[0,0,0])
let bakeSig=null
const N=1536,shadow=new Float32Array(N*N),scale=N/80
function bake(){
let save=[w,h,z,pixels];w=h=N;z=shadow;shadow.fill(0);pixels=new Uint32Array(N*N)
// 影は、いま見えている物だけから作る（路線を切りかえて消えた線路の影を残さない）
for(let g of groups){let {o}=g;if(o.parent.type!=='Scene'||!o.castShadow||!o.visible||!o.parent.visible||!(o.boundingSphere?.center.length()<52))continue
let list=g.list||(g.list=unpack(o))
for(let item of list){
if(item.y<.15||item.r>15)continue
for(let j=0;j<item.verts.length;j++){
let [X,Y,Z]=item.verts[j],v=projected[j]
v[0]=N/2+(X+.718*Y)*scale;v[1]=N/2+(Z-.522*Y)*scale;v[2]=Y+2
}
for(let face of item.faces)tri(projected[face[0]],projected[face[1]],projected[face[2]],1)
}}
;[w,h,z,pixels]=save
}
function shade(cam){
let a=cam.matrixWorld.elements,f=cam.projectionMatrix.elements
for(let j=0,i=0;j<h;j++){
let v=(1-j*2/h)/f[5],sx=a[4]*v-a[8],sy=a[5]*v-a[9],sz=a[6]*v-a[10]
for(let k=0;k<w;k++,i++){
if(!z[i])continue
let d=1/z[i],u=(k*2/w-1)/f[0],X=a[12]+(sx+a[0]*u)*d,Y=a[13]+(sy+a[1]*u)*d,Z=a[14]+(sz+a[2]*u)*d
let ix=Math.round(N/2+(X+.718*Y)*scale),iz=Math.round(N/2+(Z-.522*Y)*scale)
if(ix<1||ix>=N-1||iz<1||iz>=N-1)continue
let q=iz*N+ix,H=Y+2.095
let oc=(shadow[q]>H)+(shadow[q+1]>H)+(shadow[q+N]>H)+(shadow[q+N+1]>H)
let noise=((Math.imul((X*123)|0,13881349)^Math.imul((Z*111)|0,71309303))&255)/128-1
let l=1-.083*oc+noise*(Y<.25?.065:.016),c=pixels[i]
pixels[i]=0xff000000|Math.min(255,(c&255)*l)|(Math.min(255,((c>>8)&255)*l)<<8)|(Math.min(255,(c>>>16&255)*(l+.014*oc))<<16)
}}
}
const o0ok=t=>t.lengthSq()>0
function render(scene,cam){
let key=[Math.floor(performance.now()/160),cam.position.x,cam.position.y,cam.position.z,cam.aspect,scene.background.r,w,h,document.getElementById('train').value,document.getElementById('cars').firstElementChild.getAttribute('transform')].join()
if(key===cacheKey||performance.now()-last<40)return;cacheKey=key;last=performance.now()
if(!groups.length)prepare(scene)
{let sg=0;for(let i=0;i<groups.length;i++){let o=groups[i].o;if(o.castShadow&&o.parent.type==='Scene'&&o.visible&&o.parent.visible&&o.boundingSphere?.center.length()<52)sg=(sg*31+i+1)|0}if(sg!==bakeSig){bakeSig=sg;bake()}}
let night=scene.background.r<.1,light=night?.52:1
pixels.fill(night?0xff432918:0xffeddbb8);z.fill(0)
cam.updateMatrixWorld();scene.updateMatrixWorld();p.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
const cp=cam.position,tg=cam.userData.tgt,sightOn=!!tg&&o0ok(tg),sx=tg?tg.x-cp.x:0,sy=tg?tg.y-cp.y:0,sz=tg?tg.z-cp.z:0,hl2=Math.max(.001,sx*sx+sz*sz)
for(let group of groups){
let o=group.o
if(!o.visible||!o.parent.visible){if(group.list&&last-group.used>3500)group.list=null;continue}
group.used=last
let wide=!scene.fog.density&&cam.position.length()>290&&o.parent.type==="Scene"
if(group.wide!==wide){group.wide=wide;if(wide||group.lite)group.list=null;group.lite=wide}
let list=group.list||(group.list=unpack(o,wide))
let a=M.multiplyMatrices(p,o.matrixWorld).elements,base=o.material.color.clone().convertLinearToSRGB()
for(let item of list){
if(item.mask?.hidden)continue
// カメラと見ている所のあいだの木や小物は描かない（駅や線路が木でかくれないように）
if(sightOn&&o.isInstancedMesh){let m=item.mask,X,Z,R,top=null;if(m?.tree){X=m.x;Z=m.z;R=m.r*.85+.3;top=m.y+m.h*.85}else if(o.userData.forest){X=item.x;Z=item.z;R=item.r*.6+.3;top=item.y+item.r*.8}
if(top!==null){let t=((X-cp.x)*sx+(Z-cp.z)*sz)/hl2;if(t>0&&t<.9){let ex=X-cp.x-t*sx,ez=Z-cp.z-t*sz;if(ex*ex+ez*ez<R*R&&top>cp.y+t*sy-.2)continue}}}
if(item.verts.length>projected.length)for(let k=projected.length;k<item.verts.length;k++)projected.push([0,0,0])
let {x,y,z:Z,r,verts,faces,col}=item,d=a[3]*x+a[7]*y+a[11]*Z+a[15]
if(scene.fog.density&&d-r>188&&!item.big||d+r<.12||Math.abs(a[0]*x+a[4]*y+a[8]*Z+a[12])>d+5*r||Math.abs(a[1]*x+a[5]*y+a[9]*Z+a[13])>d+4*r||r*h<d*.7)continue
for(let j=0;j<verts.length;j++){
let b=verts[j],X=b[0],Y=b[1],D=b[2],q=projected[j],depth=a[3]*X+a[7]*Y+a[11]*D+a[15],k=1/Math.max(.12,depth)
q[3]=depth;q[4]=a[0]*X+a[4]*Y+a[8]*D+a[12];q[5]=a[1]*X+a[5]*Y+a[9]*D+a[13]
q[0]=w*.5*(1+(a[0]*X+a[4]*Y+a[8]*D+a[12])*k);q[1]=h*.5*(1-(a[1]*X+a[5]*Y+a[9]*D+a[13])*k);q[2]=k
}
let pigment=col||base,fog=scene.fog.density&&r>23&&y<0&&pigment.b>pigment.r+.2?.16:scene.fog.density?Math.min(.48,Math.max(0,(d-49)*.0045)):0,f=255*light*(1-fog)
for(let j=0;j<faces.length;j++){
let face=faces[j],l=f*face[3],pg=face[4]||pigment,color=0xff000000|(Math.min(255,pg.r*l+fog*189*light))|(Math.min(255,pg.g*l+fog*216*light)<<8)|(Math.min(255,pg.b*l+fog*218*light)<<16)
let A=projected[face[0]],B=projected[face[1]],C=projected[face[2]]
if(Math.min(A[3],B[3],C[3])>=.12)tri(A,B,C,color)
else if(Math.max(A[3],B[3],C[3])>.12){
let out=[],prev=C
for(let cur of [A,B,C]){
if((prev[3]>.12)!=(cur[3]>.12)){
let t=(.12-prev[3])/(cur[3]-prev[3])
out.push([w*.5*(1+(prev[4]+t*(cur[4]-prev[4]))/.12),h*.5*(1-(prev[5]+t*(cur[5]-prev[5]))/.12),1/.12])
}
if(cur[3]>.12)out.push(cur);prev=cur
}
for(let i=2;i<out.length;i++)tri(out[0],out[i-1],out[i],color)
}
}
}}
shade(cam);ctx.putImageData(img,0,0)
}
return {cpu:true,domElement:canvas,setPixelRatio(){},shadowMap:{},setSize,render}
}
