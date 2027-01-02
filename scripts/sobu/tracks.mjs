// 車の通ったあとを 上から見た図にする（改修の前後を くらべる用）：node scripts/sobu/tracks.mjs --url … --x 30 --z 60 [--r 22] [--sec 100] --out a.png
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:240,height:140}})
await p.goto(arg('url'),{waitUntil:'commit'});await p.waitForFunction(()=>window.__streets29||window.__lab,null,{timeout:60000})
const png=await p.evaluate(async([x,z,R,sec])=>{const L=window.__lab,q=L?L.S:__streets29,cam=L?L.camera:__drive.dbg.camera;if(!L){__drive.exitDrive();window.__camHook=c=>{c.position.set(x,9,z);c.lookAt(x+5,0,z)}}
 const t0=performance.now();while(!q.ready(x)&&performance.now()-t0<20000)await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(r));window.requestAnimationFrame=()=>0;if(L)L.hold=true;cam.position.set(x,9,z);cam.updateMatrixWorld()
 const N=900,k=N/2/R,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),X=v=>(v-x)*k+N/2,Z=v=>(v-z)*k+N/2;g.fillStyle='#dfe3e2';g.fillRect(0,0,N,N);g.lineCap=g.lineJoin='round'
 const E=[],base=L?'./kageyu/base/':'./geo29/',ix=await(await fetch(base+'index.json')).json();for(const t of ix.sections){if(t.x[0]>x+R||t.x[1]<x-R)continue;const d=await(await fetch(base+t.id+'.json')).json();for(const r of d.roads)if(r[2]<7&&r[2]>0)E.push(r)}
 const path=P=>{g.beginPath();for(let i=0;i<P.length;i+=3)g[i?'lineTo':'moveTo'](X(P[i]),Z(P[i+2]));g.stroke()};for(const r of E){g.strokeStyle='#aeb4b3';g.lineWidth=r[3]*2*k;path(r[8])}
 g.setLineDash([8,8]);for(const r of E)if(!r[4]){g.strokeStyle='#fff';g.lineWidth=2;path(r[8])}g.setLineDash([])
 const S=new Map();let T=1e4;for(let i=0;i<sec*20;i++){T+=.05;q.move(T,x,0,false);for(const a of q.list){if(a.x===null||Math.abs(a.x-x)>R+2||Math.abs(a.z-z)>R+2){S.delete(a);continue}const r=S.get(a);if(r&&Math.hypot(a.x-r[0],a.z-r[1])<1){const h=(Math.atan2(a.z-r[1],a.x-r[0])*180/Math.PI+360)%360;if(Math.hypot(a.x-r[0],a.z-r[1])>.004){g.strokeStyle=`hsla(${h},85%,40%,.35)`;g.lineWidth=1.6;g.beginPath();g.moveTo(X(r[0]),Z(r[1]));g.lineTo(X(a.x),Z(a.z));g.stroke()}}S.set(a,[a.x,a.z])}}
 return c.toDataURL()},[+arg('x'),+arg('z'),+arg('r',22),+arg('sec',100)])
;(await import('node:fs')).writeFileSync(arg('out'),Buffer.from(png.split(',')[1],'base64'));await b.close()
