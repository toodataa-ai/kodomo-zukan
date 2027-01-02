// 壁の欠けた建物をさがす：閉じた形なら 壁の「向き×面積」を全部たすと 0 になる。残った量＝足りない壁の面積
// 使い方: node scripts/sobu/holes.mjs [最小の面積 既定2]
import {loadCity} from './geo.mjs'
export async function holes(min=2){
 const {buildings}=await loadCity(),out=[]
 for(const b of buildings){if(!b.parts.length)continue;let X=0,Z=0,A=0,lo=1e9;const V=new Map(),E=new Map(),P=[],key=(x,y,z)=>{const k=[x,y,z].map(v=>Math.round(v*50)).join();if(!V.has(k)){V.set(k,P.length);P.push([x,y,z])}return V.get(k)}
  for(const t of b.parts)for(let i=0;i<t.length;i+=15){const a=[0,5,10].map(o=>[t[i+o],t[i+o+1],t[i+o+2]]),u=a[1].map((v,k)=>v-a[0][k]),w=a[2].map((v,k)=>v-a[0][k]);X+=(u[1]*w[2]-u[2]*w[1])/2;Z+=(u[0]*w[1]-u[1]*w[0])/2;A+=Math.hypot(u[1]*w[2]-u[2]*w[1],u[0]*w[1]-u[1]*w[0])/2
   const k=a.map(v=>key(...v));for(const v of a)lo=Math.min(lo,v[1]);for(const [m,n] of [[0,1],[1,2],[2,0]]){if(k[m]===k[n])continue;const f=k[m]+'_'+k[n],r=k[n]+'_'+k[m];if(E.has(r)&&E.get(r)>0)E.get(r)===1?E.delete(r):E.set(r,E.get(r)-1);else E.set(f,(E.get(f)||0)+1)}}
  const miss=Math.hypot(X,Z);if(miss<min)continue
  const open=[...E.keys()].map(e=>e.split('_').map(i=>P[i])).filter(([p,q])=>Math.max(p[1],q[1])>lo+.2)
  out.push({id:b.id,miss,A,dir:[X/miss,Z/miss],lo,h:b.h,box:b.box,open})}
 return out.sort((a,b)=>b.miss-a.miss)
}
if(process.argv[1]===new URL(import.meta.url).pathname){const L=await holes(+process.argv[2]||2);console.log('欠けのある建物',L.length);for(const b of L.slice(0,40))console.log(b.id,'欠け',b.miss.toFixed(1),'壁',b.A.toFixed(0),'向き',b.dir.map(v=>v.toFixed(2)).join(),'中心',((b.box[0]+b.box[2])/2).toFixed(0),((b.box[1]+b.box[3])/2).toFixed(0),'高さ',b.h.toFixed(1),'開いた辺',b.open.length,b.open.length<8?JSON.stringify(b.open.map(e=>e.map(p=>p.map(v=>+v.toFixed(1))))):'')}
