// 沿線の街（第29版）：道路の標示・歩道・首都高・信号・街の備品・車と人・遠くの建物を 区間ごとに読みこんで作る。
// データは geo29/<区間>.json（scripts/sobu/build.mjs が Overture Maps・PLATEAU・国土地理院の道路面から作る）。
// 進む方向の区間を先に読み、遠ざかった区間は 形とメモリを解放する。駅を足すときは line.json に区間を足して作り直すだけでよい。
// 世界座標：x=東, z=南, y=上。1=約4.26m。進む向き(dx,dz)の左は (dz,-dx)
// 壁の窓を計算するシェーダー：w=世界の点, n=面の向き, span=(土台,てっぺん), k=建物ごとの番号(0-255), c0=壁の色, lit=夜の窓明かり
import {carriage,spans,plain} from './junction33.js?v=1'
import {park34} from './park34.js?v=1'
import {driver,inferred,kageyu,track,shift,lanesIn} from './drive37.js?v=3'
import {field,carsOn,U} from './flow38.js?v=1'
import {lanes37,replace37,decode} from './lanes37.js?v=1'
import * as L31 from './look31.js?v=2'
export const WALL29=`
vec3 pack31(float v){v=floor(v+.5);return pow(vec3(floor(v/1024.),mod(floor(v/32.),32.),mod(v,32.))/31.,vec3(2.2));}
// 直す高さ（マイナス=立体の窓が付く壁：窓は描かない）まで 1、その上は 0
float mend31(float top,float y){return top==0.?0.:1.-smoothstep(abs(top)-.06,abs(top),y);}
vec3 bare31(vec3 c,vec3 w,vec3 n){vec2 p=vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-5)),w.y);float px=max(fwidth(p.x)+fwidth(p.y),1e-5);return c*(.9+.1*smoothstep(0.,2.2,p.y))*(1.-.16*(1.-smoothstep(.005,.005+px,min(abs(fract(p.y/.72)-.5)*.72,abs(fract(p.x/.94)-.5)*.94)))*clamp(1.3-px*9.,0.,1.));}
#ifndef FX31
#define FX31
uniform vec4 fx31;
#endif
#ifndef WEAR31
#define WEAR31
float wear31=1.;
#endif
vec3 eye31=vec3(0.,0.,1.);
float h29(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 wall29(vec3 w,vec3 n,vec2 span,vec3 k,vec3 c0,float night,out vec3 lit29){
   float sd=h29(k.xy+k.z);
   float hh=w.y-span.x,H=span.y-span.x;
    vec2 t=normalize(vec2(-n.z,n.x));float u=dot(w.xz,t),a0=h29(k.zy)*6.283,side=H<7.&&dot(normalize(n.xz),vec2(cos(a0),sin(a0)))>.84?0.:1.; // 建物ごとに1つの向きは 窓のない壁
    float bay=mix(.42,.95,h29(k.yz)),fl=.72,gy=hh-.95;vec2 c=vec2(u/bay,gy/fl),f=fract(c),id=floor(c);
    float aa=max(fwidth(c.x),fwidth(c.y)),near=1.-smoothstep(.35,1.1,aa);
    float win=0.,wall=1.;
    if(gy>0.&&hh<H-.28&&side>.22){
     if(sd<.34)win=step(.2,f.x)*step(f.x,.8)*step(.26,f.y)*step(f.y,.8);            // 1つずつの窓
     else if(sd<.58)win=step(.3,f.y)*step(f.y,.78)*(1.-.8*step(.95,f.x));            // 横に長い窓
     else if(sd<.84){win=step(.42,f.y)*step(f.y,.92)*step(.06,f.x)*step(f.x,.94);wall=1.+.16*step(f.y,.36)-.25*step(.36,f.y)*step(f.y,.42);} // ベランダ
     else win=(1.-step(.94,f.x))*(1.-step(.95,f.y))*.92;                              // ガラス張り
    }
    float avg=side>.22&&gy>0.&&hh<H-.28?.36:0.;win=mix(avg,win,near);
    vec3 glass=mix(vec3(.10,.14,.17),vec3(.30,.38,.43),h29(id+k.xy)*.6+.15);
    if(fx31.y>.5){ // 窓ごとの違い：カーテン・ブラインド・室内の明るさ・映る空の色と向き
     float q=h29(id*1.31+k.yz),o=h29(id*2.17+k.xy);vec2 g=f;
     vec3 room=glass*(.55+.8*o);if(q<.3)room=mix(room,vec3(.62,.59,.52)*(.75+.35*h29(id+3.)),step(1.-g.y,.25+o*.6)*.8);else if(q<.48)room=mix(room,vec3(.60,.57,.52)*(.92+.08*sin(g.x*60.)),step(.22+.2*o,abs(g.x-.5))*.8);
     vec3 e=-normalize(eye31),m=normalize(n+vec3(o-.5,(q-.5)*.5,h29(id+7.)-.5)*.07),r=reflect(e,m);float fr=.1+.75*pow(1.-clamp(abs(dot(e,m)),0.,1.),3.);
     vec3 env=mix(vec3(.20,.22,.23),mix(vec3(.62,.74,.82),vec3(.25,.45,.72),clamp(r.y*1.4,0.,1.)),smoothstep(-.02,.16,r.y+.06*sin(r.x*23.+r.z*17.)));
     glass=mix(room,env*(1.-.9*night),fr);}
    vec3 base=c0*wall;
    if(gy<=0.&&side>.3){float s=fract(u/1.5),shop=step(.1,s)*step(s,.9)*step(hh,.68)*near;base=mix(base,vec3(.13,.15,.16),shop*.85);
     if(hh>.7&&hh<.9)base=mix(base,.32+.4*vec3(h29(floor(vec2(u/1.5,1.))+k.xy),h29(floor(vec2(u/1.5,2.))+k.yz),h29(floor(vec2(u/1.5,3.))+k.zx)),.55*near);}
    if(fx31.y>.5&&near>.01){ // 立体感：窓の上の影、窓台、さん、窓台の下の雨だれ、ベランダの手すり
     vec2 a=sd<.34?vec2(.2,.8):sd<.58?vec2(0.,.95):sd<.84?vec2(.06,.94):vec2(0.,.94),v=sd<.34?vec2(.26,.8):sd<.58?vec2(.3,.78):sd<.84?vec2(.42,.92):vec2(0.,.95);float q=h29(id+k.zx),aw=max(aa,.012);
     glass*=mix(1.,mix(.42,1.,smoothstep(0.,.16,v.y-f.y))*mix(.62,1.,smoothstep(0.,.07,f.x-a.x)),near);
     float mu=1.-smoothstep(.012,.012+aw,abs(f.x-(a.x+a.y)*.5));if(sd<.58)mu=max(mu,1.-smoothstep(.01,.01+aw,abs(f.x-mix(a.x,a.y,.25))));mu=max(mu,1.-smoothstep(.012,.012+aw,min(abs(f.x-a.x),abs(f.x-a.y))-.006));glass=mix(glass,vec3(.34,.35,.35)*(.8+.3*q),mu*near*.85);
     float in1=step(a.x-.03,f.x)*step(f.x,a.y+.03)*step(0.,gy)*step(hh,H-.28)*step(.22,side),si=in1*(1.-smoothstep(.02,.02+aw,abs(f.y-v.x+.03)));base=mix(base,base*1.3+.03,si*near);
     float dr=in1*step(f.y,v.x-.05)*smoothstep(.45,.9,h29(vec2(floor(u*26.),id.y)))*smoothstep(0.,v.x,f.y);base*=1.-.34*dr*near*wear31;
     base*=1.-.3*in1*(1.-smoothstep(0.,.05,v.x-.055-f.y))*step(f.y,v.x-.05)*near;
     if(sd>=.58&&sd<.84){float ba=step(f.y,.36)*(1.-smoothstep(.28,.28+aw*6.,abs(fract(f.x*9.)-.5)));base=mix(base,base*.55,in1*ba*near*.6);}
     base*=1.-.25*(1.-smoothstep(0.,.02+aw,abs(f.y-.985)))*near;}
    c0=mix(base,glass,win);
    c0*=.86+.14*smoothstep(0.,2.2,hh);
    lit29=night*vec3(1.,.76,.44)*win*mix(.13,step(.7,h29(id*1.7+k.zx))*(.35+.35*h29(id+k.yx)),near);
    return c0;}
`
const WHITE=0xf1f1ea,WALK=0xa9a79f,KERB=0xc8c6bd,ASPHALT=0x53595b,CONC=0xb4b1a8
export async function createStreets({T,root,camera,groundY,river,rail,carGeo,KINDS,see,phone=false,lowmem=false,crown,coats,water=null,data='./geo29/',kageyu37=null,flow='./flow38.json'}){
 // kageyu37={区間:データの場所}：対応地域だけ Kageyu の車線を使う（省くと index.json の kageyu を見る）
 const base=new URL(data,import.meta.url),VER='?v=6'
 const index=await fetch(new URL('index.json'+VER,base)).then(r=>{if(!r.ok)throw Error('geo29 '+r.status);return r.json()})
 const world=new T.Group();world.name='streets29';root.add(world)
 const AHEAD=phone?210:300,BEHIND=phone?90:150,DROP=phone?130:260      // 先読み・うしろ・捨てる きょり
 const col=new T.Color(),night={value:0},noclip=m=>{m.userData.noclip28=true;return m}
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,7)
 const M={
  flat:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})),
  solid:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})),
  low:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2})),
  item:noclip(new T.MeshStandardMaterial({roughness:.7})),leaf:noclip(new T.MeshStandardMaterial({roughness:.95,flatShading:true})),
  glow:noclip(new T.MeshBasicMaterial()),wire:noclip(new T.LineBasicMaterial({color:0x2c3033,transparent:true,opacity:.75})),
  paint:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.35})),detail:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15})),
  people:noclip(new T.MeshStandardMaterial({roughness:.85})),deck:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})),
  town:noclip(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true}))}
 see?.(M.deck);let shade31=null
 if(water){for(const k of ['flat','solid','low','deck','town'])L31.aged(M[k]);L31.leaf(M.leaf);shade31=L31.leafShadow(T)}   // 経年変化・葉
 // 建物の壁：階（約3m）と窓の割りを その場で計算する（画像を使わない）。建物ごとに 窓の形・はば・色を変える
 M.town.onBeforeCompile=s=>{
  s.uniforms.night29=night
  s.vertexShader='attribute vec2 span,way;varying vec3 vW29;varying vec2 vS29;flat varying vec3 vK29;flat varying vec4 vD29;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW29=(modelMatrix*vec4(position,1.)).xyz;vS29=span;vK29=floor(color*255.+.5);vD29=vec4(way,position.xz);')
  s.fragmentShader='uniform float night29;varying vec3 vW29;varying vec2 vS29;flat varying vec3 vK29;flat varying vec4 vD29;vec3 lit29;\n'+L31.AGEOF+WALL29+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {lit29=vec3(0.);wear31=ageof31(vK29.x+vK29.y*3.+vK29.z*7.,vS29.y-vS29.x);vec3 n=normalize(cross(dFdx(vW29),dFdy(vW29)));
   // 壁の向きと始点は 壁ごとに一定の値（flat）で受けとる。画素ごとに逆算すると 窓の絵が ざらつくため
   if(abs(n.y)<.5)eye31=cameraPosition-vW29,diffuseColor.rgb=wall29(vec3(vW29.x-vD29.z,vW29.y,vW29.z-vD29.w),vec3(vD29.y,0.,-vD29.x),vS29,vK29,diffuseColor.rgb,night29,lit29);
   else{vec2 g=abs(fract(vW29.xz*.55)-.5);float j=smoothstep(.47,.5,max(g.x,g.y))*(1.-smoothstep(.1,.5,fwidth(vW29.x)));diffuseColor.rgb=mix(vec3(.47,.48,.47),diffuseColor.rgb,.25)*(1.-.18*j);}
  }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit29;')}
 M.town.customProgramCacheKey=()=>'town29'
 // ---- 形をためて 1つのメッシュにする
 class Mesher{
  constructor(){this.p=[];this.c=[];this.i=[]}
  v(x,y,z,c){col.setHex(c);this.p.push(x,y,z);this.c.push(col.r,col.g,col.b);return this.p.length/3-1}
  quad(a,b,c,d,k){const i=this.v(...a,k);this.v(...b,k);this.v(...c,k);this.v(...d,k);this.i.push(i,i+1,i+2,i,i+2,i+3)}
  poly(P,y,k){const s=P.map(v=>new T.Vector2(v[0],v[1]));if(T.ShapeUtils.area(s)<0){s.reverse();P=[...P].reverse()}const o=this.p.length/3;for(const v of P)this.v(v[0],typeof y==='number'?y:y(v[0],v[1]),v[1],k);for(const f of T.ShapeUtils.triangulateShape(s,[]))this.i.push(o+f[0],o+f[2],o+f[1])}
  mesh(mat,shadow=false){if(!this.i.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=shadow;return m}
 }
 const pts3=a=>{const o=[];for(let i=0;i<a.length;i+=3)o.push([a[i],a[i+1],a[i+2]]);return o}
 // 折れ線にそった 長さと向き
 const ruler=P=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));const L=c.at(-1)
  return {L,c,at(s){let i=0;while(i<P.length-2&&c[i+1]<s)i++;const l=Math.max(1e-6,c[i+1]-c[i]),u=Math.max(0,Math.min(1,(s-c[i])/l)),a=P[i],b=P[i+1];return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,(b[0]-a[0])/l,(b[2]-a[2])/l]}}}
 // 帯：折れ線の左 o0〜o1 のあいだを ぬる（角では 向きを平均して すき間を作らない）
 function band(m,P,s0,s1,o0,o1,lift,k){const R=ruler(P);if(s1-s0<.02)return;const S=[s0];for(const v of R.c)if(v>s0+.01&&v<s1-.01)S.push(v);S.push(s1);let A=null
  for(const s of S){const a=R.at(Math.max(0,s-.02)),b=R.at(Math.min(R.L,s+.02)),c=R.at(s);let dx=a[3]+b[3],dz=a[4]+b[4];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const e=Math.min(1.6,1/Math.max(.5,Math.abs(dx*c[3]+dz*c[4])))
   const B=[[c[0]+dz*o0*e,c[1]+lift,c[2]-dx*o0*e],[c[0]+dz*o1*e,c[1]+lift,c[2]-dx*o1*e]];if(A)m.quad(A[0],B[0],B[1],A[1],k);A=B}}
 function wall(m,P,s0,s1,o,y0,y1,k){const R=ruler(P),S=[s0];for(const v of R.c)if(v>s0+.01&&v<s1-.01)S.push(v);S.push(s1);let A=null;for(const s of S){const c=R.at(s),x=c[0]+c[4]*o,z=c[2]-c[3]*o,B=[[x,c[1]+y0,z],[x,c[1]+y1,z]];if(A)m.quad(A[0],B[0],B[1],A[1],k);A=B}}
 const core=(x,z)=>Math.abs(x)<120.3&&Math.abs(z)<120.3
 // ---- 地面のデータが無い所の地面（全区間で1つ）
 {const m=new Mesher(),hill=x=>x>-300&&x<-100,b=index.bare,y=(x,z)=>groundY(x,z)-.06,G=[0x8b908f,0x868b8b]
  for(let i=0;i<b.length;i+=3){const z=b[i];for(let x=b[i+1];x<b[i+2];){const e=Math.min(b[i+2],hill(x)||hill(x+8)?x+4:x+40);if(!hill(x)||Math.min(river(x,z),river(x,z+4),river(e,z),river(e,z+4),river((x+e)/2,z+2))>.6)m.quad([x,y(x,z),z],[x,y(x,z+4),z+4],[e,y(e,z+4),z+4],[e,y(e,z),z],G[(x>>5)&1]);x=e}}
  // 地面のつぎ目から 空が見えないように、うんと下に 地面色の板を敷く
  m.quad([-300,-.95,-130],[-300,-.95,60],[-100,-.95,60],[-100,-.95,-130],0x7f8584)
  const g=m.mesh(M.low);if(g)world.add(g)}
 // ---- 遠くのランドマーク：東京スカイツリー（高さ634m。形は略したもの）。霧にかくれず うすく見せる
 {const g=new T.Group(),mat=noclip(new T.MeshBasicMaterial({color:0xa9c1cf,fog:false})),d=noclip(new T.MeshBasicMaterial({color:0x8eaabb,fog:false}));g.userData.mats=[mat,d]
  const c=(r0,r1,y0,y1,m=mat,n=12)=>{const q=new T.Mesh(new T.CylinderGeometry(r1,r0,y1-y0,n),m);q.position.y=(y0+y1)/2;g.add(q)}
  const u=.235;c(4.2*1,2.1,0,300*u,mat,3);c(2.9,1.9,0,345*u);c(1.9,3.9,338*u,350*u,d);c(3.9,3.6,350*u,372*u,d);c(1.5,1.4,372*u,440*u);c(1.5,2.5,440*u,447*u,d);c(2.5,2.1,447*u,460*u,d);c(.95,.85,460*u,497*u);c(.75,.3,497*u,634*u)
  g.position.set(800.8,0,-306.9);world.add(g);world.userData.sky=g}
 // ================= 1区間を作る（少しずつ。yield のたびに 描画へ もどる）
 function* make(d){
  const g=new T.Group(),tiles=[];g.name='sec-'+d.id
  const put=(m,near)=>{if(m){g.add(m);if(near)tiles.push([m,near])}}
  // par＝反対車線まで。はなれすぎた一方通行どうし（川の両岸の道など）は 別の道なので 中央分離帯をかけない
  const roads=d.roads.map(r=>({a:r[0],b:r[1],c:r[2],hw:r[3],one:r[4],fl:r[10],src:r[5],gap:r[6],par:r[7]-r[3]<=(r[2]>=5?.6:r[2]===4?1.3:2.6)?r[7]:0,P:pts3(r[8]),full:r[9]}))
  const arm=new Map();for(const e of roads)if(e.c>0&&e.c<7)for(const n of [e.a,e.b]){const q=arm.get(n)||{n:0,hw:0};q.n++;q.hw=Math.max(q.hw,e.hw);arm.set(n,q)}
  const near=new Mesher(),solid=new Mesher(),parkSolid=new Mesher()
  // 交差点の中（ほかの道の車道の中）には 歩道・白線・中央分離帯・柱を 置かない
  const inside=carriage(roads)   // 柱の位置は scripts/sobu/poles33.mjs が データの方で直す
  const [bare,ends]=plain(roads);for(const e of bare)e.bare=true
  // 路面を補う所
  for(const [c,hw,p] of d.farRoads){const P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],groundY(p[i],p[i+1])+.0,p[i+1]]);const R=ruler(P);if(R.L>.1)band(near,P,0,R.L,-hw,hw,0,c<4?0x4e5457:ASPHALT)}
  for(const [c,hw,p] of d.patch){const P=pts3(p),R=ruler(P);if(R.L<3&&ends.some(q=>[P[0],P.at(-1)].some(v=>Math.hypot(v[0]-q[0],v[2]-q[2])<.3)))continue;if(R.L>.1){band(near,P,0,R.L,-hw,hw,.004,ASPHALT)}}
  yield
  for(const [far,p] of d.parks){const P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],p[i+1]]);near.poly(P,(x,z)=>groundY(x,z)+(far?-.03:.022),far?0x62784f:0x6d8256)}
  {const w=new Mesher();for(const p of d.water){const P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],p[i+1]]);w.poly(P,-.045,0x528897)}const m=w.mesh(water||M.low);if(m)put(m)}
  for(const [,p] of d.deck){let P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],p[i+1]]);const cx=P.reduce((s,v)=>s+v[0],0)/P.length,cz=P.reduce((s,v)=>s+v[1],0)/P.length;P=P.map(([x,z])=>[cx+(x-cx)*1.07,cz+(z-cz)*1.07]);solid.poly(P,.045,0x8d8a82)
   P.forEach((a,i)=>{const b=P[(i+1)%P.length];solid.quad([a[0],-.02,a[1]],[b[0],-.02,b[1]],[b[0],.045,b[1]],[a[0],.045,a[1]],0x77746c)})}
  yield
  if(d.lanes37){yield* lanes37({T,d:d.lanes37,M,Mesher,put,band,groundY});yield}
  // 標示と歩道。秋葉原の中心部は 歩道と縁石が 地面（core39.bin）にあるので 標示だけになる
  let n=0
  for(const e of roads){if(e.c===0||e.c===7)continue;const P=e.P,R=ruler(P),[mx,,mz]=R.at(R.L/2);if(R.L<.5)continue
   const real=core(mx,mz)   // 歩道・縁石・島は 地面の方に 本物の形がある
   const A=arm.get(e.a),B=arm.get(e.b),s0=A.n>=3?A.hw+.2:0,s1=R.L-(B.n>=3?B.hw+.2:0),hw=e.hw
   if(s1-s0>.25){
    const at=(s,o,cross)=>{const c=R.at(s);return inside(c[0]+c[4]*o,c[2]-c[3]*o,e,cross?[c[3],c[4]]:null,.04,c[1])}
    const clear=o=>spans(s0,s1,s=>!at(s,o,true),2)
    const inner=e.bare   // 標示も歩道も 付けない道
    const line=(o,w,k,on=1,per=0)=>{if(inner)return;for(const [a,b] of clear(o)){if(!per){band(near,P,a,b,o-w/2,o+w/2,.014,k);continue}for(let s=s0;s<b;s+=per){const q=Math.min(b,s+per*on),p=Math.max(a,s);if(q-p>.3)band(near,P,p,q,o-w/2,o+w/2,.014,k)}}}
    if(hw>=.5)for(const s of real&&e.par?[1]:[-1,1])line(s*(hw-.07),.036,WHITE)
    const lanes=lanesIn(e.one?2*hw:hw,e.c)
    if(!e.one&&hw>=.66)lanes>1?line(0,.045,WHITE):line(0,.036,WHITE,.5,2.36)
    if(lanes>1)for(let i=1;i<lanes;i++){if(e.one)line(-hw+2*hw*i/lanes,.036,WHITE,.5,2.36);else for(const s of [-1,1])line(s*hw*i/lanes,.036,WHITE,.5,2.36)}
    // 歩道：車道のはしから 道のはしまで。中央分離帯は 反対車線との間
    const w=Math.min(1.3,(e.full||0)-hw),t0=Math.max(0,s0-.12),t1=Math.min(R.L,s1+.12)
    if(real&&!inner&&hw>=1.05&&e.c<5)for(const s of e.par?[1]:[-1,1])for(const [t2,t3] of spans(t0,t1,v=>!at(v,s*(hw+.1))&&!at(v,s*(hw+.5)),3))for(const h of [.13,.21])wall(solid,P,t2+.42,t3-.42,s*(hw+.13),h-.008,h+.008,0xe9ebe6)
    if(!real&&!inner&&hw>=.66&&w>.28)for(const s of e.par?[1]:[-1,1])for(const [t2,t3] of spans(t0,t1,v=>!at(v,s*(hw+.1))&&!at(v,s*(hw+w*.65)),1.2)){band(near,P,t2,t3,s*(hw+.03),s*(hw+w-.04),.03,WALK);wall(solid,P,t2,t3,s*hw,0,.036,KERB);band(near,P,t2,t3,s*hw,s*(hw+.04),.036,KERB)
     if(hw>=1.05&&t3-t2>3)for(const h of [.13,.21])wall(solid,P,t2+.42,t3-.42,s*(hw+.09),h-.008,h+.008,0xe9ebe6)}
    if(real&&e.par)line(-e.par,.045,WHITE)
    if(!real&&!inner&&e.par&&e.par-hw>.05)for(const [a,b] of spans(s0,s1,v=>!at(v,-(hw+e.par)/2,true),2)){band(near,P,a,b,-hw,-(e.par+.02),.04,0x6f7d5c);wall(solid,P,a,b,-hw,0,.042,KERB)}
   }
   if(++n%60===0)yield
  }
  for(const c of d.cross){const [x0,z0,x1,z1,y0,y1]=c,L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L;if(L>9)continue
   for(let t=.05;t<L-.08;t+=.212){const a=[x0+ux*t,z0+uz*t],b=[x0+ux*(t+.106),z0+uz*(t+.106)],h=.47,Y=y0+(y1-y0)*t/L+.016;near.quad([a[0]-uz*h,Y,a[1]+ux*h],[b[0]-uz*h,Y,b[1]+ux*h],[b[0]+uz*h,Y,b[1]-ux*h],[a[0]+uz*h,Y,a[1]-ux*h],WHITE)}
   // 停止線：この横断歩道へ向かって来る車の手前
   for(const e of roads){if(e.c===0||e.c===7||e.hw<.5)continue;const P=e.P;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],rx=b[0]-a[0],rz=b[2]-a[2],D=rx*uz-rz*ux;if(Math.abs(D)<1e-6)continue;const t=((x0-a[0])*uz-(z0-a[2])*ux)/D,q=((x0-a[0])*rz-(z0-a[2])*rx)/D;if(t<0||t>1||q<-.3||q>L+.3)continue
     const l=Math.hypot(rx,rz),dx=rx/l,dz=rz/l,cx=a[0]+rx*t,cz=a[2]+rz*t,y=a[1]+(b[1]-a[1])*t+.015
     for(const s of e.one?[1]:[1,-1]){const X=cx-dx*s*.82,Z=cz-dz*s*.82,o0=e.one?-e.hw+.08:.04,o1=e.hw-.1,f=(o,k)=>[X+dz*s*o-dx*s*k,y,Z-dx*s*o-dz*s*k];near.quad(f(o0,0),f(o1,0),f(o1,.1),f(o0,.1),WHITE)}}}
  }
  yield
  // ---- 首都高（けたの高さ・橋脚の位置は推定）
  const deck=new Mesher()
  for(const e of roads){if(e.c!==0)continue;const P=e.P,R=ruler(P),w=e.hw+.1;if(R.L<.2)continue
   band(deck,P,0,R.L,-w,w,.0,0x5d6265);band(deck,P,0,R.L,-w,w,-.36,0x9b988f)
   for(const s of [-1,1]){wall(deck,P,0,R.L,s*w,-.36,.24,CONC);wall(deck,P,0,R.L,s*(w-.05),0,.24,0xcfccc3);band(deck,P,0,R.L,s*(w-.05),s*w,.24,CONC);band(deck,P,0,R.L,s*(e.hw-.14),s*(e.hw-.105),.008,WHITE)}
   for(let s=.6;s<R.L;s+=2.36)band(deck,P,s,Math.min(R.L,s+1.1),-.018,.018,.008,WHITE)
   for(let s=3.5;s<R.L;s+=8){for(const t of [0,1,-1,2,-2,3,-3]){const [x,y,z,dx,dz]=R.at(Math.max(0,Math.min(R.L,s+t)));if(y-groundY(x,z)<1)break
     if(rail(x,z)<2.4)continue;let bad=false;for(const f of roads){if(f===e||f.c===7||f.c===0&&!(Math.min(f.P[0][1],f.P.at(-1)[1])<y-.8))continue;for(let i=1;i<f.P.length&&!bad;i++){const a=f.P[i-1],b=f.P[i];if(Math.abs(a[0]-x)>8&&Math.abs(b[0]-x)>8)continue;const X=b[0]-a[0],Z=b[2]-a[2],q=Math.max(0,Math.min(1,((x-a[0])*X+(z-a[2])*Z)/(X*X+Z*Z||1)));if(Math.hypot(x-a[0]-X*q,z-a[2]-Z*q)<f.hw+.3)bad=true}if(bad)break}
     if(bad)continue;const r=.3,G=groundY(x,z)-.1,c=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>[x+dx*a+dz*b,z+dz*a-dx*b]);c.forEach((a,i)=>{const b=c[(i+1)%4];deck.quad([a[0],G,a[1]],[b[0],G,b[1]],[b[0],y-.6,b[1]],[a[0],y-.6,a[1]],0xa5a299)})
     const W=w*.92,cap=[[-.34,-W],[.34,-W],[.34,W],[-.34,W]].map(([a,b])=>[x+dx*a+dz*b,z+dz*a-dx*b]);cap.forEach((a,i)=>{const b=cap[(i+1)%4];deck.quad([a[0],y-.62,a[1]],[b[0],y-.62,b[1]],[b[0],y-.36,b[1]],[a[0],y-.36,a[1]],0xa5a299)});deck.poly(cap,y-.62,0x8f8c84);break}}
  }
  put(deck.mesh(M.deck,true));put(near.mesh(M.flat));put(solid.mesh(M.solid));yield
  // ---- 街の備品（60きざみの升目。近い升目だけ描く）
  const bank=new Map(),inst=(kind,geo,mat,x,y,z,w,h,dd,ry,c,rx=0,rz=0,dist=110)=>{const t=Math.floor(x/60)+','+Math.floor(z/60)+kind;let b=bank.get(t);if(!b)bank.set(t,b={geo,mat,list:[],dist});b.list.push(x,y,z,w,h,dd,rx,ry,rz,c)}
  const loc=(x,z,a)=>(u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]   // u=横, v=道の方
  for(const [x,y,z,a] of d.pole){const q=loc(x,z,a);inst('pole',cyl,M.item,x,y+1.15,z,.07,2.3,.07,0,0xa3a29c)
   for(const h of [2.16,1.98]){inst('bit',box,M.item,x,y+h,z,.42,.022,.022,a+Math.PI/2,0x6b7073)}
   const s=Math.sin(x*12.9+z*78.2)*43758.5,r=s-Math.floor(s);if(r<.34){const [X,Z]=q(0,.1);inst('pole',cyl,M.item,X,y+1.7,Z,.13,.26,.13,0,0x8c9396)}}
  if(d.wires.length){const p=[];for(const [x,y,z,X,Y,Z] of d.wires){const a=Math.atan2(Z-z,X-x),nx=-Math.sin(a),nz=Math.cos(a);for(const [o,h] of [[-.18,2.17],[0,2.17],[.18,2.17],[0,1.72]]){const N=5;let Q=null;for(let i=0;i<=N;i++){const t=i/N,v=[x+(X-x)*t+nx*o,y+(Y-y)*t+h-.28*t*(1-t),z+(Z-z)*t+nz*o];if(Q)p.push(...Q,...v);Q=v}}}
   const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute(p,3));w.computeBoundingSphere();const l=new T.LineSegments(w,M.wire);put(l,90)}
  for(const [x,y,z,a] of d.lamp){const q=loc(x,z,a),[X,Z]=q(0,.24);inst('pole',cyl,M.item,x,y+.95,z,.045,1.9,.045,0,0x7b858a);inst('bit',box,M.item,...[(x+X)/2],y+1.9,(z+Z)/2,.03,.03,.3,a,0x7b858a);inst('lamp',box,M.glow,X,y+1.885,Z,.07,.03,.15,a,0xf6f2df)}
  for(const [x,y,z,a] of d.vend){const k=Math.abs(Math.round(x*7+z*13))%4,q=loc(x,z,a),[X,Z]=q(0,.096),[U,V]=q(0,.098);inst('bit',box,M.item,x,y+.215,z,.24,.43,.18,a,[0xd6202a,0xf2f2ee,0x1f5fae,0xe9e7e0][k],0,0,70);inst('glow',box,M.glow,X,y+.3,Z,.2,.2,.006,a,0xe8f1f2,0,0,70)
   for(let i=-2;i<=2;i++)for(const h of [.25,.34]){const [A,B]=q(i*.037,.101);inst('dot',box,M.item,A,y+h,B,.018,.045,.006,a,[0xcf3a2e,0x2f6db5,0x4b9a52,0xe3a93a,0x6b4a33][(i+2+k)%5],0,0,26)}inst('bit',box,M.item,U,y+.1,V,.16,.05,.006,a,0x23282b,0,0,70)}
  for(const [x,y,z,a] of d.bus){inst('pole',cyl,M.item,x,y+.3,z,.025,.6,.025,0,0x8b9295);inst('bit',box,M.item,x,y+.56,z,.14,.14,.02,a+Math.PI/2,0x2f7fb8);inst('bit',box,M.item,x,y+.36,z,.11,.2,.018,a+Math.PI/2,0xf0efe8)}
  for(const [x,y,z,a] of d.post){inst('bit',box,M.item,x,y+.2,z,.12,.19,.1,a,0xd2281f);inst('pole',cyl,M.item,x,y+.06,z,.05,.12,.05,0,0x9a2019)}
  if(d.park34)park34({T,d:d.park34,Mesher,M,inst,box,cyl,crown,put,solid:parkSolid,lowmem})
  const LEAF=[0x4d7a45,0x5d8a4c,0x3f6c40,0x6c924f,0x77934a]
  for(const [x,y,z] of d.tree){const r=Math.abs(Math.sin(x*3.1+z*7.7)),s=.75+.5*r,k=Math.floor(r*997)%5;inst('trunk',cyl,M.item,x,y+.34*s,z,.055*s,.7*s,.055*s,0,0x5c4c3e)
   for(let j=0;j<(lowmem?2:3);j++){const a=r*40+j*2.1,o=(j?.19:0)*s,w=(.66-.08*j)*s;inst('leaf'+(k+j)%crown.length,crown[(k+j)%crown.length],M.leaf,x+o*Math.cos(a),y+(.9+.2*j)*s,z+o*Math.sin(a),w,w*.9,w,a,LEAF[(k+j)%5],0,0,150)}}
  yield
  const put2=(list,geo,mat,dist,shadow)=>{const N=list.length/10,m=new T.InstancedMesh(geo,mat,N),q=new T.Object3D();q.rotation.order='YXZ';for(let i=0;i<N;i++){const o=i*10;q.position.set(list[o],list[o+1],list[o+2]);q.scale.set(list[o+3],list[o+4],list[o+5]);q.rotation.set(list[o+6],list[o+7],list[o+8]);q.updateMatrix();m.setMatrixAt(i,q.matrix);m.setColorAt(i,col.setHex(list[o+9]))}if(shade31&&mat===M.leaf)m.customDepthMaterial=shade31;m.computeBoundingSphere();m.castShadow=shadow;m.receiveShadow=true;m.userData.own=true;put(m,dist);return m}
  for(const b of bank.values())put2(b.list,b.geo,b.mat,b.dist,b.mat===M.leaf&&!lowmem)
  yield
  // 信号機：柱とうで、車用の横3つの灯。色は updateSignals で変える
  const sig=[];if(d.signal.length){const L=[],head=[];for(const [x,y,z,a,node,big] of d.signal){const q=loc(x,z,a),o=big?.95:.5,[X,Z]=q(0,o);L.push(x,y+.68,z,.05,1.36,.05,0,0,0,0x8e9699)
     const [m0,m1]=q(0,o/2);head.push(m0,y+1.32,m1,.03,.03,o,0,a,0,0x8e9699,X,y+1.32,Z,.07,.13,.36,0,a,0,0x3a4246)
     for(let j=0;j<3;j++){const [u,v]=loc(x,z,a)(-.045,o-.11+j*.11);sig.push({x:u,y:y+1.32,z:v,a,node,j})}}   // 左から 青・黄・赤
   put2(L,cyl,M.item,130,true);put2(head,box,M.item,130,false)}
  const lamps=sig.length?put2(sig.flatMap(s=>[s.x,s.y,s.z,.03,.075,.075,0,s.a,0,0x222222]),box,M.glow,130,false):null
  yield
  // ---- 遠くの建物：60きざみの升目にまとめる。形は PLATEAU の外形と高さ、窓は M.town が描く
  const cells=new Map(),PAL=[0xcfc9bd,0xb9b3a7,0xd9d6cf,0x9fa4a6,0xc4b5a1,0xa88f7c,0xe0dcd2,0x8f979b,0xbfc3c2,0xb7a48f]
  let cnt=0
  for(const [nearB,h,y,p] of d.far){if(phone&&!nearB&&h<2.6)continue
   const N=p.length/2,P=[];for(let i=0;i<p.length;i+=2)P.push(new T.Vector2(p[i],p[i+1]));const k=Math.floor(p[0]/60)+','+Math.floor(p[1]/60);let c=cells.get(k);if(!c)cells.set(k,c={p:[],c:[],s:[],w:[],i:[],roof:[],near:0})
   if(T.ShapeUtils.area(P)<0)P.reverse()
   const r=Math.abs(Math.sin(p[0]*12.9898+p[1]*78.233)*43758.5453)%1,o=c.p.length/3;col.setHex(PAL[Math.floor(r*PAL.length)]);const f=.9+.2*((r*77)%1),C=[col.r*f,col.g*f,col.b*f].map(v=>Math.min(255,Math.round(v*255)))
   for(const t of [y-.08,y+h])for(let q=0;q<N;q++){const v=P[q],e=P[(q+1)%N],l=Math.hypot(e.x-v.x,e.y-v.y)||1;c.w.push(Math.round((e.x-v.x)/l*32767),Math.round((e.y-v.y)/l*32767));c.p.push(v.x,t,v.y);c.c.push(...C);c.s.push(y,y+h)}
   for(let i=0;i<N;i++){const j=(i+1)%N;c.i.push(o+N+j,o+j,o+i,o+N+i,o+N+j,o+i)}
   for(const t of T.ShapeUtils.triangulateShape(P,[]))c.i.push(o+N+t[0],o+N+t[2],o+N+t[1])
   if(nearB&&!phone){c.near=1;const cx=P.reduce((s,v)=>s+v.x,0)/N,cz=P.reduce((s,v)=>s+v.y,0)/N,a=-Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),sz=Math.sqrt(Math.abs(T.ShapeUtils.area(P)))
    if(h>3.2&&sz>1.6)c.roof.push(cx,y+h+.3,cz,sz*.3,.6,sz*.26,0,a,0,0xb9b7b0)              // 塔屋
    if(sz>1.3&&r>.3){const q=loc(cx,cz,a);for(let i=0;i<(sz>2.4?3:2);i++){const [X,Z]=q(sz*.2-i*.3,sz*.24);c.roof.push(X,y+h+.11,Z,.22,.2,.17,0,a,0,0xd4d5d1)}}}  // 室外機
   if(++cnt%500===0)yield}
  for(const c of cells.values()){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(c.p,3));q.setAttribute('color',new T.BufferAttribute(new Uint8Array(c.c),3,true));q.setAttribute('span',new T.Float32BufferAttribute(c.s,2));q.setAttribute('way',new T.BufferAttribute(new Int16Array(c.w),2,true));q.setIndex(c.i);q.computeBoundingSphere();const m=new T.Mesh(q,M.town);m.receiveShadow=false;put(m)
   if(c.roof.length)put2(c.roof,box,M.item,95,false);yield}
  // 地図を作る時に外れた 大通りの切れはし：車が通る線だけ
  const links=(d.links||[]).map(r=>({a:r[0],b:r[1],c:r[2],hw:r[3],one:r[4],fl:[FLOW.kinds[r[5]],0,0],src:3,gap:0,par:0,P:pts3(r[6]),full:0,bare:true}))
  return {g,tiles,roads,links,nodes:d.nodes,lamps,sig,K:d.lanes37}
 }
 // ================= 読みこみと解放
 const S=new Map(index.sections.map(s=>[s.id,{...s,state:0}])),stat={loaded:[],bytes:0,drops:0}
 let job=null,loading=0
 async function load(s){s.state=1;loading++;try{const r=await fetch(new URL(s.id+'.json'+VER,base));if(!r.ok)throw Error(r.status);const t=await r.text();stat.bytes+=t.length;let D=JSON.parse(t);flows(s.id,D);const k=(kageyu37||index.kageyu||{})[s.id]
   // 車線のデータが読めない・合わない時は 今の道路のまま
   if(k)try{const q=await fetch(new URL(k+VER,base));if(!q.ok)throw Error(q.status);const u=await q.text();stat.bytes+=u.length;const w=replace37(D,JSON.parse(u));w?(D=w,stat.kageyu=(stat.kageyu||0)+1):console.warn('車線データが 元の地図と合わない',s.id)}catch(e){console.warn('車線データ',s.id,e)}
   if(s.state!==1)return;s.data=D;s.state=2}catch(e){console.warn('区間',s.id,e);s.state=0;s.retry=performance.now()+15000}finally{loading--}}
 function drop(s){s.out?.g.traverse(o=>{if(o.isInstancedMesh){o.dispose()}else if(o.isMesh||o.isLineSegments)o.geometry.dispose()});if(s.out){world.remove(s.out.g);unlink(s);stat.drops++}s.out=s.data=null;s.state=0}
 let first=true
 function manage(x,dir,all){
  const now=performance.now(),want=[]
  for(const s of S.values()){const lo=s.x[0],hi=s.x[1],d=x<lo?lo-x:x>hi?x-hi:0,ahead=x<lo?dir>0:dir<0,lim=all?560:d&&!ahead?BEHIND:AHEAD
   if(d<lim)want.push([d-(ahead?40:0),s]);else if(d>Math.max(lim,DROP)+(phone?20:60)&&s.state){if(job?.s===s)job=null;drop(s)}}
  want.sort((a,b)=>a[0]-b[0])
  for(const [,s] of want)if(!s.state&&loading<2&&!(s.retry>now))load(s)
  if(!job){const q=want.find(([,s])=>s.state===2);if(q)job={s:q[1],it:make(q[1].data)}}
  if(job){const end=now+(first?30:phone?3:5);do{const r=job.it.next();if(r.done){const s=job.s;s.out=r.value;s.data=null;s.state=3;world.add(s.out.g);link(s);job=null;if(want.every(([,s])=>s.state===3))first=false;break}}while(performance.now()<end)}
  stat.loaded=[...S.values()].filter(s=>s.state===3).map(s=>s.id)
 }
 // ================= 車と人
 // 実際の交通量・人口（flow38.json。作り方は scripts/sobu/flow.py）。道の番号は geo29 の順なので、数と和が合う時だけ使う
 const FLOW=flow?await fetch(new URL(flow+'?v=1',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null):null
 function flows(id,d){const f=FLOW?.sections[id];if(!f)return;const sum=d.roads.reduce((a,r)=>a+r[8][0]+r[8][2],0);if(f.n!==d.roads.length||Math.abs(f.sum-sum)>1){console.warn('交通量のデータが 地図と合わない',id);return}d.roads.forEach((r,i)=>r[10]=[FLOW.kinds[f.car[i]]||null,f.walk[i]/1000,f.walkN[i]/1000]);d.links=f.links;stat.flow=(stat.flow||0)+1}
 const CYC=50,E=new Map(),adj=new Map(),sigN=new Map(),cars=[],people=[],inf=inferred(adj,sigN),kIn=[],cutK=new Set();let seed=7,dark=false
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 const carF=field({rnd}),manF=field({rnd})
 const PANTS=[0x2a3038,0x3a4450,0x5a5348,0x1f2329],HAIR=[0x231d1b,0x2f2622,0x4a3527,0x8c8984]
 const man=(k,s)=>people.push({k,s,v:.26+.1*rnd(),side:rnd()<.5?-1:1,lat:rnd(),back:rnd()*1.1,gx:0,gz:0,x:null,walk:rnd()*9,coat:coats[Math.floor(rnd()*coats.length)],pants:PANTS[Math.floor(rnd()*4)],h:.9+.2*rnd(),hair:HAIR[Math.floor(rnd()*3.3)]})
 const walkLine=(k,w)=>({L:k.L,at:k.r.at,v:.31,get den(){return w[dark?1:0]/2},get rate(){return this.den*.31},head:false,put(s){man(k,s);return true},dead:()=>k.dead})
 function link(s){const ids=s.edges=[],old=new Set(),add=[],roads=[...s.out.roads,...(s.out.links||[])];for(const e of roads)for(const n of [e.a,e.b])for(const k of adj.get(n)||[])old.add(k);roads.forEach((e,i)=>{const R=ruler(e.P);if(R.L<.3)return
   const F=e.fl||[null,1/6,1/9]
   for(const way of e.one&&e.c===0?[1]:[1,-1]){const P=way>0?e.P:[...e.P].reverse(),id=s.id+i+(way>0?'+':'-'),A=way>0?e.a:e.b,B=way>0?e.b:e.a,r=ruler(P),m=r.at(r.L/2),k={id,P,r,L:r.L,hw:e.hw,full:e.full,par:e.par,c:e.c,one:e.one,a:A,b:B,e,way,lanes:lanesIn(e.one?2*e.hw:e.hw,e.c),car:e.c<7&&!(e.one&&way<0),q:[]}   // 一方通行でも 人は どちらへも歩く
    k.pave=e.c<5&&core(m[0],m[2])   // 中心部の 歩道のある道：人は 縁石のすぐ内がわを歩く
    E.set(id,k);ids.push(id);if(!adj.has(A))adj.set(A,[]);adj.get(A).push(k)
    k.walk=e.c>0&&!e.bare?F[1]:0;k.walkN=k.walk?F[2]:0
    if(k.car){k.day=carsOn(F[0],e.c,e.one,false);k.nig=carsOn(F[0],e.c,e.one,true);k.census=!!F[0]&&!F[0][4].includes('推定')&&F[0][4];add.push(k);if(typeof A==='string')cutK.add(k)}
    if(k.walk)manF.add(walkLine(k,[F[1],F[2]]))
   }})
  if(s.out.K)linkK(s)
  for(const [n,x,z] of s.out.nodes){if(sigN.has(n))continue;const q=s.out.roads.find(e=>e.c>0&&(e.a===n||e.b===n));if(!q)continue;const P=q.a===n?q.P:[...q.P].reverse(),l=Math.hypot(P[1][0]-P[0][0],P[1][2]-P[0][2])||1;sigN.set(n,{x,z,rx:(P[1][0]-P[0][0])/l,rz:(P[1][2]-P[0][2])/l,off:(x*.11)%CYC,sec:s.id})}
  plan();inf.reset()
  for(const k of E.values())if(k.car&&!k.dead){const m=!!inf.mid(k);if(k.mid!==undefined&&k.mid!==m)for(const n of [k.a,k.b])for(const o of adj.get(n)||[])old.add(o);k.mid=m}
  for(const k of old){k.wait=undefined;const r=E.get(k.id.slice(0,-1)+(k.way>0?'-':'+'));if(r&&!old.has(r)){r.wait=undefined;old.add(r)}}
  // つながり方が変わる所にいる車：予約を返して 選び直す。交差点の中にいた車は いったん消す（古い線に残って 道をふさがないように）
  for(const a of cars){const t=a.p.k||a.p.to?.k,f=a.p.from?.k;if(!old.has(t)&&!old.has(f)&&!old.has(a.nx?.to?.k)&&!old.has(a.nx?.k))continue;drv.leave(a);a.ok=false;a.nx=null;a.ask=false;a.pv=null;if(a.p.isCx)a.gone=true}
  // となりの区間と つながった道は 曲がり始めの位置が変わるので 車線を作り直す
  for(const k of old)if(k.lp&&!k.dead){const was=k.lp;k.lp=null;k.dw=null;for(const a of cars)if(a.p.k===k){const t=was[a.p.i].t0;a.p=inf.lane(k,Math.min(a.p.i,inf.num(k)-1));a.s=Math.max(0,Math.min(a.p.L,a.s+t-a.p.t0));a.nx=null;a.ask=false}}
  // 大きい交差点の中の つなぎ道には 車を置かない（通り道は 交差点ごとに まとめて作る）
  for(const k of add)if(!inf.mid(k))carF.add(carLine(k))}
 // 1kmあたりの台数＝1時間の台数÷調査の速さ。車の量は 1つの向きの 全車線ぶん
 const carLine=k=>{const now=()=>dark?k.nig:k.day;return {L:k.L,at:k.r.at,v:k.c===0?3.4:1.4,get den(){const f=now();return f[0]/f[2]/U},get rate(){return now()[0]/3600},get head(){return !(adj.get(k.a)||[]).some(o=>o.e!==k.e&&o.c<7&&!o.dead)},put(s){const p=inf.lane(k,Math.floor(rnd()*inf.num(k)));return spawn(p,Math.max(.1,Math.min(p.L-.1,s-p.t0)),now()[1],now()[2])},dead:()=>k.dead}}
 // Kageyu の車線の網：車は データの車線とつながりの通りに、人は 歩道（縁石の外がわ）を行き来する。台数は 制限速度からの推定
 function linkK(s){const d=s.out.K,N=s.net=kageyu(d,groundY);for(const j of N.J)if(j.sig)sigN.set(j.id,{x:j.x,z:j.z,rx:j.rx,rz:j.rz,off:(j.x*.11)%CYC,sec:s.id})
  for(const p of N.lanes){if(p.flag&8)kIn.push(p);if(p.L<1)continue;const f=p.speed>=50?330:p.speed>=40?190:40;carF.add({L:p.L,at:p.at,v:1.4,den:f/16/U,rate:f/3600,head:!p.in.length,put:s=>spawn(p,s,.12,16),dead:()=>p.dead})}
  d.kerb.forEach((a,i)=>{const P0=decode({a,o:d.o,k:d.k}).map(([x,z])=>[x,groundY(x,z)+.03,z]);if(track(P0).L<4)return;const P=shift(P0,.3),e={},K=[1,-1].map(w=>{const Q=w>0?P:[...P].reverse(),r=track(Q);return {id:s.id+'w'+i+w,P:Q,r,L:r.L,hw:.2,full:0,c:7,e,way:w,walk:.2,a:s.id+'w'+i+(w>0?'a':'b'),b:s.id+'w'+i+(w>0?'b':'a')}})
   for(const k of K){E.set(k.id,k);s.edges.push(k.id);adj.set(k.a,[k]);manF.add(walkLine(k,[.2,.12]))}})}
 // 通り道（車線）に 車を置く。big＝大型車（バス・トラック）の割合。近くに車がいて 置けない時は false
 function spawn(p,s,big,kmh){if(p.L<.8)return false;const hw=p.k?p.k.hw:p.hw*2,c=p.k?p.k.c:p.prio,x=p.at(s);let i=rnd()<big?(rnd()<.35?2:3):rnd()<.58?0:rnd()<.8?1:4;if(i===2&&(hw<1&&p.k||c===0||c>4))i=3;if(i===3&&hw<.8)i=1;const K=KINDS[i];if(p.L<K.L*.6)return false
  for(const a of cars){if(a.x===null)drv.pose(a);const dx=a.x-x[0],dz=a.z-x[2];if(dx*dx+dz*dz<9&&Math.abs(a.y-x[1])<.6&&Math.abs(dx*x[3]+dz*x[4])<(a.K.L+K.L)/2+.35&&Math.abs(dx*x[4]-dz*x[3])<.55)return false}
  const a={i,K,p,s,od:0,v:K.v*.6,max:K.v*(.92+.16*rnd())*(c===0?Math.max(1.3,Math.min(2.6,kmh/22)):1),col:K.paint[Math.floor(rnd()*K.paint.length)],x:null,yaw:0,get k(){return this.p.k||this.p.from?.k||null}};cars.push(a);drv.pose(a);return true}
 const cull=(L,f)=>{let j=0;for(const a of L)if(!f(a))L[j++]=a;L.length=j}
 function unlink(s){for(const id of s.edges||[]){const k=E.get(id);E.delete(id);const l=adj.get(k.a);if(l){l.splice(l.indexOf(k),1);if(!l.length)adj.delete(k.a)}k.dead=true;cutK.delete(k)}carF.clean();manF.clean()
  if(s.net){for(const p of s.net.all)p.dead=true;let j=0;for(const p of kIn)if(!p.dead)kIn[j++]=p;kIn.length=j;s.net=null}
  for(const a of cars)if(dead(a.p))drv.leave(a);else if(a.nx&&dead(a.nx)){a.nx=null;a.ask=false;drv.leave(a);a.ok=false}else if(a.pv)a.pv=a.pv.filter(Boolean)
  drv.forget(dead)
  for(const [L,f] of [[cars,a=>dead(a.p)],[people,a=>a.k.dead]])cull(L,f);for(const [n,q] of sigN)if(q.sec===s.id)sigN.delete(n);s.edges=null}
 // 信号：50秒で1まわり（実物は 2分ほど）。0=青 1=黄 2=赤。向きは 基準の道と平行か 直角か
 // 1つの交差点に 信号が何本もある所（中央分離帯のある道どうし）は まとめて同じ合図にする。南北と東西で 青の順をそろえ、青の長さは 交通量で分ける
 function plan(){const N=[...sigN.entries()].filter(([n])=>typeof n!=='string'),up=N.map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i];return i}
  for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i][1],b=N[j][1];if(Math.abs(a.x-b.x)<9&&Math.hypot(a.x-b.x,a.z-b.z)<9)up[root(j)]=root(i)}
  const G=new Map();N.forEach((e,i)=>{const k=root(i);e[1].cl=N[k][0];G.has(k)||G.set(k,[]);G.get(k).push(e)})
  for(const L of G.values()){const D=[];let x=0;for(const [n,q] of L){x+=q.x/L.length;for(const k of adj.get(n)||[])if(k.c>0&&k.c<7&&k.day){const v=k.r.at(Math.min(.5,k.L/2));D.push([v[3],v[4],k.day[0]/inf.num(k)])}}
   if(!D.length)continue;let m=D[0];for(const d of D)if(d[2]>m[2])m=d;let rx=m[0],rz=m[1];if(Math.abs(rx)>Math.abs(rz))[rx,rz]=[-rz,rx]   // 基準は いつも 南北に近い向き
   let a=1,b=1;for(const d of D)if(Math.abs(d[0]*rx+d[1]*rz)>.82)a=Math.max(a,d[2]);else b=Math.max(b,d[2])
   const g=Math.max(11,Math.min(CYC-18,(CYC-7)*Math.sqrt(a)/(Math.sqrt(a)+Math.sqrt(b))));for(const [,q] of L)Object.assign(q,{rx,rz,g,off:(x*.11)%CYC})}}
 let clock=0
 const light=(q,dx,dz,w=0)=>{let t=(clock+w+q.off+2*CYC)%CYC,g=q.g||(CYC-7)/2;if(Math.abs(dx*q.rx+dz*q.rz)<=.82){t=(t-g-3.5+CYC)%CYC;g=CYC-7-g}return t<g?0:t<g+2?1:2}
 const pool=(geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=!lowmem;m.setColorAt(0,col.setHex(0xffffff));m.instanceColor.setUsage(T.DynamicDrawUsage);world.add(m);return m}
 // 人：近くは 手足を動かす（7つの箱）。遠くは 上着と それ以外の2つにまとめて 軽くする
 const cap=phone?260:lowmem?360:700,CB=KINDS.map(K=>({p:pool(carGeo[K.g].paint,M.paint,cap),d:pool(carGeo[K.g].detail,M.detail,cap)})),pcap=phone?90:lowmem?130:320,PB=pool(box,M.people,pcap*7)
 const farCap=phone?1100:lowmem?1600:4200,farMat=noclip(new T.MeshStandardMaterial({roughness:.85,vertexColors:true}))
 const boxes=L=>{const p=[],n=[],c=[],ix=[];for(const [w,h,d,x,y,z,k] of L){const b=box.clone();b.scale(w,h,d);b.translate(x,y,z);const o=p.length/3;p.push(...b.attributes.position.array);n.push(...b.attributes.normal.array);col.setHex(k);for(let i=0;i<b.attributes.position.count;i++)c.push(col.r,col.g,col.b);for(const i of b.index.array)ix.push(i+o)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
 const FC=pool(boxes([[.075,.16,.185,0,.27,0,0xffffff]]),farMat,farCap),FB=pool(boxes([[.1,.2,.055,0,.1,.0,0x2c323a],[.07,.075,.065,0,.385,0,0xe2ad88],[.08,.036,.078,-.006,.418,0,0x2f2622]]),farMat,farCap);FC.castShadow=FB.castShadow=false
 const X=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),Z1=new T.Vector3(1,1,1),W=new T.Vector3(),EU=new T.Euler(0,0,0,'YZX'),cam=new T.Vector3()
 // 車は drive37.js が 車線の上を走らせる。前輪と後輪を 車線に置くので、曲がり角でも 横すべりや 対向車線へのはみ出しがない
 const dead=p=>p.dead||p.k?.dead||p.from&&(p.from.dead||p.from.k?.dead)||p.to&&(p.to.dead||p.to.k?.dead)
 // Kageyu の範囲のはし：切れた車線どうしを いちばん近い 同じ向きの線へ つなぐ
 const seam=(p,L)=>{const e=p.at(p.L);let b=null,bd=3.2;for(const q of L){if(dead(q))continue;const v=q.at(0),d=Math.hypot(v[0]-e[0],v[2]-e[2]);if(d<bd&&v[3]*e[3]+v[4]*e[4]>.7&&(v[0]-e[0])*e[3]+(v[2]-e[2])*e[4]>-.3){bd=d;b=q}}p.cx??=new Map();return b?[[inf.link(p,b,1),1]]:[]}
 const nextOf=p=>{if(p.isCx)return p.to?[[p.to,1]]:(p.out||[]).map(q=>[q,1])
  if(p.k)return typeof p.k.b==='string'&&p.k.b[0]==='x'?seam(p,kIn):inf.next(p)
  if(p.flag&16){const L=[];for(const k of cutK)if(!k.dead)for(let i=0;i<inf.num(k);i++)L.push(inf.lane(k,i));return seam(p,L)}
  return p.out.map(q=>[q,(q.turn===1||!q.isCx?3:1)*(q.blind||q.to?.blind?.02:1)])}
 const lightOf=(p,w=0)=>{const q=p.k?p.k.c>0&&inf.sig(p.k):p.node!=null&&sigN.get(p.node);if(!q)return -1;const e=p.at(p.L);return light(q,e[3],e[4],w)}
 const drv=driver({light:lightOf,next:nextOf,rnd,onEnd:a=>{a.gone=true}})
 const farOf=()=>phone?95:lowmem?120:150
 function step(dt){
  const far=farOf(),R=far+30,pf=far*.5;camera.getWorldPosition(cam)
  carF.run(dt,cam.x,cam.z,R,far);manF.run(dt,cam.x,cam.z,pf+12,pf)
  cull(cars,a=>{if(!a.gone&&Math.abs(a.x-cam.x)+Math.abs(a.z-cam.z)<R+8)return false;drv.leave(a);return true})
  const act=cars
  drv.move(act,dt)
  const n=CB.map(()=>0);for(const a of act){if(a.x===null||Math.abs(a.x-cam.x)+Math.abs(a.z-cam.z)>far||n[a.i]>=cap)continue;const b=CB[a.i],j=n[a.i]++;X.compose(V.set(a.x,a.y+.01,a.z),Q.setFromEuler(EU.set(0,a.yaw,0)),Z1);b.p.setMatrixAt(j,X);b.d.setMatrixAt(j,X);b.p.setColorAt(j,col.setHex(a.col))}
  CB.forEach((b,i)=>{b.p.count=b.d.count=n[i];if(n[i]){b.p.instanceMatrix.needsUpdate=b.d.instanceMatrix.needsUpdate=b.p.instanceColor.needsUpdate=true}})
  // 人：歩道の中を 思い思いの位置で歩く。歩道の無い道では はしを歩く。信号のある交差点では 青を待つ
  let c=0,m=0;const nr=phone?13:lowmem?17:26
  for(const a of people){let k=a.k,go=true
   if(k.wait===undefined){const q=sigN.get(k.b);let w=0;if(q){const e=k.r.at(k.L);for(const o of adj.get(k.b)||[])if(o.c>0&&o.c<7){const v=o.r.at(0);if(Math.abs(v[3]*e[3]+v[4]*e[4])<.75)w=Math.max(w,o.hw)}}k.wait=w>.5?Math.max(.2,k.L-w-.35):0}
   if(k.wait&&a.s<=k.wait&&a.s+a.v*dt>k.wait-a.back){const e=k.r.at(k.L);if(light(sigN.get(k.b)||NOSIG,e[3],e[4])!==0)go=false}
   const gap=Math.hypot(a.gx,a.gz);if(gap>.02){const d=Math.min(gap,a.v*dt);a.gx*=1-d/gap;a.gz*=1-d/gap;a.walk+=d;if(gap>.25)go=false}   // となりの道の歩道まで 歩いて渡る
   if(go){a.s+=a.v*dt;if(gap<=.25)a.walk+=a.v*dt}
   let turn=false;if(a.s>k.L){const o=(adj.get(k.b)||[]).filter(e=>e.walk>0&&e.e!==k.e);let t=0;for(const e of o)t+=e.walk+.01;t*=rnd();let b=null;for(const e of o)if((t-=e.walk+.01)<=0){b=e;break}
    if(b){a.s=Math.min(b.L,a.s-k.L);a.k=b}else{const t=(adj.get(k.b)||[]).find(e=>e.e===k.e);a.s=0;if(t){a.k=t;a.side*=-1}}k=a.k;turn=true}
   const p=k.r.at(Math.min(a.s,k.L)),w=Math.min(1,(k.full||0)-k.hw),sd=k.par?k.way:a.side,walkway=w>.28&&k.hw>=.66,o=sd*(k.c===7?k.hw*(a.lat*1.4-.7):k.pave?k.hw+.14+.45*a.lat:walkway?k.hw+.1+(w-.2)*a.lat:Math.max(.16,k.hw-.08-.14*a.lat))
   let x=p[0]+p[4]*o,z=p[2]-p[3]*o;if(turn&&a.x!==null){a.gx=a.x-x;a.gz=a.z-z;if(Math.hypot(a.gx,a.gz)>9)a.gx=a.gz=0}x+=a.gx;z+=a.gz
   const y=p[1]+(walkway||k.pave?.03:0);a.x=x;a.z=z;const ds=Math.abs(x-cam.x)+Math.abs(z-cam.z);a.out=ds>pf+22;if(ds>pf)continue
   const yaw=gap>.25?Math.atan2(a.gz,-a.gx):Math.atan2(-p[4],p[3]),h=a.h
   if(ds+Math.abs(y-cam.y)>nr||c>=pcap){if(m>=farCap)continue;X.compose(V.set(x,y,z),Q.setFromEuler(EU.set(0,yaw,0)),W.set(h,h,h));FC.setMatrixAt(m,X);FC.setColorAt(m,col.setHex(a.coat));FB.setMatrixAt(m++,X);continue}
   const cy=Math.cos(yaw),sy=Math.sin(yaw),sw=Math.sin(a.walk*2*Math.PI/.34)*(go||gap>.25?.45:.05),i=c++*7
   const part=(j,fx,py,W0,H,D,t,s,cc)=>{X.compose(V.set(x+cy*fx+sy*s,y+py,z-sy*fx+cy*s),Q.setFromEuler(EU.set(0,yaw,t)),W.set(W0,H,D));PB.setMatrixAt(i+j,X);PB.setColorAt(i+j,col.setHex(cc))}
   part(0,Math.sin(sw)*.1*h,(.2-Math.cos(sw)*.1)*h,.055*h,.2*h,.055*h,sw,.03*h,a.pants);part(1,-Math.sin(sw)*.1*h,(.2-Math.cos(sw)*.1)*h,.055*h,.2*h,.055*h,-sw,-.03*h,a.pants)
   part(2,0,.27*h,.075*h,.16*h,.12*h,0,0,a.coat);part(3,0,.385*h,.07*h,.075*h,.065*h,0,0,0xe2ad88)
   part(6,-.008*h,.415*h,.078*h,.036*h,.076*h,0,0,a.hair);part(4,-Math.sin(sw)*.05*h,.26*h,.035*h,.15*h,.035*h,-sw*.8,.078*h,a.coat);part(5,Math.sin(sw)*.05*h,.26*h,.035*h,.15*h,.035*h,sw*.8,-.078*h,a.coat)}
  cull(people,a=>a.out)
  PB.count=c*7;if(c){PB.instanceMatrix.needsUpdate=PB.instanceColor.needsUpdate=true}
  FC.count=FB.count=m;if(m){FC.instanceMatrix.needsUpdate=FC.instanceColor.needsUpdate=FB.instanceMatrix.needsUpdate=true}
  stat.seen=[n.reduce((a,b)=>a+b,0),c+m]
 }
 const NOSIG={rx:1,rz:0,off:0}
 const LIT=[0x3df0a0,0xffc038,0xff3b30],DIM=[0x12382a,0x3c3012,0x3d1414];let lastSig=-1,lastT=null,tick=0
 function signals(){const t=Math.floor(clock*2);if(t===lastSig)return;lastSig=t;for(const s of S.values()){const o=s.out;if(!o?.lamps||!o.lamps.visible)continue;o.sig.forEach((l,i)=>{const q=sigN.get(l.node);if(!q)return;const c=light(q,Math.cos(l.a),-Math.sin(l.a));o.lamps.setColorAt(i,col.setHex(c===l.j?LIT[l.j]:DIM[l.j]))});o.lamps.instanceColor.needsUpdate=true}}
 const api={stat,index,lightAt:k=>{const q=k&&sigN.get(k.b);if(!q)return null;const p=k.r.at(k.L);return light(q,p[3],p[4])},light:lightOf,drv,edges:E,nets:()=>[...S.values()].map(s=>s.net).filter(Boolean),get cars(){return cars.length},get people(){return people.length},list:cars,walkers:people,walkOf:(k,n)=>n?k.walkN:k.walk,fields:[carF,manF],signals:sigN,inf,world,
  // time=街の時計, x=見ている場所の東西, dir=進む向き(x の増える向きが+)
  move(time,x,dir,isNight,all=false){
   let dt=lastT===null?0:time-lastT;lastT=time;dt=dt>0?Math.min(.25,dt):0;clock+=dt
   manage(x,dir,all);night.value=isNight?1:0
   if(dark!==!!isNight){dark=!!isNight;for(const a of cars)drv.leave(a);cars.length=people.length=0;carF.reset();manF.reset()}
   const k=isNight?.25:1;if(world.userData.nk!==k){world.userData.nk=k;const [a,b]=world.userData.sky.userData.mats;a.color.setHex(isNight?0x3e5f86:0xa9c1cf);b.color.setHex(isNight?0x6f9bd0:0x8eaabb)}
   step(dt);signals()
   if(tick++%12===0)for(const s of S.values())if(s.out)for(const [m,d] of s.out.tiles){const b=m.boundingSphere||m.geometry.boundingSphere;m.visible=b.center.distanceTo(cam)-b.radius<(phone?d*.7:d)}
  },
  ready(x,all=false){return [...S.values()].every(s=>{const d=x<s.x[0]?s.x[0]-x:x>s.x[1]?x-s.x[1]:0;return d>(all?560:BEHIND)||s.state===3})}}
 return api
}
