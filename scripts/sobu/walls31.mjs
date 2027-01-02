// 写真が ぼやけて「しみ」に見える壁を さがし、壁の色だけを 取り出す → sobu-drive/walls31.json
// node scripts/sobu/walls31.mjs --url http://localhost:8102/sobu-drive/ [--sheet 見本.png] [--cut 0.3] [--write]
// 空からの写真なので 地面に近い所ほど 写りが悪い。壁（建物ごとの 同じ面）を 0.75（約3m）のます目に分け、ますの平均の明るさを くらべる。
// 窓のある壁は どのますも 窓＋壁で 平均が そろう。しみは 大きいので ますごとに ばらつく（鋭さでは 見分けられない：空からの写真は 窓の輪かくも 甘い）。
// 壁のふつうの明るさから --cut の1つめ（22%）以上 ずれたますが 4割をこえる段が、下から どこまで つづくかを 求める。ずれたますが 2つめ（38%）以上なら 壁ぜんぶ（99）。
// 画面側は その高さまでだけ、写真のかわりに 壁の元の色と 計算した窓を描く。--near x,z,はば で その周りの壁の数字と見本
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const T=new URL('../../sobu-drive/town29/',import.meta.url),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const N=3,T0=Date.now(),twn=fs.readdirSync(T).filter(f=>/-bldg\.bin$/.test(f)).map(f=>({id:f.slice(0,-9),bin:fs.readFileSync(new URL(f,T)).toString('base64')}));let p
const C=await b.newContext(),U=arg('url')
// 街の三角形を ページから取り出して しまい、軽い空のページ3つで 手分けして調べる
p=await C.newPage();await p.goto(U+'?walls31&q=0&phone',{waitUntil:'commit'});await p.waitForFunction(()=>window.__walls31,null,{timeout:80000})
await p.evaluate(async()=>{window.requestAnimationFrame=()=>0;const H=__walls31,c=await caches.open('w31');await c.put('raw',new Response(H.raw14));await c.put('atlas',new Response(JSON.stringify(H.order.map(g=>({key:g.key,entries:g.entries,sizes:H.sizes(g)})))))})
await p.close();console.log('取り出し',Date.now()-T0)
const part=async k=>{const p0=await C.newPage();p0.on('crash',()=>console.log('落ちた',k));p0.on('console',m=>/^31/.test(m.text())&&console.log(k,m.text()));if(!k)p=p0;await p0.goto(U+'walls29.json');const r=await p0.evaluate(async({towns,k,N,near,CUT})=>{const c=await caches.open('w31'),S=await import('./sobu.js'),base=new URL('./survey/',location.href),__walls31={raw14:new Float32Array(await (await c.match('raw')).arrayBuffer()),atlas14:await (await c.match('atlas')).json(),picture:async g=>{if(g.sizes)return g.sizes.length?S.picture(g.sizes,2):null;const i=new Image();i.src=new URL(g.key+'.webp',base).href;await i.decode();return i}}
 const H=__walls31,out=[],cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true})
 const pix=im=>{cv.width=im.width||im.naturalWidth;cv.height=im.height||im.naturalHeight;cx.drawImage(im,0,0);const d=cx.getImageData(0,0,cv.width,cv.height);return {d:d.data,w:cv.width,h:cv.height}}
 // tri: [x,y,z,u,v]×3 の列。面ごとに まとめる
 function walls(src,id,tris,I){const G=new Map()
  for(const t of tris){const [a,b,c]=t,ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=c[0]-a[0],fy=c[1]-a[1],fz=c[2]-a[2];let nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;const L=Math.hypot(nx,ny,nz);if(L<1e-5||Math.abs(ny)/L>.3||a[3]<0)continue
   const h=Math.hypot(nx,nz);nx/=h;nz/=h;const d=nx*(a[0]+b[0]+c[0])/3+nz*(a[2]+b[2]+c[2])/3;let g=null;for(const q of [...G.values()].reverse())if(Math.abs(q.nx*nx+q.nz*nz)>.985&&Math.abs(Math.abs(q.d)-Math.abs(d))<.15&&Math.abs(a[0]*q.nx+a[2]*q.nz-q.d)<.15){g=q;break}
   if(!g){g={nx,nz,d,t:[],A:0};G.set(G.size,g)}g.t.push(t);g.A+=L/2}
  for(const g of G.values()){if(g.A<.5)continue;const S=[],tx=-g.nz,tz=g.nx;let gr=0,n=0,y0=1e9,y1=-1e9,u0=1e9,u1=-1e9;const at=(u,v)=>{const X=Math.min(I.w-1.01,Math.max(0,u*I.w-.5)),Y=Math.min(I.h-1.01,Math.max(0,v*I.h-.5)),x=X|0,y=Y|0,a=X-x,b=Y-y,i=(y*I.w+x)*4,k=i+I.w*4,D=I.d,f=q=>(D[i+q]*(1-a)+D[i+4+q]*a)*(1-b)+(D[k+q]*(1-a)+D[k+4+q]*a)*b;return [f(0),f(1),f(2)]},lum=c=>(c[0]*.3+c[1]*.59+c[2]*.11)/255
   const st=g.A>60?.2:.1
   for(const t of g.t){const P=t.map(q=>[q[0]*tx+q[2]*tz,q[1],q[3],q[4]]),[a,b,c]=P,D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(D)<1e-6)continue
    const uv=(x,y)=>{const s=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D,r=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D;return [s,r,a[2]+s*(b[2]-a[2])+r*(c[2]-a[2]),a[3]+s*(b[3]-a[3])+r*(c[3]-a[3])]}
    const X=P.map(q=>q[0]),Y=P.map(q=>q[1]);y0=Math.min(y0,...Y);y1=Math.max(y1,...Y);u0=Math.min(u0,...X);u1=Math.max(u1,...X)
    for(let x=Math.ceil(Math.min(...X)/st)*st;x<Math.max(...X);x+=st)for(let y=Math.ceil(Math.min(...Y)/st)*st;y<Math.max(...Y);y+=st){const q=uv(x,y);if(q[0]<0||q[1]<0||q[0]+q[1]>1)continue
     const c0=at(q[2],q[3]),l=lum(c0);let g1=0,g2=0;S.push([l,c0,x,y]);for(const [dx,dy] of [[1,0],[0,1]]){const r=uv(x+dx*.2,y+dy*.2);if(r[0]<0||r[1]<0||r[0]+r[1]>1)continue;const r1=uv(x+dx*.05,y+dy*.05);g1=Math.max(g1,Math.abs(lum(at(r1[2],r1[3]))-l));g2=Math.max(g2,Math.abs(lum(at(r[2],r[3]))-l));n++}S[S.length-1].push(g1,g2)}}
   if(S.length<12||!n)continue;const m=S.reduce((s,q)=>s+q[0],0)/S.length,sd=Math.sqrt(S.reduce((s,q)=>s+(q[0]-m)**2,0)/S.length),O=[...S].sort((a,b)=>a[0]-b[0]),B=O.slice(O.length*.55|0,Math.max(1+(O.length*.55|0),O.length*.85|0)),col=[0,1,2].map(i=>B.reduce((s,q)=>s+q[1][i],0)/B.length|0)
   const w={src,id,nx:g.nx,nz:g.nz,d:g.d,A:+g.A.toFixed(1),h:+(y1-y0).toFixed(2),sd:+sd.toFixed(3),g:0,col};{const Q=S.filter(q=>q[3]>y0+(y1-y0)*.35),c2=Q.length>12?Q.map(q=>q).sort((a,b)=>a[0]-b[0]).slice(Q.length*.5|0,Math.max((Q.length*.5|0)+1,Q.length*.85|0)):B;w.col=col.splice(0,3,...[0,1,2].map(i=>c2.reduce((s,q)=>s+q[1][i],0)/c2.length|0))&&col
    const M=new Map();for(const q of S){const k=Math.floor((q[3]-y0)/.75)*1000+Math.floor((q[2]-u0)/.75);if(!M.has(k))M.set(k,[]);M.get(k).push(q)}
    const t=[...M].filter(([,a])=>a.length>=6||S.length<60).map(([k,a])=>{const m=a.reduce((s,q)=>s+q[0],0)/a.length;return {r:k/1000|0,n:a.length,m,w:Math.sqrt(a.reduce((s,q)=>s+(q[0]-m)**2,0)/a.length)}}),up=t.filter(q=>q.r*.75>=(y1-y0)*.35).map(q=>q.m).sort((a,b)=>a-b),md=up.length?up[up.length>>1]:m,L=md+.06
    const R=[];let sm=0,all=0;for(const q of t){const r=R[q.r]??={n:0,sm:0,q:[]},d=(q.m-md)/L;all+=q.n;r.n+=q.n;if(near)r.q.push(d.toFixed(2)+':'+(q.w/L).toFixed(2));if(Math.abs(d)>CUT[0]){sm+=q.n;r.sm+=q.n}}
    // 下から しみの つづく高さ。1段（約3m）の とぎれは またがない
    let top=-1;for(let k=0;k<R.length;k++){const r=R[k];if(!r||r.sm/r.n>=.4)top=k;else break}
    while(top>=0&&R[top+1]&&R[top+1].sm/R[top+1].n>=.18)top++   // しみの はしが 残らないように
    w.sm=sm/Math.max(1,all);w.sh=1-w.sm;if(w.sm>=CUT[1]&&t.length>=4)top=R.length;if(near)w.rows=R.map(r=>r?r.q.join():'-').join(' | ');
    w.top=top<0||g.A<3?0:top+1>=R.length-1&&(top+1)*.75>=(y1-y0)*.7?99:+(y0+(top+1)*.75).toFixed(2);w.r=w.sh}
   if(w.A>1&&(near?Math.abs(g.nx*near[0]+g.nz*near[1]-g.d)<near[2]&&near[0]*tx+near[1]*tz>u0-near[2]&&near[0]*tx+near[1]*tz<u1+near[2]:(w.id*7919+out.length*31)%100<12))w.th=(()=>{const n=Math.max(4,Math.min(40,Math.ceil(Math.max(u1-u0,y1-y0)/st))),o=new Array(n*n).fill(0),W=Math.max(u1-u0,y1-y0);for(const q of S){const i=Math.min(n-1,(q[2]-u0)/W*n|0),j=Math.min(n-1,(y1-q[3])/W*n|0);o[j*n+i]=q[1][0]<<16|q[1][1]<<8|q[1][2]}o.push(n);return o})();out.push(w)}}
 let off=0,gi=0,t0=performance.now();for(const g of H.atlas14){if(gi%30===0)console.log('31',gi+'/'+H.atlas14.length,out.length,performance.now()-t0|0);if(gi++%N!==k){for(const e of g.entries)off+=5*e[1];continue}const im=await H.picture(g).catch(()=>null),I=im&&pix(im);for(const e of g.entries){const n=e[1],a=H.raw14.subarray(off,off+5*n);off+=5*n;if(!I)continue;const T=[];for(let i=0;i<a.length;i+=15)T.push([0,5,10].map(j=>Array.from(a.subarray(i+j,i+j+5))));walls('city',e[0],T,I)}}
 for(const t of towns){const I=[],by=Uint8Array.from(atob(t.bin),c=>c.charCodeAt(0));const buf=by[0]===31?await new Response(new Blob([by]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():by.buffer
  const dv=new DataView(buf),hn=dv.getUint32(0,true),pn=dv.getUint32(4,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hn))),P=new Int16Array(buf,8+hn,pn>>1),Q=new Uint16Array(buf,8+hn+pn);for(let i=0;i<h.pages;i++){const m=new Image();m.src='./town29/'+t.id+'-'+i+'.webp';await m.decode();I.push(pix(m))}
  let o=0;h.b.forEach(([hh,poly,runs],id)=>{const by={};for(const [page,n] of runs){if(page!==255)for(let j=o;j<o+n*3;j+=3)(by[page]??=[]).push([0,1,2].map(k=>{const q=j+k;return [h.x0+P[q*3]/h.scale,P[q*3+1]/h.scale-.02,h.z0+P[q*3+2]/h.scale,Q[q*2]/65535,Q[q*2+1]/65535]}));o+=n*3}for(const k in by)walls(t.id,id,by[k],I[k])})}
 return out},{towns:k?[]:twn,k,N,near:arg('near')?.split(',').map(Number),CUT:arg('cut','.22,.38').split(',').map(Number)});console.log('終了',k,r.length,Date.now()-T0);return r}
const res=(await Promise.all(Array.from({length:N},(_,k)=>part(k)))).flat()
if(arg('near'))for(const w of res.filter(w=>w.th).sort((a,b)=>b.A-a.A))console.log(w.src,w.id,'広さ',w.A,'高さ',w.h,'しみ',w.sm.toFixed(2),'くっきり',w.sh.toFixed(2),'sd',w.sd,'直す高さ',w.top,'色',w.col.join(),'段(ずれ:むら)',w.rows)
const relief=new Set(await p.evaluate(async()=>(await (await import('./survey/relief19.js')).readProfiles()).map(r=>r[0])))
const bad=res.filter(w=>w.top>0),area=a=>Math.round(a.reduce((s,w)=>s+w.A,0))
for(const s of new Set(res.map(w=>w.src))){const a=res.filter(w=>w.src===s),q=bad.filter(w=>w.src===s);console.log(s,'壁',a.length,'しみ',q.length,'面積',area(q)+'/'+area(a))}
if(arg('sheet')){const big=res.filter(w=>w.th&&w.A>4&&w.top>0&&w.h>1.2||w.th&&arg('near')).sort((a,b)=>a.r-b.r),N=Math.min(70,big.length),pick=Array.from({length:N},(_,i)=>big[N<2?0:Math.floor(i*(big.length-1)/(N-1))])
 const d=await p.evaluate(a=>{const c=document.createElement('canvas');c.width=14*140;c.height=5*154;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);a.forEach((w,i)=>{const X=i%14*140,Y=(i/14|0)*154,n=w.th.pop(),z=136/n;w.th.forEach((v,j)=>{if(v){x.fillStyle='#'+v.toString(16).padStart(6,0);x.fillRect(X+j%n*z,Y+12+(j/n|0)*z,z+.6,z+.6)}});x.fillStyle='#000';x.font='11px sans-serif';x.fillText(w.sh.toFixed(2)+' 高'+w.top+' '+w.src[0]+w.id,X+2,Y+10)});return c.toDataURL()},pick);fs.writeFileSync(arg('sheet'),Buffer.from(d.split(',')[1],'base64'))}
if(process.argv.includes('--write')){const o={};for(const w of bad)((o[w.src]??={})[w.id]??=[]).push([+w.nx.toFixed(4),+w.nz.toFixed(4),+w.d.toFixed(2),(w.col[0]>>3)<<10|(w.col[1]>>3)<<5|w.col[2]>>3,(w.src==='city'&&relief.has(+w.id)?-1:1)*Math.round(w.top*100)]);const f=new URL('../../sobu-drive/walls31.json',import.meta.url);fs.writeFileSync(f,JSON.stringify(o));console.log('書き出し',fs.statSync(f).size)}
await b.close()
