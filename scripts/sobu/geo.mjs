// 座標と既存ジオラマの形の読みこみ（build.mjs と check.mjs で共通）
// 世界座標：x=東, z=南, y=上。1=約4.26m。原点と倍率は line.json（sobu-drive/index.html の loc() と同じ）
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import {fileURLToPath,pathToFileURL} from 'node:url'
export const HERE=path.dirname(fileURLToPath(import.meta.url)),APP=path.join(HERE,'../../sobu-drive')
export const LINE=JSON.parse(fs.readFileSync(process.env.SOBU_LINE||path.join(HERE,'line.json')))
const [LON,LAT]=LINE.origin,[MX,MZ]=LINE.metresPerDegree
export const U=LINE.unitsPerMetre
export const toWorld=([lon,lat])=>[(lon-LON)*MX*U,(LAT-lat)*MZ*U]
export const toLonLat=([x,z])=>[x/U/MX+LON,LAT-z/U/MZ]
// 既存の地面データがある範囲。ここから外は遠景
export const GROUND={x0:-495,x1:Math.max(512.5,...(LINE.towns||[]).filter(t=>fs.existsSync(path.join(APP,'town29',t.id+'-ground.json'))).map(t=>t.x[1])),z0:-177,z1:150}
export const inGround=(x,z,m=0)=>x>GROUND.x0+m&&x<GROUND.x1-m&&z>GROUND.z0+m&&z<GROUND.z1-m
// 秋葉原の中心部：core39.py が作った道路面（車道と歩道が 分かれている。core39.bin）
export const inCore=(x,z)=>Math.abs(x)<120.3&&Math.abs(z)<120.3
const ROAD=new Set([0x53595b,0x434a4f,0xe6e2cc]),CORE=new Set([0x444b51,0x777d7a,0x505659,0x41474d,0xf4f2dd,0xd2d2c5,0xe3a14a,0xe1e1d6,0xecebdc])
export const WATER=0x528897
const un=f=>{const b=fs.readFileSync(path.join(APP,f));return b[0]===31?zlib.gunzipSync(b):b}
const floats=b=>new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
const mod=f=>import(pathToFileURL(path.join(APP,f)))
export const S=await mod('sobu.js')
export async function loadCity(){
 const json=f=>JSON.parse(fs.readFileSync(path.join(APP,f)))
 const [tiles,db]=JSON.parse(un('sobu/layout.bin').toString()),near=json('survey/index.json')
 // 新しい町（town.py が作る town29/）：地面の三角形と 写真つき建物
 const extra=[],town=[]
 for(const t of LINE.towns||[]){const G=path.join(APP,'town29',t.id);if(!fs.existsSync(G+'-ground.json')||!fs.existsSync(G+'-bldg.bin'))continue
  const g=JSON.parse(fs.readFileSync(G+'-ground.json'));for(const l of g.layers)for(let i=0;i<l.i.length;i+=3){extra.push(l.color);for(let k=0;k<3;k++){const j=l.i[i+k]*2;extra.push(g.x0+l.v[j]/g.scale,l.y,g.z0+l.v[j+1]/g.scale)}}
  const z=zlib.gunzipSync(fs.readFileSync(G+'-bldg.bin')),hn=z.readUInt32LE(0),pn=z.readUInt32LE(4),H=JSON.parse(z.subarray(8,8+hn).toString()),P=new Int16Array(z.buffer.slice(z.byteOffset+8+hn,z.byteOffset+8+hn+pn));let o=0
  H.b.forEach(([h,q,runs],i)=>{const n=runs.reduce((a,r)=>a+r[1],0)*3,part=new Float32Array(n*5),poly=[];for(let k=0;k<n;k++,o+=3){part[k*5]=H.x0+P[o]/H.scale;part[k*5+1]=P[o+1]/H.scale;part[k*5+2]=H.z0+P[o+2]/H.scale}
   for(let k=0;k<q.length;k+=2)poly.push([q[k],q[k+1]]);town.push({id:t.id+'-'+i,key:'town29',h,poly,parts:[part],box:[Math.min(...poly.map(v=>v[0])),Math.min(...poly.map(v=>v[1])),Math.max(...poly.map(v=>v[0])),Math.max(...poly.map(v=>v[1]))]})})}
 const tris0=S.openRiver(S.join(floats(un('core39.bin')),S.refineGround(floats(un('sobu/ground.bin'))))),tris=S.join(tris0,new Float32Array(extra))
 const {blocks}=(await mod('city04.js')).default
 // 建物：番号 → 外わく・高さ・外形・三角形
 const B=new Map()
 const add=(rows,data)=>{let off=0
  for(const [key,list]of rows)for(const [id,n,l,z,u,w,y]of list){
   const t=data.subarray(off,off+5*n);off+=5*n
   let b=B.get(id);if(!b)B.set(id,b={id,key,box:[l,z,u,w],h:y,parts:[]})
   b.box=[Math.min(b.box[0],l),Math.min(b.box[1],z),Math.max(b.box[2],u),Math.max(b.box[3],w)];b.h=Math.max(b.h,y);b.parts.push(t)}}
 add(near,floats(un('survey/city.bin')));add(tiles,floats(un('sobu/city.bin')))
 for(const r of db){const b=B.get(r[0]);if(b&&r[4]?.length>5){b.poly=[];for(let i=0;i<r[4].length-1;i+=2)b.poly.push([r[4][i],r[4][i+1]])}}
 blocks.forEach(([h,p],i)=>{const q=[];for(let j=0;j<p.length-1;j+=2)q.push([p[j],p[j+1]])
  const a=q[0],z=q.at(-1);if(Math.hypot(a[0]-z[0],a[1]-z[1])<1e-6)q.pop();if(q.length<3)return
  const b=B.get(i);if(b)b.poly=q;else B.set(i,{id:i,key:'city04',box:[Math.min(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[0])),Math.max(...q.map(v=>v[1]))],h,parts:[],poly:q})})
 for(const b of B.values())b.poly??=[[b.box[0],b.box[1]],[b.box[2],b.box[1]],[b.box[2],b.box[3]],[b.box[0],b.box[3]]]
 return {tris,buildings:[...[...B.values()].filter(b=>b.id!==4934&&b.id!==5061),...town]}   // この2つは 川の中の仮設（index.html でも 描かない）
}
// 地面を 0.1（約43cm）の升目にする：road=車や人が通れる道の面、water=水面、y=いちばん上の面の高さ
export function raster(tris,cell=.1){
 const {x0,x1,z0,z1}=GROUND,W=Math.ceil((x1-x0)/cell),H=Math.ceil((z1-z0)/cell)
 const kind=new Uint8Array(W*H),y=new Float32Array(W*H).fill(-9)
 for(let t=0;t<tris.length;t+=10){
  const c=tris[t],ax=tris[t+1],ay=tris[t+2],az=tris[t+3],bx=tris[t+4],by=tris[t+5],bz=tris[t+6],cx=tris[t+7],cy=tris[t+8],cz=tris[t+9]
  const core=inCore((ax+bx+cx)/3,(az+bz+cz)/3),k=c===WATER?4:(core?CORE:ROAD).has(c)?1:2
  const D=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);if(Math.abs(D)<1e-7)continue
  const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/cell)),i1=Math.min(W-1,Math.floor((Math.max(ax,bx,cx)-x0)/cell))
  const j0=Math.max(0,Math.floor((Math.min(az,bz,cz)-z0)/cell)),j1=Math.min(H-1,Math.floor((Math.max(az,bz,cz)-z0)/cell))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const px=x0+(i+.5)*cell-ax,pz=z0+(j+.5)*cell-az,u=(px*(cz-az)-pz*(cx-ax))/D,v=((bx-ax)*pz-(bz-az)*px)/D
   if(u<-1e-4||v<-1e-4||u+v>1.0001)continue
   const q=j*W+i;kind[q]|=k;const h=ay+(by-ay)*u+(cy-ay)*v;if(h>y[q])y[q]=h
  }
 }
 const at=(x,z)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);return i<0||j<0||i>=W||j>=H?-1:j*W+i}
 return {cell,W,H,kind,y,at,road:(x,z)=>{const q=at(x,z);return q>=0&&(kind[q]&1)>0},water:(x,z)=>{const q=at(x,z);return q>=0&&kind[q]===4},
  land:(x,z)=>{const q=at(x,z);return q>=0&&(kind[q]&3)>0},height:(x,z)=>{const q=at(x,z);return q<0||y[q]<-8?null:y[q]}}
}
export const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
export const polyArea=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2}
// 点や四角を升目で早くさがす
export function grid(size=8){const m=new Map(),key=(a,b)=>a*100003+b
 return {add(x0,z0,x1,z1,v){for(let a=Math.floor(x0/size);a<=Math.floor(x1/size);a++)for(let b=Math.floor(z0/size);b<=Math.floor(z1/size);b++){const k=key(a,b);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(v)}},
  near(x,z,r=0){const o=new Set();for(let a=Math.floor((x-r)/size);a<=Math.floor((x+r)/size);a++)for(let b=Math.floor((z-r)/size);b<=Math.floor((z+r)/size);b++)for(const v of m.get(key(a,b))||[])o.add(v);return o}}}
export const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)}
export function railways(){ // 総武線の中心線（駅の前後もふくむ）
 const L=[];for(let s=-530;s<=S.END;s+=1){const [x,z]=S.track(s,0);L.push([x,z,S.altitude(s),s])}
 const g=grid(8);for(let i=1;i<L.length;i++)g.add(Math.min(L[i-1][0],L[i][0]),Math.min(L[i-1][1],L[i][1]),Math.max(L[i-1][0],L[i][0]),Math.max(L[i-1][1],L[i][1]),i)
 return {L,near(x,z,r=6){let d=1e9,q=null;for(const i of g.near(x,z,r)){const e=segDist(x,z,L[i-1],L[i]);if(e<d){d=e;q=L[i]}}return {d,y:q?.[2],s:q?.[3]}}}
}
