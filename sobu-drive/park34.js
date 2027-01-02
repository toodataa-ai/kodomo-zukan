// 大横川親水公園（第35版）。データは geo29/midori.json の park34（scripts/sobu/park.py が 地図の線から作る）
// 面の形・小川・池・遊歩道・階段・コート・藤棚の位置は 地図と PLATEAU。岩・ベンチ・灯の1つずつの位置、噴水と遊具の形、色は 推定
export function park34({T,d,Mesher,M,inst,box,cyl,crown,put,solid,lowmem}){
 const Y=.032,pts=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o}
 // ---- 面：重ならないように 切り分けてあるので、同じ高さに置いても ちらつかない
 const flat=new Mesher(),water=new Mesher()
 for(const l of d.layers){const m=l.k==='water'?water:flat,o=m.p.length/3,y=l.k==='water'?Y-.004:Y;for(let i=0;i<l.v.length;i+=2){const s=Math.sin(l.v[i]*.37+l.v[i+1]*.71)*.5+.5;m.v(l.v[i]/100,y,l.v[i+1]/100,l.k==='water'?(s>.5?0x4a6560:0x3f5853):l.c)}
  for(let i=0;i<l.i.length;i+=3){const a=l.i[i],b=l.i[i+1],c=l.i[i+2],v=l.v,up=(v[b*2]-v[a*2])*(v[c*2+1]-v[a*2+1])-(v[b*2+1]-v[a*2+1])*(v[c*2]-v[a*2])<0;up?m.i.push(o+a,o+b,o+c):m.i.push(o+a,o+c,o+b)}}
 const bar=(a,b,y,w,h,c,dist=90)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>.02)inst('pk',box,M.item,(a[0]+b[0])/2,y,(a[1]+b[1])/2,l,h,w,-Math.atan2(b[1]-a[1],b[0]-a[0]),c,0,0,dist)}
 // 地面にぬる線：面と同じ材質で（別の材質だと ななめから見た時に 面の下へ かくれる）
 const paint=(a,b,w,c)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*w/2,z=(b[0]-a[0])/l*w/2;flat.quad([a[0]-x,Y+.012,a[1]-z],[b[0]-x,Y+.012,b[1]-z],[b[0]+x,Y+.012,b[1]+z],[a[0]+x,Y+.012,a[1]+z],c)}
 const post=(x,z,h,w,c,dist=90)=>inst('pkp',cyl,M.item,x,Y+h/2,z,w,h,w,0,c,0,0,dist)
 const loop=(P,f)=>P.forEach((a,i)=>{const b=P[(i+1)%P.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.01)f(a,b)})
 // ---- 小川と池
 const rock=rock34(T);d.rocks.forEach(([x,z,s,a],i)=>{if(lowmem&&i%5>3)return;inst('rock',rock,M.item,x,Y+s*.22,z,s*1.25,s*.95,s,a,[0x5d5953,0x4c4945,0x6f6a61,0x55504a][i%4],0,0,s>.2?110:60)})
 for(const r of d.rim){const P=pts(r);loop(P,(a,b)=>{for(const [y0,y1,k] of [[0,Y+.075,0xa39c90]])solid.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],k)
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*.05,nz=(b[0]-a[0])/l*.05;solid.quad([a[0]-nx,Y+.075,a[1]-nz],[b[0]-nx,Y+.075,b[1]-nz],[b[0]+nx,Y+.075,b[1]+nz],[a[0]+nx,Y+.075,a[1]+nz],0xc4bdb0)
  for(const s of [-1,1])solid.quad([a[0]+nx*s,0,a[1]+nz*s],[b[0]+nx*s,0,b[1]+nz*s],[b[0]+nx*s,Y+.075,b[1]+nz*s],[a[0]+nx*s,Y+.075,a[1]+nz*s],0xa39c90)})}
 for(const b of d.bridges){const P=pts(b);for(let i=1;i<P.length;i++){const a=P[i-1],c=P[i],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,nx=-(c[1]-a[1])/l*.27,nz=(c[0]-a[0])/l*.27;bar(a,c,Y+.05,.56,.05,0x8d7355,130);for(const s of [-1,1])bar([a[0]+nx*s,a[1]+nz*s],[c[0]+nx*s,c[1]+nz*s],Y+.24,.025,.025,0x6b523a);for(const e of [a,c])for(const s of [-1,1])post(e[0]+nx*s,e[1]+nz*s,.26,.035,0x6b523a)}}
 // ---- 階段：だんの はしを 明るい線で
 for(const q of d.stairs){const P=pts(q),a=P[0],b=P.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(l/.1)),nx=-(b[1]-a[1])/l*.28,nz=(b[0]-a[0])/l*.28;for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;paint([x-nx,z-nz],[x+nx,z+nz],.035,i%2?0xd2cdc2:0x7d7971)}}
 // ---- 噴水：まるい池の2つと、青い広場の ふき出す水
 const jet=(x,z,h)=>{inst('jet',cyl,M.item,x,Y+h/2,z,.035,h,.035,0,0xeaf6fb);inst('jet',cyl,M.item,x,Y+h*.92,z,.13,.05,.13,0,0xf4fbfd);inst('jet',cyl,M.item,x,Y+.012,z,.3,.015,.3,0,0xbfe0e6)}
 {const [x,z]=d.pond;for(const s of [-.42,.42]){inst('pkp',cyl,M.item,x+s*.3,Y+.05,z+s,.34,.09,.34,0,0xb9b6ae);jet(x+s*.3,z+s,.36)}}
 {const P=pts(d.spray),cx=P.reduce((s,p)=>s+p[0],0)/P.length,cz=P.reduce((s,p)=>s+p[1],0)/P.length;for(let i=0;i<9;i++)jet(cx+(i%3-1)*.95,cz+(Math.floor(i/3)-1)*.95,.22+.12*((i*7)%3))
  loop(P,(a,b)=>{bar(a,b,Y+.07,.07,.14,0xbdb8ad,130);const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>2)for(const h of [.2,.3])bar(a,b,Y+h,.016,.016,0x3a3f42,60)})}
 // ---- テニスコート：白線・ネット・高い金あみ
 for(const c of d.court){let P=pts(c).slice(0,4);if(Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1])<Math.hypot(P[2][0]-P[1][0],P[2][1]-P[1][1]))P=[P[1],P[2],P[3],P[0]]
  const at=(u,v)=>[P[0][0]+(P[1][0]-P[0][0])*u+(P[3][0]-P[0][0])*v,P[0][1]+(P[1][1]-P[0][1])*u+(P[3][1]-P[0][1])*v],L=(a,b,c,d)=>paint(at(a,b),at(c,d),.035,0xf2f3ee)
  for(const v of [.1,.9])L(.12,v,.88,v);for(const v of [.2,.8])L(.12,v,.88,v);for(const u of [.12,.88])L(u,.1,u,.9);for(const u of [.3,.7])L(u,.2,u,.8);L(.3,.5,.7,.5)
  bar(at(.5,.06),at(.5,.94),Y+.11,.012,.2,0x2f3b38);bar(at(.5,.06),at(.5,.94),Y+.22,.016,.025,0xf4f4f0);for(const v of [.06,.94])post(...at(.5,v),.25,.03,0x39443f)}
 const wire=[];for(const f of d.fence)loop(pts(f),(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.3)return;const n=Math.round(l/.7),H=.95;for(let i=0;i<n;i++)post(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,H,.03,0x2f3634,120)
  for(let h=.1;h<=H;h+=.14)wire.push(a[0],Y+h,a[1],b[0],Y+h,b[1]);const k=Math.round(l/.16);for(let i=0;i<k;i++){const x=a[0]+(b[0]-a[0])*i/k,z=a[1]+(b[1]-a[1])*i/k;wire.push(x,Y,z,x,Y+H,z)}})
 if(wire.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wire,3));g.computeBoundingSphere();put(new T.LineSegments(g,M.wire),70)}
 // ---- 藤棚：柱・けた・たる木と、上にかぶさる葉
 d.pergola.forEach((P,n)=>{let k=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,nx=-uz*.36,nz=ux*.36,ry=-Math.atan2(uz,ux)
  for(const s of [-1,1])bar([a[0]+nx*s,a[1]+nz*s],[b[0]+nx*s,b[1]+nz*s],Y+.63,.06,.07,0x5d3b2c,140)
  for(let s=.1;s<l;s+=.24){const x=a[0]+ux*s,z=a[1]+uz*s;bar([x-nx*1.35,z-nz*1.35],[x+nx*1.35,z+nz*1.35],Y+.69,.035,.05,0x6e4836,100);if(k%4===0)for(const e of [-1,1])post(x+nx*e,z+nz*e,.62,.07,0x5d3b2c,140)
   if(k%2===0)inst('leaf'+k%crown.length,crown[k%crown.length],M.leaf,x+nx*(k%3-1)*.7,Y+.76,z+nz*(k%3-1)*.7,.62,.2,.62,k,[0x5f7f45,0x4f7240,0x748f52][k%3],0,0,150)
   if(k%5===2)inst('pk',box,M.item,x,Y+.1,z,.5,.04,.17,ry,0x9a7650,0,0,70);k++}}})
 // ---- 植えます・低木・ベンチ・灯
 for(const [x,z] of d.plant){inst('pk',box,M.item,x,Y+.035,z,.5,.07,.5,0,0xa8a095,0,0,70);inst('pk',box,M.item,x,Y+.04,z,.4,.07,.4,0,0x5c4b3a,0,0,70)}
 d.shrub.forEach(([x,z,s],i)=>inst('leaf'+i%crown.length,crown[i%crown.length],M.leaf,x,Y+s*.3,z,s*1.25,s*.8,s*1.1,i,[0x56773f,0x48693a,0x6a8848][i%3],0,0,90))
 for(const [x,z,a] of d.bench){inst('pk',box,M.item,x,Y+.1,z,.42,.025,.12,a,0x98724c,0,0,55);for(const s of [-1,1])inst('pk',box,M.item,x+Math.cos(a)*.15*s,Y+.05,z-Math.sin(a)*.15*s,.03,.1,.1,a,0x4d5052,0,0,40)}
 for(const [x,z] of d.lamp){post(x,z,.95,.04,0x3d3a39,110);inst('lamp',box,M.glow,x,Y+.97,z,.11,.07,.11,0,0xf7f0da,0,0,110);inst('pk',box,M.item,x,Y+1.02,z,.17,.03,.17,0,0x3d3a39,0,0,90)}
 // ---- 小さい子の 赤いすべり台（形と位置は推定）
 {const [x,z]=d.play,r=0xc8342f,w=0xb98a5a;for(const s of [-1,1])for(const e of [-1,1])post(x+s*.2,z+e*.2,.8,.05,r,120);inst('pk',box,M.item,x,Y+.34,z,.44,.04,.44,0,w);inst('pk',box,M.item,x-.12,Y+.87,z,.34,.03,.56,0,w,0,.6);inst('pk',box,M.item,x+.12,Y+.87,z,.34,.03,.56,0,w,0,-.6)
  inst('pk',box,M.item,x+.47,Y+.19,z,.68,.03,.2,0,r,0,-.53);for(const s of [-1,1])inst('pk',box,M.item,x+.47,Y+.22,z+s*.1,.68,.08,.02,0,0xe0574a,0,-.53);for(let i=0;i<4;i++)inst('pk',box,M.item,x-.27-.04*i,Y+.3-.08*i,z,.05,.02,.26,0,w)
  for(const [X,Z,c] of [[x+.5,z+1,0xe2a62b],[x-.3,z+1.1,0x3f74b8]]){post(X,Z,.12,.06,0x777c80,60);inst('pk',box,M.item,X,Y+.17,Z,.3,.1,.1,.4,c,0,0,60);inst('pk',box,M.item,X+.11,Y+.25,Z-.05,.1,.1,.08,.4,c,0,0,60)}}
 put(flat.mesh(M.flat));put(water.mesh(M.pool34??=pool(T,M)));put(solid.mesh(M.solid),150)
}
function pool(T,M){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.05,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.noclip28=true;return m}
let R34=null
function rock34(T){if(R34)return R34;const g=new T.DodecahedronGeometry(.5,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.86+.26*Math.abs(Math.sin(p.getX(i)*9.1+p.getY(i)*5.3+p.getZ(i)*7.7));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return R34=g}
