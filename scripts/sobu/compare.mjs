// 改修前後を 同じカメラ・同じ電車の位置・同じ時刻で くらべる
// node scripts/sobu/compare.mjs --url http://localhost:8102/sobu-drive/ --out 出力 [--views w1,w2] [--query q=2] [--night] [--fx none,water,…（1枚の視点で効果を1つずつ）] [--frames 48（動画用の連番）]
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
import {V} from './views.mjs'
const views=arg('views',Object.keys(V).join(',')).split(/,(?![^{]*})/),out=path.resolve(arg('out','cmp')),T0=+arg('t',60),frames=+arg('frames',0);fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']})
const p=await b.newPage({viewport:{width:+arg('w',640),height:+arg('h',400)},deviceScaleFactor:+arg('scale',1)}),errs=[]
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/shader|WebGL|look31/i.test(m.text())&&m.type()!=='log')errs.push(m.text().slice(0,1500))})
const q=arg('query');await p.goto(arg('url')+(q?'?'+q:''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__drive,null,{timeout:+arg('boot',35000)}).catch(async()=>{console.log('起動しない',errs.join('\n'));await b.close();process.exit(1)})
await p.addStyleTag({content:'#drv,nav,header,footer,aside,details,#ring,#legend,.legend,button,#note,select,.note{visibility:hidden!important}'})
await p.evaluate(t=>{window.__fixTime=t},T0);if(process.argv.includes('--night'))await p.evaluate(()=>document.querySelector('#light').click())
const res={},BIG={width:+arg('w',640),height:+arg('h',400)},SMALL={width:Math.round(BIG.width/5),height:Math.round(BIG.height/5)}   // 読みこみを待つ間は 小さく描いて 速くする
for(const name of views){const v=V[name]??JSON.parse(name),id=V[name]?name:'custom'+views.indexOf(name)
 await p.setViewportSize(SMALL)
 await p.evaluate(async([v,W])=>{const D=__drive,{renderer:r,camera}=D.dbg,raf=()=>new Promise(q=>requestAnimationFrame(q));window.__camHook=null
  if(v.mode){const d=v.d+D.DR.STOPD[Math.max(0,D.DR.STOPS.findIndex(s=>s.name==='両国'))],at=Math.max(0,D.DR.STOPD.findLastIndex(x=>x<=d+.01));Object.assign(D.st,{at,phase:'run',v:0,d,notch:6,auto:false,from:0,end:D.DR.STOPS.length-1});D.enterDrive();D.view(v.mode);D.setPause(true);D.yaw(v.yaw||0)}
  else{D.exitDrive();window.__camHook=c=>{c.fov=v.fov||50;c.updateProjectionMatrix();c.position.set(...v.cam);c.lookAt(...v.to)}}
  let t=performance.now();while(performance.now()-t<W)await raf()
  t=performance.now();while(window.__streets29&&!__streets29.ready(v.cam?v.cam[0]:camera.position.x,false)&&performance.now()-t<20000)await raf()
  t=performance.now();while(window.__towns30&&!__towns30.ready(v.cam?v.cam[0]:camera.position.x,150)&&performance.now()-t<12000)await raf()
  t=performance.now();while(window.__photo31&&!__photo31()&&performance.now()-t<25000)await raf()   // 建物の写真が 細かい方に かわるまで待つ（待たないと 粗い写真が しみに見える）
  },[v,+arg('wait',3000)]);await p.setViewportSize(BIG);await p.waitForTimeout(300)
 res[id]=await p.evaluate(async()=>{const D=__drive,{renderer:r,camera}=D.dbg,raf=()=>new Promise(q=>requestAnimationFrame(q));let t
  for(let i=0;i<4;i++)await raf();r.info.autoReset=false;r.info.reset();t=performance.now();await raf();await raf();await raf()
  const o={softMs:Math.round((performance.now()-t)/3),calls:Math.round(r.info.render.calls/3),tri:Math.round(r.info.render.triangles/3),tex:r.info.memory.textures,geo:r.info.memory.geometries,prog:r.info.programs.length,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),cam:camera.position.toArray().map(v=>+v.toFixed(2)),d:+D.st.d.toFixed(1)};r.info.autoReset=true;return o})
 if(arg('fx'))for(const set of arg('fx').split(',')){await p.evaluate(async s=>{for(const n of ['water','light','aging','air','finish'])__look31.set(n,s==='all'||s.split('+').includes(n));for(let i=0;i<3;i++)await new Promise(q=>requestAnimationFrame(q))},set);await p.screenshot({path:path.join(out,id+'-'+set+'.png')})}
 else if(frames)for(let i=0;i<frames;i++){await p.evaluate(async t=>{window.__fixTime=t;for(let i=0;i<2;i++)await new Promise(q=>requestAnimationFrame(q))},T0+i/+arg('fps',12));await p.screenshot({path:path.join(out,id+'-'+String(i).padStart(3,'0')+'.jpg'),quality:88,type:'jpeg'})}
 else await p.screenshot({path:path.join(out,id+'.png')})}
fs.writeFileSync(path.join(out,'m-'+views[0].replace(/\W/g,'')+'.json'),JSON.stringify(res));console.log(JSON.stringify(res),'エラー',errs.length,errs.slice(0,4).join('\n'));await b.close()
