// 車の動きを 描画なしで早回しして数える（改修の前後・試験場のどれでも 同じ物差し）：node scripts/sobu/motion.mjs "名前|URL|x|z|秒" …
// 重なり＝車どうしが食いこむ組（1回の点検あたり）、横すべり＝進む向きと車体が15度より ずれた割合、急回転＝半径4.3mより小さく回った割合、反対側・中央またぎ＝中央線のある道での割合（右折で交差点を横切る時も入る）
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright'),[,,...J]=process.argv
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
await Promise.all(J.map(async j=>{const [name,url,x,z,sec]=j.split('|'),p=await b.newPage({viewport:{width:200,height:120}});p.on('pageerror',e=>console.log('ERR',name,e.message))
 await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.__streets29||window.__lab,null,{timeout:60000,polling:300})
 const r=await p.evaluate(async([x,z,sec])=>{const L=window.__lab,q=L?L.S:__streets29,cam=L?L.camera:__drive.dbg.camera;if(!L){__drive.exitDrive();window.__camHook=c=>{c.position.set(x,9,z);c.lookAt(x+5,0,z)}}
  const t0=performance.now();while(!q.ready(x)&&performance.now()-t0<30000)await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(r));window.requestAnimationFrame=()=>0;if(L)L.hold=true;cam.position.set(x,9,z);cam.updateMatrixWorld()
  const near=c=>c.x!==null&&Math.abs(c.x-x)+Math.abs(c.z-z)<110,S=new Map(),o={cars:0,move:0,overlap:0,pairs:0,slip:0,spin:0,jump:0,wrong:0,n:0,stuck:0},H=new Map();let T=1e4,ms=0,k=0
  for(let i=0;i<sec*20;i++){T+=.05;const a=performance.now();q.move(T,x,0,false);ms+=performance.now()-a
   for(const c of q.list){if(!near(c)){S.delete(c);continue}const r=S.get(c);if(r&&i>200){const d=Math.hypot(c.x-r.x,c.z-r.z);if(d>.6)o.jump++;else if(d>.02){o.n++;const h=Math.atan2(-(c.z-r.z),c.x-r.x),w=v=>Math.abs(Math.atan2(Math.sin(v),Math.cos(v)))
      if(w(h-c.yaw)>.26)o.slip++                                  // 進む向きと車の向きが 15度より ずれている（横すべり）
      if(w(c.yaw-r.yaw)/d>1)o.spin++}}                           // 回転半径 1（約4.3m）より小さい 急な向きの変化
    S.set(c,{x:c.x,z:c.z,yaw:c.yaw})}
   if(i>200&&i%40===0){k++;const A=q.list.filter(near);o.cars+=A.length;o.move+=A.filter(c=>c.v>.3).length
    for(let m=0;m<A.length;m++)for(let n=m+1;n<A.length;n++){const c=A[m],d=A[n],dx=d.x-c.x,dz=d.z-c.z;if(dx*dx+dz*dz>9||Math.abs(c.y-d.y)>.6)continue;const f=(a,b,dx,dz)=>Math.abs(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw))<(a.K.L+b.K.L)/2*.85&&Math.abs(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))<.3;if(f(c,d,dx,dz)&&f(d,c,-dx,-dz))o.overlap++}
    for(const c of A){const k=c.k;if(!k||k.one||k.hw<.42||k.c===0||!k.P)continue;let b=1e9,off=0,In=false;for(let m=1;m<k.P.length;m++){const p=k.P[m-1],q=k.P[m],vx=q[0]-p[0],vz=q[2]-p[2],l=Math.hypot(vx,vz)||1,t=((c.x-p[0])*vx+(c.z-p[2])*vz)/l/l,u=Math.max(0,Math.min(1,t)),d=Math.hypot(c.x-p[0]-vx*u,c.z-p[2]-vz*u);if(d<b){b=d;off=((c.x-p[0])*vz-(c.z-p[2])*vx)/l;In=t>=0&&t<=1}}
     if(In){o.w0=(o.w0||0)+1;if(off<-.05)o.wrong++;else if(off<.17)o.mid=(o.mid||0)+1}}}
   if(i===sec*20-1201)for(const c of q.list)if(near(c))H.set(c,[c.x,c.z])}
  for(const [c,[a,b]] of H)if(near(c)&&Math.hypot(c.x-a,c.z-b)<.3)o.stuck++
  return {車:+(o.cars/k).toFixed(0),動いている:+(o.move/k).toFixed(0),重なり組:+(o.overlap/k).toFixed(2),横すべり率:+(o.slip/o.n*100).toFixed(2),急回転率:+(o.spin/o.n*100).toFixed(2),とび:o.jump,'反対側%':+(o.wrong/o.w0*100||0).toFixed(1),'中央またぎ%':+((o.mid||0)/o.w0*100||0).toFixed(1),'60秒動かない':o.stuck,計算ms:+(ms/sec/20).toFixed(2)}},[+x,+z,+(sec||120)])
 console.log(name,JSON.stringify(r))}))
await b.close()
