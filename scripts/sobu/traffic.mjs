// 車の動きを 描画なしで早回しして調べる：重なり・信号無視・道から外れ・動けない車
// 使い方: node scripts/sobu/traffic.mjs --url http://localhost:8102/sobu-drive/ [--x 200] [--sec 180]
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log('エラー',e.message))
await p.goto(arg('url'),{waitUntil:'commit'});await p.waitForFunction(()=>window.__streets29,{timeout:60000})
console.log(JSON.stringify(await p.evaluate(async([x,z,sec])=>{
 const q=__streets29,cam=__drive.dbg.camera;__drive.exitDrive();window.__camHook=c=>{c.position.set(x,9,z);c.lookAt(x+5,0,z)}
 const t0=performance.now();while(!q.ready(x)&&performance.now()-t0<25000)await new Promise(r=>requestAnimationFrame(r))
 await new Promise(r=>requestAnimationFrame(r));window.requestAnimationFrame=()=>0
 const o={cars:0,overlap:0,red:0,off:0,moving:0,samples:0,stuck:0,passed:0},S=new Map(),near=c=>c.x!==null&&Math.abs(c.x-x)+Math.abs(c.z-z)<140;let T=1e4,ms=0
 for(let i=0;i<sec*20;i++){T+=.05;const a=performance.now();q.move(T,x,0,false);ms+=performance.now()-a
  for(const c of q.list){const r=S.get(c),f=c.s+c.K.L/2-c.p.stop-.1;if(r&&r.p!==c.p&&!r.p.isCx)o.passed++
   if(r&&!c.p.isCx&&near(c)&&r.p===c.p&&r.f<=0&&f>0&&r.l===2&&q.light(c.p)===2)o.red++   // 車の前が 停止線を40cm越えた時に 赤＝信号無視
   S.set(c,{p:c.p,f,l:near(c)?q.light(c.p):null,x:r&&i%1200?r.x:c.x,z:r&&i%1200?r.z:c.z})}
  if(i>400&&i%100===0){const L=q.list.filter(near);o.samples++;o.cars+=L.length;o.moving+=L.filter(c=>c.v>.3).length
   for(let j=0;j<L.length;j++){const c=L[j],u=c.p.at(c.s);if(Math.hypot(u[0]-c.x,u[2]-c.z)>.5&&!c.lc)o.off++
    for(let m=j+1;m<L.length;m++){const d=L[m];if(Math.abs(c.y-d.y)>.6)continue;const dx=d.x-c.x,dz=d.z-c.z;if(dx*dx+dz*dz>9)continue;const f=(a,b,dx,dz)=>Math.abs(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw))<(a.K.L+b.K.L)/2*.85&&Math.abs(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))<.3;if(f(c,d,dx,dz)&&f(d,c,-dx,-dz))o.overlap++}}}
  if(i===sec*20-1)o.stuck=q.list.filter(c=>near(c)&&c.v<.05&&Math.hypot(S.get(c).x-c.x,S.get(c).z-c.z)<.5).length}
 for(const k of ['cars','moving','overlap','off'])o[k]=+(o[k]/o.samples).toFixed(1);o.stepMs=+(ms/sec/20).toFixed(2);return o},[+arg('x',200),+arg('z',10),+arg('sec',150)])));await b.close()
