// 両国→水道橋を通して動かし、区間の読みこみ・解放・エラー・メモリを調べる
// 使い方: node scripts/sobu/ride.mjs --url http://localhost:8102/sobu-drive/ [--query phone] [--step 220]
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']})
const p=await b.newPage({viewport:{width:360,height:200}}),errs=[];p.on('pageerror',e=>errs.push(e.stack.slice(0,300)));p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,300)));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url()))
await p.goto(arg('url')+(arg('query')?'?'+arg('query'):''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__drive,{timeout:60000})
const rows=await p.evaluate(async step=>{
 const D=__drive,raf=()=>new Promise(q=>requestAnimationFrame(q)),L=D.DR.STOPD,end=L.at(-1),out=[];D.enterDrive();D.view(4)
 for(let d=L[0];d<=end+1;d+=step){const at=Math.max(0,L.findLastIndex(x=>x<=d));Object.assign(D.st,{at,phase:'run',v:0,d:Math.min(d,end),notch:6,auto:false,from:0,end:L.length-1});D.st.paused=true;D.setPause(true)
  const t=performance.now();await raf();await raf();const q=window.__streets29,x=D.dbg.town.trains[3].x;let near=null
  while(q&&performance.now()-t<12000){if(q.ready(D.dbg.camera.position.x)){near=Math.round(performance.now()-t);break}await raf()}
  for(let i=0;i<4;i++)await raf()
  // 時計を止めて調べているので、車と人は 街の時計だけを 3秒ぶん進めてから数える
  if(q){globalThis.__rideT??=1e6;for(let i=0;i<60;i++)q.move(__rideT+=.05,D.dbg.camera.position.x,-1,false)}
  globalThis.gc?.();const w=(q?.list||[]).filter(c=>c.v>0).length
  out.push({d:Math.round(d),x:Math.round(x),loaded:q?.stat.loaded.join(' '),readyMs:near,drops:q?.stat.drops,cars:q?.cars,moving:w,people:q?.people,geo:D.dbg.renderer.info.memory.geometries,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)})}
 return out},+arg('step',220))
for(const r of rows)console.log(JSON.stringify(r));console.log('エラー',errs.length,errs);await b.close()
