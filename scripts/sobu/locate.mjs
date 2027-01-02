// 画面の点に写っている物を調べる（おかしい所の原因さがし用）
// 使い方: node scripts/sobu/locate.mjs --url URL --cam x,y,z --to x,y,z（または --views "x,y,z:x,y,z|…"） --pts "0,0;0.2,-0.3" [--query phone] [--out 画像.png]
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},N=s=>s.split(',').map(Number)
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:+arg('w',460),height:+arg('h',800)}})
await p.goto(arg('url')+(arg('query')?'?'+arg('query'):''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__drive,{timeout:60000})
await p.addStyleTag({content:'#drv,nav,header,aside,details,#ring,button,#note,select,.note{visibility:hidden!important}'})
const V=arg('views')?arg('views').split('|').map(v=>v.split(':').map(N)):[[N(arg('cam')),N(arg('to'))]]
for(const [i,[C,G]] of V.entries()){console.log(await p.evaluate(async([c,t,P,W])=>{const D=__drive,{scene,camera,T}=D.dbg;D.exitDrive();window.__camHook=k=>{k.fov=50;k.updateProjectionMatrix();k.position.set(...c);k.lookAt(...t)}
 const t0=performance.now();while(performance.now()-t0<W||window.__streets29&&!__streets29.ready(c[0])&&performance.now()-t0<35000)await new Promise(r=>requestAnimationFrame(r))
 return P.map(q=>{const r=new T.Raycaster();r.layers.enableAll();r.setFromCamera(new T.Vector2(...q),camera);return q+' → '+r.intersectObjects(scene.children,true).filter(h=>!h.object.isLine).slice(0,4).map(h=>{const o=h.object,m=[].concat(o.material)[0];return [h.distance.toFixed(1),h.point.toArray().map(v=>v.toFixed(1)).join(','),m.color?.getHexString()+(o.geometry.attributes.color&&h.face?'/vc'+new T.Color().fromBufferAttribute(o.geometry.attributes.color,h.face.a).getHexString()+' ny'+h.face.normal.y.toFixed(2):''),Object.keys(o.userData).join('/'),o.parent?.name,'vis'+o.visible,'layer'+o.layers.mask,'side'+m.side].join(' ')}).join(' ‖ ')}).join('\n')},[C,G,(arg('pts','0,0')).split(';').map(N),i?3500:9000]))
if(arg('out'))await p.screenshot({path:arg('out').replace('.png',i?i+'.png':'.png')})}
await b.close()
