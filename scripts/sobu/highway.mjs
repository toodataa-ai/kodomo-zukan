// 首都高の けたが、線路・鉄橋・架線・建物に当たっていないかを、画面の形そのものに真上から光線を落として調べる
// 使い方: node scripts/sobu/highway.mjs --url http://localhost:8102/sobu-drive/
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright'),arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const G=new URL('../../sobu-drive/geo29/',import.meta.url),E=[];for(const f of fs.readdirSync(G))if(/json$/.test(f)&&f!=='index.json')for(const r of JSON.parse(fs.readFileSync(new URL(f,G))).roads)if(r[2]===0)E.push([r[0],r[1],r[3],r[8]])
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:160,height:90}})
await p.goto(arg('url'),{waitUntil:'commit'});await p.waitForFunction(()=>window.__drive,{timeout:60000})
const out=await p.evaluate(E=>{const {scene,T}=__drive.dbg;window.requestAnimationFrame=()=>0;scene.updateMatrixWorld(true)
 const M=[];scene.traverse(o=>{if(!o.isMesh||!o.visible)return;let q=o;while(q){if(q.name==='streets29'||q===__drive.dbg.town.trains?.[3]?.train)return;q=q.parent}const B=o.isInstancedMesh?(o.computeBoundingBox(),o.boundingBox):(o.geometry.computeBoundingBox(),o.geometry.boundingBox);M.push({o,b:B.clone().applyMatrix4(o.matrixWorld)})})
 const rc=new T.Raycaster(),D=new T.Vector3(0,-1,0),hit=[];rc.layers.enableAll()
 for(const [a,c,hw,q] of E){let s=0;for(let i=0;i<q.length;i+=3){if(i){s+=Math.hypot(q[i]-q[i-3],q[i+2]-q[i-1])}const j=i?i:3,l=Math.hypot(q[j]-q[j-3],q[j+2]-q[j-1])||1,nx=(q[j+2]-q[j-1])/l,nz=-(q[j]-q[j-3])/l
  for(const t of [-hw,0,hw]){const x=q[i]+nx*t,z=q[i+2]+nz*t;rc.set(new T.Vector3(x,60,z),D);const L=M.filter(m=>x>=m.b.min.x&&x<=m.b.max.x&&z>=m.b.min.z&&z<=m.b.max.z&&m.b.max.y>q[i+1]-.7).map(m=>m.o);if(!L.length)continue
   const h=rc.intersectObjects(L,false)[0];if(h&&h.point.y>q[i+1]-.62)hit.push([a,c,+x.toFixed(1),+q[i+1].toFixed(2),+z.toFixed(1),+h.point.y.toFixed(2),Object.keys(h.object.userData)[0]||h.object.material?.color?.getHexString?.()])}}}
 return hit},E)
console.log('当たる点',out.length);const S=new Map();for(const h of out){const k=h[0]+'-'+h[1];(S.get(k)||S.set(k,[]).get(k)).push(h.slice(2).join(' '))}for(const [k,v] of S)console.log(k,v.length,v.slice(0,12).join(' | '));await b.close()
