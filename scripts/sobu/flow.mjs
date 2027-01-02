// 交通量と人の数が 調査・推定の値に合っているか、描画なしで早回しして数える：node scripts/sobu/flow.mjs --url http://localhost:8102/sobu-drive/ [--x 60 --z 20] [--sec 600] [--night] [--phone]
// 車：調査のある通りの まん中を 通った台数（1時間あたり、両方向）を、国の調査の台数と くらべる。人：道の上の人数を 推定の人数と くらべる
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},has=k=>process.argv.includes('--'+k)
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log('エラー',e.message))
await p.goto(arg('url')+(has('phone')?'?phone':''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__streets29,null,{timeout:60000,polling:300})
const r=await p.evaluate(async([x,z,sec,night])=>{
 const q=__streets29,cam=__drive.dbg.camera;__drive.exitDrive();window.__camHook=c=>{c.position.set(x,9,z);c.lookAt(x+5,0,z)}
 const t0=performance.now();while(!q.ready(x)&&performance.now()-t0<30000)await new Promise(r=>requestAnimationFrame(r))
 await new Promise(r=>requestAnimationFrame(r));window.requestAnimationFrame=()=>0;cam.position.set(x,9,z);cam.updateMatrixWorld()
 const d=(a,r)=>Math.abs(a[0]-x)+Math.abs(a[2]-z)<r,K=[...q.edges.values()].filter(k=>k.census&&k.L>4&&d(k.r.at(k.L/2),100)),by=new Map(K.map(k=>[k,0])),S=new Map();let T=1e4,ms=0,mx=0,cars=0,men=0,seen=[0,0],n=0,stop=0
 const W=[...q.edges.values()].filter(k=>k.walk>0&&d(k.r.at(k.L/2),40)),goal=W.reduce((s,k)=>s+k.L*q.walkOf(k,night)/2,0),WS=new Set(W)
 for(let i=0;i<sec*20;i++){T+=.05;const a=performance.now();q.move(T,x,0,night);const e=performance.now()-a;ms+=e;if(i>100)mx=Math.max(mx,e)
  if(i<1200)continue
  for(const c of q.list){const k=c.p.k,s=k?c.s+c.p.t0:0,o=S.get(c);if(k&&by.has(k)&&o&&o[0]===k&&o[1]<k.L/2&&s>=k.L/2)by.set(k,by.get(k)+1);S.set(c,[k,s])}
  if(i%100===0){n++;cars+=q.list.length;stop+=q.list.filter(c=>c.v<.1).length;men+=q.walkers.filter(a=>WS.has(a.k)).length;seen=seen.map((v,j)=>v+q.stat.seen[j])}}
 const G=new Map(),h=3600/(sec-60);for(const [k,v] of by){const g=G.get(k.census)||{n:0,m:0,L:0,want:0};const two=k.e.one?1:1;g.L+=k.L;g.m+=v*h*k.L*two;g.want+=(night?k.nig:k.day)[0]*k.L;G.set(k.census,g)}
 return {通り:[...G].map(([k,g])=>({通り:k,調査:Math.round(g.want/g.L*2),画面:Math.round(g.m/g.L*2),比:+(g.m/g.want).toFixed(2),延長m:Math.round(g.L/.235/2)})),車:Math.round(cars/n),止まっている:Math.round(stop/n),見えている車:Math.round(seen[0]/n),見えている人:Math.round(seen[1]/n),'近くの人':Math.round(men/n),'近くの人の推定':Math.round(goal),計算ms:+(ms/sec/20).toFixed(2),最大ms:+mx.toFixed(1)}},[+arg('x',60),+arg('z',20),+arg('sec',600),has('night')])
console.log(`x${arg('x',60)} z${arg('z',20)} ${has('night')?'夜':'昼'}${has('phone')?' スマホ設定':''}`);console.table(r.通り);delete r.通り;console.log(JSON.stringify(r));await b.close()
