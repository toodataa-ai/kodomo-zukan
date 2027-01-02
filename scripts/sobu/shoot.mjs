// 同じ視点の画像と描画の負荷をとる（改修前と後をくらべる用）
// 使い方: node scripts/sobu/shoot.mjs --url http://localhost:8102/sobu-drive/ --out 出力フォルダ [--views cab,chase,...] [--scale 1] [--query phone]
// 視点はすべて世界座標（x=東, z=南, 1=約4.26m）なので、前と後で同じ絵になる。
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
export const VIEWS={
 // 運転席・追尾：d は両国からの進行距離(m)。両国より東は マイナス
 cab:{mode:5,d:1180},chase:{mode:4,d:1180},cab2:{mode:5,d:1600},chase2:{mode:4,d:1600},
 chaseL:{mode:4,d:1400,yaw:-1.6},chaseR:{mode:4,d:1400,yaw:.9},
 // 俯瞰・地上：[カメラ],[注視点]
 over:{cam:[200,52,62],to:[196,0,8]},over2:{cam:[150,38,48],to:[160,0,0]},top:{cam:[196,110,16],to:[196,0,14]},
 street:{cam:[222,.42,24],to:[200,.5,16]},street2:{cam:[176,.42,-4],to:[190,.5,20]},
 mid:{cam:[300,7,16],to:[200,3,6]},kosoku:{cam:[20,14,44],to:[60,3,-40]},sumida:{cam:[330,16,40],to:[400,4,0]},ocha:{cam:[-120,18,40],to:[-240,4,0]},suido:{cam:[-400,20,60],to:[-480,3,-20]},
 st1:{cam:[203.5,.58,36.1],to:[194.6,.63,34.3]},st2:{cam:[264.2,.58,28.9],to:[255.3,.63,27.1]},st3:{cam:[467.6,.57,-50.6],to:[459.5,.62,-54.7]},st4:{cam:[515.9,.57,34.2],to:[516.4,.62,25.2]},
 st5:{cam:[-162.2,4.82,-28.8],to:[-159.1,4.87,-37.4]},st6:{cam:[-475.3,.52,32.6],to:[-478.7,.57,24.2]},kiyo:{cam:[194.2,1.6,34],to:[193.5,.6,10]},
 topsui:{cam:[-490,75,14],to:[-490,0,13]},topryo:{cam:[440,75,14],to:[440,0,13]},topocha:{cam:[-210,75,14],to:[-210,0,13]},
 seeL:{mode:4,d:570,yaw:-1.6},seeL2:{mode:4,d:2200,yaw:-1.6},yane:{mode:4,d:2590},yane2:{mode:4,d:2700,yaw:.9},dome:{mode:4,d:3000,cam:[-345,48,-120],to:[-440,6,-180]},
 // 錦糸町（第30版）
 kincab:{mode:5,d:-1880},kinchase:{mode:4,d:-1870},kinL:{mode:4,d:-1800,yaw:-1.6},kinR:{mode:4,d:-1800,yaw:.9},midcab:{mode:5,d:-1000},midchase:{mode:4,d:-900},midL:{mode:4,d:-700,yaw:-1.6},midR:{mode:4,d:-1200,yaw:.9},joincab:{mode:5,d:-420},joinL:{mode:4,d:-330,yaw:-1.6},
 kintop:{cam:[874,95,46],to:[874,0,45]},kinover:{cam:[915,26,85],to:[870,0,40]},kinyotsu:{cam:[897,.9,66],to:[890,1.8,40]},kinunder:{cam:[893.5,.55,52],to:[890,1.2,32]},kinN:{cam:[862,1.1,22],to:[874,2,40]},kinS:{cam:[858,1.1,58],to:[874,2,42]},kinhome:{cam:[884,3.1,43.1],to:[860,2.7,44.3]},kinrapid:{cam:[886,3.1,37.3],to:[860,2.7,38.8]},midtop:{cam:[690,70,55],to:[690,0,54]},midover:{cam:[740,20,80],to:[690,0,50]},jointop:{cam:[520,45,64],to:[520,0,63]},joinover:{cam:[556,16,82],to:[505,0,58]},tunnel:{cam:[502,7,52],to:[486,.3,62]},bridge:{cam:[744,.6,62],to:[740,1.6,48]},
 far:{cam:[230,22,10],to:[120,8,-60]}
}
const views=arg('views',Object.keys(VIEWS).join(',')).split(','),out=arg('out','shots'),scale=+arg('scale',1)
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']})
const p=await b.newPage({viewport:{width:+arg('w',960),height:+arg('h',540)},deviceScaleFactor:scale})
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())})
const cdp=await p.context().newCDPSession(p);await cdp.send('Network.enable');let bytes=0;cdp.on('Network.loadingFinished',e=>bytes+=e.encodedDataLength)
const t0=Date.now();await p.goto(arg('url')+(arg('query')?'?'+arg('query'):''),{waitUntil:'commit'})
await p.waitForFunction(()=>window.__drive,{timeout:60000})
const res={url:arg('url'),readyMs:Date.now()-t0,readyBytes:bytes,views:{}}
await p.addStyleTag({content:'#drv,nav,header,aside,details,#ring,button,#note,select,.note{visibility:hidden!important}'})
if(process.argv.includes('--night'))await p.evaluate(()=>document.querySelector('#light').click())
for(const name of views){
 const v=VIEWS[name]??JSON.parse(name)
 res.views[name]=await p.evaluate(async([v,WAIT])=>{
  const D=__drive,{renderer:r,camera}=D.dbg,raf=()=>new Promise(q=>requestAnimationFrame(q))
  window.__camHook=null
  if(v.cam&&!v.mode){D.exitDrive();window.__camHook=c=>{c.fov=50;c.updateProjectionMatrix();c.position.set(...v.cam);c.lookAt(...v.to)}}
  else{
   const d=v.d+D.DR.STOPD[Math.max(0,D.DR.STOPS.findIndex(s=>s.name==='両国'))],at=D.DR.STOPD.findLastIndex(x=>x<=d+.01);Object.assign(D.st,{at:Math.max(0,at),phase:'run',v:0,d,notch:6,auto:false,from:0,end:D.DR.STOPS.length-1});D.st.paused=true
   D.enterDrive();D.view(v.mode);D.setPause(true);D.yaw(v.yaw||0)
   if(v.cam)window.__camHook=c=>{c.fov=50;c.updateProjectionMatrix();c.position.set(...v.cam);c.lookAt(...v.to)}   // 運転中の「さんぽ」
  }
  // 画像の読みこみが落ち着くまで待つ
  let t=performance.now();while(performance.now()-t<(v.wait??WAIT))await raf()
  t=performance.now();while(window.__streets29&&!__streets29.ready(v.cam?v.cam[0]:camera.position.x,(v.cam?.[1]||0)>70)&&performance.now()-t<30000)await raf()
  t=performance.now();while(window.__towns30&&!__towns30.ready(v.cam?v.cam[0]:camera.position.x,150)&&performance.now()-t<15000)await raf()
  r.info.autoReset=false;r.info.reset();t=performance.now();await raf();await raf();await raf()
  const ms=(performance.now()-t)/3,i={softMs:Math.round(ms),calls:Math.round(r.info.render.calls/3),tri:Math.round(r.info.render.triangles/3),geo:r.info.memory.geometries,tex:r.info.memory.textures,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)}
  // 第29版の街だけの負荷
  if(window.__streets29){r.info.reset();__streets29.world.visible=false;await raf();await raf();i.calls29=i.calls-Math.round(r.info.render.calls/2);i.tri29=i.tri-Math.round(r.info.render.triangles/2);__streets29.world.visible=true;await raf()}
  r.info.autoReset=true;return i
 },[v,+arg('wait',5500)])
 await p.screenshot({path:path.join(out,(VIEWS[name]?name:'custom'+views.indexOf(name))+'.png')})
}
res.totalBytes=bytes;res.errors=errs
fs.writeFileSync(path.join(out,'metrics-'+views[0].replace(/\W/g,'')+'.json'),JSON.stringify(res,null,1));console.log(JSON.stringify(res))
await b.close()
