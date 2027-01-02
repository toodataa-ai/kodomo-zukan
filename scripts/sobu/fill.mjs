// 壁の欠けた建物の 足りない壁を作る → sobu-drive/walls29.json  {番号:{t:[x,y,z, …三角形], p:[nx,nz,d, …大きく直した壁の平面]}}
// 使い方: node scripts/sobu/fill.mjs
// 形の開いた辺のうち「足りない向き」の面の上のはしになる辺から、下の面（なければ地面）まで壁をおろす
import fs from 'node:fs'
import path from 'node:path'
import {loadCity,APP} from './geo.mjs'
import {holes} from './holes.mjs'
const {buildings}=await loadCity(),by=new Map(buildings.map(b=>[b.id,b])),out={};let n=0,m=0,before=0,after=0,skip=0
for(const h of await holes(1)){
 if(h.miss/h.A>.8){skip++;continue}               // 壁が1枚だけの板（駅の外壁など）は 建物ではない
 if([7000,9172,4947,4870].includes(h.id))continue // 作り直した名所
 const b=by.get(h.id),T=[];for(const t of b.parts)for(let i=0;i<t.length;i+=15)T.push([0,5,10].map(o=>[t[i+o],t[i+o+1],t[i+o+2]]))
 // 点(x,z)の すぐそばに立つ、法線が(nx,nz)とほぼ平行な壁が しめている高さの範囲
 const wallsAt=(x,z,nx,nz)=>{const R=[];for(const t of T){const u=t[1].map((v,k)=>v-t[0][k]),w=t[2].map((v,k)=>v-t[0][k]),N=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...N);if(l<1e-6||Math.abs((N[0]*nx+N[2]*nz)/l)<.96)continue
   if(Math.abs((x-t[0][0])*N[0]+(z-t[0][2])*N[2])/l>.12)continue
   // 壁の面の上で、水平の位置 a での 上下の交点
   const A=v=>v[0]*-nz+v[2]*nx,a=x*-nz+z*nx,ys=[];for(let i=0;i<3;i++){const p=t[i],q=t[(i+1)%3],pa=A(p),qa=A(q);if((pa-a)*(qa-a)<=0&&Math.abs(pa-qa)>1e-6)ys.push(p[1]+(q[1]-p[1])*(a-pa)/(qa-pa))}
   if(ys.length>1)R.push([Math.min(...ys),Math.max(...ys)])}return R}
 const tri=[],pl=[];let sx=0,sz=0
 for(const [p,q] of h.open){const dx=q[0]-p[0],dz=q[2]-p[2],L=Math.hypot(dx,dz);if(L<.06)continue
  const nx=dz/L,nz=-dx/L                                     // 辺 q→p を上のはしに持つ面の 外むき
  if(nx*h.dir[0]+nz*h.dir[1]<-.3===false&&nx*-h.dir[0]+nz*-h.dir[1]>.3)continue
  let area=0;const K=Math.max(1,Math.ceil(L/.8));let P=null,run=null
  const put=()=>{if(!run)return;const [P,c]=run;tri.push([P[0],P[1],P[2]],[P[0],P[3],P[2]],[c[0],c[3],c[2]],[P[0],P[1],P[2]],[c[0],c[3],c[2]],[c[0],c[1],c[2]]);run=null}
  for(let k=0;k<=K;k++){const f=k/K,g=Math.min(.985,Math.max(.015,f)),x=p[0]+dx*f,z=p[2]+dz*f,y=p[1]+(q[1]-p[1])*f,X=p[0]+dx*g,Z=p[2]+dz*g,R=wallsAt(X,Z,nx,nz)
   const Y=p[1]+(q[1]-p[1])*g;let lo=h.lo;let has=false;for(const [a,c] of R){if(a<Y-.12&&c>Y-.08)has=true;if(c<=Y-.08)lo=Math.max(lo,c)}
   const c=[x,y,z,has?y:lo];if(P&&(P[1]-P[3]>.05||c[1]-c[3]>.05)){if(run&&Math.abs(run[1][3]-c[3])<.01&&Math.abs(run[0][3]-c[3])<.01)run[1]=c;else{put();run=[P,c]}const A=L/K*((P[1]-P[3])+(c[1]-c[3]))/2;area+=A;sx+=nx*A;sz+=nz*A}else put();P=c}put()
  if(area>2)pl.push(nx,nz,p[0]*nx+p[2]*nz)}
 if(!tri.length)continue
 // 足して 欠けが へる時だけ使う（向きは どちらでもよい：描くのは両面）
 const miss=Math.min(Math.hypot(h.dir[0]*h.miss-sx,h.dir[1]*h.miss-sz),Math.hypot(h.dir[0]*h.miss+sx,h.dir[1]*h.miss+sz))
 if(miss>h.miss*.75){skip++;if(h.miss>15)console.log('直せない',h.id,h.miss.toFixed(0),'→',miss.toFixed(0),'中心',h.box.map(v=>v.toFixed(0)).join());continue}
 out[h.id]={t:tri.flat().map(v=>+v.toFixed(2)),p:pl.map(v=>+v.toFixed(3))};n++;m+=tri.length/3;before+=h.miss;after+=miss}
fs.writeFileSync(path.join(APP,'walls29.json'),JSON.stringify(out));console.log('直した建物',n,'三角形',m,'欠けの面積',before.toFixed(0),'→',after.toFixed(0),'見送り',skip,'8806' in out?'8806 あり':'8806 なし',fs.statSync(path.join(APP,'walls29.json')).size)
