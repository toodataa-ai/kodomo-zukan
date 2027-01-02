// 柱（信号・街灯・電柱・自販機・木・バス停・ポスト）を 車道の外へ：node scripts/sobu/poles33.mjs [--write]
// build.mjs で geo29 を作り直したら 必ず もう一度 --write で動かす。--write なしは 点検だけ（残りがあれば 終了コード1）
// 置いてよい所＝塗ってある舗装の外、または 描いてある歩道の上。位置は推定
import fs from 'node:fs'
import path from 'node:path'
import {APP,loadCity,raster,inCore,inGround,inPoly} from './geo.mjs'
import {carriage,plain,spans} from '../../sobu-drive/junction33.js'
const write=process.argv.includes('--write'),D=path.join(APP,'geo29'),{tris,buildings}=await loadCity(),R=raster(tris)
const cells=new Map();for(const b of buildings)for(let a=Math.floor(b.box[0]/4);a<=Math.floor(b.box[2]/4);a++)for(let c=Math.floor(b.box[1]/4);c<=Math.floor(b.box[3]/4);c++){const k=a+','+c;(cells.get(k)||cells.set(k,[]).get(k)).push(b.poly)}
const house=(x,z)=>(cells.get(Math.floor(x/4)+','+Math.floor(z/4))||[]).some(p=>inPoly(x,z,p))
let left=0
for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.json')&&f!=='index.json')){
 const file=path.join(D,f),d=JSON.parse(fs.readFileSync(file))
 const roads=d.roads.map(r=>{const P=[];for(let i=0;i<r[8].length;i+=3)P.push(r[8].slice(i,i+3));return {a:r[0],b:r[1],c:r[2],hw:r[3],par:r[7]-r[3]<=(r[2]>=5?.6:r[2]===4?1.3:2.6)?r[7]:0,P,full:r[9]}})
 const [bare]=plain(roads),car=carriage(roads.map(e=>({...e,par:0}))),inside=carriage(roads)   // 中央分離帯は よい
 // 歩道：streets29.js が 実際に描く帯と 同じ範囲（1本ずつの 左右のはし・交差点の手前まで・ほかの道の車道は のぞく）
 const arm=new Map();for(const e of roads)if(e.c>0&&e.c<7)for(const n of [e.a,e.b]){const q=arm.get(n)||{n:0,hw:0};q.n++;q.hw=Math.max(q.hw,e.hw);arm.set(n,q)}
 const pave=new Map();for(const e of roads){if(!(e.c>0&&e.c<7)||bare.has(e))continue
  const A=arm.get(e.a),B=arm.get(e.b),c=[0];for(let i=1;i<e.P.length;i++)c.push(c[i-1]+Math.hypot(e.P[i][0]-e.P[i-1][0],e.P[i][2]-e.P[i-1][2]))
  const L=c.at(-1),s0=A.n>=3?A.hw+.2:0,s1=L-(B.n>=3?B.hw+.2:0),w=Math.min(1.3,(e.full||0)-e.hw),wide=e.hw>=.66&&w>.28;if(s1-s0<=.25||!wide&&(e.hw>=.66||(e.full||0)>e.hw+.6))continue
  // 歩道を描かない細い道：車道の線の すぐ外（道ばた）なら よしとする
  const at=(s,o)=>{let i=0;while(i<c.length-2&&c[i+1]<s)i++;const a=e.P[i],b=e.P[i+1],l=Math.max(1e-6,c[i+1]-c[i]),u=(s-c[i])/l;return [a[0]+(b[0]-a[0])*u+(b[2]-a[2])/l*o,a[2]+(b[2]-a[2])*u-(b[0]-a[0])/l*o]}
  const put=(s,o)=>{const [x,z]=at(s,o);if(!car(x,z,null))pave.set(Math.round(x*10)+','+Math.round(z*10),1)}
  const free=(s,o)=>!inside(...at(s,o),e)
  for(const d of e.par?[1]:[-1,1])for(const [a,b] of wide?spans(Math.max(0,s0-.12),Math.min(L,s1+.12),v=>free(v,d*(e.hw+.1))&&free(v,d*(e.hw+w*.65)),1.2):[[s0,s1]])
   for(let s=a;s<=b;s+=.07)for(let o=.06;o<(wide?w-.04:.42);o+=.07)put(s,d*(e.hw+o))}
 const walk=(x,z)=>pave.has(Math.round(x*10)+','+Math.round(z*10)),mid=(x,z)=>inside(x,z,null)&&!car(x,z,null),out={},moved=[]
 let tree=false;const ok=(x,z,m=0)=>{for(const [a,b] of m?[[0,0],[m,0],[-m,0],[0,m],[0,-m]]:[[0,0]]){const X=x+a,Z=z+b;if(car(X,Z,null)||house(X,Z)||R.water(X,Z))return false;if(R.road(X,Z)&&!walk(X,Z)&&!(tree&&mid(X,Z)))return false}return true}
 for(const k of ['signal','lamp','pole','tree','vend','bus','post']){tree=k==='tree';const keep=[];let bad=0,drop=0;for(const v of d[k]){const [x,,z]=v
   if(!inGround(x,z,1)||inCore(x,z)||ok(x,z)||house(x,z)&&!R.road(x,z)){keep.push(v);continue}
   bad++;let q=null;for(let r=.2;r<=6&&!q;r+=.2)for(let i=0;i<24;i++){const a=i*Math.PI/12,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(ok(X,Z,.1)&&R.land(X,Z)){q=[X,Z];break}}
   // 同じ角に 同じ向きの信号が もう有れば、重ねて立てない
   if(!q||k!=='tree'&&keep.some(w=>Math.hypot(w[0]-q[0],w[2]-q[1])<(k==='signal'?1.6:.5)&&(k!=='signal'||Math.cos(w[3]-v[3])>.5))){drop++;continue}
   const y=R.height(q[0],q[1]);if(k==='pole')moved.push([x,z,+q[0].toFixed(2),y==null?v[1]:+y.toFixed(3),+q[1].toFixed(2)]);keep.push([+q[0].toFixed(2),y==null?v[1]:+y.toFixed(3),+q[1].toFixed(2),...v.slice(3)])}
  if(bad)out[k]=`${bad}/${d[k].length}（はぶく${drop}）`;left+=bad;d[k]=keep}
 // 電線は 動かした電柱に ついて行く
 for(const w of d.wires)for(const o of [0,3]){const m=moved.find(m=>Math.hypot(m[0]-w[o],m[1]-w[o+2])<.06);if(m)[w[o],w[o+1],w[o+2]]=m.slice(2)}
 console.log(f,'車道の中',JSON.stringify(out));if(write)fs.writeFileSync(file,JSON.stringify(d))}
console.log(write?'直した':'残り',left);process.exit(!write&&left?1:0)
