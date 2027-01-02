// のっぺり度の点検：固定視点の画像を 16画素の升目に分け、細かい明暗がほとんど無い升目を数える。空と水はのぞく。
// node scripts/sobu/flat.mjs --url http://localhost:8102/sobu-drive/ --views asa1,rail [--query q=2] [--out 出力]
// 出力：視点ごとの のっぺり率(%) と、のっぺりした所に何があるか（色・材質・位置）。→ どのレシピを当てるかを決める
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {V} from './views.mjs'
const {chromium}=createRequire(import.meta.url)('playwright'),arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const out=path.resolve(arg('out','flat'));fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:640,height:400}})
await p.goto(arg('url')+'?'+arg('query','phone&q=2'));await p.waitForFunction(()=>window.__drive,null,{timeout:60000});await p.addStyleTag({content:'#drv,nav,header,footer,aside,details,#ring,button,#note,select,.note{visibility:hidden!important}'})
for(const name of arg('views').split(',')){const v=V[name]
 await p.evaluate(async v=>{const D=__drive,raf=()=>new Promise(q=>requestAnimationFrame(q));window.__fixTime=60;D.exitDrive();window.__camHook=c=>{c.fov=50;c.updateProjectionMatrix();c.position.set(...v.cam);c.lookAt(...v.to)};let t=performance.now();while(performance.now()-t<1500)await raf();t=performance.now();while(window.__streets29&&!__streets29.ready(v.cam[0],false)&&performance.now()-t<15000)await raf();await raf()},v)
 const png=await p.screenshot({path:path.join(out,name+'.png')})
 const r=await p.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=640;c.height=400;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,640,400).data,L=new Float32Array(640*400);for(let i=0;i<L.length;i++)L[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2]
  const {scene,camera}=__drive.dbg,T=await import('./three.js'),R=new T.Raycaster();R.far=170
  const flat=[];for(let j=0;j<25;j++)for(let i=0;i<40;i++){let s=0,m=0;for(let y=j*16+1;y<j*16+15;y++)for(let X=i*16+1;X<i*16+15;X++){const o=y*640+X;s+=Math.abs(4*L[o]-L[o-1]-L[o+1]-L[o-640]-L[o+640])/4;m+=L[o]}s/=196;m/=196;if(s/(m+12)<.008)flat.push([i,j])}
  // 空かどうか・何があるかは 升目を 3つおきに 光線で調べる（全部だと遅い）
  const near=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry.boundingSphere!==undefined)near.push(o)})
  const what={};let sky=0,n=0,clean=0;const step=Math.max(1,Math.ceil(flat.length/36));for(let q=0;q<flat.length;q+=step){const [i,j]=flat[q];n++;R.setFromCamera(new T.Vector2((i+.5)/20-1,1-(j+.5)/12.5),camera);const h=R.intersectObjects(near,false).find(e=>{let o=e.object;while(o){if(!o.visible)return false;o=o.parent}return true});if(!h){sky++;continue}
   const m=h.object,C=new T.Color(),col=m.geometry.attributes.color;if(m.isInstancedMesh&&m.instanceColor)m.getColorAt(h.instanceId,C);else if(col)C.fromBufferAttribute(col,h.face.a);const def=Object.keys(m.material.defines||{}).filter(k=>k!=='STANDARD').join('+');if((m.material.customProgramCacheKey?.()||'').includes('water31')){sky++;continue}
   if(/PHOTO31|RELIEF31|ROOF31/.test(def)){clean++;continue}   // 写真の建物・新しい仕上げは 平らでよい（汚さない）
   const k='#'+C.getHexString()+' '+(def||'レシピなし');(what[k]??=[0,h.point.toArray().map(v=>+v.toFixed(1)).join(',')])[0]++}
  return {flat:flat.length,keep:+(flat.length*clean/Math.max(1,n)/10).toFixed(1),rate:+(flat.length*(1-(sky+clean)/Math.max(1,n))/10).toFixed(1),what:Object.entries(what).sort((a,b)=>b[1][0]-a[1][0]).slice(0,6).map(([k,v])=>k+' ×'+v[0]+' ('+v[1]+')')}},'data:image/png;base64,'+png.toString('base64'))
 console.log(name,'のっぺり',r.rate+'%','（きれいな面として残す '+r.keep+'%）',r.what.join(' / '))}
await b.close()
