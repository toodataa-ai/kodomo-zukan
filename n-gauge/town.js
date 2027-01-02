import * as T from './three.js'
import {soft} from './soft.js'
import {makeFac} from './fac.js'
import * as L31 from './look.js?v=1'
const el=id=>document.getElementById(id), stage=el('stage'), renderer=!/[?&]soft\b/.test(location.search)&&document.createElement('canvas').getContext('webgl2')?new T.WebGLRenderer({antialias:true}):soft(T), canvas=renderer.domElement, scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.12,2600)
// タブレット・スマホは かげの更新を 2コマに1回にする。とても重い時だけ こまかさを 少し（1.5まで）下げる
const MOB=/iPhone|iPad|iPod|Android/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)
const DPRMAX=Math.min(devicePixelRatio,1.7),DPRMIN=Math.min(DPRMAX,1.5);let dpr=DPRMAX,perfN=0,perfT=0,perfLast=0,shadowF=0
renderer.setPixelRatio(dpr)
renderer.shadowMap.enabled=true;if(MOB)renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap
const sky=new T.HemisphereLight(0xfffaff,0xc5b598,1.65),sun=new T.DirectionalLight(0xffecd0,2.15)
sun.position.set(-33,46,24);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-39,right:39,top:36,bottom:-36,near:1,far:130});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.022;sun.shadow.bias=-.00014
// 2027-01-02 利用者：総武線の 質感・海の 感じを 全体に → 総武線の 光・水・空気・質感（look.js）を 模型の 縮尺で 入れる
const FX31=renderer.isWebGLRenderer?L31.install(T):null
// 空の 色と 雲（総武線の sky31 と 同じ 式）。水面に 映す（空そのものは 前からの 空を 使う）
// 水面の 小波（総武線の wave31 から 川の表を 使う 部分を のぞいたもの）。fl=流れの 向き
const WAVEF=`vec2 s31=vec2(0.);vec3 refl31=vec3(0.);float wc31=0.;
vec3 nd31(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);float a=hs31(i),b=hs31(i+vec2(1.,0.)),c=hs31(i+vec2(0.,1.)),d=hs31(i+vec2(1.,1.));
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
vec2 wave31(vec2 p,float t,vec2 fm,float px){
 vec2 fl=fm*2.-1.004;float gust=smoothstep(.2,.85,nd31(p*.13-fl*t*.02).x)*1.1+.35;
 float q=fract(t*.12),r=fract(q+.5),k=abs(1.-2.*q);vec2 ad=fl*1.1,s;
 s=mix(nd31((p-ad*q)*2.3).yz,nd31((p-ad*r)*2.3+17.).yz,k)*.05*clamp(1.6-px*2.6,0.,1.);
 mat2 A=mat2(.8,.6,-.6,.8),B=mat2(.28,.96,-.96,.28);
 s+=nd31(A*p*5.3+vec2(t*.33,t*.12)).yz*A*.062*gust*clamp(1.5-px*6.,0.,1.);
 s+=nd31(B*p*11.9-vec2(t*.5,-t*.27)).yz*B*.058*gust*clamp(1.4-px*13.,0.,1.);
 s+=nd31(p*25.+vec2(-t*.7,t*.9)).yz*.04*gust*clamp(1.3-px*27.,0.,1.);
 return s;}
`
const SKYU={hz31:{value:new T.Color(0xd5e6e3)},zn31:{value:new T.Color(0x5f9ccc)},sd31:{value:new T.Vector3(-33,46,24).normalize()},nt31s:{value:0}}
const SKYF=`uniform vec3 hz31,zn31,sd31;uniform float nt31s;
vec3 skyc31(vec3 d,float t){float y=max(d.y,0.);vec3 c=mix(hz31,zn31,1.-exp(-y*2.1));float sd=max(dot(d,sd31),0.);c+=vec3(1.,.93,.8)*(1.-nt31s)*(.16*pow(sd,9.)+.5*pow(sd,220.));
 if(y>.015){vec2 p=d.xz/(y+.16)*.9+vec2(t*.0042,t*.0016);float n=vn31(p)*.5+vn31(p*2.1+3.7)*.27+vn31(p*4.6-t*.004)*.14+vn31(p*9.7+1.3)*.09;float m=smoothstep(.5,.78,n)*smoothstep(.015,.14,y);
  vec3 cl=mix(vec3(.93,.95,.97),vec3(.66,.72,.79),smoothstep(.6,.95,n));cl=mix(cl,hz31*1.5+.008,nt31s);c=mix(c,cl,m*.72);}
 return c;}
`
scene.add(sky,sun);scene.background=new T.Color(0xb5dae6);scene.fog=new T.FogExp2(0xd5e6e3,.016)
const pi=Math.PI,V=T.Vector3,box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,1),disk=new T.CylinderGeometry(.5,.5,1,12),obj=new T.Object3D(),batches=new Map(),mat=new T.MeshStandardMaterial({roughness:.84}),lit=new T.MeshBasicMaterial(),stripe=new T.MeshStandardMaterial({color:0x88c730}),glass=0x254352
// ジオラマ風：箱の角に細い線を入れて、模型の部品のような仕上がりに（球や円すいには入れない）
const EDGE={value:1},matPlain=mat.clone()
// 焼きこんだ陰と土地の使いみち（LU：r=足もとの陰 g=道 b=線路 a=家のまわり）と、地面の高さ（HT）。地面・道・建物の足もとで使う
const LUU={value:null},HTU={value:null},LUB={value:new T.Vector4(-330,-330,800,545)},HTB={value:new T.Vector4(0,0,1,1)}
// 建物の壁の、地面に近いところを少し暗く（接地の陰）
function baseAO(m,tag){let f=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(f)f.call(m,sh,r);Object.assign(sh.uniforms,{uHT:HTU,uHTB:HTB,uLU:LUU,uLUB:LUB})
sh.vertexShader='varying vec3 vBW,vBN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{vec4 bw=vec4(transformed,1.);vec3 bn=objectNormal;\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;\n#endif\nvBW=(modelMatrix*bw).xyz;vBN=normalize(mat3(modelMatrix)*bn);}')
sh.fragmentShader='uniform sampler2D uHT,uLU;uniform vec4 uHTB,uLUB;varying vec3 vBW,vBN;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float gh=texture2D(uHT,(vBW.xz-uHTB.xy)/uHTB.zw).r,hb=vBW.y-gh,sd=1.-abs(vBN.y),ao=texture2D(uLU,(vBW.xz-uLUB.xy)/uLUB.zw).r;\nif(hb>-.3)diffuseColor.rgb*=1.-sd*(1.-smoothstep(0.,.6,hb))*(.3+.3*ao);\n// 壁の雨だれの筋と、上の縁の汚れ（高い壁だけ）\nif(hb>.8&&sd>.6){float cx=dot(vBW.xz,vec2(abs(vBN.z),abs(vBN.x)))*7.;float st=fract(sin(floor(cx)*91.7)*4375.85);st=smoothstep(.72,1.,st)*(.35+.65*fract(-hb*.29+st*3.));diffuseColor.rgb*=1.-.1*st*smoothstep(.8,2.,hb);}}')}
m.customProgramCacheKey=()=>'bao-'+tag}
// 船体：上から見て船首がとがり、底がすぼまった形
const HULL=(()=>{const sh=new T.Shape();sh.moveTo(-1,-.5);sh.lineTo(.35,-.5);sh.quadraticCurveTo(.85,-.42,1.15,0);sh.quadraticCurveTo(.85,.42,.35,.5);sh.lineTo(-1,.5);sh.lineTo(-1,-.5)
let g=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,0,0)
let p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.5){p.setXYZ(i,x*.92+(x>0?.05:0),y,z*.55)}else if(x>.6)p.setY(i,y+(x-.6)*.25)}g.computeVertexNormals();return g})()
function boat(x,z,ry,k=1,hc=0xf3f1ea,ac=0x2f6aa5){
const c=Math.cos(-ry),s=Math.sin(-ry),P=(a,b)=>[x+a*c*k-b*s*k,z+a*s*k+b*c*k],y0=SEA-.18*k
let q=P(0,0);B(q[0],y0,q[1],1.3*k,.55*k,1*k,hc,ry,0,0,HULL);B(q[0],y0+.12*k,q[1],1.32*k,.12*k,1.02*k,0xb63a2e,ry,0,0,HULL)
B(q[0],y0+.5*k,q[1],1.3*k,.05*k,.62*k,0xd9cdb5,ry,0,0,HULL)
q=P(-.35,0);B(q[0],y0+.82*k,q[1],.55*k,.55*k,.5*k,0xf7f7f2,ry);B(q[0],y0+.92*k,q[1],.57*k,.16*k,.52*k,0x2b4250,ry);B(q[0],y0+1.12*k,q[1],.62*k,.06*k,.56*k,ac,ry)
q=P(-.2,0);B(q[0],y0+1.55*k,q[1],.04*k,.9*k,.04*k,0x9aa0a3);B(q[0],y0+1.75*k,q[1],.04*k,.04*k,.36*k,0x9aa0a3,ry)
q=P(.55,0);B(q[0],y0+.62*k,q[1],.04*k,.5*k,.04*k,0x9aa0a3)
for(let t of [-.7,-.85])for(let b of [-.22,.22]){q=P(t,b);B(q[0],y0+.6*k,q[1],.1*k,.1*k,.1*k,0xf08a24,0,0,0,ball)}
q=P(-1.05,0);B(q[0],SEA+.01,q[1],.9*k,.01,.5*k,0xf4f8f6,ry,0,0,disk)}
// 木：ジオラマのスポンジのような、ごつごつした葉のかたまりと、すそが垂れた針葉樹
// 同じ位置の頂点の法線を平均して、面のかどが目立たないなめらかな光にする（三角形の数は同じ）
const smoothN=g=>{g.computeVertexNormals();let p=g.attributes.position,n=g.attributes.normal,m=new Map();for(let i=0;i<p.count;i++){let k=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3),v=m.get(k)||[0,0,0];v[0]+=n.getX(i);v[1]+=n.getY(i);v[2]+=n.getZ(i);m.set(k,v)}
for(let i=0;i<p.count;i++){let v=m.get(Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3)),l=Math.hypot(...v)||1;n.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)}n.needsUpdate=true;return g}
const mkLump=d=>{let g=new T.IcosahedronGeometry(.5,d),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*13.1+y*7.3)*Math.sin(z*11.7-y*5.9)*.5+Math.sin(x*29+z*23+y*17)*.3+Math.sin(x*47-z*41+y*53)*.2,k=1+n*.17;if(y<0)k*=1-(-y)*.18;p.setXYZ(i,x*k,y*k*(y<0?.82:1),z*k)}return smoothN(g)},lump=mkLump(2),lump1=mkLump(1)
// 森の広葉樹の葉：同じ三角形の数のまま、表面を小さな葉のかたまりがいくつも盛り上がった形にする（ジオラマのフォーリッジのように）
const mkLumpC=d=>{let g=new T.IcosahedronGeometry(.5,d),p=g.attributes.position,B=[[.6,.55,.3],[-.55,.5,-.4],[.1,.75,-.6],[-.3,.62,.65],[.75,.05,-.5],[-.8,.1,.2],[.3,.15,.85],[0,1,0],[.5,-.3,.5],[-.45,-.25,-.6]].map(v=>{let l=Math.hypot(...v);return v.map(a=>a/l)})
for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z)||1,ux=x/l,uy=y/l,uz=z/l,k=.8;for(let [a,b,c] of B){let d=ux*a+uy*b+uz*c;k+=.2*Math.pow(Math.max(0,d),6)}k+=.05*Math.sin(x*31+z*23+y*17);if(y<0)k*=1-(-y)*.3;p.setXYZ(i,x*k,y*k*(y<0?.78:1),z*k)}return smoothN(g)},lumpC=mkLumpC(1),lumpC2=mkLumpC(2)
const coneJ=(()=>{let g=new T.CylinderGeometry(0,.5,1,10,1,true).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<1e-4)continue;let a=Math.atan2(z,x),sg=Math.round(a/(Math.PI/5)),tip=(sg&1)?1.16:.9,f=(.5-y);let k=1+(tip-1)*f;p.setXYZ(i,x*k,y-(y<-.4&&(sg&1)?.07:0)+Math.sin(a*3)*.02,z*k)}return smoothN(g)})()
const fMat=matPlain.clone();fMat.onBeforeCompile=sh=>{
sh.vertexShader='varying vec3 vLP,vLN,vTW,vFN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvLP=position;vLN=normal;\n#ifdef USE_INSTANCING\nvTW=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vFN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);\n#else\nvTW=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vFN=normalize(mat3(modelMatrix)*normal);\n#endif')
sh.fragmentShader='varying vec3 vLP,vLN,vTW,vFN;\nfloat fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nfloat fn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+1.),f.x),f.y),f.z);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float ao=.58+.42*smoothstep(-.55,.7,vLN.y),top=smoothstep(-.3,.5,vLP.y);vec3 q=floor(vLP*18.+vTW*3.);float sp=fh(q),sp2=fh(floor(vLP*7.+vTW));
vec3 c=diffuseColor.rgb*ao*(.86+.22*sp)*(.95+.12*top);c=mix(c,c*vec3(1.12,1.07,.78),smoothstep(.55,1.,sp2)*top*.6);
float tw=fh(floor(vTW*.37));c=mix(c,c*vec3(1.06,1.02,.88),tw*.35);
// 葉のかたまり：すき間は暗く、葉先は明るく。日なたは黄みの緑、日かげは青みの緑
float cl=fn3(vLP*6.5+vTW*2.)*.65+fn3(vLP*15.+vTW)*.35;c*=.74+.42*smoothstep(.28,.72,cl);
float sd=dot(vFN,vec3(-.54,.75,.39));c=mix(c*vec3(.86,.96,1.06),c*vec3(1.1,1.07,.84),smoothstep(-.35,.85,sd));diffuseColor.rgb=c;}`)}
mat.defines={USE_UV:''}
mat.onBeforeCompile=sh=>{sh.uniforms.uEdge=EDGE
sh.fragmentShader='uniform float uEdge;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec2 w=max(fwidth(vUv),vec2(1e-4));vec2 e=min(vUv,1.-vUv)/w;float k=smoothstep(.7,2.,min(e.x,e.y));diffuseColor.rgb*=mix(1.,mix(.66,1.,k)*(1.+.05*smoothstep(2.,5.,min(e.x,e.y))),uEdge);}')}
// 図鑑版の調整：編成は6両、車体は実車に近い比率（幅を広く・背を低く）
const CARS=6,CAR_L=.92,CAR_W=.92,CAR_H=.65,SP=4.7,BEACH_SHIFT=-7.1,CX=-23.5,CZ=13.28
const blockers=[]
let block=null
// 図鑑版：建物は電車（1両20m＝4.7）に合わせて縮める。bsc の中心のまわりで縮め、向きも変えられる
let bsc=null,placeRot=0
// 2027-01-02 利用者：大通りの北（西は海岸通り〜東は海ぞいの坂道、北は森の手前）を いったん 空にして、碁盤の目の 道と 区画から 作り直す。
// ZCUT の あいだに この範囲へ 置かれた ものは 作らない（川と 橋・線路・大通りは 残す）。新しい 街区は ZCUT を 切ってから 建てる
var ZCUT=true;const ZONE=(x,z)=>x>-22.1&&x<63&&z<-2.35&&z>-45&&!(x>7.55&&x<16.45)
const zRail=(x,z)=>{try{return railClear(x,z,0,1.3)}catch(e){return true}},zKill=(x,z)=>ZCUT&&ZONE(x,z)&&zRail(x,z)
function bxf(x,z){let k=bsc.k,dx=(bsc.loc?x:x-bsc.ox)*k,dz=(bsc.loc?z:z-bsc.oz)*k,c=Math.cos(bsc.r),s=Math.sin(bsc.r);return [bsc.ox+dx*c+dz*s,bsc.oz-dx*s+dz*c]}
function scaled(fn,k){return (x,z,...a)=>{let prev=bsc;bsc={ox:x,oz:z,k,r:placeRot};placeRot=0;fn(x,z,...a);bsc=prev}}
let lastBlock=null
function startBlock(x,z,r,h){if(bsc){r*=bsc.k;h*=bsc.k};block={x,z,r,h,parts:[],hidden:false};blockers.push(block);lastBlock=block}
function clearSight(mode){
let cam=camera.position
for(let b of blockers){
let hide=false
if(mode<3)for(let car of cars){if(!car.visible)continue;
let q=car.position,dx=cam.x-q.x,dz=cam.z-q.z,l=dx*dx+dz*dz
let t=Math.max(0,Math.min(1,((b.x-q.x)*dx+(b.z-q.z)*dz)/Math.max(.001,l)))
let radius=b.r+(b.hidden?.55:.12)+1.95*(1-t)
if((q.x+t*dx-b.x)**2+(q.z+t*dz-b.z)**2<radius*radius&&.52+(cam.y-.52)*Math.max(0,t-b.r/Math.sqrt(l+.001))<b.h){hide=true;break}
}
if(hide===b.hidden)continue
b.hidden=hide
for(let [mesh,i,matrix] of b.parts){
if(i<0){mesh.visible=!hide;continue}
mesh.setMatrixAt(i,hide?hiddenMatrix:matrix);mesh.instanceMatrix.needsUpdate=true
}
}
}
const hiddenMatrix=new T.Matrix4().makeTranslation(0,-900,0)
let seed=3021;const rand=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rand()*a.length)]
let building=null,layer=0,autoLift=false,DETL=0;var PLOTS=[]
// 夜に光る材料：窓は部屋ごとに明かりの色や有無がちがう。看板・赤色灯・自販機・ライトも光る
// 夜の明かりの輪（本物のライトは使わず、地面に光の輪を描く。iPhone でも軽い）：[x,y,z,半径,色]
const GLOWPTS=[];let GLOWM=null
function buildGlow(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64)
const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.45,polygonOffset:true,polygonOffsetFactor:-4})
GLOWM=[];const o=new T.Object3D(),cc=new T.Color()
// コースで見えない駅の光は、駅といっしょに消す（mask ごとに分ける）
for(let mk of [...new Set(GLOWPTS.map(p=>p[5]||0))]){let L=GLOWPTS.filter(p=>(p[5]||0)===mk),M=new T.InstancedMesh(geo,m,L.length);M.frustumCulled=false;M.userData.masks=[];M.renderOrder=2
L.forEach(([x,y,z,r,col],i)=>{o.position.set(x,y,z);o.scale.set(r*2,1,r*2);o.updateMatrix();M.setMatrixAt(i,o.matrix);M.setColorAt(i,cc.set(col||0xffc977))});scene.add(M);GLOWM.push([M,mk])}}
const NIGHTM=[],nm=(c,e,d,n,o={})=>{let m=new T.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:d,roughness:o.r??.22,metalness:o.m??.2});m.userData={d,n};NIGHTM.push(m);return m}
const WM={gA:nm(0x2b4654,0,0,0),gB:nm(0x415e6a,0,0,0),cur:nm(0xd9d0bc,0xffd49a,0,.5,{r:.85,m:0}),cur2:nm(0xc8d8e0,0xfff0d8,0,.45,{r:.85,m:0}),warm:nm(0x2b4654,0xffcf8a,0,1.05),warm2:nm(0x3a4a50,0xffb46a,0,.9),cool:nm(0x2b4654,0xeaf2ff,0,.9),shop:nm(0x7fa6b2,0xfff4dc,.08,1.35,{r:.1,m:.2})}
const FACM={TWIN:nm(0x3c5b68,0xfff1cc,0,1.15,{r:.2,m:.2}),GLASSM:nm(0x24323b,0,0,0,{r:.12,m:.5}),LAMP:nm(0xf4f0e0,0xfff0c8,.15,1.8,{r:.5,m:0}),RED:nm(0xd02020,0xff2010,.45,2.2,{r:.4,m:0}),HEAD:nm(0xf4f4f0,0xfffbe8,.05,2,{r:.3,m:0}),TAIL:nm(0xa01818,0xff2010,.15,1.6,{r:.3,m:0}),VEND:nm(0xeef2f4,0xffffff,.05,.55,{r:.4,m:0}),SIGN:nm(0xf4f4f2,0xffffff,.25,1.2,{r:.4,m:0}),PRICE:nm(0x1d1f22,0xff8a2a,.6,1.8,{r:.4,m:0}),SOLAR:nm(0x1e2c4a,0x000000,0,0,{r:.18,m:.55})}
// 壁と屋根の模様（サイディングの横線・タイルの目地・レンガ・瓦の段・打ち放しの型枠）を部品を増やさずに描く。遠くでは線を消す
// 線路の素材：バラスト（粒の濃淡・レールの間のさびと油のしみ・肩は明るく）、レール（上面は金属の光、側面はさび色）
const BALM=(()=>{let m=new T.MeshStandardMaterial({roughness:.97});m.onBeforeCompile=sh=>{
sh.vertexShader='varying vec3 vGL,vGW;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvGW=(modelMatrix*w).xyz;vGL=position;}')
sh.fragmentShader='varying vec3 vGL,vGW;\nfloat gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec2 p=vGW.xz+vGW.y;float k=1.-smoothstep(.5,1.5,length(fwidth(p*48.))),k2=1.-smoothstep(.5,1.5,length(fwidth(p*16.)));float g=gh(floor(p*48.)),g2=gh(floor(p*16.+.5));
vec3 c=diffuseColor.rgb*mix(1.,.7+.55*g,k)*mix(1.,.9+.2*g2,k2);
float tp=step(.45,vGL.y);c=mix(c,c*vec3(.7,.6,.5),(1.-smoothstep(.1,.28,abs(vGL.z)))*.5*tp);c=mix(c,c*vec3(1.08,1.04,.96),smoothstep(.36,.5,abs(vGL.z))*.3);
diffuseColor.rgb=c;}`)};m.customProgramCacheKey=()=>'ballast';return m})()
const RAILM=(()=>{let m=new T.MeshStandardMaterial({roughness:.4,metalness:.5});m.onBeforeCompile=sh=>{
sh.vertexShader='varying vec3 vRN;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvRN=objectNormal;')
sh.fragmentShader='varying vec3 vRN;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat rtop=step(.5,vRN.y);diffuseColor.rgb=mix(vec3(.34,.22,.15),vec3(.86,.87,.88),rtop);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.9,.28,rtop);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.05,.7,rtop);')}
m.customProgramCacheKey=()=>'rail';return m})()
const patMat=kind=>{let m=new T.MeshStandardMaterial({roughness:kind==='kawara'?.6:.88,metalness:kind==='kawara'?.1:0});m.onBeforeCompile=sh=>{
sh.vertexShader='varying vec3 vPW;varying vec3 vPN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{vec4 pw=vec4(transformed,1.);vec3 nn=objectNormal;\n#ifdef USE_INSTANCING\npw=instanceMatrix*pw;nn=mat3(instanceMatrix)*nn;\n#endif\npw=modelMatrix*pw;vPW=pw.xyz;vPN=normalize(mat3(modelMatrix)*nn);}')
sh.fragmentShader='varying vec3 vPW;varying vec3 vPN;\nfloat pline(float c,float w){float fw=max(fwidth(c),1e-4),f=fract(c),d=min(f,1.-f);return mix(1.,smoothstep(0.,w+fw,d),clamp(1.5-fw*4.,0.,1.));}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float S=${(1/.235).toFixed(4)};vec3 p=vPW*S;float ay=abs(vPN.y);float hz=abs(vPN.x)>abs(vPN.z)?p.z:p.x;float k=1.;
${kind==='siding'?'if(ay<.5)k=mix(.8,1.,pline(p.y/.21,.07))*mix(.97,1.,fract(p.y/.21));':''}
${kind==='tile'?'if(ay<.5)k=mix(.86,1.,pline(p.y/.3,.05)*pline(hz/.6+floor(p.y/.3)*.5,.025));':''}
${kind==='brick'?'if(ay<.5)k=mix(.78,1.,pline(p.y/.24,.06)*pline(hz/.5+floor(p.y/.24)*.5,.03))*(.94+.06*fract(sin(dot(floor(vec2(hz/.5+floor(p.y/.24)*.5,p.y/.24)),vec2(12.9,78.2)))*437.5));':''}
${kind==='panel'?'if(ay<.5)k=mix(.9,1.,pline(p.y/1.8,.012)*pline(hz/.9,.02));':''}
${kind==='kawara'?'if(ay<.97&&ay>.2){k=mix(.7,1.,pline(p.y/.26,.14))*mix(.86,1.,pline(hz/.32,.12));}':''}
diffuseColor.rgb*=k;}`)};m.customProgramCacheKey=()=>'pat-'+kind;return m}
const PAT={siding:patMat('siding'),tile:patMat('tile'),brick:patMat('brick'),panel:patMat('panel'),kawara:patMat('kawara')}
const winMat=k=>{let r=rand();if(k==='shop')return WM.shop;if(k==='office')return r<.42?WM.cool:r<.5?WM.warm:r<.75?WM.gA:WM.gB;return r<.22?WM.warm:r<.34?WM.warm2:r<.47?WM.cur:r<.56?WM.cur2:r<.8?WM.gA:WM.gB}
function B(x,y,z,w,h,d,col,ry=0,rz=0,rx=0,geo=box,parent=scene){
if(bsc&&(parent===scene||parent===building)){[x,z]=bxf(x,z);y=y*bsc.k+(bsc.y0||0);w*=bsc.k;h*=bsc.k;d*=bsc.k;ry+=bsc.r}
if(building&&parent===scene)parent=building
if((parent===scene||parent===building)&&zKill(x,z))return
if((geo===lump||geo===lump1||geo===lumpC||geo===lumpC2)&&parent===scene&&!bsc&&!railClear(x,z,y,Math.max(w,d)*.5))return
let pc=Array.isArray(col);if(pc){var pcol=col[1];col=col[0]}
let CS=DETL?24:56,m=typeof col==='object'?col:geo===box?mat:(geo===lump||geo===lump1||geo===coneJ||geo===lumpC||geo===lumpC2)?fMat:matPlain,key=parent.id+'-'+geo.id+'-'+m.id+'-'+layer+(parent===scene?':'+Math.floor(x/CS)+':'+Math.floor(z/CS):'')+(DETL?':D':'')
if(!batches.has(key))batches.set(key,{geo,m,parent,layer,items:[],det:DETL})
if(autoLift&&parent===scene)y+=groundAt(x,z)
obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
batches.get(key).items.push([obj.matrix.clone(),pc?new T.Color(pcol):m===mat||m===matPlain||m===fMat?new T.Color(col):null,block])
}
function beam(a,b,w,color,parent=scene){let v=b.clone().sub(a),p=a.clone().lerp(b,.5);B(...p,v.length()+.01,w,w,color,-Math.atan2(v.z,v.x),Math.asin(v.y/v.length()),0,box,parent)}
const SIGNB=[]
// 閉そく信号機の灯（電車の位置で 赤・黄・緑 に変わる）。上から 赤・黄・緑
var SIG=[];const SIGM={off:new T.MeshBasicMaterial({color:0x2a2e30}),on:[new T.MeshBasicMaterial({color:0xff3a2a}),new T.MeshBasicMaterial({color:0xffc02a}),new T.MeshBasicMaterial({color:0x4cff8a})]}
function sign(txt,x,y,z,w,h,bg='#133739',fg='#fff',parent=scene,rot=0){
if(bsc&&(parent===scene||parent===building)){[x,z]=bxf(x,z);y=y*bsc.k+(bsc.y0||0);w*=bsc.k;h*=bsc.k;rot+=bsc.r}
if(building&&parent===scene)parent=building
if((parent===scene||parent===building)&&zKill(x,z))return
if(autoLift&&parent===scene)y+=groundAt(x,z)
let c=document.createElement('canvas');c.width=512;c.height=128;let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);g.font='bold 89px sans-serif';g.fillStyle=fg;g.textAlign='center';g.fillText(txt,256,97,482)
let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
let a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));a.position.set(x,y,z);a.rotation.y=rot;parent.add(a)
if(block&&parent===scene){block.parts.push([a,-1]);SIGNB.push([a,block])}
}
// 山あいの村のペンション（三角屋根の木の宿）とホテル
function pension(x,z){
// ペンション：石の腰壁と木の2階、急な切妻屋根（雪止め・天窓・石の煙突）、2階のバルコニー、玄関ポーチ、テラス、裏に薪と勝手口
const R=lrng(x,z),pk=a=>a[Math.floor(R()*a.length)],wall=pk([0xf2ead8,0xe9dcc0,0xdfe6e0,0xf4efe4]),wood=pk([0x8a5a3a,0x6f4a33,0x9b6b45]),roof=pk([0x8c2f25,0x2f5a3f,0x34495e,0x5a3a2e]),stone=0x9b958a,trim=0xf4f0e6
const W=2.3,D=2.3,y1=1.05,y2=1.95
startBlock(x,z,1.9,3.8);B(x,.04,z,3.25,.1,3.7,0xbcb7a8)
// 1階：石の腰壁＋しっくいの壁、2階：板張り
B(x,.25,z,W+.06,.42,D+.06,stone);B(x,.66,z,W,.82,D,wall);B(x,1.08,z,W+.08,.06,D+.08,wood)
B(x,y1+.48+.03,z,W,.9,D,[PAT.siding,wood])
// 屋根：棟は x 方向（妻は左右）、軒を深く出す
for(let k of[-1,1]){B(x,y2+.42,z+k*.66,W+.36,.1,1.62,[PAT.kawara,roof],0,0,k*.66);DETL=true;B(x,y2+.12,z+k*1.27,W+.36,.05,.05,0x6e7478);DETL=false}
B(x,y2+.82,z,W+.38,.08,.1,roof)
// 妻壁（三角）を段で
for(let t=0;t<4;t++){let hh=.2,ww=D*(1-t/4.2);for(let k of[-1,1])B(x+k*(W/2-.02),y2+.06+t*hh+hh/2,z,.05,hh,ww,[PAT.siding,wood])}
for(let k of[-1,1]){B(x+k*(W/2+.02),y2+.3,z,.03,.3,.34,winR('home',R));B(x+k*(W/2+.03),y2+.3,z,.04,.34,.04,trim)}
// 天窓（ドーマー）
B(x-.5,y2+.55,z+.6,.5,.4,.45,wall);B(x-.5,y2+.55,z+.83,.36,.26,.02,winR('home',R));for(let k of[-1,1])B(x-.5+k*.14,y2+.8,z+.6,.32,.05,.55,roof,0,-k*.7)
// 石の煙突
B(x+.7,y2+.75,z-.5,.3,1.2,.3,stone);B(x+.7,y2+1.38,z-.5,.38,.06,.38,0x6e7478)
// 窓：四方に（枠・花台・よろい戸）
const win=(px,py,pz,nx,nz,w2)=>{let ox=nx*.012,oz=nz*.012;B(px+ox,py,pz+oz,nx?.02:w2,.4,nz?.02:w2,winR('home',R));B(px+ox*2,py,pz+oz*2,nx?.03:.03,.42,nz?.03:.03,trim);B(px+nx*.04,py-.22,pz+nz*.04,nx?.08:w2+.08,.04,nz?.08:w2+.08,trim)
DETL=true;for(let k of[-1,1])B(px+ox*2+(nz?k*(w2/2+.08):0),py,pz+oz*2+(nx?k*(w2/2+.08):0),nx?.02:.12,.42,nz?.02:.12,0x3f5a3a);B(px+nx*.08,py-.3,pz+nz*.08,nx?.1:w2,.08,nz?.1:w2,0x8a5a3a);B(px+nx*.08,py-.24,pz+nz*.08,nx?.08:w2*.9,.06,nz?.08:w2*.9,0xd94f6a,0,0,0,lump1);DETL=false}
for(let u of[-.72,.72]){win(x+u,.7,z+D/2,0,1,.42);win(x+u,1.5,z+D/2,0,1,.4);win(x+u*.8,1.5,z-D/2,0,-1,.36)}
win(x-.4,.7,z-D/2,0,-1,.45);for(let k of[-1,1]){win(x+k*W/2,.7,z+.4,k,0,.45);win(x+k*W/2,1.5,z-.3,k,0,.4)}
// 2階のバルコニー（床・柱・手すり）
B(x,y1+.08,z+D/2+.32,W+.1,.07,.62,wood);DETL=true;for(let t=-1;t<=1;t+=.2)B(x+t*(W/2),y1+.32,z+D/2+.6,.035,.42,.035,wood);B(x,y1+.53,z+D/2+.6,W+.1,.05,.05,wood)
for(let k of[-1,1])B(x+k*(W/2),y1+.32,z+D/2+.32,.035,.42,.6,wood);DETL=false
for(let k of[-1,1])B(x+k*(W/2-.05),y1/2,z+D/2+.6,.08,y1,.08,wood)
// 玄関ポーチ：小さな切妻屋根・木の戸・ランプ・石段
B(x,.4,z+D/2+.015,.42,.66,.03,0x5a3a26);B(x+.14,.4,z+D/2+.035,.04,.04,.02,0xd9c27a);B(x,.03,z+D/2+.92,.7,.06,.3,stone);B(x,.08,z+D/2+.68,.7,.1,.25,stone)
B(x+.32,.82,z+D/2+.05,.08,.1,.06,glow)
// 木のテラスとテーブル・パラソル
let tx=x+.85;B(tx,.12,z+D/2+1.25,1.0,.08,.8,wood);DETL=true;B(tx,.42,z+D/2+1.25,.34,.04,.34,0xe8e4da,0,0,0,disk);B(tx,.3,z+D/2+1.25,.04,.36,.04,0x6e7478);B(tx,.72,z+D/2+1.25,.03,.6,.03,0xe8e4da);B(tx,1.0,z+D/2+1.25,.9,.08,.9,pk([0xc8402f,0x2f7d5b,0xe0a12a]),0,0,0,coneJ)
for(let k of[-1,1])B(tx+k*.3,.3,z+D/2+1.25,.14,.2,.14,wood);DETL=false
// 看板（柱に下げた板）
B(x-1.4,.5,z+D/2+1.5,.05,.9,.05,wood);B(x-1.2,.85,z+D/2+1.5,.4,.05,.05,wood);sign('ペンション',x-1.2,.65,z+D/2+1.52,.46,.16,'#6f4a33','#fff3dc')
// 裏：勝手口・薪の山・プロパンガス
B(x+.5,.45,z-D/2-.015,.34,.62,.02,0x5a3a26);DETL=true;for(let i=0;i<3;i++)B(x-.55,.12+i*.1,z-D/2-.25,.8,.09,.3,0x8a6a4c,0,0,pi/2,disk);for(let i=0;i<2;i++)B(x+.85+i*.18,.25,z-D/2-.18,.15,.45,.15,0xd8d4c8,0,0,0,disk);DETL=false}
function hotel(x,z){
// リゾートホテル：ガラスのロビー（車寄せの大屋根と柱）、客室にバルコニー、裏は廊下の窓、端に階段室、屋上に冠と看板・機械室
const R=lrng(x,z),fl=5,w=6.2,d=2.8,FH=1.05,y0=1.2,H=y0+(fl-1)*FH+.2,c=[0xefe8da,0xe8e2d6,0xdcd8cf][Math.floor(R()*3)],bd=0x8c3a2c,fz=z+d/2,bz=z-d/2
startBlock(x,z,3.8,H+1.2);B(x,.05,z,w+1.4,.12,d+2.6,0xbebbb0)
// ロビー階（ガラス）
B(x,y0/2+.06,z,w-.2,y0,d-.2,0xd8d2c4);B(x,.62,fz-.09,w-.5,1.0,.03,WM.shop);for(let t=-3;t<=3;t++)B(x+t*(w-.5)/6,.62,fz-.07,.05,1.0,.05,0x6e7478)
B(x,y0+.08,z,w+.12,.16,d+.12,bd)
// 車寄せ
B(x,1.05,fz+.85,2.6,.14,1.5,bd);B(x,1.13,fz+.85,2.4,.04,1.3,0xf4f0e6);for(let k of[-1,1])B(x+k*1.1,.53,fz+1.45,.14,1.0,.14,0xe8e2d6);B(x,1.16,fz+1.62,1.4,.18,.04,0x2c3e50);sign('ホテル',x,1.16,fz+1.645,1.2,.16,'#2c3e50','#f4f0e6')
DETL=true;B(x,1.0,fz+.85,1.6,.02,.6,glow);DETL=false
// 客室階
B(x,y0+.16+(fl-1)*FH/2,z,w,(fl-1)*FH,d,c)
for(let i=1;i<fl;i++){let y=y0+.16+(i-.5)*FH
B(x,y-FH/2+.02,fz+.25,w,.06,.5,c)
for(let j=0;j<7;j++){let a=x+(j-3)*w/7;B(a,y+.04,fz+.012,w/7*.66,.66,.02,winR('home',R));DETL=true;B(a,y-.26,fz+.48,w/7*.9,.24,.02,0x9fc6cf);B(a+w/14,y-.15,fz+.25,.04,.5,.5,c);DETL=false}
B(x,y-.04,bz-.012,w*.9,.1,.02,0x9c9a92);for(let j=0;j<5;j++)B(x+(j-2)*w/5.4,y+.08,bz-.012,.4,.36,.02,winR('home',R))
for(let k of[-1,1])B(x+k*(w/2+.012),y+.05,z,.02,.5,.5,winR('home',R))}
// 端の階段室（たての窓）
B(x+w/2+.3,H/2,z-d*.15,.6,H,1.0,0xd8d2c4);B(x+w/2+.61,H/2,z-d*.15,.02,H-.8,.25,winR('home',R))
// 屋上：冠の帯・看板・機械室・給水タンク
B(x,H+.06,z,w+.2,.24,d+.2,bd);B(x,H+.75,z-.3,2.6,.9,.12,0x2c3e50);sign('ホテル',x,H+.75,z-.2,2.3,.6,'#2c3e50','#ffe7b8')
B(x-1.9,H+.45,z,.9,.7,.9,0xd2cec4);B(x+1.9,H+.55,z+.3,.5,.5,.5,0xc7c9c4,0,0,0,disk);DETL=true;for(let k=0;k<4;k++)B(x+1.2+k*.36,H+.32,z-.8,.3,.22,.26,0xd9dad4);DETL=false
// 植え込みと街灯
DETL=true;for(let k of[-1,1]){B(x+k*2.4,.25,fz+1.0,1.0,.3,.5,0x4c7a38,0,0,0,lump1);B(x+k*3.4,.7,fz+1.4,.05,1.4,.05,0x5b6266);B(x+k*3.4,1.42,fz+1.4,.14,.1,.14,glow)}DETL=false}
home=scaled(home,.63);shop=scaled(shop,.75);tower=scaled(tower,.75);shed=scaled(shed,.8);greenhouse=scaled(greenhouse,.8);storefront=scaled(storefront,.72);pension=scaled(pension,.7);hotel=scaled(hotel,.7)
// 道路と建物の地図（1マス＝1）。道路網・路地・バスの道さがしに使う
const FX0=-330,FZ0=-330,FW=800,FH=545,ROADR=new Uint8Array(FW*FH),ROADH=new Float32Array(FW*FH).fill(NaN),BLD=new Uint8Array(FW*FH),HW=new Uint8Array(FW*FH),PLACES=[]
function fIdx(x,z){let i=Math.round(x-FX0),j=Math.round(z-FZ0);return i<0||j<0||i>=FW||j>=FH?-1:j*FW+i}
const OTHR=new Uint8Array(FW*FH);let MARKP=false
function markSeg(a,b,w,y=null,v=1){let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(L*2)),r=w/2
for(let k=0;k<=n;k++){let t=k/n,x=a[0]+dx*t,z=a[1]+dz*t,yy=y===null?NaN:Array.isArray(y)?y[0]+(y[1]-y[0])*t:y
for(let i=Math.floor(x-r);i<=Math.ceil(x+r);i++)for(let j=Math.floor(z-r);j<=Math.ceil(z+r);j++){if(Math.hypot(i-x,j-z)>r+.3)continue;let q=fIdx(i,j);if(q<0)continue;if(!MARKP&&v===1)OTHR[q]=1;if(ROADR[q]!==1){ROADR[q]=v;ROADH[q]=yy}else if(isNaN(ROADH[q]))ROADH[q]=yy;else if(HW[q]&&!isNaN(yy)&&ROADH[q]-yy>1.2){HW[q]=0;ROADH[q]=yy}}}}
function markRect(x,z,w,d,y=null){if(w>d)markSeg([x-w/2+d/2,z],[x+w/2-d/2,z],d,y);else markSeg([x,z-d/2+w/2],[x,z+d/2-w/2],w,y)}
function markBld(x,z,r){for(let i=Math.floor(x-r);i<=Math.ceil(x+r);i++)for(let j=Math.floor(z-r);j<=Math.ceil(z+r);j++){if(Math.hypot(i-x,j-z)>r)continue;let q=fIdx(i,j);if(q>=0)BLD[q]=1}}
const BUILDS=[]
// 家：細部まで作った「家」の敷地モデルで建てる（玄関は近くの道に向ける）。街なかの多層の家だけは従来どおり
home=((old)=>(x,z,f)=>{if(z<-10&&f>2)return old(x,z,f);let r0=placeRot;placeRot=0;let best=null
for(let k=0;k<4;k++){let r=r0+k*pi/2,dx=Math.sin(r),dz=Math.cos(r);for(let t=1.2;t<=4.6;t+=.4){let q=fIdx(x+dx*t,z+dz*t);if(q>=0&&ROADR[q]===1){let sc=t+(k?.35:0);if(!best||sc<best[0])best=[sc,r];break}}}
facility('house',x,z,best?best[1]:r0,{lw:9.2,ld:9.8});PLACES.pop()})(home)
const FM=.235,FAC=makeFac({T,B,box,ball,disk,lump1,coneJ,rand,pick,sign,det:v=>{DETL=v},win:winMat,pat:(k,c)=>[PAT[k],c],...FACM})
const FACS=[],FACR=[];window.__FACS=FACS
{const wrap=(f,r,dest)=>(x,z,...a)=>{if(bsc)return f(x,z,...a);markBld(x,z,r);let pl=dest?[x,z,r]:null;if(pl)PLACES.push(pl);lastBlock=null;let ret=f(x,z,...a);BUILDS.push({x,z,r,b:lastBlock,pl});return ret}
home=wrap(home,1.1,1);shop=wrap(shop,1.7,1);tower=wrap(tower,2.2,1);shed=wrap(shed,1.2,1);greenhouse=wrap(greenhouse,1.6,0);storefront=wrap(storefront,1.4,1);pension=wrap(pension,1.4,1);hotel=wrap(hotel,2.6,1)
const tb=tallBuilding;tallBuilding=(x,z,w,d,...a)=>{if(!bsc)markBld(x,z,Math.max(w,d)/2);return tb(x,z,w,d,...a)}}
const knots=[[-21,13],[-14,13],[0,13],[10,13],[16,13],[22,12],[32,9],[38,3],[38,-4],[32,-11],[29,-18],[23,-24],[16,-24],[8,-24],[0,-24],[-10,-24],[-16,-25],[-23,-29],[-31,-27],[-35,-21],[-35,-16],[-35,-6],[-35,-1.5],[-33,6],[-28,11.1]]
const ramp=t=>t<0?0:t>1?1:t*t*(3-2*t)
// Interchangeable track sections. End tangents and elevations are shared.
function section(i,j,via=null){
let pts=[knots[i],...(via||knots.slice(i+1,j||knots.length)),knots[j]]
let v=([x,z])=>new V(x,0,z),nodes=pts.map(v),arr=[],marks=[0],N=0
let tangents=nodes.map((p,k)=>{
let a=k?nodes[k-1]:v(knots[(i+knots.length-1)%knots.length]),b=k<nodes.length-1?nodes[k+1]:v(knots[(j+1)%knots.length])
if(!k||k===nodes.length-1){
let u=k?j:i;a=v(knots[(u+knots.length-1)%knots.length]);b=v(knots[u+1])
}
return b.clone().sub(a).normalize()
})
for(let k=0;k<nodes.length-1;k++){
let a=nodes[k],b=nodes[k+1],d=a.distanceTo(b)*.36
if(via&&via.length>12){if(i===4){for(let j of [12,13,14])tangents[j].set(1,0,0)}else {for(let j of [13,14,15])tangents[j].set(0,0,1);for(let j of [8,9])tangents[j].set(-1,0,0);tangents[27].set(.29,0,.957);tangents[28].set(0,0,1)}}else if(i===4&&via){for(let u of [3,4,5])tangents[u].set(1,0,0)}
if(i===16&&via&&via.length<12){for(let u of [5,6,7])tangents[u].set(0,0,1)}
if(i===4&&via&&k<=1&&via.length<=12){tangents[1].set(.38,0,.925);d=3.85}
let path=new T.CubicBezierCurve3(a,a.clone().addScaledVector(tangents[k],d),b.clone().addScaledVector(tangents[k+1],-d),b)
let n=Math.ceil(d*65)
for(let t=0;t<n;t++)arr.push(path.getPoint(t/n))
marks.push(arr.length)
}
arr.push(nodes.at(-1))
let lens=[0]
for(let k=1;k<arr.length;k++)lens.push(N+=arr[k].distanceTo(arr[k-1]))
function pos(s){
let a=0,b=arr.length-1;while(b-a>1){let c=(a+b)>>1;if(lens[c]<s)a=c;else b=c}
return arr[a].clone().lerp(arr[b],(s-lens[a])/(lens[b]-lens[a]))
}
return {N,pos,marks:marks.map(i=>lens[i])}
}
const beach=section(0,4),east=section(4,9),north=section(9,16),west=section(16,0)
const coast=section(4,9,[[21,18],[25,24.5],[29,27],[44,27],[61,27],[66,22],[65,14],[58,6],[51,1],[46,-4],[42,-8]])
const hills=section(16,0,[[-23,-33],[-33,-40],[-46,-40],[-54,-35],[-57,-29],[-57,-13],[-57,3],[-53,9],[-43,11],[-33,12]])
function grade(s,a,b){
if(s<=a)return 0;if(s>=b)return 1
let l=b-a,t=s-a,e=Math.min(3,l*.21)
return (t<e?t*t/(2*e):t>l-e?l-e-(l-t)**2/(2*e):t-e*.5)/(l-e)
}
beach.height=()=>0
east.height=s=>.81*grade(s,0,east.N)
north.height=s=>.81+.54*grade(s,0,north.marks[5]-21)-.09*grade(s,north.marks[5]+14,north.N)
west.height=s=>1.26*(1-grade(s,0,west.N))
coast.height=s=>.81*grade(s,coast.marks[5]+4,coast.N)
hills.height=s=>1.26-.62*grade(s,0,hills.marks[7]-2-9)-.64*grade(s,hills.marks[7]-2+9,hills.N)
// Long trips share the town section and the two junctions.
const oceanOld=section(4,9,[[29,15.5],[38.5,29],[42,47],[59,65],[77,77],[90,93],[96,113],[104,132],[117,144],[130,149],[140,150],[150,150],[171,150],[193,150],[233,147],[273,140],[313,133],[354,126],[393,113],[403,89],[395,64],[361,47],[318,41],[275,36],[225,30],[175,27],[153,20],[130,19],[108,18],[90,16],[75,13],[62,11],[52,8],[48,-2],[42,-8]])
const alpine=section(16,0,[[-23,-33],[-33,-49],[-47,-70],[-61,-91],[-73,-114],[-82,-139],[-94,-156],[-106,-162],[-146,-162],[-169,-157],[-192,-146],[-213,-129],[-227,-105],[-227,-83],[-227,-60],[-221,-31],[-202,-9],[-175,1],[-151,2],[-128,-2],[-107,-10],[-90,-18],[-76,-24],[-65,-28],[-54,-30],[-42,-28],[-35.5,-21],[-35,-16],[-35,-6],[-35,-1.5],[-33,6],[-28,11.1]])
const ISLE=[174,434];const gorge=alpine.marks[8]+20;const bayM=oceanOld.marks[13],pineM=alpine.marks[14]
oceanOld.height=s=>1.79*grade(s,0,105)-1.79*grade(s,119,bayM-13)+1.48*grade(s,bayM+15,bayM+122)-.91*grade(s,bayM+132,oceanOld.N-54)+.24*grade(s,oceanOld.N-47,oceanOld.N)
alpine.height=s=>1.26+11.74*grade(s,2,168)-2.8*grade(s,214,pineM-16)-8.94*grade(s,pineM+13,alpine.N-west.N-8)-1.26*grade(s,alpine.N-west.N,alpine.N)
// ===== 図鑑版：大きな環状線（海浜→島々→海を北へ→新中央→山あい→深緑峡→白樺高原→杉山→海浜）=====
function bez(pts,t0,t1){
let v=([x,z])=>new V(x,0,z),nodes=pts.map(v),arr=[],marks=[0],N=0
let tangents=nodes.map((p,k)=>!k?t0.clone().normalize():k===nodes.length-1?t1.clone().normalize():nodes[k+1].clone().sub(nodes[k-1]).normalize())
for(let k=0;k<nodes.length-1;k++){let a=nodes[k],b=nodes[k+1],d=a.distanceTo(b)*.36
let path=new T.CubicBezierCurve3(a,a.clone().addScaledVector(tangents[k],d),b.clone().addScaledVector(tangents[k+1],-d),b),n=Math.ceil(d*65)
for(let t=0;t<n;t++)arr.push(path.getPoint(t/n));marks.push(arr.length)}
arr.push(nodes.at(-1));let lens=[0];for(let k=1;k<arr.length;k++)lens.push(N+=arr[k].distanceTo(arr[k-1]))
function pos(s){let a=0,b=arr.length-1;while(b-a>1){let c=(a+b)>>1;if(lens[c]<s)a=c;else b=c}return arr[a].clone().lerp(arr[b],Math.max(0,Math.min(1,(s-lens[a])/(lens[b]-lens[a]))))}
return {N,pos,marks:marks.map(i=>lens[i])}}
const dirOf=(sec,s)=>sec.pos(s+.05).sub(sec.pos(s-.05))
const M20=oceanOld.marks[20],ALP_OFF=alpine.marks[8],CDZ=-150
const tail=bez([[403,89],[406,50],[400,10],[392,-25],[384,-50],[372,-68],[345,-92],[305,-122],[255,-152],[195,-180],[135,-200],[92,-208],[66,-209.5],[-14,-209.5],[-34,-206.5],[-54,-196],[-71,-182],[-87,-169],[alpine.pos(ALP_OFF).x,alpine.pos(ALP_OFF).z]],dirOf(oceanOld,M20),dirOf(alpine,ALP_OFF))
{const h0=oceanOld.height(M20),hJ=alpine.height(ALP_OFF),m=tail.marks;tail.height=u=>h0+(2.8-h0)*grade(u,m[3],m[11])+(hJ-2.8)*grade(u,m[13]+4,tail.N-.5)}
const ocean={N:M20+tail.N,pos:s=>s<M20?oceanOld.pos(s):tail.pos(s-M20),height:s=>s<M20?oceanOld.height(s):tail.height(s-M20),marks:[...oceanOld.marks.slice(0,21),...tail.marks.slice(1).map(m=>m+M20)]}
const alpineB={N:alpine.N-ALP_OFF,pos:s=>alpine.pos(s+ALP_OFF),height:s=>alpine.height(s+ALP_OFF),marks:alpine.marks.filter(m=>m>=ALP_OFF-1e-6).map(m=>m-ALP_OFF)}
// 大環状線の途中の駅（町の大きさに合わせて駅の大きさを変える）
const nearU=(sec,x,z)=>{let b=0,bd=1e9;for(let t=0;t<sec.N;t+=.25){let p=sec.pos(t),d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=t}}return b}
const KITA_U=M20+nearU(tail,262,-148),HIGA_U=M20+nearU(tail,150,-195.5),INAHO_U=nearU(alpine,-112,-8)
const EMPTY={N:0,pos:()=>new V(),height:()=>0,marks:[0]}
// 新中央駅（在来線）：新幹線の駅の南、大通りの上の高架
const NC_U=(()=>{let lo=tail.marks[12],hi=tail.marks[13];for(let i=0;i<40;i++){let m=(lo+hi)/2;if(tail.pos(m).x>26)lo=m;else hi=m}return (lo+hi)/2})()
let A3=0,NC=0
let L,C,H,A,P,Q,O,locs,jumps,parts,starts,active=0,desired=12
const wrap=s=>(s%L+L)%L,signed=s=>wrap(s+L/2)-L/2
const at=i=>i<=4?beach.marks[i]:i<9?starts[1]+east.marks[i-4]:i<=16?starts[2]+north.marks[i-9]:starts[3]+west.marks[i-16]
function setup(id){
active=id;parts=id===12?[beach,ocean,EMPTY,alpineB]:[beach,id&1?coast:east,north,id&2?hills:west];L=0;starts=parts.map(p=>{let t=L;L+=p.N;return t});A3=starts[3]-(id===12?ALP_OFF:0);NC=starts[1]+M20+NC_U
C=at(2)+CX-.05;H=at(2)+BEACH_SHIFT;A=at(14)-3;P=at(20);Q=at(21);if(id&8){P=A3+alpine.marks[28];Q=A3+alpine.marks[29]}O=starts[1]+(id&4?ocean.marks.at(-3)-2:id&1?coast.marks[9]-2:(east.marks[3]+east.marks[4])/2)
let sea=starts[1]+coast.marks[4],hill=starts[3]+hills.marks[7]-2
if(id===12){A=NaN;O=NaN}
locs=[[H,'海浜駅'],[at(4)-4,'赤い鉄橋'],[O,'道路陸橋'],[A,'中央ビル駅'],[C,'海岸通り踏切']].filter(l=>l[0]===l[0])
window.railStops=id===12?[H]:[H,A]
if(id&4){locs.push([starts[1]+bayM,"青海岬駅"],[starts[1]+bayM+ISLE[0],'汐見島駅'],[starts[1]+M20+10,'東浜駅'],[starts[1]+bayM+ISLE[1],'みなと町駅']);window.railStops.push(starts[1]+bayM,starts[1]+bayM+ISLE[0],starts[1]+M20+10,starts[1]+bayM+ISLE[1]);if(id===12){locs.push([NC,'新中央駅']);window.railStops.push(NC)}}else if(id&1){locs.push([sea,'灯台前駅']);window.railStops.push(sea)}
if(id&8){locs.push([A3+pineM,"白樺高原駅"],[(P+Q)/2,"杉山トンネル"]);window.railStops.push(A3+pineM);if(id===12){locs.push([starts[1]+KITA_U,'北山駅'],[starts[1]+HIGA_U,'ひがし野駅'],[A3+INAHO_U,'稲穂駅']);window.railStops.push(starts[1]+KITA_U,starts[1]+HIGA_U,A3+INAHO_U)}}else if(id&2){locs.push([hill,'杉の森駅']);window.railStops.push(hill)}
else locs.push([(P+Q)/2,'杉山トンネル'])
// 新幹線が止まる大都市の駅（新中央駅がある路線はそこ、ない路線は中央ビル駅）
window.railBig=id===12?window.railStops.indexOf(NC):1
// 信号機がこの路線の線路のどこにあるか（ほかの路線だけの信号は消す）
if(typeof SIG!=='undefined'&&SIG.length){const sm=[];for(let u=0;u<L;u+=.5){let p=track(u);sm.push([u,p.x,p.z])}for(let g of SIG){let b=null,bd=4;for(let [u,x,z] of sm){let d=(x-g.x)**2+(z-g.z)**2;if(d<bd){bd=d;b=u}}g.s=b;for(let m of g.lamps)m.visible=b!==null}}
// ホームの中心が駅の中心からずれている駅は、止まる位置もホームの中心へずらす
window.railShift=window.railStops.map(s0=>{let p=track(s0),h=(HALTLIST&&HALTLIST.find(h=>Math.hypot(h.X-p.x,h.Z-p.z)<3));if(!h||!h.pc)return 0;let q=track(s0+1),sg=Math.sign((q.x-p.x)*Math.cos(h.rot)-(q.z-p.z)*Math.sin(h.rot))||1;return h.pc*sg})
jumps=[H,at(4)-4,O,A,P-2,C-1,sea,hill,starts[1]+bayM,A3+pineM,A3+gorge,NC,starts[1]+bayM+ISLE[0],starts[1]+M20+10,starts[1]+bayM+ISLE[1],starts[1]+KITA_U,starts[1]+HIGA_U,A3+INAHO_U]
if(id&8)locs.push([A3+gorge,"深緑峡大橋"]);window.railLength=L*10;window.railGap=signed;window.tripBase=H
// 線路の曲がりぐあい（1あたりの向きの変わり方）。自動運転がカーブの手前で速度を落とすのに使う
window.railCurve=v=>{let u=v/10-5.1,d=yaw(u+1.2)-yaw(u-1.2);d=((d+pi)%(2*pi)+2*pi)%(2*pi)-pi;return Math.abs(d)/2.4}
}
function track(s){
s=wrap(s)
let i=s>=starts[3]?3:s>=starts[2]?2:s>=starts[1]?1:0,p=parts[i],t=s-starts[i]
let pos=p.pos(t);pos.y=.26+p.height(t);return pos
}
function yaw(s){let a=track(s+.05).sub(track(s-.05));return -Math.atan2(a.z,a.x)}
function pitch(s){return Math.atan2(track(s+1.7).y-track(s-1.7).y,3.4)}
setup(0)
// ===== 図鑑版：つながった地形（高さマップ）、海、川、峡谷、森 =====
const SOFT=!renderer.isWebGLRenderer,SEA=-.6
const ss=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function hash2(i,j){let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,z){let i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),a=hash2(i,j),b=hash2(i+1,j),c=hash2(i,j+1),d=hash2(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z,o=4){let s=0,a=.5,f=1;for(let k=0;k<o;k++){s+=a*vnoise(x*f+k*17.3,z*f-k*9.1);f*=2.03;a*=.5}return s/(1-Math.pow(.5,o))}
function ridged(x,z){let s=0,a=.6,f=1,w=1;for(let k=0;k<5;k++){let n=1-Math.abs(vnoise(x*f+k*31.7,z*f+k*7.9)*2-1);n*=n;s+=n*a*w;w=Math.min(1,n*1.6);f*=2.07;a*=.48}return s}
function rectSD(x,z,[x0,x1,z0,z1]){let dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1);return dx||dz?Math.hypot(dx,dz):-Math.min(x-x0,x1-x,z-z0,z1-z)}
const ARCH=[[47,59,41,25],[92,97,32,47],[119,144,46,31],[170,148,56,25],[231,146,54,35],[294,135,37,27],[353,125,52,41],[399,82,40,32],[351,45,52,37],[285,36,45,28],[228,30,45,31],[173,26,47,38],[121,20,55,30],[76,16,33,22]]
// 図鑑版：南に新幹線の通る大きな街（新中央）。SZ=新幹線の中心線、SY=レール面の高さ、SX=新幹線駅の中心
const CITY=[-24,66,-100+CDZ,-42+CDZ],SZ=-51+CDZ,SY=6.4,SX=26
const CORE=[-64,68,-42.5,21.5],ISLANDS=[[24,66,22,37],...ARCH.map(([X,Z,W,D])=>[X-W/2,X+W/2,Z-D/2,Z+D/2])]
const plateau=(x,z)=>10.2*ss(-66,-150,x)*ss(30,8,z)
// 平らにする場所（畑・小屋・小川）
const FLATS=[[-224,-187,-106,-40],[-173,-88,-50,-22],[-125,-111,-71,-61],[-161,-147,-128,-118],[-208,-194,-25,-15],[-117,-103,-4,6]].map(r=>[...r,plateau((r[0]+r[1])/2,(r[2]+r[3])/2)])
// 小島と、大回りの内側の大きな島
const ISLETS=[[280,80,74,17,17]]
for(let k=0;k<90&&ISLETS.length<20;k++){let x=30+hash2(k,7)*395,z=52+hash2(k,11)*150,r=6+hash2(k,13)*11
if(x<70&&z<75||ISLANDS.some(R=>rectSD(x,z,R)<r+8)||ISLETS.some(([X,Z,rx])=>Math.hypot(X-x,Z-z)<rx+r+6))continue
let ok=true;for(let j=0;j<ocean.N&&ok;j+=2){let p=ocean.pos(j);if((p.x-x)**2+(p.z-z)**2<(r+13)**2)ok=false}
if(ok)ISLETS.push([x,z,r,r*(.8+hash2(k,3)*.5),4+hash2(k,17)*11])}
// 線路の中心線（全ルート）
const TS=[]
{const tun=(sec,a,b)=>t=>t>a-1&&t<b+1
for(let [sec,tunnel,gz] of [[beach],[ocean],[alpineB,t=>t+ALP_OFF>alpine.marks[28]-1&&t+ALP_OFF<alpine.marks[29]+1,t=>Math.abs(t+ALP_OFF-gorge)<17]]){
for(let t=0;t<=sec.N;t+=.8){let p=sec.pos(t);TS.push([p.x,p.z,.26+sec.height(t),tunnel&&tunnel(t)?1:gz&&gz(t)?2:0])}}}
const GS=SOFT?6:2,GX0=-330,GZ0=-330,GNX=Math.ceil(790/GS)+1,GNZ=Math.ceil(540/GS)+1,GH=new Float32Array(GNX*GNZ),GW=new Uint8Array(GNX*GNZ),GF=new Float32Array(GNX*GNZ),GD=new Float32Array(GNX*GNZ).fill(1e9),FOREST=[]
{
const N=GNX*GNZ,dist=GD,id=new Int32Array(N).fill(-1)
TS.forEach(([x,z],k)=>{let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS),R=Math.ceil(4/GS)
for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){if(i<0||j<0||i>=GNX||j>=GNZ)continue;let q=j*GNX+i,d=Math.hypot(GX0+i*GS-x,GZ0+j*GS-z);if(d<dist[q]){dist[q]=d;id[q]=k}}})
const relax=(i,j,ni,nj)=>{if(ni<0||nj<0||ni>=GNX||nj>=GNZ)return;let o=id[nj*GNX+ni];if(o<0)return;let q=j*GNX+i,d=Math.hypot(GX0+i*GS-TS[o][0],GZ0+j*GS-TS[o][1]);if(d<dist[q]){dist[q]=d;id[q]=o}}
for(let pass=0;pass<2;pass++){
for(let j=0;j<GNZ;j++)for(let i=0;i<GNX;i++){relax(i,j,i-1,j);relax(i,j,i,j-1);relax(i,j,i-1,j-1);relax(i,j,i+1,j-1)}
for(let j=GNZ-1;j>=0;j--)for(let i=GNX-1;i>=0;i--){relax(i,j,i+1,j);relax(i,j,i,j+1);relax(i,j,i+1,j+1);relax(i,j,i-1,j+1)}}
for(let j=0;j<GNZ;j++)for(let i=0;i<GNX;i++){
let q=j*GNX+i,x=GX0+i*GS,z=GZ0+j*GS,dT=dist[q],tr=TS[id[q]]
// 陸と海
let dCore=rectSD(x,z,CORE),dIsl=Math.min(...ISLANDS.map((R,i)=>rectSD(x,z,R)+(i?0:.95)))
let dMain=Math.min(rectSD(x,z,[-1e4,-64,-1e4,22]),rectSD(x,z,[-64,1e4,-1e4,-44]))
let dLet=1e9,hill=0
let wx=x+26*(fbm(x/60+5,z/60)-.5),wz=z+26*(fbm(x/60,z/60+5)-.5)
for(let [cx,cz,rx,rz,hh] of ISLETS){let e=Math.hypot((wx-cx)/rx,(wz-cz)/rz);dLet=Math.min(dLet,(e-1)*Math.min(rx,rz));if(e<1)hill=Math.max(hill,hh*(1-e*e)*(.55+.45*fbm(x/19,z/19)))}
let c1=fbm(x/34,z/34),c2=fbm(x/9,z/9),vx=x+16*(fbm(x/26+2,z/26)-.5),vz=z+16*(fbm(x/26,z/26+2)-.5)
let dIslW=Math.min(...ISLANDS.slice(1).map(R=>rectSD(vx,vz,R))),mw=70*(fbm(x/85+11,z/85)-.5),mv=70*(fbm(x/85,z/85+11)-.5),dMainW=Math.min(rectSD(x+mw,z+mv,[-1e4,-64,-1e4,22]),rectSD(x+mw,z+mv,[-64,1e4,-1e4,-44]))
let dCity=rectSD(x,z,CITY),land=Math.min(dCity-1-3*c2,dCore-1-7*c1-1.5*c2,dIsl-1,dIslW-1.5-3.5*c1-2*c2,Math.max(dMainW+2-6*c1-3*c2,dMain-30),rectSD(x,z,[-64,62,-52,-38])-1.5-3*c2,dLet-2*c2)
// 灯台の島の港：岸壁の前は海
land=Math.max(land,Math.min(-rectSD(x,z,[27,62,36.6,44.5])*1.6,6))
let H=land<0?-.03:land<4?-.03+(SEA-.6+.03)*ss(0,4,land):SEA-.6-Math.min(3,(land-4)*.25)
let isLand=land<0
// 平らな場所
let dFlat=Math.min(dCore,dIsl,dCity,...FLATS.map(R=>rectSD(x,z,R)))
if(isLand){
let a=6+52*ss(-166,-210,z)*ss(-20,-60,x)+46*ss(-234,-270,x)+34*ss(-48,-110,z)*ss(-70,-40,x)+24*ss(-46,-95,z)*ss(60,90,x)+10*ss(0,20,z)*ss(-64,-90,x)
let inner=Math.hypot((x+145)/72,(z+78)/70);if(inner<1)a*=.25+.75*inner*inner
let pf=(.05+.95*ss(.78,1.25,Math.hypot((x-30)/138,(z+70-CDZ)/92)))*(.15+.85*ss(18,40,Math.hypot(x-262,z+142)));a*=pf
let mx=x+40*(fbm(x/110,z/110+9)-.5),mz=z+40*(fbm(x/110+9,z/110)-.5),m=a*Math.pow(.62*ridged(mx/96,mz/96)+.38*fbm(mx/38,mz/38),1.5)*1.25
if(x<-20&&dCore>0&&dCity>0){
// 山あいの谷：線路は谷底を縫って上り、両側に山の壁。深緑峡の手前で谷が開ける
let open=ss(12,40,Math.hypot(x+126,z+162)),Tv=Math.max(0,tr[2]-.32)*(1-ss(35,90,dT))
let wall=(6+2*fbm(x/17,z/17))*ss(3.5,13,dT)*(1-.45*ss(30,70,dT))*(.25+.75*open)*pf
H=-.03+Math.max(plateau(x,z),Tv)+hill+(wall+m*ss(5,22,dT)*(.4+.6*open))*ss(1,26,dFlat)}
else H=-.03+plateau(x,z)+hill+m*ss(3,34,dT)*ss(1,26,dFlat)}
// 平らな場所にそろえる
for(let R of FLATS){let d=rectSD(x,z,R);if(d<6){let w=1-ss(0,6,d);H=H+(R[4]-H)*w}}
if(dCore<0||dIsl<0||dCity<0){H=-.03}
// 杉山トンネルの山
// 杉山：西の山から町の手前まで切れ目なく続く山並み。本線も森林まわりもトンネルでくぐる
if(x>-96&&x<-22&&z>-30&&z<1){
let gs=Math.exp(-(((x+57)/9)**2)),zc=-11+1.4*Math.sin((x+40)/9)-10*gs,dz=Math.abs(z-zc),wv=(7.6+1.4*fbm(x/11,3))*(1-.18*gs)
// 2027-01-02 利用者：山の上に 信号 → 山並みは 大環状線の 杉山トンネル（x=-35）の 東で おわり、町の 交差点（x=-23）には かからない
let fade=1-ss(-30.5,-27,x),along=16*ss(-94,-82,x)*fade*(.84+.3*fbm(x/13,z/13))
if(dz<wv*1.5){let S=r=>r<=0?0:r*r*(3-2*r),r1=1-dz/wv,r2=1-dz/(wv*1.5);H=Math.max(H,1.2*fade+along*(.62*S(r1)+.38*S(r2))*(.9+.2*ridged(x/14,z/14)))}}
// 線路ぞい：切り通し・築堤（市街地は高架のまま、海の上は橋）
let fl=tr[3],T=tr[2]-.32,k=.85
if(fl!==1){
let up=T+Math.max(0,dT-2.4)*k,lo=T-Math.max(0,dT-2.4)*k
if(fl===2)up=T-1.2+Math.max(0,dT-2.4)*k
H=Math.min(H,up)
if(fl===0&&isLand&&dCore>2&&dCity>3)H=Math.max(H,lo)
// 島の町の道が築堤をくぐるところ
if(fl===0&&T>.3)for(let [X,Z,W,D] of ARCH)if(X!==170&&x>X-W/2&&x<X+W/2)for(let sd of [-1,1])if(Math.abs(z-(Z+sd*(D/2-6)))<1.6)H=Math.min(H,-.03)}
// 川（町の川、南の山から流れてくる）
let w=0
{let cx=12+(z<-100+CDZ?5*Math.sin((z+100-CDZ)/34):z<-44&&z>-42+CDZ?4*Math.sin((z+44)/13)*ss(-44,-52,z)*ss(-42+CDZ,-50+CDZ,z):0),dx=Math.abs(x-cx)
// 2027-01-02 利用者：川が 海に 注いでいない → 海岸（z≈30）まで のばし、河口に 向かって 少しずつ 広げる
if((z<22&&z>-44||z<-40+CDZ&&z>-100+CDZ)&&dx<3.8){H=Math.min(H,-1.25)}
else if(z>=22&&z<40){let W=3.8+(z-20)*.28,V=-1.25-Math.max(0,z-24)*.06+Math.max(0,dx-W+1.2)*.55;if(V<H)H=V}   // 河口：なだらかな 岸
else if(z<=-44&&z>=-40+CDZ){let V=-.85+Math.max(0,dx-3.4)*.9;if(V<H){H=V;if(dx<3.6)w=1}}
if(z<=-98+CDZ){let F=-.85+Math.max(0,-102+CDZ-z)*.022,V=F+Math.max(0,dx-3.4)*1.05;if(V<H){H=V;if(dx<3.6)w=1}}}
// 深緑峡：高原の水が南の山あいへ流れ落ちる谷
if(z<-112&&x>-190&&x<-70){
let cx=-126+(z<-178?10*Math.sin((z+178)/32):0),dx=Math.abs(x-cx),F=z>-160?1+3*ss(-160,-124,z):1-Math.max(0,-150-z)*.004
let V=F+Math.max(0,dx-2.6)*1.5+Math.max(0,dx-6)*1.6+Math.max(0,z+124)*3
if(V<H){H=V;if(dx<2.8&&z<-124.8)w=2}}
// 高原の池と、そこから峡谷の崖まで流れる小川
if(x>-140&&x<-112&&z>-123&&z<-90){let cx=-126+1.2*Math.sin((z+110)/5),dx=Math.abs(x-cx),e=Math.hypot((x+126)/6.5,(z+98)/5),bed=13.3
if(e<1||z<-101&&dx<1.2){if(bed<H){H=bed;w=2}}else{let bank=bed+.15+Math.min(z<-101?dx-1.2:99,(e-1)*6)*.55;if(bank<H)H=bank}}
// 海浜駅の海側：遊歩道の帯は平らに、防潮堤の前の砂浜は一段低く
if(x>-62&&x<8&&!w){if(z>15&&z<27)H=-.03;else if(z>27&&z<29)H=Math.min(H,-.48)}
GH[q]=H;GW[q]=w;GF[q]=dFlat
}
}
// 町から山をまわる道（切り通し・盛り土。川は橋でわたる）
const RD=new Float32Array(GNX*GNZ).fill(1e9)
const OUTROAD=[]
{const RY=new Float32Array(GNX*GNZ),RB=new Uint8Array(GNX*GNZ)
for(let [x,z,y,b] of OUTROAD){let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS),R=Math.ceil(12/GS)
for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){let q=j*GNX+i,d=Math.hypot(GX0+i*GS-x,GZ0+j*GS-z);if(d<RD[q]){RD[q]=d;RY[q]=y;RB[q]=b?1:0}}}
for(let q=0;q<GNX*GNZ;q++){let d=RD[q];if(d>12)continue;let T=RY[q]-.14,e=Math.max(0,d-1.7)*.95,H=GH[q]
H=Math.min(H,T+e);if(!RB[q]&&GD[q]>4)H=Math.max(H,T-e);GH[q]=H}}
// 新幹線と交わる在来線をさがす。交わる所では在来線の上を越えるよう、そこから西は高架を高くする（SYx）
const SHX=[];for(let sec of [beach,ocean,alpineB]){let pv=null;for(let s=0;s<sec.N;s+=.5){let p=sec.pos(s),c={x:p.x,z:p.z};if(pv&&(pv.z-SZ)*(c.z-SZ)<=0)SHX.push([c.x,.26+sec.height(s)]);pv=c}}
const SYx=x=>{let y=SY;for(let [cx,cy] of SHX){let need=cy+2.6-SY;if(need>0&&cx<SX-36)y=Math.max(y,SY+need*ss(cx+30,cx+7,x))}return y}
const nearShX=X=>SHX.some(([cx])=>Math.abs(cx-X)<2.8)
// 新幹線：まっすぐな高架。高い山にぶつかるところからはトンネル
const SHIN_W=(()=>{let j0=Math.round((SZ-GZ0)/GS),xw=-24
for(let i=Math.round((-24-GX0)/GS);i>0;i--)if(GH[j0*GNX+i]>SYx(GX0+i*GS)+3.5){xw=GX0+(i+1)*GS;break}
for(let i=Math.round((xw-GX0)/GS);i<GNX;i++)for(let j=j0-12;j<=j0+12;j++){let z=GZ0+j*GS,q=j*GNX+i;GH[q]=Math.min(GH[q],SYx(GX0+i*GS)-.75+Math.max(0,Math.abs(z-SZ)-3.2)*.9)}
return xw})()
function groundAt(x,z){let fi=(x-GX0)/GS,fj=(z-GZ0)/GS,i=Math.max(0,Math.min(GNX-2,Math.floor(fi))),j=Math.max(0,Math.min(GNZ-2,Math.floor(fj))),u=Math.min(1,Math.max(0,fi-i)),v=Math.min(1,Math.max(0,fj-j)),q=j*GNX+i
return GH[q]*(1-u)*(1-v)+GH[q+1]*u*(1-v)+GH[q+GNX]*(1-u)*v+GH[q+GNX+1]*u*v}
let GROUND_GEO=null
function slopeAt(x,z){return Math.hypot(groundAt(x+1.5,z)-groundAt(x-1.5,z),groundAt(x,z+1.5)-groundAt(x,z-1.5))/3}
{
const geo=new T.BufferGeometry(),P=new Float32Array(GNX*GNZ*3),Cl=new Float32Array(GNX*GNZ*3),c=new T.Color(),idx=new Uint32Array((GNX-1)*(GNZ-1)*6)
const river=new T.Color(0x3f8580),grass=new T.Color(0x93a86a),meadow=new T.Color(0x8fae62),forest=new T.Color(0x3d6a3e),deep=new T.Color(0x2f5636),rock=new T.Color(0x8b8574),rock2=new T.Color(0x6f6b60),sand=new T.Color(0xd8cc9c),water=new T.Color(0x4f9aa8),bed=new T.Color(0x6e8d7f),high=new T.Color(0x7d9466)
for(let j=0;j<GNZ;j++)for(let i=0;i<GNX;i++){
let q=j*GNX+i,x=GX0+i*GS,z=GZ0+j*GS,H=GH[q]
P.set([x,H,z],q*3)
let sl=Math.hypot(GH[q+(i<GNX-1?1:0)]-GH[q-(i?1:0)],GH[q+(j<GNZ-1?GNX:0)]-GH[q-(j?GNX:0)])/(2*GS)
if(GW[q])c.copy(GW[q]===2?river:water)
else if(H<SEA-.05)c.copy(bed)
else if(H<SEA+.5)c.copy(sand)
else{
let f=fbm(x/26,z/26),flat=1-ss(0,8,GF[q])
c.copy(meadow).lerp(grass,flat)
c.lerp(f>.5?deep:forest,ss(.3,1,(1-flat)*(.35+ss(1.5,9,H-plateau(x,z))*.75+f*.4)))
if(H>34)c.lerp(high,ss(34,55,H)*.6)
if(sl>1)c.lerp(fbm(x/7,z/7)>.5?rock:rock2,ss(1,1.7,sl)*.8)
c.lerp(hash2(i,j)<.5?rock:rock2,ss(1.05,1.9,sl)*.8)}
let n=.94+.12*vnoise(x*.7,z*.7);c.multiplyScalar(n)
Cl.set([c.r,c.g,c.b],q*3)}
{let n=0;for(let j=0;j<GNZ-1;j++)for(let i=0;i<GNX-1;i++){let a=j*GNX+i,b=a+1,d=a+GNX,e=d+1;idx[n++]=a;idx[n++]=d;idx[n++]=b;idx[n++]=b;idx[n++]=d;idx[n++]=e}}
geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('color',new T.BufferAttribute(Cl,3));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()
// ジオラマ風：草のパウダー（細かい粒・黄緑や茶の粒・濃い草のかたまり）をまく
const gMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.97});if(FX31)L31.aged(gMat)
gMat.onBeforeCompile=sh=>{sh.uniforms.uEdge=EDGE
sh.vertexShader='varying vec3 vWP;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;')
Object.assign(sh.uniforms,{uLU:LUU,uLUB:LUB})
sh.fragmentShader='uniform float uEdge;uniform sampler2D uLU;uniform vec4 uLUB;varying vec3 vWP;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 c=diffuseColor.rgb;float gr=smoothstep(0.,.04,c.g-max(c.r,c.b)*.92);vec2 p=vWP.xz;
float fw=length(fwidth(p*6.)),k=1.-smoothstep(.5,1.6,fw),k2=1.-smoothstep(.6,2.,length(fwidth(p*2.4)));
float g1=vn(p*6.)*.65+vn(p*13.)*.35,g2=vn(p*2.4+7.3),cl=vn(p*.22)*.55+vn(p*.8)*.45,hu=vn(p*.05+3.1);
vec3 o=c*mix(1.,mix(.85,1.13,g1),k);
o=mix(o,o*vec3(1.14,1.1,.7),smoothstep(.68,.8,g2)*.5*k2);
o=mix(o,o*vec3(1.02,.88,.72),smoothstep(.78,.86,g1)*.6*k);
float lu=dot(o,vec3(.3,.59,.11));o=mix(o,vec3(lu),.16);
o=mix(o,o*vec3(.7,.84,.66),smoothstep(.5,.75,cl)*.6);
o=mix(o,o*vec3(1.12,1.1,.8),smoothstep(.48,.2,cl)*.5);
o*=mix(vec3(1.08,1.04,.82),vec3(.9,1.,1.04),hu);
diffuseColor.rgb=mix(c,o,uEdge*gr);}
// 土地の使いみちで地面の素材をかえる：家のまわりは刈った芝と踏み固めた土、道ばたは土と枯れ草、線路わきは砂利。建物の足もとに陰
{vec4 lu=texture2D(uLU,(vWP.xz-uLUB.xy)/uLUB.zw);vec3 c=diffuseColor.rgb;float gr=smoothstep(0.,.04,c.g-max(c.r,c.b)*.92);vec2 p=vWP.xz;
float n1=vn(p*3.1),n2=vn(p*9.7),n3=vn(p*.6+11.),n4=vn(p*1.7+5.);
c*=mix(1.,.9+.2*n4,gr);c=mix(c,c*vec3(1.1,1.02,.72),smoothstep(.7,.85,n3*.7+n2*.3)*.45*gr);
float st=lu.a;c=mix(c,c*vec3(1.03,1.08,.9),st*.25*gr);c=mix(c,vec3(.47,.42,.33),st*smoothstep(.7,.84,n1*.6+n3*.4)*.35*gr);
float rd=smoothstep(.05,.25,lu.g)*(1.-smoothstep(.42,.62,lu.g));c=mix(c,mix(vec3(.46,.42,.33),vec3(.55,.53,.44),n2),rd*.45*gr);c=mix(c,c*vec3(1.12,1.04,.7),rd*smoothstep(.5,.7,n1)*.35*gr);
float rl=smoothstep(.04,.3,lu.b);c=mix(c,mix(vec3(.46,.43,.39),vec3(.6,.56,.5),n2),rl*.8*gr);
c*=1.-.6*lu.r;diffuseColor.rgb=c;}`)}
GROUND_GEO=geo
const ground=new T.InstancedMesh(geo,gMat,1)
ground.userData.masks=[];ground.userData.ground=true;ground.setMatrixAt(0,new T.Matrix4());ground.setColorAt(0,new T.Color(SOFT?0x86a463:0xffffff));ground.receiveShadow=true;ground.castShadow=!SOFT;ground.frustumCulled=false;scene.add(ground)
}
// 海：深さで色が変わり（浅瀬は明るい青緑、沖は濃い青）、波がゆれて光り、岸に白い波が寄せる
if(SOFT)B(65,SEA-.5,0,3000,1,3000,0x3f8ea3)
else{const dd=new Uint8Array(GNX*GNZ*2);for(let q=0;q<GNX*GNZ;q++){dd[q*2]=Math.max(0,Math.min(255,Math.round((SEA-GH[q])/5*255)));let x=GX0+(q%GNX)*GS,z=GZ0+Math.floor(q/GNX)*GS;dd[q*2+1]=GW[q]>0||x>4&&x<15.5&&z<17.5&&z>-70?255:x>4&&x<20&&z>=17.5&&z<32&&Math.abs(x-12)<3.8+Math.max(0,z-20)*.28?Math.round(255*Math.max(0,Math.min(1,(32-z)/8))):0}   // 河口では 川の 色から 海の 色へ  // 2027-01-02：東の 岸（x=16 の 低い 地面）まで 水が はみ出して、商店街の 前に 水色の 帯が 見えていた
const dt=new T.DataTexture(dd,GNX,GNZ,T.RGFormat,T.UnsignedByteType);dt.magFilter=dt.minFilter=T.LinearFilter;dt.wrapS=dt.wrapT=T.ClampToEdgeWrapping;dt.needsUpdate=true
const sm=new T.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:.05})
sm.onBeforeCompile=sh=>{sh.uniforms.uT=WFT;sh.uniforms.uD={value:dt};if(FX31)Object.assign(sh.uniforms,SKYU)
sh.vertexShader='varying vec3 vSW;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSW=(modelMatrix*vec4(transformed,1.)).xyz;')
if(FX31)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+SKYF+WAVEF)
sh.fragmentShader='uniform float uT;uniform sampler2D uD;varying vec3 vSW;\nfloat sh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh2(i),sh2(i+vec2(1,0)),f.x),mix(sh2(i+vec2(0,1)),sh2(i+1.),f.x),f.y);}\n'+sh.fragmentShader
.replace('#include <color_fragment>',`#include <color_fragment>
{vec2 uv=(vSW.xz-vec2(${GX0.toFixed(1)},${GZ0.toFixed(1)}))/vec2(${(GNX*GS).toFixed(1)},${(GNZ*GS).toFixed(1)});float dp=texture2D(uD,uv).r;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)dp=1.;
#ifdef RIV31
dp=.3;
#endif

${FX31?`vec3 c=mix(vec3(.40,.74,.68),vec3(.08,.40,.47),smoothstep(0.,.09,dp));c=mix(c,vec3(.02,.15,.27),smoothstep(.09,.6,dp));
// 浅瀬：水の底に ゆらめく 光の あみ目
{vec2 q=vSW.xz*2.6;float ca=pow(1.-abs(sn(q+vec2(uT*.35,uT*.2))-sn(q*1.37-vec2(uT*.28,-uT*.31))),7.);c+=vec3(.55,.75,.62)*ca*.22*(1.-smoothstep(.02,.12,dp));}`:`vec3 c=mix(vec3(.50,.82,.78),vec3(.22,.60,.68),smoothstep(0.,.1,dp));c=mix(c,vec3(.09,.32,.50),smoothstep(.1,.7,dp));`}
// 川：海より緑がかった濃い色。流れにそった筋
float rv=texture2D(uD,uv).g;
#ifdef RIV31
rv=1.;
#endif
vec3 rc=${FX31?'mix(vec3(.3,.31,.22),vec3(.09,.17,.15),smoothstep(0.,.08,dp))*(.85+.3*sn(vSW.xz*.9+uT*.01))':'mix(vec3(.3,.46,.39),vec3(.14,.28,.29),smoothstep(0.,.1,dp))'};rc*=.93+.12*sn(vec2(vSW.x*.25,vSW.z*3.)+vec2(uT*.6,0.));c=mix(c,rc,rv);
float n1=sn(vSW.xz*.55+vec2(uT*.25,uT*.1)),n2=sn(vSW.xz*1.7-vec2(uT*.4,-uT*.3));c*=.94+.08*n1+.05*n2;
float shore=1.-smoothstep(0.,.045,dp),wv=.5+.5*sin(dp*160.-uT*1.8+n1*3.);float foam=shore*smoothstep(.35,.9,wv*.7+n2*.5)+(1.-smoothstep(0.,.012,dp))*.8;
c=mix(c,vec3(.96,.98,.97),clamp(foam,0.,1.)*.85*(1.-rv*.7));diffuseColor.rgb=c;}`)
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
${FX31?`{vec3 v=normalize(vViewPosition)*mat3(viewMatrix);vec2 uv=(vSW.xz-vec2(${GX0.toFixed(1)},${GZ0.toFixed(1)}))/vec2(${(GNX*GS).toFixed(1)},${(GNZ*GS).toFixed(1)});float rv=texture2D(uD,uv).g,dp=texture2D(uD,uv).r;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)dp=1.;
#ifdef RIV31
rv=1.;dp=.3;
#endif

 // 2027-01-02 利用者：海の 水の 質感が 足りない → 岸へ 向かう うねり5本（波長 4〜0.4）＋総武線の 小波。画素より 細かい 波は 消す。川は おだやかに
 vec2 P=vSW.xz,g=vec2(0.);float t=uT,px=length(vViewPosition)*.0011/max(.15,abs(v.y)),cr=0.,cw=0.,calm=1.-rv*.75;
 #define WV(dx,dz,L,A,S) {vec2 d=normalize(vec2(dx,dz));float k=6.283/L,ph=dot(d,P)*k-t*S*k,fd=clamp(L/(px*7.)-1.,0.,1.)*calm*(.35+1.1*sn(P*(.6/L)+vec2(dx,dz)*9.+t*.02));g+=d*k*A*cos(ph)*fd;cr+=sin(ph)*fd*A;cw+=fd*A;}
 WV(.12,-1.,4.1,.05,.55) WV(-.35,-.94,2.3,.026,.42) WV(.55,-.84,1.3,.013,.33) WV(-.6,-.8,.72,.0065,.25) WV(.2,-.98,.41,.0034,.19)
 vec2 p=P*SC31*.32;g+=wave31(p,t,mix(vec2(.56,.3),vec2(.5,.36),rv),px*SC31*.32/1.1)*.7;s31=g;
 vec3 n=normalize(vec3(-g.x,1.,-g.y));normal=normalize((viewMatrix*vec4(n,0.)).xyz);roughnessFactor=mix(.05,.24,clamp(px*6.,0.,1.));
 float f=.02+.98*pow(1.-max(dot(v,n),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);refl31=skyc31(r,t)*f*mix(1.,.7,rv);
 // 日の 照り返し：太陽の 向きに はね返る 所だけ まぶしく、波の 面ごとに きらきら
 float sd=max(dot(r,sd31),0.),sp=step(.965,hs31(floor(P*26.)+floor(t*7.)));refl31+=vec3(1.,.95,.84)*(1.-nt31s)*(pow(sd,700.)*9.+pow(sd,70.)*.3+sp*pow(sd,14.)*2.2)*(1.-rv*.5);
 // 白波：うねりの 山の うち 風の 強い 所だけ、沖に 白い くだけ波
 wc31=smoothstep(.74,1.,cr/max(cw,1e-4))*smoothstep(.6,.82,sn(P*.32+vec2(t*.05,-t*.03)))*smoothstep(.45,.75,sn(P*1.9-vec2(t*.2,t*.1)))*(1.-rv)*smoothstep(.06,.2,dp)*(1.-smoothstep(.012,.04,px))*.8;}`:`{vec2 g=vec2(sin(vSW.x*1.3+uT*1.1)+.7*sin(vSW.z*.9+vSW.x*.4-uT*.8),cos(vSW.z*1.2-uT*.9)+.7*sin(vSW.x*.7-vSW.z*1.1+uT*1.3))*.05+vec2(sn(vSW.xz*2.+uT*.5)-.5,sn(vSW.zx*2.-uT*.4)-.5)*.12;normal=normalize(normal+vec3(g.x,0.,g.y));}`}`).replace('#include <opaque_fragment>',FX31?`outgoingLight=mix(outgoingLight*.5+refl31,vec3(.93,.96,.96)*(1.-nt31s*.7),wc31);
#include <opaque_fragment>
gl_FragColor.a=wc31>.3?1.:.5;   // 仕上げで 水面を 見分ける しるし（白波の 所は 映さない）`:`{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);outgoingLight=mix(outgoingLight,vec3(.78,.88,.93),fr*.38);}
#include <opaque_fragment>`)}
const sg=new T.PlaneGeometry(3000,3000,1,1);sg.rotateX(-Math.PI/2);const sea=new T.Mesh(sg,sm);sea.position.set(65,SEA,0);sea.receiveShadow=true;sea.userData.masks=[];scene.add(sea)
// 2027-01-02 利用者：上流の 川の 水の テクスチャーを さぼっている → 海より 高い 所の 川（谷の川・深緑峡）は 地面を 水色に 塗っていた だけ。
// 川の 形に 合わせた 水面の 板を 作り、海と 同じ 水（小波・空と まわりの 映り込み・日の 照り返し）に する
if(FX31){const P=[],I=[],id=new Map(),vi=q=>{if(id.has(q))return id.get(q);let n=P.length/3;P.push(GX0+(q%GNX)*GS,GH[q]+.07,GZ0+Math.floor(q/GNX)*GS);id.set(q,n);return n}
 for(let j=0;j<GNZ-1;j++)for(let i=0;i<GNX-1;i++){let a=j*GNX+i,b=a+1,c=a+GNX,d=c+1;if(!(GW[a]&&GW[b]&&GW[c]&&GW[d]))continue;I.push(vi(a),vi(c),vi(b),vi(b),vi(c),vi(d))}
 if(I.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((v,k)=>k%3===1?1:0),3));g.setIndex(I)
  const rvm=new T.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:.05});rvm.defines={RIV31:''};rvm.onBeforeCompile=sm.onBeforeCompile;rvm.customProgramCacheKey=()=>'riv31'
  const rw=new T.Mesh(g,rvm);rw.receiveShadow=true;rw.userData.masks=[];scene.add(rw);window.__riverQuads=I.length/6}}}
// 森：山の斜面に針葉樹と広葉樹をまぜて植える
const cone=new T.CylinderGeometry(0,.5,1,9),blob=new T.IcosahedronGeometry(.5,1)
const forestSets=new Map()
// 線路の通り道（中心から横に 0.45＋葉の半径）には 木や植え込みを置かない
var RAILH=null;function railClear(x,z,y,r){if(!RAILH){try{RAILH=new Map();for(const sec of [beach,ocean,alpineB])for(let s=0;s<sec.N;s+=.25){const p=sec.pos(s),k=Math.floor(p.x/2)+','+Math.floor(p.z/2);(RAILH.get(k)||RAILH.set(k,[]).get(k)).push([p.x,.26+sec.height(s),p.z])}}catch(e){RAILH=null;return true}}
 const gx=Math.floor(x/2),gz=Math.floor(z/2);for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const L=RAILH.get(i+','+j);if(!L)continue;for(const [px,py,pz] of L)if(y-r<py+1.1&&y+r>py-.1&&(px-x)**2+(pz-z)**2<(.45+r)**2)return false}return true}
function forestPut(kind,x,y,z,sx,sy,sz,col,ry=0){if(!railClear(x,z,y,Math.max(sx,sz)*.5))return
let key=kind+':'+Math.floor(x/96)+':'+Math.floor(z/96)
if(!forestSets.has(key))forestSets.set(key,{kind,items:[]})
obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.set(0,ry,0);obj.updateMatrix()
forestSets.get(key).items.push([obj.matrix.clone(),col])}
const CONI=[0x2f6640,0x37703f,0x2b5d3c,0x3d7645],BROAD=[0x5a9a3c,0x67a540,0x76ae44,0x4f8d3a,0x86b84a]
function treeAt(x,z,k,conifer){
let y=groundAt(x,z)
let r0=hash2(x*17,z*13),r1=hash2(x*5+3,z*19)
if(conifer){let h=(2.6+hash2(x*7,z*3)*1.6)*k,c=new T.Color(CONI[Math.floor(hash2(x,z*5)*CONI.length)]),w=1.25*k*(.85+r1*.3)
if(!SOFT)forestPut('trunk',x,y+h*.12,z,.16*k,h*.26,.16*k,0x5a4632)
// 形のくり返しを減らす：細い木・太い木、段の数（3か4）を木ごとに変える
let r2=hash2(x*29+7,z*23),slim=.78+r2*.5;w*=slim;if(r2<.3&&!SOFT){h*=1.12
forestPut('cone',x,y+h*.3,z,w*1.05,h*.36,w*1.05,c.clone().offsetHSL(0,0,-.02).getHex(),r1*4)
forestPut('cone',x,y+h*.48,z,w*.84,h*.34,w*.84,c.getHex(),r0*6)
forestPut('cone',x,y+h*.65,z,w*.64,h*.32,w*.64,c.clone().offsetHSL(0,.02,.02).getHex(),r1*6)
forestPut('cone',x,y+h*.82,z,w*.42,h*.3,w*.42,c.clone().offsetHSL(.01,.03,.045).getHex(),r0*9)}else{
forestPut('cone',x,y+h*.36,z,w,h*.46,w,c.getHex(),r0*6)
forestPut('cone',x,y+h*.58,z,w*.78,h*.4,w*.78,c.clone().offsetHSL(0,.02,.02).getHex(),r1*6)
forestPut('cone',x,y+h*.79,z,w*.5,h*.36,w*.5,c.clone().offsetHSL(.01,.03,.045).getHex(),r0*9)}}
else{let h=(2+hash2(x*3,z*7)*1.1)*k,c=new T.Color(BROAD[Math.floor(hash2(x*5,z)*BROAD.length)]),w=1.5*k*(.85+r1*.3)
if(!SOFT)forestPut('trunk',x,y+h*.17,z,.17*k,h*.36,.17*k,0x5e4a36)
let tall=hash2(x*31,z*17)<.35?1.3:1;forestPut('blob',x,y+h*.56*(tall>1?1.08:1),z,w*(tall>1?.82:1),w*.88*tall,w*(tall>1?.82:1),c.getHex(),r0*6)
if(!SOFT){let a=r0*6.28;if(r1>.55)forestPut('blob',x+Math.cos(a)*w*.32,y+h*.48,z+Math.sin(a)*w*.32,w*.66,w*.58,w*.66,c.clone().offsetHSL(0,0,-.03).getHex(),r1*6)
forestPut('blob',x-Math.cos(a+.6)*w*.2,y+h*.56+w*.36,z-Math.sin(a+.6)*w*.2,w*.6,w*.52,w*.6,c.clone().offsetHSL(.008,.02,.04).getHex(),r0*3)}}}
const FST=SOFT?8:3.1
for(let gx=GX0;gx<GX0+GNX*GS;gx+=FST)for(let gz=GZ0;gz<GZ0+GNZ*GS;gz+=FST){
let x=gx+hash2(gx*13,gz*7)*FST*.84,z=gz+hash2(gx*5,gz*11)*FST*.84,y=groundAt(x,z)
if(y<SEA+.7||x<GX0+4||z<GZ0+4)continue
let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS),q=fj*GNX+fi
if(GW[q]||GF[q]<5)continue
let sl=slopeAt(x,z);if(sl>1.25)continue
let dens=fbm(x/30+3,z/30-7)*.9+ss(5,25,GF[q])*.45-.42
let hd=hash2(gx*3+1,gz*3+2)
// 森のふち：木が生えない少し外側に低い茂みを置いて、草地へ少しずつつなぐ
if(hd>dens){if(!SOFT&&hd<dens+.16&&GD[q]>=4&&RD[q]>=3&&sl<.9){let k=.55+hash2(x*9,z*9)*.5,c=new T.Color(BROAD[Math.floor(hash2(x*7,z*3)*BROAD.length)]).offsetHSL(0,-.04,-.05);forestPut('blob',x,y+.28*k,z,1.25*k,.75*k,1.1*k,c.getHex(),hd*20);if(hd<dens+.07)forestPut('blob',x+.6*k,y+.2*k,z-.4*k,.8*k,.5*k,.8*k,c.clone().offsetHSL(0,0,.04).getHex(),hd*9)}continue}
if(GD[q]<6||RD[q]<3.5)continue
let alt=y-plateau(x,z),conifer=y>16||fbm(x/40,z/40)>.56||(x<-64&&hash2(x,z)<.55)
treeAt(x,z,.85+hash2(z*3,x)*.7+Math.min(.4,alt*.01),conifer)}
// 海べの松：曲がった幹に、平たい葉の段がいくつか横にのびる（海岸の近くの草地）
if(!SOFT){let np=0;for(let gx=GX0+4;gx<GX0+GNX*GS-4;gx+=2.3)for(let gz=GZ0+4;gz<GZ0+GNZ*GS-4;gz+=2.3){let x=gx+hash2(gx*7,gz*3)*1.6,z=gz+hash2(gx*3,gz*9)*1.6,y=groundAt(x,z);if(y<SEA+.75||y>SEA+3.2)continue
let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS),q=fj*GNX+fi;if(GW[q]||GD[q]<3||RD[q]<3||slopeAt(x,z)>.6)continue
let sea=false;for(let a=0;a<8&&!sea;a++){let an=a/8*6.28;for(let r of [3,5,7])if(groundAt(x+Math.cos(an)*r,z+Math.sin(an)*r)<SEA-.1){sea=true;break}}if(!sea||hash2(x*13,z*17)>.55)continue
let k=.75+hash2(x*5,z*7)*.5,lean=(hash2(x,z*3)-.5)*.45,la=hash2(x*3,z)*6.28,lx=Math.cos(la)*lean,lz=Math.sin(la)*lean,h=2.1*k
for(let t=0;t<5;t++){let f=t/5;forestPut('trunk',x+lx*h*(f+.1),y+h*(f+.1),z+lz*h*(f+.1),(.13-t*.012)*k,h*.3,(.13-t*.012)*k,0x6b4e38,la)}
let n=4+Math.floor(hash2(x*11,z*5)*3);for(let i=0;i<n;i++){let f=.42+i/n*.62,a=la+i*2.3+hash2(i,x)*1.2,r=(.25+(n-i)*.09)*k,px=x+lx*h*f+Math.cos(a)*r,pz=z+lz*h*f+Math.sin(a)*r
forestPut('blob',px,y+h*f+.12*k,pz,(1.5-i*.13)*k,.42*k,(1.25-i*.1)*k,new T.Color(0x2f5a34).offsetHSL(0,0,(hash2(i*7,z)-.5)*.07).getHex(),a)}
np++;(window.__pineAll=window.__pineAll||[]).push([x,y,z])}window.__pines=np}
for(let {kind,items} of forestSets.values()){
let geo=kind==='trunk'?box:kind==='cone'?coneJ:lumpC,o=new T.InstancedMesh(geo,kind==='trunk'?matPlain:fMat,items.length),cc=new T.Color();o.userData.masks=[]
items.forEach(([m,col],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,cc.set(col))});o.castShadow=kind!=='trunk';o.receiveShadow=true;o.computeBoundingSphere();o.userData.forest=true
scene.add(o);o.frustumCulled=false;FOREST.push([o,0,o.boundingSphere.clone()])}
// 追尾カメラと電車のあいだの木は一時的に消す（低い目線でも電車が見えるように）
{const e=new T.Matrix4().elements,cells=new Map()
for(let [o] of FOREST){let a=o.instanceMatrix.array;for(let i=0;i<o.count;i++){let x=a[i*16+12],y=a[i*16+13],z=a[i*16+14],k=Math.floor(x/6)+','+Math.floor(z/6);if(!cells.has(k))cells.set(k,[]);cells.get(k).push([o,i,x,y,z])}}
let hidden=[],zero=new T.Matrix4().makeScale(0,0,0),tmp=new T.Matrix4(),saved=new Map()
const touch=o=>{o.instanceMatrix.needsUpdate=true}
window.treeSight=(C,Tg,on)=>{
let next=new Set(),touched=new Set()
if(on){let d=Tg.clone().sub(C),L=d.length();d.normalize()
for(let u=0;u<L-2;u+=2){let px=C.x+d.x*u,py=C.y+d.y*u,pz=C.z+d.z*u,cx=Math.floor(px/6),cz=Math.floor(pz/6)
for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){let l=cells.get(i+','+j);if(l)for(let it of l){let dx=it[2]-px,dz=it[4]-pz;if(dx*dx+dz*dz<6.2&&it[3]>py-4)next.add(it)}}}}
const mark=it=>{let a=it[0].instanceMatrix;if(a.addUpdateRange)a.addUpdateRange(it[1]*16,16);touched.add(it[0])}
for(let it of hidden)if(!next.has(it)){it[0].setMatrixAt(it[1],saved.get(it));saved.delete(it);mark(it)}
for(let it of next)if(!saved.has(it)){it[0].getMatrixAt(it[1],tmp);saved.set(it,tmp.clone());it[0].setMatrixAt(it[1],zero);mark(it)}
hidden=[...next];for(let o of touched)touch(o)}}

// Shoreline and river
for(let [x,w] of [[-28,72],[42,52]])B(x,-.55,18.6,w,.95,.32,0xb8b4a2)
// 2027-01-02：水面に 波を 描くように したので、海に 置いていた さざ波の 筆あと（390本）は 水面の 波が ない ときだけ
for(let i=0;i<390;i++){let x=rand()*90-45,z=rand()*72-30,w=.15+rand()*1.2,d=.03+rand()*.08,c=pick([0x7fbdc0,0x66b0b4,0x3c8295]);if(!FX31)B(x,SEA+.012,z,w,.012,d,c)}   // 乱数の 順番は 変えない（ほかの 置き場所が ずれないように）
for(let i=0;i<350;i++){let x=rand()*69-35,z=rand()*37-18;if(x<8||x>16)B(x,-.024,z,.04+rand()*.22,.035,.1,pick([0xaaba72,0x7e9652,0x879c67]),rand()*3)}
// Decks follow the grade. Leave the road opening free of piers.
const PIERS=[]
// まくら木：本線はコンクリート（PCまくら木）。少しずつ色を変える
const PCT=[0xb8b4aa,0xaeaaa0,0xc0bcb2]
// 2027-01-02 利用者：中央ビル駅と、そこへ向かう線路（本線・灯台まわり・森林まわり・大周回）は使わないので消す。海浜駅の線路と大環状線だけ描く
for(let id of [0,12]){
setup(id);var lastM=0
const count=Math.ceil(L/(id===12?.39:.29)),step=L/count
for(let i=0;i<count;i++){
let s=i*step,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),h=p.y-.26,gr=pitch(s)
let cross=Math.abs(signed(s-C))<1.65,under=Math.abs(p.z)<2.55&&p.x>30,city=Math.abs(s-A)<9,tunnel=s>P-1&&s<Q+1
if(id&&!(s>=starts[1]&&s<starts[2]||s>=starts[3]))continue
if(id===0&&s>=starts[1])continue
if(id===0&&s>starts[3])layer=2
else if(id===3)layer=s<starts[2]?1:2
else if(id===12)layer=s<starts[2]?4:8
else layer=0
let off=p.clone().addScaledVector(n,1.46)
let nextP=track(s+step),aa=yaw(s+step),offB=nextP.clone().addScaledVector(new V(Math.sin(aa),0,Math.cos(aa)),1.46)
let sep=offB.distanceTo(off)+.034
let r=off.clone().lerp(offB,.5)
B(r.x,r.y-.22,r.z,sep,.18,1.18,[BALM,0x898378],a,gr)
B(off.x,h+.145,off.z,.115,.09,.89,PCT[Math.floor(hash2(i,7)*3)],a,gr)
if(!(h>.005||p.z>20))for(let sd of [-1,1]){let q=r.clone().addScaledVector(n,sd*.68);B(q.x,q.y-.31,q.z,sep,.05,.3,[BALM,0x8a857b],a,gr,sd*.5)}
for(let k of [-.22,.22]){
let q=r.clone().addScaledVector(n,k)
B(q.x,q.y-.046,q.z,sep+.021,.074,.045,[RAILM,0xbac0bf],a,gr)}
if(h>.005||p.z>20)B(r.x,r.y-.46,r.z,sep+.05,.41,1.64,0x91918c,a,gr)
if(i%25===0&&!tunnel&&!city&&!under)B(off.x,h+1.93,off.z,.06,.07,1.56,0x43494c,a)
let fork=Math.min(...[0,...starts.slice(1)].map(q=>Math.abs(signed(s-q))))<6
B(p.x,h+.04,p.z,step+.026,.18,1.14,[BALM,pick([0x817d74,0x948e85,0x807b71])],a,gr)
B(p.x,h+.145,p.z,.115,.09,.89,PCT[Math.floor(hash2(i,3)*3)],a,gr)
// バラストの肩：線路の両わきを、平らな板のはしではなく、ななめに地面へ下がる砂利の斜面にする
if(!(h>.005||p.z>20))for(let sd of [-1,1]){let q=p.clone().addScaledVector(n,sd*.68);B(q.x,h-.01,q.z,step+.026,.05,.3,[BALM,pick([0x8a857b,0x958f86])],a,gr,sd*.5)}
for(let k of [-.22,.22]){let q=p.clone().addScaledVector(n,k);B(q.x,h+.213,q.z,step+.023,.078,.045,[RAILM,0xb6b6ae],a,gr)}
// 山に 埋もれる 所（トンネルの 中・切り通しの 壁）には 信号・標識を 立てない（山の 上に 頭だけ 出てしまう）
let buried=Math.max(groundAt(p.x-n.x*1.1,p.z-n.z*1.1),groundAt(p.x,p.z))>h+.5
if(!buried&&!cross&&!fork&&!city&&!tunnel&&!under&&(i%420===210||i%420===90||i%420===300)&&window.railStops.every(q=>Math.abs(signed(s-q))>12)){let sg=(h>.005||p.z>20)&&Math.abs(p.y-.26-groundAt(p.x,p.z))>.2?.74:1.02
// 閉そく信号機（フード・灯・背板・番号札）と、速度制限・勾配の標識
if(i%420===210){let q=p.clone().addScaledVector(n,-sg);B(q.x,h+.95,q.z,.05,1.9,.05,0x3a3d3e);B(q.x,h+1.78,q.z,.08,.5,.2,0x1d2124,a);let sg0={x:q.x,z:q.z,lamps:[],s:null};SIG.push(sg0);for(let t=0;t<3;t++){let y=h+1.94-t*.15;{let m=new T.Mesh(disk,SIGM.off);m.position.set(q.x-Math.cos(a)*.045,y,q.z+Math.sin(a)*.045);m.scale.set(.1,.02,.1);m.rotation.set(0,a,pi/2,'YXZ');m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);sg0.lamps.push(m)};B(q.x-Math.cos(a)*.08,y+.06,q.z+Math.sin(a)*.08,.1,.02,.12,0x1d2124,a)}B(q.x,h+1.4,q.z,.02,.14,.12,0xf2f0ea,a)}
if(i%420===90){let q=p.clone().addScaledVector(n,-sg);B(q.x,h+.35,q.z,.03,.7,.03,0x3a3d3e);B(q.x,h+.72,q.z,.02,.16,.22,0xf2f0ea,a);B(q.x,h+.72,q.z,.015,.18,.24,0x2b2f31,a)}
if(i%420===300){let q=p.clone().addScaledVector(n,-sg);B(q.x,h+.22,q.z,.03,.44,.03,0xf2f0ea);B(q.x,h+.44,q.z,.3,.05,.03,0xf2f0ea,a,0,.1);B(q.x,h+.44,q.z,.3,.05,.03,0x2b2f31,a,0,-.1)}
}
// 地平の線路わき（近くで見るときだけ）：ケーブルのトラフ、線路わきの草、キロポスト
if(Math.abs(p.y-.26-groundAt(p.x,p.z))<.2&&!cross&&!fork&&!city&&!tunnel&&!under){DETL=true;let q=p.clone().addScaledVector(n,-.92);B(q.x,h+.03,q.z,step+.02,.09,.16,0xa9a59a,a,gr);B(q.x,h+.08,q.z,step+.02,.012,.17,0x8f8b80,a,gr)
let hw=hash2(i,11);if(hw<.45){let sd=hw<.22?1:-1,w=p.clone().addScaledVector(n,sd*(.7+hash2(i,13)*.25));B(w.x,h+.02,w.z,.18+hash2(i,17)*.2,.1,.14,[0x5a7a3a,0x6f8a42,0x8a8a4a][Math.floor(hash2(i,19)*3)],a,0,0,lump1)}
if(i%40===5){let k2=p.clone().addScaledVector(n,-1.18);B(k2.x,h+.12,k2.z,.06,.24,.06,0xf2f0ea,a);B(k2.x,h+.25,k2.z,.065,.03,.065,0x2b2f31,a)}DETL=false}
if(h>.005||p.z>20){
B(p.x,h-.19,p.z,step+.054,.42,1.77,0x91918c,a,gr)
if(!fork)for(let k of [-.83,.83]){let q=p.clone().addScaledVector(n,k);B(q.x,h+.11,q.z,step+.046,.26,.093,0xb2b3ac,a,gr)}
if(i%12===0&&!city&&!under&&Math.hypot(p.x+126,p.z+162.7)>18){let b0=block;block={parts:[],pier:1};PIERS.push([p.x+.73*n.x,p.z+.73*n.z,a,block,h,step*12]);B(p.x+.73*n.x,(h-.44)/2-.45,p.z+.73*n.z,.62,Math.max(.15,h+.48),.85,0x918d81,a);B(p.x+.73*n.x,h-.52,p.z+.73*n.z,.7,.29,2.98,0x98958a,a);block=b0}
}
// 架線柱：ふだんは等間隔。分かれ道などで抜けて 11 より離れたら、そこにも立てる（線が宙に浮かないように）
if(i===0||tunnel)lastM=s
if((!fork&&i%25===0||s-lastM>11&&i%3===0)&&!cross&&!under&&!city&&!tunnel&&!buried){lastM=s;let q=p.clone().addScaledVector(n,-.76);B(q.x,h+.99,q.z,.07,2.05,.07,0x656860);B(p.x,h+1.93,p.z,.055,.065,1.98,0x464942,a);B(p.x,h+1.82,p.z,.045,.2,.045,0x323b3d)}
// 駅の建物の中や道の橋の下は柱が立てられないので、上の構造から吊る金具で線を支える
if((city||under)&&!tunnel&&s-lastM>7&&i%3===0){lastM=s;B(p.x,h+2.3,p.z,.05,.05,1.3,0x464942,a);B(p.x,h+2.0,p.z,.04,.58,.04,0x323b3d);for(let k of [-.62,.62]){let q=p.clone().addScaledVector(n,k);B(q.x,h+2.5,q.z,.04,.42,.04,0x464942)}}
beam(p.clone().add(new V(0,1.45,0)),track(s+step).add(new V(0,1.45,0)),.012,0x373e41)  // 2027-01-02 利用者：パンタグラフが 大きすぎる → 架線を 下げて、パンタも 小さく
}
}
layer=0
// 分かれ道（ポイント）：転てつ機と、轍叉（線路が交わる所）のガードレール。路線どうしが分かれる4か所
for(let [ra,rb,k,sg,ly] of []){  // 分かれ道は なくなった（大環状線だけ）
const pts=id=>{setup(id);let s0=k?starts[k]:L,o=[];for(let d=0;d<40;d+=.1){let u=s0+sg*d,p=track(u),a=yaw(u);o.push([p,new V(Math.sin(a),0,Math.cos(a)),a])}return o}
let A=pts(ra),Bp=pts(rb),i0=A.findIndex((q,i)=>q[0].distanceTo(Bp[i][0])>.03),iF=A.findIndex((q,i)=>q[0].distanceTo(Bp[i][0])>.44)
if(i0<0||iF<0)continue
layer=ly
let [p0,n0,a0]=A[Math.max(0,i0+3)],side=Math.sign(Bp[iF][0].clone().sub(A[iF][0]).dot(A[iF][1]))||1
// 転てつ機（分かれる側と反対の、線路の外）と、レールへの棒
let m=p0.clone().addScaledVector(n0,-side*.78),h=p0.y-.26;B(m.x,h+.1,m.z,.56,.16,.24,0x6b7073,a0);B(m.x,h+.19,m.z,.6,.03,.27,0x8b9093,a0);let r=p0.clone().addScaledVector(n0,-side*.47);B((m.x+r.x)/2,h+.12,(m.z+r.z)/2,.04,.03,.36,0x50565a,a0)
// ガードレール：轍叉の向かいの、それぞれ外側のレールの内わき
for(let [P,sd] of [[A,-side],[Bp,side]])for(let j=-6;j<=6;j++){let [q,n,a]=P[Math.min(P.length-1,iF+j)],g=q.clone().addScaledVector(n,sd*.15);B(g.x,q.y-.26+.205,g.z,.11,.06,.035,[RAILM,0xa7aba8],a)}}
layer=0;setup(0)
for(let z of [13]){
B(12,-.16,z+.73,8.3,.35,3.3,0x9f3825)
for(let k of [-1,1]){
let Z=z+.73+k*1.62
for(let i=0;i<8;i++){let X=8+i;beam(new V(X,i%2?1.33:0,Z),new V(X+1,i%2?0:1.33,Z),.09,0xd74a2c);B(X,.65,Z,.066,1.36,.066,0xa73b24)}
B(12,1.35,Z,8.1,.1,.11,0xe25936);B(12,.07,Z,8.2,.17,.12,0xbc4326)}
for(let x of [8,12,16])B(x,-.67,z+.73,.48,.8,3.41,0x928c80)
}
const TREEBLK=[]
function tree(x,z,k,kind){
let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS);if(GD[fj*GNX+fi]<2.4)return
let al=autoLift;autoLift=false;let y=groundAt(x,z);startBlock(x,z,k,2.8*k);block.tree=1;block.y=y;if(!bsc)TREEBLK.push([x,z,k,block])
B(x,y+.015,z,1.25*k,.03,1.25*k,0x557f37,0,0,0,disk)
if(kind==='c'||kind!=='b'&&hash2(x*91,z*37)<.3){let c=new T.Color(CONI[Math.floor(hash2(x*3,z*3)*CONI.length)])
B(x,y+.45*k,z,.15*k,.9*k,.15*k,0x5a4632)
for(let t=0;t<4;t++)B(x,y+(1.05+t*.5)*k,z,(1.6-t*.36)*k,(1.05-t*.12)*k,(1.6-t*.36)*k,c.clone().offsetHSL(0,.01,t*.022).getHex(),rand()*3,0,0,coneJ)}
else{let base=new T.Color(BROAD[Math.floor(hash2(x*5,z*2)*BROAD.length)])
B(x,y+.5*k,z,.15*k,1.0*k,.15*k,0x634d37)
for(let i of [-1,1])B(x+i*.22*k,y+1.05*k,z,.07*k,.55*k,.07*k,0x634d37,0,i*.5)
let n=5+Math.floor(rand()*3)
for(let i=0;i<n;i++){let a=i/n*6.28+rand(),r=i?.42*k:0;B(x+Math.cos(a)*r,y+(1.2+rand()*.5+(i?0:.35))*k,z+Math.sin(a)*r,k*(.95+rand()*.35),k*(.8+rand()*.3),k*(.95+rand()*.35),base.clone().offsetHSL((rand()-.5)*.03,0,(rand()-.5)*.08).getHex(),rand()*3,0,0,lumpC2)}}
block=null;autoLift=al}
for(let i=0;i<11;i++){
let X=rand()*5-48,Z=rand()*4+14
tree(X,Z,.8+rand()*.75)
}
for(let i=0;i<85;i++){let X=rand()*79-25,z=-33-rand()*6;if(X>35)tree(X,z,.7+rand()*1.4)}
for(let i=0;i<24;i++)tree(31+rand()*14,14+rand()*5,.74+rand()*.4)
const facadeGlass=[0x284757,0x375764,0x516b71,0x729095,0x344e59]
const glow=new T.MeshBasicMaterial({color:0xffdf98})
function home(x,z,f){
let city=z<-10&&f>2,variant=(Math.round((x+20)/4)+(z>0?1:3))%4,w=city?3.32:2.62+rand()*.53,d=city?3.05:2.46,h=city?f*1.12:variant===0?1.52:2.23
let stone=pick([0xe5ddca,0xd7cebf,0xc4c2bb,0xf2eada]),wood=pick([0x966c4e,0x995b3b,0x70503e]),roof=pick([0x303e48,0x44474b,0x394a54]),ink=0x283738
startBlock(x,z,2.21,h+1)
B(x,.05,z,3.68,.16,3.71,0xbebbb0)
if(!city){let hc=pick([0x3f6b33,0x4a7838,0x56803c]);for(let k of [-1,1])B(x+k*1.76,.32,z,.16,.34,3.0,hc,0,0,0,lump1)}
if(city){
let bays=variant%2?5:4,slab=variant===1?wood:stone
B(x,h*.5,z,w-.22,h,d-.22,slab)
for(let i=0;i<f;i++){
let y=.72+i*1.12
for(let side of [-1,1]){
let Z=z+side*d*.5
for(let j=0;j<bays;j++){
let a=x+(j-(bays-1)/2)*w/bays
B(a,y,Z,w/bays-.035,.92,.056,rand()<.11?glow:pick(facadeGlass))
B(a,y+.28,Z+side*.035,w/bays-.042,.065,.018,0x8ca4a5)
B(a,y-.47,Z+side*.05,w/bays-.01,.035,.1,0xb9b7ae)
}
B(x,y-.535,Z,w+.12,.138,variant===2?.78:.29,slab)
if(variant===2&&i>0){B(x,y-.24,Z+side*.38,w,.38,.043,0x53676b);B(x,y-.03,Z+side*.38,w,.032,.046,ink)}
B(x+side*w*.49,y,z,.092,.87,d-.28,variant%2?0x526776:stone)
B(x+side*w*.5,y,z+.38,.08,.81,.87,glass)
}}
for(let k of [-1,1]){
for(let j of [-1,1])B(x+j*w*.48,h/2,z+k*d*.51,.13,h,.21,slab)
B(x,h+.14,z+k*d*.5,w+.1,.23,.14,ink)
B(x,1.28,z+k*(d*.5+.18),w+.22,.118,.77,ink)
B(x,1.21,z+k*(d*.5+.51),w*.88,.04,.04,glow)
}
B(x,h+.02,z,w+.16,.2,d+.14,stone)
B(x+.61,h+.52,z-.42,1.14,.93,1.12,0x959894)
for(let j of [-.7,.12,.94]){B(x-.61,h+.26,z+j,.77,.35,.65,0xbebdb1);B(x-.61,h+.46,z+j,.44,.045,.44,0x4c595a,0,0,0,disk)}
}else{
let modern=variant>1
B(x,h*.5,z,w,h,d,variant===3?0x515b5a:stone)
for(let k of [-1,1]){
let Z=z+k*d*.5
B(x-.61,.73,Z,1.28,.87,.07,ink)
for(let j of [-1,1])B(x-.61+j*.29,.72,Z+k*.044,.54,.76,.056,pick(facadeGlass))
// 窓台：窓の下に明るい出っぱりで奥行きを出す
B(x-.61,.31,Z+k*.07,1.34,.035,.12,0xd8d2c4)
B(x+.66,.63,Z,.54,1.06,.08,wood)
for(let j=0;j<8;j++)B(x+.42+j*.069,.65,Z+.05*k,.016,1,.026,0x513f33)
B(x,1.195,Z,w+.16,.083,.57,roof)
B(x,1.134,Z+k*.215,w-.14,.044,.06,wood)
B(x+.66,.171,Z+k*.2,.76,.16,.54,0xababa3)
if(h>2){
B(x-.47,1.73,Z,1.61,.76,.085,ink)
for(let j of [-1,0,1])B(x-.47+j*.5,1.73,Z+k*.06,.438,.65,.056,pick(facadeGlass))
B(x-.47,1.37,Z+k*.08,1.67,.035,.12,0xd8d2c4)
if(modern){
B(x-.36,1.32,Z+k*.25,2.17,.11,.58,stone)
B(x-.36,1.56,Z+k*.52,2.17,.38,.063,wood)
for(let j=0;j<9;j++)B(x+.47+j*.084,1.76,Z+k*.102,.047,.95,.12,wood)
}else B(x+.81,1.74,Z,.45,.62,.067,glass)
}
B(x+w*k*.5,.75,z,.066,.54,1.03,glass)
B(x+w*k*.5,h*.5,z-d*.45,.062,h,.07,ink)
if(!modern){
B(x,h+.37,z+k*.68,w+.46,.129,1.59,roof,0,0,k*.445)
for(let i=-6;i<=6;i++)B(x+i*.239,h+.44,z+k*.68,.024,.023,1.56,0x69767a,0,0,k*.445)
}else{
B(x,h+.08,z,w+.33,.177,d+.34,ink)
B(x,h+.17,z,w+.23,.06,d+.24,0xb0b2aa)
}
}
if(!modern){B(x,h+.31,z,w,.615,1.45,roof);B(x,h+.73,z,w+.5,.105,.13,roof)}
else{for(let j=-1;j<(variant===2?2:0);j++){B(x+j*.72,h+.318,z,.69,.06,1.26,0x263e53,0,0,.14);B(x+j*.72,h+.362,z,.65,.026,.023,0x8cabb9)}}
for(let j=0;j<5;j++){B(x-1.33+j*.31,.36,z+1.67,.4,.51,.39,pick([0x4f763b,0x72994c,0x416940]),0,0,0,ball)}
}
block=null
}
for(let x of [-14.2,-10.32,-7.03,-3.16,.04,4.77])home(x,-6.19,2)
home(28.16,-10.3,2)
// 大通り（z=0）：高架へ上がる前の地面の部分だけ縁石を置く（昔の地面の道の板は、高架の下にもう一本の道があるように見えるのでやめた）
for(let k of [-1,1]){B(-18,.16,k*2,11,.22,.42,0xb1b0a7)}
for(let i=-20;i<=-15;i+=5){if(i===-15)continue;B(i,1.54,-2,.095,3,.095,0x686b65);B(i,3,-2,.075,.07,1,0x58534e);for(let z of [-2.38,-1.68])B(i+2.5,3.04,z,5,.017,.017,0x343332)}
// 海浜駅の反対側（対向の電車の線路）のホーム
// 2027-01-02 利用者：こっち側の 駅が ない → 北の ホーム（6両分）に 合わせて 西へ のばす（西はしは 踏切の 手前 x=-21.6）
{let Z=16.5,X0=-21.6,X1=7,XC=(X0+X1)/2,XL=X1-X0;B(XC,.28,Z,XL,.58,2.18,0x81817b);B(XC,.57,Z,XL,.1,2.22,0xbdb9ac);B(XC,.63,Z-.85,XL,.03,.17,0xf2c332)
for(let x=-20;x<=4;x+=2){B(x,1.45,Z+.45,.085,1.85,.085,0x435151);B(x,2.29,Z,.07,.1,2,0x50605b)}
B(-8,2.43,Z,24.5,.14,1.91,0x55787e);for(let x of [-9,-7,-15,-13,-19])B(x,.8,Z+.5,1.1,.16,.32,0x965d3c);for(let x of [-2.5,2.5])B(x,.8,Z+.5,1.1,.16,.32,0x965d3c)
sign('海 浜 駅',0,2.08,Z-1,2,.48,'#185349','#fff',scene,pi)}
for(let k of [1]){
let Z=13*k
// 6両がおさまるように、ホームを28にのばす
B(0,.28,Z-2*k,28.6,.58,2.18,0x81817b);B(0,.57,Z-2*k,28.6,.1,2.22,0xbdb9ac);B(0,.63,Z-1.15*k,28.5,.03,.17,0xf2c332)
for(let x=-6;x<=6;x+=2){B(x,1.45,Z-2.45*k,.085,1.85,.085,0x435151);B(x,2.29,Z-2*k,.07,.1,2,0x50605b)}
B(0,2.43,Z-2*k,12.5,.14,1.91,0x55787e)
for(let j=-40;j<=40;j++)B(j*.153,2.51,Z-2*k,.033,.04,1.94,0x7a9496)
sign(k>0?'海 浜 駅':'山 の 手 駅',0,2.08,Z-k,2,.48,'#185349','#fff',scene,k>0?0:pi)
for(let i=0;i<14;i++){let X=rand()*12-6,z=Z-k*(1.4+rand()*.7);B(X,.82,z,.105,.25,.09,pick([0xb14935,0xe8c451,0x30567a,0xeee9df]));B(X,1,z,.105,.12,.105,0xe0ae89,0,0,0,ball);B(X,1.036,z,.105,.056,.11,0x302824,0,0,0,ball);for(let j of [-.03,.03])B(X+j,.7,z,.036,.13,.045,0x253344)}
B(4*k,.7,Z+2.24*k,.08,1.4,.08,0x404038);B(4*k,1.42,Z+2.24*k,.45,.45,.08,0xffbe00,0,pi/4)
for(let x of [-7.6,7.6]){B(x,1,Z+k*2.31,.075,2,.075,0x434642);B(x,1.93,Z+k*2.31,.24,.65,.28,0x242b2c);B(x,2.09,Z+k*2.31,.27,.14,.14,0x3eff8f,0,0,0,ball)}
}
// Retaining walls beside the river
for(let k of [-1,1])for(let i=-18;i<18;i++){
B(12+k*4,-.53,i, .18,1.03,.976,0x8d8779)
}
// 町なかの川は北の橋の先まで石垣を続ける
for(let k of [-1,1])for(let i=-44;i<-18;i++)B(12+k*4,-.53,i,.18,1.03,.976,i%5?0x8d8779:0x857f72)
// 中央通りの下の岸：石の斜めの護岸（川の水ぎわから道の高さまで）
for(let i=-46;i>-150;i-=2){let c=hash2(i,7)<.5?0x9a958a:0x928d81;B(15.05,-.13,i,2.45,.12,2.02,c,0,.57);B(16.25,.42,i,.18,.08,2.02,0xb3ada0)}
const TLM=new T.MeshBasicMaterial({color:0xff3b23})
let cars=[]
// 連結器とほろ：車体とは別にして、となりの車両との間に毎回置き直す（カーブでは「く」の字に曲がる）
const JOINT=[];{const cm=new T.MeshStandardMaterial({color:0x292d2e,roughness:.6}),hm=new T.MeshStandardMaterial({color:0x2f3436,roughness:.9});for(let k=0;k<11;k++){let c=new T.Mesh(box,cm),h=new T.Mesh(box,hm);c.castShadow=h.castShadow=true;scene.add(c,h);JOINT.push([c,h])}}
const jA=new V(),jB=new V(),jC=new V(),jD=new V()
function joint(m,a,b,w,hh){m.visible=true;m.position.lerpVectors(a,b,.5);let d=b.clone().sub(a);m.scale.set(Math.max(.02,d.length()),hh,w);m.rotation.set(0,-Math.atan2(d.z,d.x),Math.atan2(d.y,Math.hypot(d.x,d.z)),'YXZ')}
// 車両の種類ごとに12両ぶん作っておき、えらんだ種類だけを見せる
const CARSETS={}
// 先頭の鼻：断面が角の丸い四角の形を、先へ行くほど低く細くつないだ一つの形（x:0→1 が先へ）
function noseGeo(pow,lift){const NU=18,NS=20,P=[],I=[];for(let a=0;a<=NU;a++){let u=a/NU,top=1-.93*Math.pow(u,pow),bot=lift*Math.pow(u,2.2),hw=.5*(1-.42*u*u),hh=(top-bot)/2,yc=(top+bot)/2,r=Math.min(hw,hh)*.55
for(let k=0;k<NS;k++){let t=k/NS*2*pi,c=Math.cos(t),sn=Math.sin(t),zz=Math.sign(c)*Math.min(hw,Math.abs(c)*hw*1.6),yy=Math.sign(sn)*Math.min(hh,Math.abs(sn)*hh*1.6)
let ex=hw-r,ey=hh-r;if(Math.abs(zz)>ex&&Math.abs(yy)>ey){let ang=Math.atan2(sn,c);zz=Math.sign(c)*ex+Math.cos(ang)*r;yy=Math.sign(sn)*ey+Math.sin(ang)*r}P.push(u,yc+yy,zz)}}
for(let a=0;a<NU;a++)for(let k=0;k<NS;k++){let i0=a*NS+k,i1=a*NS+(k+1)%NS,j0=i0+NS,j1=i1+NS;I.push(i0,j0,i1,i1,j0,j1)}
let tip=P.length/3;P.push(1,(1-.93+lift)/2,0);for(let k=0;k<NS;k++)I.push(NU*NS+k,tip,NU*NS+(k+1)%NS)
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
// 丸みのある前面：上下左右のふちが丸く、まん中がふくらんだ一枚の面。色は場所ごとに（白い枠・黒いガラス・銀の口・赤）
function capGeo(L,col){const NZ=170,NY=190,P=[],C=[],I=[],c=new T.Color()
for(let a=0;a<=NY;a++)for(let k=0;k<=NZ;k++){let v=a/NY,u=k/NZ*2-1,y=CAPY0+CAPH*v,z=u*capW(y);P.push(capX(L,y,z),y,z);c.set(col(y,z));C.push(c.r,c.g,c.b)}
for(let a=0;a<NY;a++)for(let k=0;k<NZ;k++){let i=a*(NZ+1)+k;I.push(i,i+NZ+1,i+1,i+1,i+NZ+1,i+NZ+2)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
// 前面は床の上（.45）から屋根のいちばん上（1.48）まで。屋根のところは屋根と同じに幅をせまく
// 横の赤い線：下は前、上へいくほど後ろへななめに上がり、屋根ぞいで横向きになる
// 運転席の横は白。その後ろに、下が前で上へいくほど後ろへななめに上がる赤い線
const ARC0=2.42,ARCD=.86,CABX=ARC0-ARCD,ARCY=.565,arcX=v=>ARC0+.01-.87*(.55*v+.45*(1-Math.sqrt(Math.max(0,1-v*v)))),CAPY0=.27,CAPH=1.21,capW=y=>{const sm=(a,b)=>{let t=Math.min(1,Math.max(0,(y-a)/(b-a)));return t*t*(3-2*t)};return .397-.027*sm(1.33,1.39)-.075*sm(1.42,1.47)}
// 顔は上ほど後ろへ傾いた斜面。顎とスカートも同じ面のまま下へ続き、下のふちで丸く後ろへまわる
const capLean=y=>.1*Math.max(0,(1.42-y)/.81)
const capX=(L,y,z)=>{let g=Math.pow(Math.max(0,1-Math.pow(Math.abs(z/capW(y)),2.6)),.38);return L*g*Math.pow(Math.max(0,1-Math.pow(Math.abs(2*(y-CAPY0)/CAPH-1),3)),.33)+capLean(y)*Math.pow(g,3)-capDent(y,z)}
// 顎とスカートのあいだの黒い帯と、まん中の四角い大きな口は、面をへこませる
const capDent=(y,z)=>{const st=(a,b,v)=>{let t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};let band=st(.46,.475,y)*(1-st(.52,.535,y)),mouth=st(.285,.305,y)*(1-st(.47,.49,y))*(1-st(.175,.195,Math.abs(z)));return .035*band+.07*mouth}
function buildSet(name,K){const set=[];CARSETS[name]=set
for(let i=0;i<12;i++){
let g=new T.Group();g.scale.set(CAR_L,CAR_H,CAR_W);set.push(g);scene.add(g);g.visible=false
// 台車は車体と別にして、カーブでは線路の向きに回す
const bog=[0,1].map(()=>{let q=new T.Group();q.scale.set(CAR_L,CAR_H,CAR_W);q.visible=false;scene.add(q);return q});g.userData.bog=bog
const bb=(X,x,y,z,w,h,d,c,rx=0,geo=box)=>B(x-X,y,z,w,h,d,c,0,0,rx,geo,bog[X<0?0:1])
const b=(x,y,z,w,h,d,c,rx=0,geo=box)=>B(x,y,z,w,h,d,c,0,0,rx,geo,g)
b(0,.45,0,4.96,.14,.67,0x384049);b(0,.93,0,4.88,.86,.79,K.body);if(K.capL&&(i===0||i===11)){let f0=i===0?1:-1;b(-.0075*f0,1.39,0,4.865,.1,.74,0xb3bdc2);b(-.0075*f0,1.455,0,4.865,.055,.59,0xc2c9c9)}else{b(0,1.39,0,4.85,.1,.74,0xb3bdc2);b(0,1.455,0,4.8,.055,.59,0xc2c9c9)}
for(let j of [-1,1]){
bb(1.67*j,1.67*j,.23,0,.91,.21,.6,0x262d31)
for(let X of [-.26,.26])bb(1.67*j,1.67*j+X,.14,0,.27,.68,.27,0x303233,pi/2,disk)
b(.58*j,.29,0,.97,.28,.56,0x434c4f)
b(.71*j,1.56,0,.98,.16,.55,0xa2a9aa)
for(let t=-5;t<=5;t++)b(.71*j+t*.072,1.65,0,.037,.013,.42,0x626c70)
let z=.4*j
if(K.band)b(0,.81,z,4.87,.154,.015,K.band);if(K.top){if(K.smile&&(i===0||i===11)){let f0=i===0?1:-1;b((CABX-2.435)/2*f0,1.308,z,CABX+2.435,.048,.017,K.top)}else b(0,1.308,z,4.87,.048,.017,K.top)};if(K.grad)for(let q=0;q<4;q++)b(-1.83+q*1.22,.81,z,1.22,.154,.015,K.grad[q])
if(K.plain){b(0,1.1,z,4.6,.2,.02,0x1b2a33);for(let X=-2.1;X<=2.15;X+=.42)b(X,1.1,z*1.03,.05,.21,.012,K.body);for(let X of [-2.15,2.15]){b(X,.9,z,.3,.66,.012,0x9aa1a0);b(X,1.02,z*1.02,.12,.22,.012,glass)}}
else for(let X of [-1.83,-.61,.61,1.83]){
b(X,.907,z,.399,.735,.012,0x787f7d);b(X,.915,z*1.012,.365,.7,.014,K.door||0xd2d7d6);b(X,.911,z*1.04,.013,.719,.01,0x414b4c)
for(let u of [-.088,.088])b(X+u,1.065,z*1.043,.139,.313,.012,glass)
if(K.band&&!K.door)b(X,.81,z*1.06,.36,.148,.013,K.band)}
if(!K.plain)for(let X of [-1.22,0,1.22]){b(X,1.074,z,.736,.383,.025,0x172c36);b(X,1.077,z*1.04,.68,.328,.01,[FACM.TWIN,0x3c5b68]);b(X,1.08,z*1.06,.022,.35,.012,0xaab4b2);b(X,1.201,z*1.062,.68,.034,.012,0x708b92)}
if(!K.plain)for(let X of [-2.215,2.215])b(X,1.07,z,.28,.36,.018,glass)
}
// Stainless-steel mouldings, bogie frames, suspension and side glazing
for(let j of [-1,1]){
if(!K.plain)for(let h of [.56,.59,.62,.65,1.26]){if(K.smile&&(i===0||i===11)){let f0=i===0?1:-1,e=CABX-.02;b((e-2.42)/2*f0,h,j*.405,e+2.42,.012,.014,0x929da2)}else b(0,h,j*.405,4.84,.012,.014,0x929da2)}
b(0,1.368,j*.381,4.8,.061,.055,0x90999c,j*.56)
b(0,.49,j*.382,4.85,.042,.055,0x939fa4)
for(let X of [-1.67,1.67]){
bb(X,X,.22,j*.35,.83,.085,.065,0x42484d)
for(let d of [-.26,.26]){
bb(X,X+d,.148,j*.37,.117,.04,.117,0x6f7778,pi/2,disk)
for(let t=0;t<4;t++)bb(X,X+d,.265+t*.033,j*.355,.125,.015,.083,0x788089)
}}
if(!K.plain)for(let X of [-1.22,0,1.22]){
b(X,.91,j*.425,.69,.025,.015,0x8a9699)
b(X,1.159,j*.425,.664,.05,.012,0x607880)
b(X,1.223,j*.425,.664,.026,.012,0x9eacaa)
}
if(!K.plain)for(let X of [-1.83,-.61,.61,1.83]){
b(X,.519,j*.422,.407,.027,.056,0x687477)
for(let d of [-.18,.18])b(X+d,.99,j*.421,.016,.51,.017,0x818b8f)
}
if(!K.plain){b(1.22,1.313,j*.415,.43,.103,.017,0x132529)
for(let l=-3;l<=3;l++)b(1.22+l*.049,1.313,j*.43,.03,.045,.012,0xffb265)}
}
if(i>0&&i<11){if(i%3===1){for(let j of [-.18,.18]){beam(new V(-1.94,1.5,j),new V(-1.5,1.86,j),.016,0x333b40,g);beam(new V(-1.5,1.86,j),new V(-1.86,2.23,j),.015,0x343a3d,g)}b(-1.86,2.23,0,.04,.025,.62,0x30393b);for(let k of [-1,1])b(-1.86,2.21,k*.33,.035,.02,.06,0x30393b,k*.5)}}
else{let f=i===0?1:-1
// 新幹線・特急は先頭を長い鼻に（だんだん低く細く）
if(K.nose){K.ng=K.ng||noseGeo(K.nosePow||1.3,K.lift||.12);B(2.44*f,.47,0,K.nose,.89,.79,K.body,f>0?0:pi,0,0,K.ng,g)
// 運転席の窓と、鼻の下の帯
{const Y=u=>.47+.89*(1-.93*Math.pow(u,K.nosePow||1.3)),u1=.08,u2=K.nose>1?.36:.5,x1=K.nose*u1,x2=K.nose*u2,y1=Y(u1),y2=Y(u2);B((2.44+(x1+x2)/2)*f,(y1+y2)/2+.018,0,Math.hypot(x2-x1,y2-y1),.02,.79*(1-.42*u2*u2)*.62,0x1b2a33,f>0?0:pi,Math.atan2(y2-y1,x2-x1),0,box,g)}
b((2.44+K.nose*.22)*f,.6,0,K.nose*.44,.07,.79*.985,K.band)}
if(!K.capL){b(2.451*f,.99,0,.048,.8,.784,K.face);b(2.483*f,1.05,0,.021,.333,.71,0x385966);b(2.49*f,.696,0,.037,.197,.79,K.fband);b(2.477*f,.515,0,.073,.152,.715,K.skirt||0xb9c1c0);if(K.fband2)b(2.492*f,.6,0,.038,.06,.79,K.fband2)}
// 前照灯と尾灯は両端に両方つけ、進む向きで切りかえる
g.userData.lamps={head:[],tail:[]};for(let j of [-.28,.28])for(let k of ['head','tail']){let m=new T.Mesh(box,k==='head'?lit:TLM);m.position.set((K.nose?2.47+K.nose*.97:K.capL?2.43+capX(K.capL,.58,.3)+.006:2.514)*f+(k==='tail'?.004*f:0),K.nose?.62:K.lampY||.833,K.nose?j*.55:K.lampY?j*1.12:j);if(K.capL)m.scale.set(.02,.032,.1);else m.scale.set(.025,.069,.123);g.add(m);g.userData.lamps[k].push(m)}
if(!K.capL){b(2.502*f,1.035,0,.018,.36,.027,0x16252b)
b(2.513*f,1.158,0,.018,.056,.693,0x5a7b87)
b(2.521*f,.982,0,.016,.015,.68,0x273a3d)
for(let j of [-1,1]){
beam(new V(2.528*f,.906,j*.053),new V(2.528*f,1.038,j*.252),.015,0x131e25,g)
b(2.504*f,.532,j*.279,.05,.094,.135,0x434a4b)
b(2.496*f,.432,j*.23,.05,.095,.255,0x939da3)
}
b(2.501*f,1.3,0,.02,.135,.6,0x0d171b)}
if(K.capL)for(let [zz,t] of [[.185,'各 停'],[-.165,'渋 谷']])sign(t,(2.43+capX(K.capL,1.31,zz)+.004)*f,1.31,zz*f,.2,.07,'#2a3540','#ffb060',g,f*pi/2);else sign(K.sign||'各 駅 停 車',2.516*f,1.304,0,.49,.133,'#111','#ffac57',g,f*pi/2)
// 東横線の新しい顔：白い枠に大きな黒いガラス、下のふちに銀の「笑った口」、その下は赤。先頭の側面も赤のグラデーション
if(K.smile){const WH=new T.Color(0xf3f3ef),RD=new T.Color(0xee5a58),BK=new T.Color(0x0c0f12),tc=new T.Color()
K.cg=K.cg||capGeo(K.capL,(y,z)=>{let sm=.668+.05*(z/.3)**2,az=Math.abs(z)
// 顎とスカートのあいだの黒いすき間（まん中ほど太い）
if(y>.465&&y<.53)return 0x111416
if(y>.29&&y<.48&&az<.19)return 0x111416
if(y<.6)return 0xee5a58
if(az<.33&&Math.abs(y-sm)<.014)return 0xe8ecee
if(az<.355&&y>.6&&y<1.385){if(y>1.27&&y<1.35&&(z>.06&&z<.31||z>-.31&&z<-.02))return 0x2a3540;if(y>.78&&y<1.25&&az<.33&&Math.abs(z-.1)>.018)return 0x1d2a35
// 黒いガラスの下は、外側へいくほど赤へぼける
let r=Math.min(1,Math.max(0,(.74-y)/.14))*Math.min(1,Math.max(0,(az-.12)/.2));return tc.copy(BK).lerp(RD,r).getHex()}
// 白い枠も、下は赤へ
let r=Math.min(1,Math.max(0,(.78-y)/.18));return tc.copy(WH).lerp(RD,r).getHex()})
K.cm=K.cm||new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.1});let cap=new T.Mesh(K.cg,K.cm);cap.position.x=2.43*f;cap.rotation.y=f>0?0:pi;cap.castShadow=true;g.add(cap)
// 赤い帯の下の黒いすき間と、大きく前に出たスカート（まん中は黒くくぼむ）
b(2.395*f,.33,0,.07,.13,.79,0xee5a58);b((2.43+capX(K.capL,.39,0)-.03)*f,.4,0,.06,.05,.09,0x2b3034);b((2.43+capX(K.capL,.39,0)-.06)*f,.4,0,.06,.09,.04,0x22262a)
// 運転席の横：上は白、下へいくほど赤のグラデーション。その後ろに、下から弧をえがいて屋根ぞいの赤い線へつながる線
if(!K.sg){const NX=40,NY=50,P=[],C=[],I=[],c=new T.Color(),W=new T.Color(0xf3f3ef),R=new T.Color(0xee5a58)
for(let a=0;a<=NY;a++)for(let k=0;k<=NX;k++){let v=a/NY,y=.47+.89*v,sv=Math.min(1,Math.max(0,(y-ARCY)/(1.31-ARCY))),xa=arcX(sv),x=xa+(2.432-xa)*k/NX,xn=k/NX,r=Math.pow(Math.min(1,Math.max(0,1-(x-xa)/.32)),1.6);c.copy(W).lerp(R,r*r*(3-2*r));P.push(x,y,0);C.push(c.r,c.g,c.b)}
for(let a=0;a<NY;a++)for(let k=0;k<NX;k++){let i=a*(NX+1)+k;I.push(i,i+1,i+NX+1,i+1,i+NX+2,i+NX+1)}
K.sg=new T.BufferGeometry();K.sg.setAttribute('position',new T.Float32BufferAttribute(P,3));K.sg.setAttribute('color',new T.Float32BufferAttribute(C,3));K.sg.setIndex(I);K.sg.computeVertexNormals()
K.sm=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.1,side:T.DoubleSide})}
for(let jj of [-1,1]){let sp=new T.Mesh(K.sg,K.sm);sp.position.z=jj*.4005;if(f<0){sp.scale.x=-1}g.add(sp)
if(!K.lg){const P=[],I=[],N=60,hw=.032;let pts=[];for(let k=0;k<=N;k++){let t=k/N,y=ARCY+(1.31-ARCY)*Math.sin(t*pi/2);pts.push([arcX((y-ARCY)/(1.31-ARCY)),y])}
pts.unshift([2.44,ARCY]);for(let k=0;k<pts.length;k++){let p0=pts[Math.max(0,k-1)],p1=pts[Math.min(pts.length-1,k+1)],dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;P.push(pts[k][0]+nx*hw,pts[k][1]+ny*hw,0,pts[k][0]-nx*hw,pts[k][1]-ny*hw,0);if(k)I.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k)}
K.lg=new T.BufferGeometry();K.lg.setAttribute('position',new T.Float32BufferAttribute(P,3));K.lg.setIndex(I);K.lg.computeVertexNormals();K.lm=new T.MeshStandardMaterial({color:0xee5a58,roughness:.4,side:T.DoubleSide})}
{let ln=new T.Mesh(K.lg,K.lm);ln.position.z=jj*.403;if(f<0)ln.scale.x=-1;g.add(ln)}
}}}
}
return set}
const G1=0x8fc31f,G2=0xb5d84a,R1=0xda0442,R2=0xe9557a,R3=0xf3a0b5
buildSet('std',{body:0xd3d8d6,band:stripe,top:stripe,face:0x182e38,fband:stripe})
// 山手線の新しい車両のイメージ：ステンレスに、黄緑の帯はドアのところで縦に。正面は黒に黄緑
buildSet('yamanote',{body:0xd3d8d6,door:G1,face:0x15191b,fband:G1,fband2:G2,skirt:0x2b3033})
// 東横線の新しいデザインのイメージ：白を基調に、路線色（赤）のグラデーションの線を側面と正面下部に
buildSet('toyoko',{capL:.22,body:0xa9b1b4,door:0xb3babd,top:0xee5a58,face:0xf3f3ef,fband:0xee5a58,skirt:0xee5a58,smile:1,lampY:.58})
// 新幹線のイメージ：白い車体に青い帯、長い鼻
// 新幹線（東海道新幹線 N700S がモデル）：丸い断面の車体を一枚のなめらかな面で作る。先頭は長い「翼」の形の鼻と、盛り上がった運転席。
// 白い車体に、窓の下の太い青と、その下の細い青。先頭では2本の青が鼻の横を下りて前照灯へ向かう
const SH={yc:.93,H:.51,W:.40,n:4.6,xs:.95,Ln:2.55,NV:110,BL:0x1d4f9c,WH:0xf4f5f2}
function shinRing(P,C,x,yc,H,W,n,bump,col,u,sh=0){const c=new T.Color()
for(let side of [1,-1])for(let k=side>0?0:1;k<=(side>0?SH.NV:SH.NV-1);k++){let v=side>0?k/SH.NV:1-k/SH.NV,t=(1-Math.cos(pi*v))/2,q=Math.abs(2*t-1),g=Math.pow(Math.max(0,1-Math.pow(q,n)),1/n),y=yc+H*(2*t-1),z=side*W*g*(1-.1*Math.max(0,(yc-y)/(H||1)))
let up=Math.max(0,2*t-1),qz=Math.abs(z/(W||1));y+=bump*Math.pow(up,2)*Math.pow(Math.max(0,1-(qz/.62)**2),2)
// 鼻の上：左右が翼のように盛り上がり（前照灯の入る所）、まん中は浅くくぼむ
if(sh)y+=sh*Math.pow(up,1.2)*(.085*Math.exp(-(((qz-.74)/.075)**2))-.03*Math.exp(-((qz/.32)**2)));P.push(x,y,z);c.set(col(x,y,z,u,W,yc,H));C.push(c.r,c.g,c.b)}}
// 鼻の形は、JR東海の公式資料（N700Sのデザイン発表・2017年）の真上とななめ前の絵の輪郭から決めた。
// 真上から見ると、先の近くまで車体とほぼ同じ幅で、先は幅の広い丸い形。横から見ると、低い先から運転席の丸い盛り上がりへ長くゆるやかに上がる
const SHTOP=[[0,1.44],[.12,1.4],[.3,1.2],[.5,1.06],[.7,.95],[.85,.88],[.95,.84],[1,.8]]
const shinTop=u=>{for(let k=1;k<SHTOP.length;k++)if(u<=SHTOP[k][0]){let [u0,y0]=SHTOP[k-1],[u1,y1]=SHTOP[k],t=(u-u0)/(u1-u0),m0=k>1?(y1-SHTOP[k-2][1])/(u1-SHTOP[k-2][0]):(y1-y0)/(u1-u0),m1=k<SHTOP.length-1?(SHTOP[k+1][1]-y0)/(SHTOP[k+1][0]-u0):(y1-y0)/(u1-u0),h=u1-u0
return (2*t**3-3*t*t+1)*y0+(t**3-2*t*t+t)*h*m0+(-2*t**3+3*t*t)*y1+(t**3-t*t)*h*m1}return SHTOP.at(-1)[1]}
function shinNose(u){const sm=(a,b,v)=>{let t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
let cw=Math.sqrt(Math.max(0,1-Math.max(0,(u-.74)/.26)**2.2)),ch=Math.sqrt(Math.max(0,1-Math.max(0,(u-.84)/.16)**2)),top=shinTop(u),bot=.42
top-=(top-bot)*.25*(1-ch);bot+=(top-bot)*.55*(1-ch)
return {x:SH.xs+SH.Ln*u,yc:(top+bot)/2,H:(top-bot)/2,W:SH.W*(1-.06*u)*cw,n:SH.n+1.2*sm(.3,.6,u),bump:.15*Math.exp(-(((u-.24)/.1)**2)),sh:sm(.3,.5,u)*(1-sm(.93,1,u))}}
// 青い帯は、断面の高さに対する位置で決める（鼻が低くなると、帯もいっしょに下がって横を走る）
const SHR=[(.905-.93)/.51,(.8-.93)/.51]
function shinCol(x,y,z,u,W,yc,H){let r=(y-yc)/(H||1),az=Math.abs(z)
// 運転席の窓（盛り上がりの前の面）
{let wu=(u-.23)/.13,wz=az/(.6*W);if(wu*wu+wz*wz<1&&r>.18)return 0x16212a}
// 青い帯：太い青は運転席の横で、前へ下りながら細くとがる（公式の「S」の形）。細い青はその手前で終わる
if(u<0&&Math.abs(r-SHR[0])<.1||u>=0&&u<.36&&Math.abs(r-(SHR[0]-1.1*u))<.1*(1-u/.36))return SH.BL
if(u<.04&&Math.abs(r-SHR[1])<.022)return SH.BL
if(u<0?y<.5:r<-.75)return 0x8c9295
return SH.WH}
function shinGeo(lead){const P=[],C=[],I=[],R=2*SH.NV;let n=0
const ring=(x,o,u)=>{shinRing(P,C,x,o.yc,o.H,o.W,o.n,o.bump,shinCol,u,o.sh||0);n++}
const body={yc:SH.yc,H:SH.H,W:SH.W,n:SH.n,bump:0}
ring(-2.44,body,-1);if(lead){ring(SH.xs,body,-1);for(let a=1;a<=150;a++){let u=a/150,o=shinNose(u);ring(o.x,o,u)}}else ring(2.44,body,-1)
for(let a=0;a<n-1;a++)for(let k=0;k<R;k++){let i0=a*R+k,i1=a*R+(k+1)%R,j0=i0+R,j1=i1+R;I.push(i0,j0,i1,i1,j0,j1)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
// 車体の横の面の位置（窓やドアの線を面にのせるため）
const shinZ=y=>{let t=(y-(SH.yc-SH.H))/(2*SH.H),q=Math.abs(2*t-1);return SH.W*Math.pow(1-Math.pow(q,SH.n),1/SH.n)*(1-.1*Math.max(0,(SH.yc-y)/SH.H))}
{const set=[];CARSETS.shin=set;const M=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.06}),GL=shinGeo(true),GM=shinGeo(false)
for(let i=0;i<12;i++){
let g=new T.Group();g.scale.set(CAR_L,CAR_H,CAR_W);set.push(g);scene.add(g);g.visible=false
const bog=[0,1].map(()=>{let q=new T.Group();q.scale.set(CAR_L,CAR_H,CAR_W);q.visible=false;scene.add(q);return q});g.userData.bog=bog
const bb=(X,x,y,z,w,h,d,c,rx=0,geo=box)=>B(x-X,y,z,w,h,d,c,0,0,rx,geo,bog[X<0?0:1])
const b=(x,y,z,w,h,d,c,rx=0,geo=box)=>B(x,y,z,w,h,d,c,0,0,rx,geo,g)
const lead=i===0||i===11,f=i===0?1:-1
let m=new T.Mesh(lead?GL:GM,M);m.castShadow=true;m.receiveShadow=true;if(lead&&f<0)m.rotation.y=pi;g.add(m)
// 車体の端のふた（連結面）と、床下の機器
if(lead)b(-2.425*f,.93,0,.03,1.0,.78,SH.WH);else for(let e of [-1,1])b(e*2.425,.93,0,.03,1.0,.78,SH.WH)
b(0,.38,0,4.5,.1,.62,0x2c3135)
for(let j of [-1,1]){
// 台車（車輪・枠）
bb(1.67*j,1.67*j,.23,0,.91,.21,.6,0x262d31);for(let X of [-.26,.26])bb(1.67*j,1.67*j+X,.14,0,.27,.68,.27,0x303233,pi/2,disk)
for(let k of [-1,1])bb(1.67*j,1.67*j,.22,k*.35,.83,.085,.065,0x42484d)
// 窓（小さな窓が1つずつ並ぶ）とドア
let zw=shinZ(1.04)+.004,zd=shinZ(.8)+.004,x0=lead?(f>0?-1.92:-(SH.xs-.3)):-1.92,x1=lead?(f>0?SH.xs-.3:1.92):1.92
for(let X=-1.92;X<=1.921;X+=.255)if(X>=Math.min(x0,x1)-.01&&X<=Math.max(x0,x1)+.01){b(X,1.04,j*zw,.16,.13,.012,0x1a2830);b(X,1.04,j*(zw+.002),.15,.02,.01,0x2d4450)}
for(let e of (lead?[-f]:[-1,1])){let X=e*2.16;b(X-.1,.86,j*zd,.012,.62,.01,0x8d9598);b(X+.1,.86,j*zd,.012,.62,.01,0x8d9598);b(X,1.17,j*shinZ(1.17),.21,.012,.01,0x8d9598);b(X,1.05,j*(zw-.001),.08,.13,.012,0x1a2830)}
// 乗務員用の小さなドア（運転席のうしろ）
if(lead){let X=(SH.xs-.12)*f;b(X-.07,.9,j*zd,.01,.5,.01,0x8d9598);b(X+.07,.9,j*zd,.01,.5,.01,0x8d9598)}}
// パンタグラフ（覆いつき）
if(!lead&&i%3===1){for(let k of [-1,1])b(-1.62,1.49,k*.27,.95,.1,.02,0xdfe2e0);for(let j of [-.18,.18]){beam(new V(-1.94,1.44,j),new V(-1.5,1.84,j),.016,0x333b40,g);beam(new V(-1.5,1.84,j),new V(-1.86,2.23,j),.015,0x343a3d,g)}b(-1.86,2.23,0,.04,.025,.62,0x30393b);for(let k of [-1,1])b(-1.86,2.21,k*.33,.035,.02,.06,0x30393b,k*.5)}
// 前照灯と尾灯：鼻の横、青い帯の行きつく所
if(lead){g.userData.lamps={head:[],tail:[]};for(let j of [-1,1]){let o2=shinNose(.86),q2=Math.pow(1-Math.pow(.78,o2.n),1/o2.n);b(o2.x*f,o2.yc+o2.H*q2*.85-.004,j*o2.W*.78,.32,.05,.11,0x4a545c);}
let o=shinNose(.88),qt=Math.pow(1-Math.pow(.78,o.n),1/o.n),b1=o.yc+o.H*qt*.85;for(let j of [-1,1])for(let k of ['head','tail']){let q=new T.Mesh(box,k==='head'?lit:TLM);q.position.set((o.x+.01+(k==='tail'?.004:0))*f,b1,j*o.W*.78);q.rotation.y=-j*.5*f;q.scale.set(.2,.035,.06);g.add(q);g.userData.lamps[k].push(q)}}
}}
// 特急のイメージ：白い車体に赤い帯、少し前に出た運転台
buildSet('ltd',{plain:1,lift:.05,body:0xf2f2ee,band:0xc8202b,top:0x2b3a44,door:0xf2f2ee,face:0xf2f2ee,fband:0xc8202b,skirt:0xd9dad6,nose:.6,nosePow:1.6,sign:'特　急'})
cars=CARSETS.toyoko
// Ground detail and fences
for(let k of [1]){
for(let i=-22;i<22;i++){
if(i< -8||i>=8&&i<16)continue
B(i,.24,k*16.4,.045,.56,.045,0xeeeecc)
for(let y of [.16,.44])B(i+.5,y,k*16.4,1,.03,.03,0xbabdb3)
for(let t=0;t<6;t++)B(i+rand(),.065,k*(16.8+rand()*1.2),.32,.22+rand()*.38,.38,pick([0x738c3c,0x637d30,0x839c48]),0,0,0,ball)
}}
for(let i=0;i<110;i++){
let x=rand()*77-38
if(x<8||x>16)B(x,-.55,19+rand()*.55,1.15,.7,.85,pick([0x8a8b7a,0x727365,0x9b9485]),rand()*3,rand()*.4,0,ball)
}
// Platform furniture, ticket kiosk and trackside safety equipment
for(let k of [1]){
let Z=11*k
for(let X of [-4.9,3.1]){
B(X,.86,Z,1.26,.088,.31,0x975939)
B(X,1.03,Z-.14*k,1.26,.29,.063,0xaf6845)
for(let i of [-.46,.46])B(X+i,.73,Z,.06,.23,.29,0x474343)
}
let x=5.38*k
B(x,1.17,Z,.75,1.13,.44,0xaf2424)
B(x,1.33,Z+.23*k,.67,.54,.018,0xeae9d9)
for(let i=0;i<6;i++)for(let j=0;j<3;j++)B(x-.263+.105*i,1.17+.16*j,Z+.25*k,.066,.115,.033,pick([0x276785,0xe34832,0xc89244,0x7ca23c]))
B(x,.8,Z+.23*k,.48,.112,.027,0x1d2428)
for(let x=-6;x<7;x+=2){
B(x+.66,2.28,Z,.93,.038,.098,lit)
B(x+.7,.634,Z+.71*k,.66,.014,.045,0xf4f1da)
}
for(let x of [-9.5,6.6]){
let z=15.73*k
B(x,.33,z,.51,.7,.42,0xa4a498);B(x,.71,z,.57,.06,.49,0x85867c)
for(let i=0;i<5;i++)B(x,.22+.044*i,z+.22*k,.34,.015,.02,0x555753)
}
}
// Narrow streets and zebra crossings
for(let x of [-17]){
B(x,.035,0,1.88,.112,18.6,0x696b69)
for(let z of [-1,1]){
for(let i=-4;i<=4;i++)B(x+i*.205,.111,z*2.46,.129,.017,.65,0xe1e1ce)
for(let i=0;i<3;i++)B(x,.104,z*(3.8+1.62*i),.036,.015,.8,0xf9f2d5)
}
}
for(let i=0;i<24;i++){
let x=-21+i*1.17;if(Math.abs(x+14)<2)continue
for(let k of [-1]){
B(x,.17,k*8.34,1.12,.31,.36,0x716b5d)
for(let j=0;j<4;j++)B(x-.46+j*.28,.43,k*8.34,.33,.28,.37,pick([0x496a37,0x61833c,0x6a953f]),0,0,0,ball)
}}
for(let i=0;i<320;i++){
let z=rand()*39-20,x=(rand()<.5?7.83:16.17)
B(x,-.48,z,.68,.87,.75,pick([0x78746a,0x777e73,0x626b65]),rand()*3,0,0,ball)
}
// Sea road crossing
const gates=[],red=[new T.MeshBasicMaterial(),new T.MeshBasicMaterial()]
const asphalt=0x515960,white=0xeee4c8,amber=0xffba16,black=0x191c1d
B(CX,.105,9.1,3.1,.24,18.2,asphalt)
B(CX,.219,CZ,3.4,.025,3.3,0x5c5146,-.23)
B(-21,.10,17.36,17,.27,1.78,asphalt)
// 交差点の舗装と、つながる道の高さの差をゆるい坂でつなぐ（段差をなくす）
B(CX,.078,18.925,2.5,.1,1.37,asphalt,0,0,.159);B(-11.85,.053,17.36,1.33,.1,1.78,asphalt,0,-.2);B(-29.8,.163,17.36,.62,.1,1.78,asphalt,0,.075)
for(let i=0;i<8;i++)if(Math.abs(-15-1.82*i-CX)>2.2)B(-15-1.82*i,.245,17.36,1,.016,.042,white)
for(let k of [-1,1]){
// 縁石と車止めは交差点の中を横切らない（南北の道のところで切る）
{let g=k>0?1.27:1.6;for(let [a,b] of [[-29.05,CX-g],[CX+g,-12.95]])B((a+b)/2,.29,17.36+k*.91,b-a,.18,.08,0xc8c9bb)}
for(let j=0;j<12;j++)if(Math.abs(-15-j*1.3-CX)>1.9)B(-15-j*1.3,.37,17.36+k*.91,.053,.34,.07,0x606864)
}
for(let j=0;j<6;j++){if(j===2||j===3)continue;if(j%2)pick([0])}
// 踏切の両わき：線路の柵と植え込み、電柱（以前の舗装の板はやめる）
{const r=lrng(-23.5,15.4);for(let [a,b] of [[-30.2,-25.3],[-21.7,-12.6]]){for(let x=a;x<=b;x+=.9){B(x,.32,15.55,.04,.48,.04,0x8e918f);if(x+.9<=b)for(let y of [.2,.46])B(x+.45,y,15.55,.9,.025,.025,0x9fa29a)}
for(let x=a+.3;x<b;x+=.55)if(r()<.8)B(x+(r()-.5)*.2,.1+r()*.05,16+r()*.2,.4+r()*.25,.3+r()*.2,.38,[fMat,[0x5f8a3e,0x6e9644,0x557d38][Math.floor(r()*3)]],r()*6,0,0,lump1)}
for(let x of [-29.6,-14.5]){B(x,1.5,16.2,.09,3,.09,0x8a8b84);B(x,2.85,16.2,.06,.06,.7,0x5a5c58);for(let t of [-.25,0,.25])B(x,2.9,16.2+t,.05,.06,.05,0xe8e6de)}}
B(-29,.08,15.7,2.64,.22,5.1,asphalt);for(let i=0;i<4;i++)B(-30.3+i*.86,.196,15.4,.035,.012,1.2,white)
for(let i=0;i<10;i++)if(Math.abs(i*1.73-CZ)>2)B(CX,.23,i*1.73,.044,.012,.84,white)
for(let k of [-1,1]){
for(let [z0,z1] of [[0,CZ-1.9],[CZ+1.9,16.3]])B(CX+1.38*k,.236,(z0+z1)/2,.053,.019,z1-z0,white)
let xx=CX-1.57*k,zz=CZ+k*2.02
B(CX,.24,zz+k*.55,2.74,.02,.11,white)
for(let j=0;j<11;j++)B(xx,.33+j*.162,zz,.107,.166,.107,j%2?black:amber)
for(let t of [-1,1]){
for(let i=-3;i<=3;i++)B(xx+i*.091,2.21+t*i*.091,zz,.135,.089,.105,i%2?black:amber,0,t*.785)
B(xx+t*.166,1.82,zz,.32,.32,.21,black,0,0,0,ball)
B(xx+t*.166,1.82,zz+k*.101,.209,.208,.071,red[t===1?0:1],0,0,0,ball)
}
let g=new T.Group();scene.add(g);g.position.set(xx,.81,zz);gates.push([g,k])
for(let j=0;j<17;j++)B(k*(j+.5)*.182,0,0,.184,.063,.065,j%2?black:amber,0,0,0,box,g)
B(xx,.51,zz,.31,.53,.29,amber)
}
// Road viaduct with two approach ramps
// The road climbs gradually from the river to a hillside beyond the tracks.
// 2027-01-02 利用者：線路を消したので 陸橋は いらない。大通りは 地面の 高さの まま 東へ のびる
function roadY(x){return .12}
for(let j=-13;j<59;j++){
markSeg([j,0],[j+1,0],3.44,[roadY(j),roadY(j+1)]);for(let i=j;i<=j+1;i++)for(let k=-2;k<=2;k++){let q=fIdx(i,k);if(q>=0&&roadY(i)>.35)HW[q]=1}
if(roadY(j)<.35)continue
let h=(roadY(j)+roadY(j+1))*.5,rot=Math.atan(roadY(j+1)-roadY(j))
// 上りはじめは地面の道の面（端の丸み・白線）より少しだけ上にして、それをかくす
h+=.035*(1-ss(.2,.5,h))
B(j+.5,h-.14,0,1.013,.28,3.44,asphalt,0,rot)
for(let k of [-1,1]){
B(j+.5,h+.12,k*1.696,1.015,.29,.097,0xb4b3a5,0,rot)
B(j+.5,h+.024,k*1.54,1.01,.025,.054,white,0,rot)
B(j+.5,h-.237,k*1.72,1.012,.094,.025,0x2e5b61,0,rot)
}
if(j%2===0)B(j+.5,h+.022,0,.84,.02,.05,white,0,rot)
if(j%4===1&&Math.abs(j-38)>3&&Math.abs(j-49)>3&&h>.55){B(j+.5,(h-.28)/2,0,.53,h-.18,1.36,0x999992);B(j+.5,h-.41,0,.56,.26,3.23,0xafafa4)}
}
// ===== 図鑑版：つながった道路、商店街、走る車、歩く人 =====
const ROADS=[
[[CX,17.4],[CX,0],2.5],[[CX,0],[CX,-18.55],2.4],
// 2027-01-02：大通りの北を 碁盤の目に 作り直し。東西の道は 川の 橋（-9.97・-18.55・-28.6・-37.3）に そろえる
[[CX,-9.97],[7.75,-9.97],1.9],[[16.25,-9.97],[61.5,-9.97],1.9],
[[CX,-18.55],[7.75,-18.55],3.1],[[16.25,-18.55],[61.5,-18.55],3.1],
[[-17,-28.6],[7.75,-28.6],2.0],[[16.25,-28.6],[61.5,-28.6],2.0],
[[-17,-37.3],[7.75,-37.3],2.0],[[16.25,-37.3],[61.5,-37.3],2.0],
[[-17,0],[-17,-37.3],1.9],[[-8,0],[-8,-37.3],1.9],[[.5,0],[.5,-37.3],1.9],
[[22,0],[22,-37.3],1.9],[[30.5,0],[30.5,-37.3],1.9],[[39,0],[39,-37.3],1.9],[[47.5,0],[47.5,-37.3],1.9],[[56,0],[56,-37.3],1.9],[[61.5,-28.6],[61.5,-37.3],1.9]]
// SWK：歩道（あとで、ほかの道を横切る所を切って横断歩道にする）。CW：横断歩道、JX：信号のある交差点
const ROAD_C=0x50575d,WALK_C=0xc3bfb3,XW=[],SWK=[],CW=[],JX=[],CZB=[]
// ROADS は決めた幅の面で描く（下の PATHS）。ラスターの骨格から二重に面を作らないよう、OTHR はつけない
MARKP=true
for(let [a,b,w] of ROADS){
markSeg(a,b,w,.08)
let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),ux=dx/L,uz=dz/L,nx=-uz,nz=ux,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
// 道の面は道路網のひと続きの面（下の焼きこみ）で描く。ここで平らな板を重ねると、少しずれて二重の道に見える
if(w>=2.3)for(let t=1.8;t<L-1.8;t+=1.3)B(a[0]+ux*t,.083,a[1]+uz*t,.6,.012,.06,white,ry)
if(w>=1.8){for(let k of [-1,1]){let o=w/2+.28;SWK.push({mx,mz,ux,uz,nx:nx*k,nz:nz*k,o,cw:w/2+.03,len:L-3.2,wid:.5,ry,walk:L>3.4})}
for(let e of [0,1])XW.push([a,b,e,w,ry,ux,uz,nx,nz,L])}}
MARKP=false
// 町の外へ：大通りの東の端から下りるスロープと、山をまわる道
const RAMP=(()=>{const p=[];for(let t=0;t<=1;t+=.1)p.push([58+3.5*Math.sin(t*pi/2),-4+4*Math.cos(t*pi/2)]);let x0=p.at(-1)[0];for(let z=-5;z>=-28.6;z-=1)p.push([x0,z])
let s=0;return p.map((q,i)=>{if(i)s+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);return [q[0],q[1],.12]})})()
// 大通りの 東の はしから 南へ まがる 道も 地面の 道（道路網の 面に 入れる）
MARKP=true;for(let i=0;i+1<RAMP.length;i++)markSeg([RAMP[i][0],RAMP[i][1]],[RAMP[i+1][0],RAMP[i+1][1]],3.44,.08);MARKP=false
// 道路は箱をつなぐのではなく、なめらかな一枚の帯（メッシュ）にする（ギザギザを出さない）
const STRIPS=new Map()
function stripQuad(a,b,c,d,col){let key=layer+':'+Math.floor(a[0]/48)+':'+Math.floor(a[2]/48);if(!STRIPS.has(key))STRIPS.set(key,{layer,P:[],C:[]});let S=STRIPS.get(key),cc=new T.Color(col)
for(let v of [a,c,b,b,c,d]){S.P.push(v[0],v[1],v[2]);S.C.push(cc.r,cc.g,cc.b)}}
const DASH=[],KEEP=new Uint8Array(FW*FH),stripHigh=(a,b)=>Math.max(a[2]-groundAt(a[0],a[1]),b[2]-groundAt(b[0],b[1]))>.45
function markKeep(x,z,w,d){for(let i=Math.floor(x-w/2);i<=Math.ceil(x+w/2);i++)for(let j=Math.floor(z-d/2);j<=Math.ceil(z+d/2);j++){let q=fIdx(i,j);if(q>=0)KEEP[q]=1}}
function roadStrip(pts,w,force=null){const n=pts.length,N=pts.map((p,i)=>{let a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [-dz/L,dx/L]})
const off=(i,o,dy)=>[pts[i][0]+N[i][0]*o,pts[i][2]+dy,pts[i][1]+N[i][1]*o]
let acc=0
for(let i=0;i<n-1;i++){let j=i+1
if(!(force&&force(pts[j]))&&!stripHigh(pts[i],pts[j])&&!(i>0&&stripHigh(pts[i-1],pts[i]))&&!(j<n-1&&stripHigh(pts[j],pts[j+1]))&&!(i>1&&stripHigh(pts[i-2],pts[i-1]))&&!(j<n-2&&stripHigh(pts[j+1],pts[j+2]))){let L=Math.hypot(pts[j][0]-pts[i][0],pts[j][1]-pts[i][1]);if(Math.floor(acc/1.3)%2===1)DASH.push([pts[i][0],pts[i][1],pts[j][0],pts[j][1]]);acc+=L;continue}
stripQuad(off(i,w/2,.04),off(i,-w/2,.04),off(j,w/2,.04),off(j,-w/2,.04),ROAD_C)
for(let k of [-1,1]){stripQuad(off(i,k*w/2,.04),off(i,k*w/2,-.14),off(j,k*w/2,.04),off(j,k*w/2,-.14),ROAD_C)
let e=k*(w/2-.12);stripQuad(off(i,e+.0225,.05),off(i,e-.0225,.05),off(j,e+.0225,.05),off(j,e-.0225,.05),white)
// 側溝（コンクリートのふち）
let gq=k*(w/2-.05);stripQuad(off(i,gq+.045,.046),off(i,gq-.045,.046),off(j,gq+.045,.046),off(j,gq-.045,.046),0x6a6d6a)}
let L=Math.hypot(pts[j][0]-pts[i][0],pts[j][1]-pts[i][1]);if(Math.floor(acc/1.3)%2===1)stripQuad(off(i,.03,.052),off(i,-.03,.052),off(j,.03,.052),off(j,-.03,.052),white)
acc+=L}}
const POLES=[]
function ribbon(pts,w,rails,force=null){
roadStrip(pts,w,force)
if(pts.length>1){let P=[],acc=3,side=hash2(pts[0][0],pts[0][1])<.5?-1:1;for(let i=0;i<pts.length-1;i++){let [x1,z1,y1]=pts[i],[x2,z2,y2]=pts[i+1],L=Math.hypot(x2-x1,z2-z1);if(L<1e-3)continue;let nx=-(z2-z1)/L,nz=(x2-x1)/L;for(let t=0;t<L;t+=.5){acc+=.5;if(acc<6.5)continue;acc=0;let x=x1+(x2-x1)*t/L,z=z1+(z2-z1)*t/L,y=y1+(y2-y1)*t/L;if(y-groundAt(x,z)>.5){if(P.length>1)POLES.push(P);P=[];continue}P.push([x+nx*side*(w/2+.35),z+nz*side*(w/2+.35)])}}if(P.length>1)POLES.push(P)}
for(let i=0;i<pts.length-1;i++){markSeg(pts[i],pts[i+1],w,[pts[i][2],pts[i+1][2]]);let [x1,z1,y1]=pts[i],[x2,z2,y2]=pts[i+1],L=Math.hypot(x2-x1,z2-z1),ry=-Math.atan2(z2-z1,x2-x1),rz=Math.atan2(y2-y1,L),mx=(x1+x2)/2,mz=(z1+z2)/2,my=(y1+y2)/2,nx=-(z2-z1)/L,nz=(x2-x1)/L,g=groundAt(mx,mz)
let high=my-g>.7
if(rails||high)for(let k of [-1,1]){B(mx+nx*(w/2+.05)*k,my+.2,mz+nz*(w/2+.05)*k,L+.02,.05,.05,0xdedcd3,ry,rz);if(i%2===0)B(x1+nx*(w/2+.05)*k,y1+.1,z1+nz*(w/2+.05)*k,.06,.28,.06,0x8d8d88)}
if(high&&i%5===0){B(mx,(my+g)/2-.15,mz,.5,my-g,.9,0x9a9890,ry);B(mx,my-.2,mz,.6,.22,w-.2,0x9a9890,ry)}}}
for(let [x,z,y] of RAMP)if(y>.35)for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){let q=fIdx(x+i,z+k);if(q>=0&&ROADR[q])HW[q]=1}
ribbon(OUTROAD,2.3,false)
for(let i=8;i<OUTROAD.length-8;i+=7){let [x,z,y,b]=OUTROAD[i],[x2,z2]=OUTROAD[i+1],L=Math.hypot(x2-x,z2-z),nx=-(z2-z)/L,nz=(x2-x)/L
if(b)continue;let k=(i/7)%2?1:-1,px=x+nx*1.65*k,pz=z+nz*1.65*k
if(i%21===0){B(px,y+.75,pz,.05,1.5,.05,0x6d6f6b);B(px,y+1.4,pz,.42,.42,.03,amber,-Math.atan2(nz,nx),pi/4)}}
// 海浜商店街：駅前から大通りまでの歩行者の通り
const SHOPS=['パン','やおや','さかなや','くすり','ほんや','はなや','おもちゃ','ラーメン','カフェ','とけい','くつや','おかし','ふくや','でんき','すし','ぶんぐ','たいやき','そば','めがね','クリーニング']
const AWN=[0xc8402f,0x2f7d5b,0x2a5f9e,0xe0a12a,0x8a3f8f,0xd06a2a,0x3f8f9a,0xb43a5a]
let shopN=0
function storefront(x,z,f,w){
// 店舗兼住宅：1階は店（ガラスの店先・シャッター箱・テント・看板）、2階は住まい（窓・手すり・室外機）。屋上と裏側も作る
let d=2.05,ty=shopN%3,fl=ty===2?3:2,FH=.92,h=.12+fl*FH,wall=pick([0xe8e0cf,0xd9cdb6,0xc9b49a,0xefe9dc,0xb9a48a,0xd4d0c4,0xe3d6c6]),aw=AWN[shopN%AWN.length],txt=SHOPS[shopN++%SHOPS.length],fz=z+f*d/2,bz=z-f*d/2,ink=0x3b3f42
const WP=ty===1?[PAT.siding,wall]:[PAT.tile,wall],frame=pick([0x3b3f42,0x8e918f,0x6e4e3c])
startBlock(x,z,1.4,h+.4)
B(x,.06,z,w,.12,d,0xbdb9ae)
// 1階（店）：奥にひっこんだ店先。柱・ガラス・入口・幅木
B(x,.12+FH/2,z-f*.1,w-.1,FH,d-.2,WP)
for(let k of [-1,1])B(x+k*(w/2-.07),.12+FH/2,fz-f*.06,.12,FH,.14,WP)
B(x,.5,fz-f*.1,w-.3,.66,.03,winMat('shop'))
for(let t=-1;t<=1;t+=2/3)B(x+t*(w-.3)/2,.5,fz-f*.085,.025,.66,.03,frame)
B(x,.84,fz-f*.085,w-.28,.03,.035,frame);B(x,.17,fz-f*.085,w-.28,.05,.04,ink)
let du=x+(hash2(x,z)<.5?-1:1)*(w/2-.45);B(du,.47,fz-f*.08,.4,.6,.035,0x2c3a40);B(du,.47,fz-f*.075,.02,.6,.04,frame)
// 商品の棚（店の中）とレジ台
DETL=true;for(let i=-1;i<=1;i++)B(x+i*(w-.6)/3,.3,fz-f*.45,(w-.6)/3.4,.34,.22,pick([0xc9a46a,0x8fb34c,0xd9583c,0xe8d9a0,0x7aa0c8]));B(x,.72,fz-f*.75,w*.7,.05,.05,0xfff4dc);DETL=false
// シャッター箱・テント・看板帯
B(x,.93,fz-f*.04,w-.2,.1,.12,0x8e918f)
B(x,.88,fz+f*.3,w-.06,.05,.62,aw,0,0,-f*.3)
for(let i=-3;i<=3;i+=2)B(x+i*(w-.1)/8,.885,fz+f*.3,(w-.1)/8,.052,.63,0xf3efe4,0,0,-f*.3)
B(x,1.17,fz+f*.02,w-.1,.32,.06,ty===1?0x5a4030:0xf4f0e6)
sign(txt,x,1.17,fz+f*.055,Math.min(w-.35,1.5),.26,'#'+new T.Color(aw).offsetHSL(0,0,-.12).getHexString(),'#fff',scene,f>0?0:pi)
// 2階より上（住まい）
for(let fi=1;fi<fl;fi++){let y0=.12+fi*FH
B(x,y0+FH/2,z,w-.08,FH,d,WP)
B(x,y0-.02,fz+f*.005,w-.06,.04,.03,0xbdb9ae)
let nw=w>1.9?2:1;for(let i=0;i<nw;i++){let u=x+(nw===1?0:(i-.5)*w*.46)
B(u,y0+.47,fz+f*.012,.62,.5,.03,winMat('home'));B(u,y0+.47,fz+f*.02,.03,.5,.03,frame);B(u,y0+.74,fz+f*.02,.68,.04,.04,frame);B(u,y0+.21,fz+f*.04,.7,.03,.08,0xe8e4da)
if(ty!==1&&i===0){B(u,y0+.3,fz+f*.15,.74,.03,.03,0x6e7478);for(let t=-.33;t<=.34;t+=.11)B(u+t,y0+.2,fz+f*.15,.015,.2,.015,0x6e7478)}}
B(x+(w/2-.25)*(hash2(z,x)<.5?1:-1),y0+.12,fz+f*.12,.3,.2,.12,0xe8e8e2)
// 裏：窓と勝手口
B(x-w*.2,y0+.5,bz-f*.012,.5,.4,.03,winMat('home'));B(x-w*.2,y0+.28,bz-f*.03,.56,.03,.06,0xe8e4da)}
B(x+w*.25,.42,bz-f*.012,.34,.6,.03,0x6e5a48);B(x-w*.2,.55,bz-f*.012,.4,.3,.03,winMat('home'));B(x-w*.15,.17,bz-f*.12,.3,.22,.14,0xe8e8e2)
// 裏の生活感：雨どい・ガスメーターと配管・ごみ箱・ケース・自転車・物置（近くで見るときだけ）
{DETL=true;let r=lrng(x,z),ex=x+w/2-.07;B(ex,h/2,bz-f*.04,.05,h,.05,0x8e918f);B(ex,.04,bz-f*.12,.07,.03,.14,0x8e918f)
B(x+w*.05,.56,bz-f*.035,.12,.16,.05,0xd8d6cc);B(x+w*.05,.3,bz-f*.03,.025,.36,.025,0xc8b26a)
let k=r();if(k<.7){let bx=x-w*.42;for(let t=0;t<(k<.35?2:1);t++){B(bx+t*.2,.14,bz-f*.18,.17,.26,.17,[0x2f5f8f,0x3f7a4a,0x55595c][Math.floor(r()*3)]);B(bx+t*.2,.28,bz-f*.18,.18,.03,.18,0x2b2f31)}}
if(r()<.45){let cx=x+w*.12,cc=[0xd9a02a,0xc0392b,0x2f6f9f][Math.floor(r()*3)];for(let t=0;t<2+Math.floor(r()*3);t++)B(cx+(t%2)*.21,.06+.11*Math.floor(t/2),bz-f*.2,.2,.1,.15,cc)}
if(r()<.4){let cx=x-w*.05,cz=bz-f*.22;for(let sd of [-.13,.13])B(cx+sd,.1,cz,.015,.18,.18,0x2b2f31,0,0,0,disk);B(cx,.17,cz,.27,.025,.02,[0xb8312a,0x2c5d9b,0xe8e6de][Math.floor(r()*3)],0,-.3);B(cx+.05,.22,cz,.08,.02,.05,0x2b2f31)}
if(r()<.3){let cx=x+w*.36;B(cx,.22,bz-f*.24,.42,.44,.32,[0xc9c4b0,0x9aa39a,0x8a7a62][Math.floor(r()*3)]);B(cx,.45,bz-f*.24,.47,.03,.37,0x6e7478)}
DETL=false}
// 屋根：看板建築の平らな屋根＋立ち上がり、または瓦の下屋つき切妻
if(ty===1){B(x,h+.02,z,w+.04,.04,d+.06,0x6e7478)
for(let k of [-1,1])B(x,h+.26,z+k*d*.26,w+.1,.035,d*.56,[PAT.kawara,0x4a5560],0,0,k*.62)
B(x,h+.47,z,w+.12,.06,.07,0x3f4a54);B(x,1.02,fz+f*.25,w+.06,.03,.5,[PAT.kawara,0x4a5560],0,0,-f*.35)}
else{B(x,h+.06,z,w+.02,.12,d+.02,0x8e918f);B(x,h+.16,fz-f*.02,w,.18,.04,WP);B(x,h+.16,bz+f*.02,w,.18,.04,WP)
if(hash2(x*3,z)<.5){B(x+w*.2,h+.3,z-f*.3,.32,.36,.32,0xd6d6d0,0,0,0,disk);B(x-w*.25,h+.2,z,.3,.18,.24,0xe8e8e2)}}
block=null}
{
const SZ=5.6
B(-7.6,.035,SZ,28.6,.07,1.7,0xcab59b)
for(let x=-21.5;x<6.6;x+=.6)B(x,.072,SZ,.03,.01,1.6,0xb39f86)
for(let k of [-1,1])B(-7.6,.075,SZ+k*.82,28.6,.02,.06,0xa8957c)
const SK=.72
let x=-21.75;while(x<6.3){let w=(2+rand()*.65)*SK;if(x+w>6.6)break;if(!(x<-15.8&&x+w>-18.2))storefront(x+w/2,4.75-1.03*SK,1,w/SK);x+=w+.03}
x=-21.75;while(x<6.3){let w=(2+rand()*.65)*SK;if(x+w>6.6)break;if(!(x<-1.2&&x+w>-4.9))storefront(x+w/2,6.45+1.03*SK,-1,w/SK);x+=w+.03}
// 商店街の入口（大通り側）
for(let k of [-1,1])B(-17+k*1.15,1.05,2.35,.12,2.1,.12,0x7a3b2e)
B(-17,2.15,2.35,2.6,.5,.16,0x7a3b2e)
sign('海浜商店街',-17,2.15,2.24,2.3,.4,'#7a3b2e','#fff',scene,pi)
// 駅の入口
B(-3.05,1,7.85,3.6,2,1.9,0xe4ddcd);B(-3.05,2.08,7.7,4,.16,2.3,0x185349)
B(-3.05,.8,6.88,1.9,1.4,.04,0x2b3c40)
sign('海 浜 駅',-3.05,1.68,6.86,1.9,.42,'#185349','#fff',scene,pi)
// 2027-01-02 利用者：商店街を 川の 東へ のばす（歩行者の 橋で つなぐ）。東口は 大通りから 入る
{const X0=16.6,X1=44,np=PLACES.length,nb=BUILDS.length
B((X0+X1)/2,.035,SZ,X1-X0,.07,1.7,0xcab59b)
for(let x=X0+.3;x<X1;x+=.6)B(x,.072,SZ,.03,.01,1.6,0xb39f86)
for(let k of [-1,1])B((X0+X1)/2,.075,SZ+k*.82,X1-X0,.02,.06,0xa8957c)
// 川を わたる 歩行者の 橋（床・手すり・橋脚）
B(11.6,.01,SZ,10,.14,1.9,0xcab59b);B(11.6,-.12,SZ,10,.16,1.7,0x8a8a84)
for(let k of [-1,1]){B(11.6,.36,SZ+k*.92,10,.04,.05,0x7a3b2e);for(let x=6.8;x<=16.4;x+=.6)B(x,.2,SZ+k*.92,.04,.3,.04,0x7a3b2e)}
for(let x of [9,12,15])B(x,-.5,SZ,.35,.9,1.2,0x9a9589)
let x=X0;while(x<X1-.4){let w=(2+rand()*.65)*SK;if(x+w>X1)break;if(!(x<31.3&&x+w>28.7))storefront(x+w/2,4.75-1.03*SK,1,w/SK);x+=w+.03}
x=X0;while(x<X1-.4){let w=(2+rand()*.65)*SK;if(x+w>X1)break;storefront(x+w/2,6.45+1.03*SK,-1,w/SK);x+=w+.03}
for(let k of [-1,1])B(30+k*1.15,1.05,2.35,.12,2.1,.12,0x7a3b2e)
B(30,2.15,2.35,2.6,.5,.16,0x7a3b2e)
sign('海浜商店街 東口',30,2.15,2.24,2.3,.4,'#7a3b2e','#fff',scene,pi)
for(let x=18;x<X1;x+=3.3)for(let k of [-1,1]){let z=SZ+k*.95;if(k<0&&Math.abs(x-30)<1.4)continue
B(x,.75,z,.05,1.5,.05,0x3f4a4c);for(let t of [-1,1])B(x+t*.16,1.38,z,.15,.15,.15,glow,0,0,0,ball);B(x,1.48,z,.4,.03,.03,0x3f4a4c)
B(x+.12,1.12,z,.2,.3,.01,AWN[Math.floor(rand()*AWN.length)])}
B(X1-.2,.6,SZ,.12,1.2,1.7,0x7a3b2e)
// 商店街の 店は 歩いて 行く 所：車の 道（路地）を 引かせない（引くと 店の 列を 横切って こわしてしまう）
PLACES.splice(np);for(let k=nb;k<BUILDS.length;k++)BUILDS[k].pl=null}
// 大通りの 川の東：道に 面して 店と 住まいを びっしり 並べる（北がわ、南がわは 商店街の 先）
{B(36.8,.07,-2.1,40.4,.12,.5,WALK_C)
let x=17;while(x<55){let w=(2+rand()*.65)*SK;if(x+w>55)break;storefront(x+w/2,-2.5-1.03*SK,1,w/SK);x+=w+.03}
x=44.6;while(x<56.5){let w=(2+rand()*.65)*SK;if(x+w>56.5)break;storefront(x+w/2,2.5+1.03*SK,-1,w/SK);x+=w+.03}}
// すずらん灯と旗
for(let x=-21;x<6.4;x+=3.3)for(let k of [-1,1]){let z=SZ+k*.95;if(Math.abs(x+17)<1.4||k<0&&Math.abs(x+3)<2)continue
B(x,.75,z,.05,1.5,.05,0x3f4a4c);for(let t of [-1,1])B(x+t*.16,1.38,z,.15,.15,.15,glow,0,0,0,ball);B(x,1.48,z,.4,.03,.03,0x3f4a4c)
B(x+.12,1.12,z,.2,.3,.01,AWN[Math.floor(rand()*AWN.length)])}
for(let i=0;i<6;i++){let X=-20+rand()*25;if(Math.abs(X+17)<1.5)continue;B(X,.22,SZ+(rand()<.5?.6:-.6),.5,.04,.12,0x2f3437);for(let t of [-1,1])B(X+t*.17,.14,SZ+(rand()<.5?.6:-.6),.02,.2,.2,0x2f3437,0,0,0,disk)}
B(5.2,.42,SZ-.75,.4,.84,.28,0xd93a2a);B(5.2,.5,SZ-.6,.3,.5,.02,0xf2f0e6)
}
// 大通りの歩道
for(let k of [-1,1])B(-18,.07,k*2.1,11,.12,.5,WALK_C)
// 南がわの歩道は 東の はしまで のばす（商店街の客が 東の町へ 歩いていく）
B(22.3,.07,2.1,69.6,.12,.5,WALK_C)
// ===== 図鑑版：新中央（ビル街）と新幹線 =====
const AV=[-43.5,-59.5,-75,-90].map(z=>z+CDZ),STX=[-20,-6,6.5,17.5,31,45,61.5],CITY_ROADS=[]
{
const road=(a,b,w)=>{CITY_ROADS.push([a,b,w]);markSeg(a,b,w,.08);let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),ux=dx/L,uz=dz/L,nx=-uz,nz=ux,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
B(mx,.03,mz,L+w,.1,w,ROAD_C,ry)
for(let t=1.8;t<L-1.8;t+=1.3)B(a[0]+ux*t,.083,a[1]+uz*t,.6,.012,.06,white,ry)
for(let k of [-1,1]){let o=w/2+.4;SWK.push({mx,mz,ux,uz,nx:nx*k,nz:nz*k,o,cw:w/2+.03,len:Math.max(.1,L-w-.2),wid:.8,ry,walk:true})}
for(let e of [0,1])for(let i=-3;i<=3;i++){let t=e?L-w/2-.9:w/2+.9,o=i*w/8;CZB.push([a[0]+ux*t+nx*o,a[1]+uz*t+nz*o,.9,w/14,ry,a[0]+ux*t,a[1]+uz*t])}
for(let t=3;t<L-2;t+=7)for(let k of [-1,1]){let o=w/2+.72;B(a[0]+ux*t+nx*o*k,.8,a[1]+uz*t+nz*o*k,.05,1.6,.05,0x5b6266);B(a[0]+ux*t+nx*(o-.25)*k,1.58,a[1]+uz*t+nz*(o-.25)*k,.5,.05,.12,0x5b6266);B(a[0]+ux*t+nx*(o-.45)*k,1.54,a[1]+uz*t+nz*(o-.45)*k,.18,.05,.1,glow)}
// 運河を越えるところは橋
if(Math.abs(dz)<.01&&Math.min(a[0],b[0])<8&&Math.max(a[0],b[0])>16){B(12,-.2,mz,8,.4,w+.6,0x8d8f8a);for(let k of [-1,1])B(12,.32,mz+k*(w/2+.25),8,.3,.08,0xdedcd3)}}
for(let z of AV)road([STX[0],z],[STX.at(-1),z],z===AV[0]?3.6:3.2)
for(let x of STX)road([x,AV[0]],[x,AV.at(-1)],x===STX[0]||x===STX.at(-1)?3.2:2.6)
}
// 建物ごとの乱数（全体の乱数の並びを変えないため、場所から作る）と、夜に灯る窓の材質
function lrng(x,z){let s=Math.floor(hash2(Math.round(x*13.7),Math.round(z*17.3))*2147483645)+1;return()=>(s=s*16807%2147483647)/2147483647}
function winR(k,r){let v=r();if(k==='office')return v<.42?WM.cool:v<.5?WM.warm:v<.75?WM.gA:WM.gB;return v<.22?WM.warm:v<.34?WM.warm2:v<.47?WM.cur:v<.56?WM.cur2:v<.8?WM.gA:WM.gB}
// 街のビル：種類ごとに形・色・窓・屋上をかえる（f=表の向き）
function cityBld(x,z,w,d,n,type,f=1){
const FH=.62,H=.5+n*FH,ink=0x2b3438,gl=()=>rand()<.1?glow:pick(facadeGlass),R=lrng(x,z),fz=z+f*d/2,bz=z-f*d/2,FR=0x8e959a
startBlock(x,z,Math.hypot(w,d)*.5,H+1)
B(x,.04,z,w+.34,.08,d+.34,0xc2bdb0)
const roof=(top,ww,dd)=>{const rc=[0x9c9a92,0x8a8d8c,0xa9a69c,0x7f8a86,0xb2aea2,0x6f7473][Math.floor(R()*6)];B(x,top+.06,z,ww+.04,.12,dd+.04,rc)
// 屋上をビルごとにちがえる：太陽光パネル・屋上緑化・ヘリポート・冷却塔・防水シートの継ぎ目
{const kind=R();DETL=true
if(n>=14&&ww>2&&dd>2&&kind<.35){let r=Math.min(ww,dd)*.34;B(x,top+.13,z,r*2,.02,r*2,0x4a4f52,0,0,0,disk);B(x,top+.14,z,r*1.6,.02,r*1.6,0xe8e6df,0,0,0,disk);B(x,top+.145,z,r*1.45,.02,r*1.45,0x4a4f52,0,0,0,disk);B(x-r*.22,top+.15,z,r*.1,.01,r*.7,0xf2f0ea);B(x+r*.22,top+.15,z,r*.1,.01,r*.7,0xf2f0ea);B(x,top+.15,z,r*.44,.01,r*.1,0xf2f0ea)}
else if(kind<.3&&ww>1.2){let cols=Math.max(2,Math.floor(ww*.45/.45)),rows=Math.max(1,Math.floor(dd*.35/.5));for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)B(x-ww*.22+i*.45,top+.2,z-dd*.25+j*.5,.4,.03,.42,0x2b3d55,0,0,.25)}
else if(kind<.5&&ww>1.2){B(x+ww*.15,top+.13,z+dd*.12,ww*.42,.03,dd*.38,0x6f9a48);for(let i=0;i<4;i++)B(x+ww*.15+(R()-.5)*ww*.34,top+.2,z+dd*.12+(R()-.5)*dd*.3,.22,.16,.22,0x4f7d3a,0,0,0,ball)}
else if(kind<.65&&n>=6){let cx=x-ww*.2,cz=z+dd*.22;B(cx,top+.35,cz,.7,.5,.7,0xd9dad4,0,0,0,disk);B(cx,top+.62,cz,.5,.06,.5,0x3a3f42,0,0,0,disk)}
else for(let t=-.3;t<=.3;t+=.3)B(x+t*ww,top+.125,z,.02,.005,dd*.95,0x7d7f7c)
DETL=false}
for(let k of [-1,1]){B(x+k*ww/2,top+.17,z,.05,.14,dd,0xd6d3ca);B(x,top+.17,z+k*dd/2,ww,.14,.05,0xd6d3ca)}
let m=Math.floor(rand()*4);for(let i=0;i<m;i++)B(x+(rand()-.5)*ww*.6,top+.24,z+(rand()-.5)*dd*.6,.32,.22,.26,0xb9bcb8)
if(rand()<.45)B(x-ww*.25,top+.42,z+dd*.2,.38,.5,.38,0x8f9aa0,0,0,0,disk)
if(n>9&&rand()<.5)B(x+ww*.2,top+.9,z-dd*.2,.04,1.6,.04,0x666b6e)
// 塔屋（階段とエレベーターの小屋・出入口の戸）、室外機の列、点検用の手すり
if(n>=3&&ww>1.4){let tx=x+(R()<.5?-1:1)*ww*.22,tz=z-f*dd*.18,tw=Math.min(1.1,ww*.3),td=Math.min(.9,dd*.32);B(tx,top+.47,tz,tw,.7,td,0xd2cec4);B(tx,top+.85,tz,tw+.08,.06,td+.08,0x9c9a92);B(tx,top+.36,tz+f*(td/2+.01),.24,.42,.02,0x4a5358)
DETL=true;B(tx+tw*.3,top+.62,tz+f*(td/2+.012),.2,.14,.02,winR('office',R));DETL=false}
DETL=true;let nu=2+Math.floor(R()*4),ux=x+(R()-.5)*ww*.3,uz=z+f*dd*.22;for(let i=0;i<nu;i++){let px=ux+(i-(nu-1)/2)*.34;B(px,top+.25,uz,.3,.22,.26,0xd9dad4);B(px,top+.365,uz,.2,.02,.2,0x3a3f42,0,0,0,disk)}
for(let t=-.5;t<=.5;t+=.25)for(let k of[-1,1]){B(x+t*ww*.96,top+.36,z+k*dd/2,.025,.26,.025,0xb9bcb8);B(x+k*ww/2,top+.36,z+t*dd*.96,.025,.26,.025,0xb9bcb8)}
for(let k of[-1,1]){B(x,top+.48,z+k*dd/2,ww,.025,.025,0xb9bcb8);B(x+k*ww/2,top+.48,z,.025,.025,dd,0xb9bcb8)};DETL=false}
// 入口：奥まったガラス戸・ロビーの明かり・ひさし・柱・ステップ・館名の板
const entry=(ex,ew)=>{B(ex,.3,fz+f*.015,ew,.56,.03,WM.shop);B(ex,.3,fz+f*.03,.03,.56,.04,FR);B(ex,.6,fz+f*.035,ew+.08,.05,.06,FR)
B(ex,.68,fz+f*.3,ew+.4,.06,.6,0xd6d3ca);B(ex,.035,fz+f*.3,ew+.2,.07,.52,0xb9b4a8)
DETL=true;for(let k of[-1,1])B(ex+k*(ew/2+.12),.33,fz+f*.56,.04,.66,.04,0x5b6266);B(ex+ew/2+.2,.42,fz+f*.025,.2,.1,.02,0xd8d4c8);B(ex,.66,fz+f*.58,ew*.5,.015,.03,glow);DETL=false}
// 横と裏の窓（枠とひさしの水切りつき）
const side=(s,cols,from=1,kind='office')=>{for(let i=from;i<n;i++){let y=.5+i*FH;for(let t=0;t<cols;t++){let u=((t+.5)/cols-.5)*d*.78;B(x+s*(w/2+.012),y,z+u,.02,.32,d*.78/cols*.6,winR(kind,R));DETL=true;B(x+s*(w/2+.03),y-.19,z+u,.05,.03,d*.78/cols*.66,0xd8d4c8);DETL=false}}}
const back=(cols,from=1,kind='office')=>{for(let i=from;i<n;i++){let y=.5+i*FH;for(let t=0;t<cols;t++){let u=((t+.5)/cols-.5)*w*.8;B(x+u,y,bz-f*.012,w*.8/cols*.62,.32,.02,winR(kind,R));DETL=true;B(x+u,y-.19,bz-f*.03,w*.8/cols*.68,.03,.05,0xd8d4c8);DETL=false}}}
// 裏の非常階段（鉄骨）：各階の踊り場と、ななめの階段、手すり
const fire=(sx)=>{let zz=bz-f*.28;for(let i=1;i<n;i++){let y=i*FH+.05;B(sx,y,zz,.62,.04,.5,0x6e7478);DETL=true;B(sx,y+.2,zz-f*.24,.62,.025,.025,0x6e7478);B(sx+(i%2?.31:-.31),y+.2,zz,.025,.025,.5,0x6e7478);DETL=false
B(sx,y-FH/2,zz+f*.1,.72,.035,.24,0x6e7478,0,(i%2?1:-1)*Math.atan2(FH,.6))}B(sx-.33,n*FH/2,zz-f*.24,.04,n*FH,.04,0x6e7478);B(sx+.33,n*FH/2,zz-f*.24,.04,n*FH,.04,0x6e7478)}
// 敷地：植え込み・自転車置き場
const lot=()=>{DETL=true;let px=x-f*(R()<.5?1:-1)*w*.32;B(px,.12,fz+f*.32,w*.24,.16,.22,0xbdb9ae);B(px,.26,fz+f*.32,w*.22,.16,.2,0x4c7a38,0,0,0,lump1)
if(R()<.6){let bx=x+(R()-.5)*w*.4;for(let i=0;i<4;i++)B(bx+i*.12,.1,bz-f*.18,.02,.14,.3,[0x2f5d8a,0xc8473a,0x3a3d42,0xe8e4da][Math.floor(R()*4)])}DETL=false}

if(type===0){// ガラスのオフィス
let c=pick([0x4f7488,0x3f6a72,0x5c7f95,0x46606f,0x6b8d8f]),m=pick([0xcfd4d4,0x9aa5aa,0xe3e0d8])
B(x,.38,z,w-.1,.76,d-.1,0x2d3d43);B(x,.8,z,w+.06,.08,d+.06,m)
B(x,.84+(H-.84)/2,z,w,H-.84,d,c)
for(let i=1;i<n;i++)B(x,.84+i*FH,z,w+.03,.05,d+.03,m)
for(let t=-2;t<=2;t++){B(x+t*w/5,.84+(H-.84)/2,z,.05,H-.84,d+.04,m);B(x,.84+(H-.84)/2,z+t*d/5,w+.04,H-.84,.05,m)}
for(let i=0;i<n;i++)if(rand()<.25)B(x+(rand()-.5)*w*.6,.84+i*FH+.3,z+f*(d/2+.02),w*.25,.36,.02,glow)
if(n>=16){let cw=w*.7,cd=d*.7;B(x,H+.6,z,cw,1.2,cd,c);for(let k of [-1,1])B(x+k*cw/2,H+.6,z,.05,1.2,cd+.04,m);roof(H+1.2,cw,cd);if(rand()<.5)B(x,H+2.6,z,.06,2.4,.06,0xd23a2a)}else roof(H,w,d)}
else if(type===1){// 横長窓のオフィス（コンクリート）
let c=pick([0xd9d4c8,0xcfcabd,0xb9b4a8,0xe4e0d6,0xa9aaa2])
B(x,H/2,z,w,H,d,c);B(x,.36,z+f*(d/2+.01),w*.9,.5,.04,0x33454b)
for(let i=1;i<n;i++){let y=.5+i*FH;B(x,y,z,w+.03,.3,d+.03,gl())}
roof(H,w,d)}
else if(type===2){// マンション：表にベランダ、手すり、横はタイル
let c=pick([0xf0ebdf,0xe7dccb,0xd8d0c2,0xeae6e0,0xc9b9a3]),rl=pick([0x8b969a,0xeeeeea,0x6c7378])
B(x,H/2,z,w,H,d,c)
for(let i=0;i<n;i++){let y=.5+i*FH
B(x,y,z+f*(d/2+.01),w*.86,.34,.03,gl())
if(i>0){B(x,y-.27,z+f*(d/2+.17),w*.96,.05,.34,c);B(x,y-.1,z+f*(d/2+.33),w*.96,.26,.03,rl)
for(let k of [-1,1])B(x+k*w*.24,y,z+f*(d/2+.17),.04,.5,.32,c)}
B(x+w*.5,y,z,.02,.26,d*.5,gl())}
roof(H,w,d);if(rand()<.6)B(x+w*.3,H+.35,z-d*.25,.5,.4,.4,0xc7c9c4)}
else if(type===3){// 雑居ビル：1階は店、たて看板、窓
let c=pick([0xe9e3d3,0xd8cbb8,0xc8c4bd,0xb8a48c,0xd9d2cc,0x9fa7a6]),aw=pick([0xc8483a,0x2f7d5b,0xe0a53a,0x3a6aa5,0x8c4fa0,0xe07a3a])
B(x,H/2,z,w,H,d,c)
B(x,.32,z+f*(d/2+.01),w*.92,.5,.03,0x9fc6cf);B(x,.66,z+f*(d/2+.2),w,.06,.42,aw);B(x,.6,z+f*(d/2+.4),w,.14,.03,aw)
for(let i=1;i<n;i++){let y=.5+i*FH;for(let t of [-1,1])B(x+t*w*.22,y,z+f*(d/2+.01),w*.3,.36,.03,gl())}
let sx=x+w*.5-.08;B(sx,.9+(H-1)/2,z+f*(d/2+.12),.07,H-1.1,.22,pick([0xf4f1e6,0xd8453b,0x2c6fb0,0xf2c230]))
for(let i=1;i<n;i++)B(sx+.04,.6+i*FH,z+f*(d/2+.12),.02,.2,.18,pick([0xd84a3a,0x3a7d5a,0x2c5ea8,0xe8b830]))
roof(H,w,d)}
else if(type===4){// ホテル：細長い窓の列と、上の帯
let c=pick([0xece6da,0xd6d9dc,0xc9b8a4]),bd=pick([0x8c3a2c,0x24495e,0x3d5a3c])
B(x,H/2,z,w,H,d,c)
for(let i=1;i<n;i++){let y=.5+i*FH;for(let t=-2;t<=2;t++){B(x+t*w/5.2,y,z+f*(d/2+.01),w/8,.34,.03,gl());B(x+t*w/5.2,y,z-f*(d/2+.01),w/8,.34,.03,gl())}}
B(x,H-.25,z,w+.06,.4,d+.06,bd);B(x,.4,z+f*(d/2+.25),w*.6,.08,.5,bd)
roof(H,w,d)}
else if(type===5){// 段々のビル：低い基壇の上に細いタワー
let c=pick([0x6e8794,0x8a8a84,0xb7b0a2,0x55707c]),m=pick([0xdedbd2,0xaab3b6]),nb=Math.min(3,n-1),Hb=.5+nb*FH,tw=w*.68,td=d*.68
B(x,Hb/2,z,w,Hb,d,m);for(let i=1;i<=nb;i++)B(x,.5+i*FH-.3,z,w+.03,.28,d+.03,gl())
B(x,Hb+(H-Hb)/2,z,tw,H-Hb,td,c);for(let i=nb+1;i<n;i++)B(x,.5+i*FH,z,tw+.03,.05,td+.03,m)
for(let k of [-1,1])B(x+k*tw/2,Hb+(H-Hb)/2,z,.06,H-Hb,td+.04,m)
roof(H,tw,td);B(x,Hb+.06,z,w,.06,d,0x8fa36a)}
else if(type===7){// 円筒のガラスタワー
let c=pick([0x557a8e,0x4a6c78,0x6d8f9c]),m=0xd8dcdc,r=Math.min(w,d)
B(x,.42,z,w,.84,d,0xd3cdbf);B(x,.42,z+f*(d/2+.01),w*.5,.6,.03,0x9fc6cf)
B(x,.84+(H-.84)/2,z,r*.92,H-.84,r*.92,c,0,0,0,disk)
for(let i=1;i<n;i++)B(x,.84+i*FH,z,r*.94,.05,r*.94,m,0,0,0,disk)
for(let t=0;t<8;t++){let a=t/8*6.283;B(x+Math.cos(a)*r*.46,.84+(H-.84)/2,z+Math.sin(a)*r*.46,.05,H-.84,.05,m)}
B(x,H+.1,z,r*.8,.2,r*.8,0xbdbdb5,0,0,0,disk);B(x,H+.5,z,r*.3,.6,r*.3,0x8f9493,0,0,0,disk)}
else{// 低い店舗（スーパー・コンビニ・駐車場つき）
let c=pick([0xf2efe6,0xe9e2d2,0xd5dbe0]),aw=pick([0x2f7d5b,0xd8453b,0x2c6fb0,0xe8a83a])
let h=.5+Math.min(n,2)*FH;B(x,h/2,z-f*d*.15,w,h,d*.7,c);B(x,.35,z+f*(d*.2+.01),w*.9,.45,.03,0x9fc6cf);B(x,h-.12,z+f*(d*.2+.03),w+.02,.2,.05,aw)
for(let k of [-1,1])B(x+k*w*.28,.12,z+f*(d*.38),.5,.18,.28,pick([0xd8d8d8,0x2c4a6e,0xb2392c,0xe7e0cf]))
roof(h,w,d*.7)}
// 種類ごとの作り込み
const ew=Math.min(1.3,w*.38)
if(type===0||type===1||type===5){entry(x+(type===5?0:(R()<.5?-1:1)*w*.2),ew);lot();if(type===1&&n>=4)fire(x+(R()<.5?-1:1)*w*.25)}
else if(type===7)entry(x,ew)
else if(type===2){entry(x+(R()<.5?-1:1)*w*.25,.6);side(-1,2,1,'home');lot()
// 裏は開放廊下：各階の床・腰壁・玄関の戸、はしに階段
for(let i=1;i<n;i++){let y=.5+i*FH;B(x,y-.29,bz-f*.18,w*.98,.05,.36,0xd8d4c8);B(x,y-.14,bz-f*.35,w*.98,.26,.04,0xe8e4da)
DETL=true;for(let t=-2;t<=2;t++)B(x+t*w*.19,y-.02,bz-f*.012,.16,.4,.02,0x5f6a70);DETL=false}
B(x+w/2-.35,H/2,bz-f*.3,.62,H,.5,0xd8d4c8);for(let i=1;i<n;i++)B(x+w/2-.35,.5+i*FH-.05,bz-f*.56,.5,.12,.02,winR('home',R))}
else if(type===3){side(1,2,1,'home');side(-1,2,1,'home');back(2,1,'home');fire(x-(R()<.5?-1:1)*w*.22)}
else if(type===4){side(1,2,1,'home');side(-1,2,1,'home');entry(x,ew);lot()}
else{B(x,.3,bz-f*.012,w*.35,.5,.02,0x8e918f);DETL=true;for(let y=.1;y<.56;y+=.08)B(x,y,bz-f*.022,w*.35,.015,.015,0x7a7d7b);DETL=false}
block=null}
// 高層ビル：ガラスの胴体に各階のスパンドレル（窓の帯）
function tallBuilding(x,z,w,d,n,st){if(n>=6||st%3===0){let t=n<6?[3,6,2][st%3]:[0,0,5,1,4,7,5][st%7];return cityBld(x,z,w,d,Math.round(n*1.12),t,hash2(x,z)<.5?1:-1)}
const FH=.72,top=.9+n*FH,pal=[[0x5d7a8c,0xd9dcdc],[0x3e5866,0xb9c2c6],[0x6f8a91,0xe6e1d6],[0x2f4450,0x9aa6ab],[0x8a7e70,0xd8cfbf],[0x4a6f7f,0xf0efe8],[0x7b8f86,0xcfd6cf]][st%7]
startBlock(x,z,Math.hypot(w,d)*.5,top)
B(x,.45,z,w,.9,d,0xd8d2c4);B(x,.42,z,w+.04,.56,d+.04,glass);B(x,.96,z,w+.34,.07,d+.34,pick([0x9a3b2e,0x2f6f5a,0x3a5f8f,0xc9a14a,0x555b60]))
let s=st%3===0?.86:1,tw=w*s,td=d*s
B(x,.9+n*FH/2,z,tw,n*FH,td,pal[0])
if(!SOFT)for(let i=1;i<=n;i++)B(x,.9+i*FH-.09,z,tw+.05,.14,td+.05,pal[1])
else B(x,.9+n*FH/2,z,tw+.04,n*FH*.3,td+.04,pal[1])
if(st%2&&!SOFT)for(let k of [-1,1]){B(x+k*tw*.5,.9+n*FH/2,z,.1,n*FH,td+.08,pal[1]);B(x,.9+n*FH/2,z+k*td*.5,tw+.08,n*FH,.1,pal[1])}
if(!SOFT)for(let i=0;i<n;i++)if(rand()<.2){let side=rand()<.5?1:-1;B(x+(rand()-.5)*tw*.5,.9+i*FH+.3,z+side*(td/2+.03),tw*.28,.42,.03,glow)}
B(x,top+.14,z,tw*.96,.28,td*.96,0xbdbdb5);B(x+tw*.18,top+.55,z-td*.1,tw*.36,.56,td*.32,0x8f9493)
if(n>17){B(x,top+.3,z,Math.min(tw,td)*.6,.04,Math.min(tw,td)*.6,0x41705c,0,0,0,disk);B(x,top+.32,z,Math.min(tw,td)*.25,.03,.06,white)}
if(n>22)B(x-tw*.25,top+1.4,z+td*.25,.06,2.4,.06,0xd23a2a)
block=null}
// 街区にビルを建てる（新幹線の駅に近いほど高い）。高架の下は低い店、駅前はあける
{const xs=STX,zs=[...AV,-99+CDZ]
for(let a=0;a<xs.length-1;a++)for(let b=0;b<zs.length-1;b++){
if(xs[a]===6.5)continue
let x0=xs[a]+(a?1.75:1.9),x1=xs[a+1]-1.75,z1=zs[b]-(b?1.95:2.1),z0=zs[b+1]+(b+1<AV.length?1.95:0),D=z1-z0
let rows=z0<SZ&&z1>SZ?[[z0,SZ-3.4,1],[SZ+3.4,z1,1]]:D>9?[[z0,z0+D/2-.1,0],[z0+D/2+.1,z1,0]]:[[z0,z1,0]]
for(let [ra,rb,low] of rows){let x=x0,d=rb-ra;if(d<1.6)continue
while(x<x1-2.2){let w=Math.min(x1-x,3+rand()*3.2);if(x1-x-w<2.4)w=x1-x;let cx=x+w/2,cz=(ra+rb)/2;x+=w+.22
if(Math.abs(cz-SZ)<9&&Math.abs(cx-SX)<13.5)continue
let dist=Math.hypot(cx-SX,cz-SZ)
if(!low&&rand()<.07){B(cx,.05,cz,w-.2,.1,d-.2,0x7ea35a);tree(cx,cz,.55,'b');continue}
let n=low?2+Math.floor(rand()*3):Math.round(Math.max(4,Math.min(30,31-dist*.32))*(.6+rand()*.6))
tallBuilding(cx,cz,w-.15,d-.15,n,Math.floor(rand()*7))}}}}
// 新幹線の高架・駅
const SHIN=[]
{
const tsw=x=>ss(SX-34,SX-25,x)*(1-ss(SX+25,SX+34,x))
const zt=(k,x)=>{let sg=k<2?-1:1;return SZ+sg*(1+(k%2?2*tsw(x):0))}
window.__shin={zt,tsw}
const XE=470,slab=0x9ea3a3,deck=0xb9bcb8
for(let x=SHIN_W;x<XE;x+=4){let X=x+2,wide=Math.abs(X-SX)<36,wd=wide?13.4:5.2
const SY=SYx(X),tl=Math.atan2(SYx(X+2)-SYx(X-2),4)
B(X,SY-.42,SZ,4.06,.5,wd,deck,0,tl)
for(let k of [-1,1])B(X,SY-.02,SZ+k*(wd/2-.1),4.06,.55,.18,0xd7d9d4,0,tl)
if((x%8===0||wide&&x%4===0)&&!nearShX(X)){let g=Math.max(SEA-1.2,groundAt(X,SZ)),h=SY-.67-g;if(h>.2){if(wide){let b0=block;block={parts:[]};PIERS.push([X,SZ,0,block,SY-.67,4,2]);for(let k of [-1,1])B(X,g+h/2,SZ+k*4.2,1,h,1.4,0xa9aca7);block=b0}else{let b0=block;block={parts:[]};PIERS.push([X,SZ,0,block,SY-.67,8,1]);B(X,g+h/2,SZ,1.1,h,3.2,0xa9aca7);block=b0}}}
if(x%12===0)for(let k of [-1,1]){let zz=SZ+k*(wd/2-.35),SY=SYx(X);B(X,SY+1.2,zz,.1,2.4,.1,0x6f777a);B(X,SY+2.3,zz-k*.9,.06,.06,1.9,0x6f777a)}}
// レール（駅の前後では外側の副本線に分かれる）
for(let k=0;k<4;k++){let x0=k%2?SX-35:SHIN_W,x1=k%2?SX+35:XE
for(let x=x0;x<x1;x+=1){let za=zt(k,x),zb=zt(k,x+1),L=Math.hypot(1,zb-za),ry=-Math.atan2(zb-za,1),mz=(za+zb)/2
if(k%2&&tsw(x+.5)<.002)continue
const SY=SYx(x+.5),tl=Math.atan2(SYx(x+1)-SYx(x),1)
B(x+.5,SY-.12,mz,L+.02,.1,.95,slab,ry,tl)
for(let r of [-1,1])B(x+.5,SY-.03,mz+r*.27,L+.02,.07,.06,0x8b8578,ry,tl)}}
// ホーム（両側の相対式）と屋根
for(let k of [-1,1]){let zc=SZ+k*4.47
B(SX,SY-.12,zc,50,.62,1.7,0xd8d2c2);B(SX,SY+.2,zc-k*.78,50,.02,.12,amber)
for(let x=SX-23;x<=SX+23;x+=4){B(x,SY+1.35,zc+k*.55,.12,2.3,.12,0x8c9497)}
B(SX,SY+2.55,zc+k*.1,50,.12,2.3,0xe8eae6);B(SX,SY+2.63,zc+k*.1,50,.06,1.2,0x9fb8c4)
for(let x=SX-20;x<=SX+20;x+=10)sign('新 中 央',x,SY+1.9,zc-k*.6,1.6,.4,'#1c3f6e','#fff',scene,k>0?pi:0)}
// 駅舎（高架下のコンコースとガラスの正面）
B(SX,1.6,SZ,24,3.2,10.6,0xe3e1da)
for(let k of [-1,1]){B(SX,1.6,SZ+k*5.32,22,2.6,.06,glass);for(let x=SX-11;x<=SX+11;x+=1.1)B(x,1.6,SZ+k*5.36,.06,2.7,.06,0xc5cbcf)
B(SX,3.35,SZ+k*5.6,25,.3,1.1,0x1c3f6e);sign('新 中 央 駅　Shin-Chuo',SX,3.35,SZ+k*6.17,9,.55,'#1c3f6e','#fff',scene,k>0?0:pi)}
// 駅前広場とバスのりば（北側）
B(SX,.06,AV[0]+3.2,30,.08,2.4,0xcdc6b6)
for(let x=SX-12;x<=SX+12;x+=6){B(x,.9,AV[0]+2.6,.08,1.7,.08,0x3e4a4f);B(x,1.78,AV[0]+3,1.6,.08,1.1,0xd9dcdc)}
// トンネルの入口（西の山）
{let x=SHIN_W,SY=SYx(SHIN_W);for(let k of [-1,1])B(x+.3,SY+1,SZ+k*2.9,1.4,3.4,.7,0x8e8a80);B(x+.3,SY+2.9,SZ,1.4,.9,6.5,0x8e8a80)
for(let j=0;j<=12;j++){let a=j*pi/12;B(x+.2,SY+.6+Math.sin(a)*1.9,SZ+Math.cos(a)*2.2,1,.4,.6,0xa9a395,a)}}
// 新幹線の電車（白に青い帯。会社のマークは描かない）。先頭と最後の車両は長い鼻
const SH_CARS=8,SH_L=5.95,MID=[],LEAD=[]
const body=(arr,x0,x1)=>{let L=x1-x0,c=(x0+x1)/2;arr.push([c,.62,0,L,.8,.8,0xf2f3f1,'b'],[c,.8,0,L-.05,.2,.82,0x23313b,'b'],[c,.5,0,L,.07,.81,0x1f4fa0,'b'],[c,.13,0,L-.3,.22,.6,0x3a3f43,'b'],[c,1.05,0,L-.3,.08,.5,0xd7dad8,'b'])}
body(MID,-SH_L/2+.03,SH_L/2-.03)
body(LEAD,-SH_L/2+.03,SH_L/2-1.75)
let nx=SH_L/2-1.75
for(let [o,l,h,w,y] of [[.25,.5,.76,.8,.6],[.75,.5,.6,.76,.52],[1.2,.45,.44,.68,.44],[1.55,.3,.3,.56,.37]])LEAD.push([nx+o,y,0,l,h,w,0xf2f3f1,'b'])
LEAD.push([nx+.35,.93,0,.55,.14,.56,0x23313b,'b'],[nx+.6,.5,0,1.2,.07,.79,0x1f4fa0,'b'],[SH_L/2-.05,.36,0,.36,.26,.5,0xf2f3f1,'s'])
MID.push([-1.5,1.18,0,.6,.12,.3,0x55595c,'b'])
const SHT=[{dir:1,x:SHIN_W-60,v:17,stop:true,plat:true,dwell:0,done:false},{dir:-1,x:XE+40,v:17,stop:false,plat:false,dwell:0,done:false}]
let nb=0,ns=0;for(let t=0;t<2;t++)for(let k=0;k<SH_CARS;k++)for(let p of (k===0||k===SH_CARS-1?LEAD:MID))p[7]==='b'?nb++:ns++
const shBox=new T.InstancedMesh(box,mat,nb),shBall=new T.InstancedMesh(ball,matPlain,ns)
{let ib=0,is=0;for(let t=0;t<2;t++)for(let k=0;k<SH_CARS;k++)for(let p of (k===0||k===SH_CARS-1?LEAD:MID)){let c=new T.Color(p[6]);if(p[7]==='b')shBox.setColorAt(ib++,c);else shBall.setColorAt(is++,c)}}
for(let m of [shBox,shBall]){m.castShadow=true;m.frustumCulled=false;m.userData.masks=[];if(!SOFT)scene.add(m)}
SHIN.push({SHT,zt,tsw,XE,MID,LEAD,SH_CARS,SH_L,shBox,shBall,SYx})
}
// ===== 走る車 =====
const vehicleMat=new T.MeshStandardMaterial({roughness:.45,metalness:.15}),cabinMat=new T.MeshStandardMaterial({color:0x22363f,roughness:.2,metalness:.3}),tyreMat=new T.MeshStandardMaterial({color:0x1d1f21,roughness:.9})
const routes=[],vehicles=[]
function route(pts,lane,speed){let P=pts.map(p=>p.length>2?p:[p[0],p[1],.08]),S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]));let r={P,S,L:S.at(-1),lane,speed,cross:[]}
for(let s=0;s<r.L;s+=.25){let p=routeAt(r,s);if(Math.abs(p[0]-CX)<1.2&&Math.abs(p[2]-CZ)<1.2&&!r.cross.some(c=>Math.abs(c-s)<4))r.cross.push(s)}
// 行き止まりで折り返す所（その場で180°向きを変えないよう、Uターンの弧で回る）
r.rev=[];let n=P.length,U=(a,b)=>{let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [dx/l,dz/l]},cl=Math.hypot(P[0][0]-P[n-1][0],P[0][1]-P[n-1][1])<.05
for(let i=cl?0:1;i<n-1;i++){let a=U(i?P[i-1]:P[n-2],P[i]),b=U(P[i],P[i+1]);if(a[0]*b[0]+a[1]*b[1]<-.9)r.rev.push({s:r.S[i],V:P[i],ux:a[0],uz:a[1]})}
routes.push(r);return r}
function routeAt(r,s){s=(s%r.L+r.L)%r.L;let a=0,b=r.S.length-1;while(b-a>1){let c=(a+b)>>1;if(r.S[c]<=s)a=c;else b=c}let t=(s-r.S[a])/Math.max(1e-6,r.S[b]-r.S[a]),p=r.P[a],q=r.P[b];return [p[0]+(q[0]-p[0])*t,p[2]+(q[2]-p[2])*t,p[1]+(q[1]-p[1])*t]}
const mainRoad=dir=>{let a=[];for(let x=-17;x<=58;x+=1)a.push([x,0,roadY(x)-.04]);return dir>0?a:a.reverse()}
const rampR=dir=>{let a=RAMP.map(([x,z,y])=>[x,z,y+.12]);return dir>0?a:a.reverse()}
const out=OUTROAD.map(([x,z,y])=>[x,z,y+.12])
route([[CX,0],[-17,0],[-17,-18.55],[CX,-18.55],[CX,0]],.5,3)
route([[-17,-9.97],[22,-9.97],[22,-18.55],[-17,-18.55],[-17,-9.97]],.48,3.2)
route([[CX,-9.97],[CX,17.4],[-13.5,17.4],[CX,17.4],[CX,-9.97],[-17,-9.97],[-17,-18.55],[CX,-18.55],[CX,-9.97]],.5,2.8)
route([...mainRoad(1),...rampR(1),[16.25,-28.6],[61.5,-28.6],...rampR(-1),...mainRoad(-1)],.62,4.2)
route([[-8,-18.55],[-8,-37.3],[.5,-37.3],[.5,-18.55],[-8,-18.55]],.45,2.6)
route([[22,-18.55],[22,-37.3],[47.5,-37.3],[47.5,-18.55],[22,-18.55]],.42,2.6)
route([[30.5,-9.97],[56,-9.97],[56,-28.6],[30.5,-28.6],[30.5,-9.97]],.36,2.2)
// 新中央の街の中をまわる車
for(let L of [[[-20,-43.5],[61.5,-43.5],[61.5,-59.5],[-20,-59.5],[-20,-43.5]],[[-6,-59.5],[45,-59.5],[45,-75],[-6,-75],[-6,-59.5]],[[6.5,-43.5],[6.5,-90],[17.5,-90],[17.5,-43.5],[6.5,-43.5]],
[[-20,-75],[61.5,-75],[61.5,-90],[-20,-90],[-20,-75]],[[31,-43.5],[31,-90],[45,-90],[45,-43.5],[31,-43.5]],[[-20,-59.5],[-6,-59.5],[-6,-90],[-20,-90],[-20,-59.5]],[[17.5,-59.5],[61.5,-59.5],[61.5,-75],[17.5,-75],[17.5,-59.5]],
[[61.5,-43.5],[-20,-43.5],[-20,-90],[61.5,-90],[61.5,-43.5]],[[45,-59.5],[-20,-59.5],[-20,-75],[45,-75],[45,-59.5]]])route(L.map(([x,z])=>[x,z+CDZ]),.55,3.4)
const CAR_COLS=[0xf4f2ea,0xd9dcdd,0x2d3133,0xb8312a,0x2c5d9b,0x6d7a80,0xe0b23a,0x3f6e4c,0xf4f2ea,0x8b8f93]
{// 車の数（道ごと）。にぎやかになるよう、はじめの3倍
const per=[4,5,4,12,3,3,2,10,8,7,9,7,6,8,9,8].map(n=>n*3);routes.forEach((r,i)=>{for(let k=0;k<per[i];k++){let bus=(i===1||i===3||i>=7&&i%2)&&k===0,truck=!bus&&rand()<.12,taxi=i>=7&&!bus&&!truck&&rand()<.3
vehicles.push({r,s:r.L*k/per[i]+rand()*Math.min(2,r.L/per[i]*.4),v:0,len:bus?2.6:truck?1.55:1.05,hgt:bus?.68:truck?.55:.36,wid:bus?.58:truck?.5:.44,col:bus?pick([0x2f8f6f,0xe6a52e]):truck?0xe9e6dc:taxi?0xf2c230:pick(CAR_COLS),bus,truck,wait:0})}})}
const TAIL0=new T.Color(0x6a1410),TAIL1=new T.Color(0xff2a1a)
let NV,vHead,vTail,vInd,VM,vWheel
// 車の形：横から見た輪郭（m 単位、実物の大きさ）を、角を丸めて押し出す。乗用車・バス・トラックで形を分ける
function vShape(pts,depth,bev){const sh=new T.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let k=1;k<pts.length;k++)sh.lineTo(pts[k][0],pts[k][1])
const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});g.translate(0,0,-depth/2);g.computeVertexNormals();return g}
// 車体の下に、車輪の入る半円のくぼみ（前から後ろへ）
function archLine(wh,r,y){let o=[];for(let w of [...wh].sort((p,q)=>q-p)){o.push([w+r,y]);for(let k=1;k<7;k++){let t=k/7*pi;o.push([w+Math.cos(t)*r,y+Math.sin(t)*r*.92])}o.push([w-r,y])}return o}
const VG={
car:{L:4.5,W:1.75,body:vShape([[-2.25,.32],[-2.25,.82],[-2.1,.95],[-1.2,.99],[.9,.93],[1.95,.8],[2.25,.6],[2.25,.34],[2.12,.2],...archLine([1.38,-1.38],.4,.2),[-2.15,.2]],1.62,.06),
 glass:vShape([[-1.22,.96],[-.6,1.36],[.22,1.4],[.98,.92]],1.42,.04),roof:vShape([[-.66,1.34],[.27,1.38],[.25,1.45],[-.6,1.42]],1.38,.03),wh:[1.38,-1.38],wr:.33,wy:.33,lamp:.72},
bus:{L:12,W:2.5,body:vShape([[-6,.45],[-6,3.0],[-5.85,3.15],[5.85,3.15],[6,3.0],[6,.45],[5.9,.3],...archLine([4.2,-3.6],.6,.3),[-5.9,.3]],2.36,.07),
 glass:vShape([[-5.7,1.55],[-5.7,2.6],[5.6,2.6],[6.03,2.75],[6.03,1.2],[5.7,1.2],[5.7,1.55]],2.5,.02),stripe:1,roof:null,wh:[4.2,-3.6],wr:.5,wy:.5,lamp:.75},
truck:{L:7,W:2.3,body:vShape([[1.5,.55],[1.5,2.55],[2.6,2.6],[3.4,2.0],[3.5,.55],[3.4,.4],...archLine([2.5],.55,.4),[1.5,.4]],2.16,.07),
 glass:vShape([[2.65,1.55],[2.62,2.45],[3.32,1.95],[3.4,1.55]],2.2,.02),roof:vShape([[-3.5,.8],[-3.5,3.0],[1.4,3.0],[1.4,.8]],2.2,.03),wh:[2.5,-1.6,-2.6],wr:.5,wy:.5,lamp:.7}}
const vKind=c=>c.bus?'bus':c.truck?'truck':'car'
function initVehicles(){NV=vehicles.length;VM={}
const boxMat=new T.MeshStandardMaterial({color:0xeceae3,roughness:.6})
// 種類ごとに、その種類の車の数だけ用意する（ほかの種類の形を重ねて持たない）
for(let k of ['car','bus','truck']){let G=VG[k],list=vehicles.filter(c=>vKind(c)===k),n=Math.max(1,list.length);list.forEach((c,j)=>c.vi=j);VM[k]={body:new T.InstancedMesh(G.body,vehicleMat,n),glass:new T.InstancedMesh(G.glass,cabinMat,n),roof:G.roof?new T.InstancedMesh(G.roof,k==='truck'?boxMat:vehicleMat,n):null}
list.forEach(c=>{VM[k].body.setColorAt(c.vi,new T.Color(c.col));if(VM[k].roof&&k!=='truck')VM[k].roof.setColorAt(c.vi,new T.Color(c.col))})}
// 車輪（黒いタイヤ）
const wg=new T.CylinderGeometry(1,1,1,10);wg.rotateX(pi/2);vWheel=new T.InstancedMesh(wg,tyreMat,NV*6)
// ライト：前は白いヘッドライト、後ろは赤いランプ（ブレーキで明るくなる）、曲がる前はウインカーが点滅
vHead=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xfff4d6}),NV*2);vTail=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xffffff}),NV*2);vInd=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xffa21a}),NV*2)
for(let i=0;i<NV*2;i++)vTail.setColorAt(i,TAIL0)
for(let m of [vHead,vTail,vInd]){m.frustumCulled=false;m.userData.masks=[];if(!SOFT)scene.add(m)}
for(let m of [vWheel,...Object.values(VM).flatMap(o=>[o.body,o.glass,o.roof]).filter(Boolean)]){m.castShadow=true;m.frustumCulled=false;m.userData.masks=[];if(!SOFT)scene.add(m)}}
// ===== 歩く人 =====
const walks=[]
for(let [a,b,w] of ROADS){if(w<1.8)continue;let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<6)continue;let nx=-dz/L,nz=dx/L,o=w/2+.28
for(let k of [-1,1])walks.push([a[0]+dx/L*1.7+nx*o*k,a[1]+dz/L*1.7+nz*o*k,b[0]-dx/L*1.7+nx*o*k,b[1]-dz/L*1.7+nz*o*k,.13])}
for(let k of [-1,1])walks.push([-22.6,k*2.1,-5,k*2.1,.13])
for(let [a,b,w] of CITY_ROADS){let dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<5)continue;let nx=-dz/L,nz=dx/L,o=w/2+.4,e=w/2+1
for(let k of [-1,1])walks.push([a[0]+dx/L*e+nx*o*k,a[1]+dz/L*e+nz*o*k,b[0]-dx/L*e+nx*o*k,b[1]-dz/L*e+nz*o*k,.13,1])}
for(let k of [-1,1])walks.push([SX-22,SZ+k*4.55,SX+22,SZ+k*4.55,SY+.19,1],[SX-22,SZ+k*4.95,SX+22,SZ+k*4.95,SY+.19,1])
walks.push([SX-14,AV[0]+3.2,SX+14,AV[0]+3.2,.12,1],[SX-14,AV[0]+3.6,SX+14,AV[0]+3.6,.12,1])
walks.push([27,32.7,37.3,32.7,.09],[42,32.7,55,32.7,.09],[150,143,190,143,.05],[150,145.2,190,145.2,.05],[-9.5,-27.1,7.6,-27.1,.05])
const people=[];{let total=walks.reduce((s,w)=>s+Math.hypot(w[2]-w[0],w[3]-w[1]),0)
for(let w of walks){let L=Math.hypot(w[2]-w[0],w[3]-w[1]),n=w[5]?Math.round(L/1.15*3):Math.max(1,Math.round(L/total*450*(w[4]===.08?2.2:1)));for(let k=0;k<n;k++)people.push({w,L,u:rand()*L,d:rand()<.5?1:-1,sp:w[5]?.9+rand()*.5:.45+rand()*.3,ph:rand()*6,off:(rand()-.5)*.3,pause:0,sc:rand()<.12?.7+rand()*.08:.9+rand()*.2,hair:pick([0x1c1712,0x2a211a,0x3b2c20,0x5a4535,0x8a8580,0x1c1712]),skin:pick([0xe8c3a0,0xd7a982,0xc28f6b,0xf0d0b0]),top:pick([0xd9483b,0x3a6ea5,0xf0e6d2,0x4f8a4f,0xe3b23c,0x8f5aa0,0x2d3a4a,0xe88fa4,0x6b6f72]),leg:pick([0x2e3846,0x4a4038,0x31343a,0x6a5a48])})}}
// 2027-01-02 利用者：商店街の客は 商店街の中に ずっと いるのではなく、駅や 東の町から 来て、店に 寄り、また 駅や 町へ 行く
const SHOPW={w:[0,0,1,0,.08]}
function shopTrip(p){const lz=5.2+rand()*.8,Y=.08,S=.13,door=[[-3.05,7.35,Y],[-3.05,lz,Y]],g=rand()<.6?30:-17,east=[[55,2.1,S],[g,2.1,S],[g,3.2,Y],[g,lz,Y]]
const browse=(a,b)=>{let o=[[a,lz,Y]];if(rand()<.55)o.push([rand()<.55?43.4:-21.2,lz,Y]);o.push([b,lz,Y]);return o}
let t=rand(),P
if(t<.36)P=[...door,...browse(-3.05,g).slice(1),...[...east].reverse().slice(1)]            // 駅から 来て、店に 寄り、東の町へ
else if(t<.72)P=[...east,...browse(g,-3.05).slice(1),...[...door].reverse().slice(1)]       // 東の町から 来て、店に 寄り、駅へ
else if(t<.88)P=[...east,...browse(g,g).slice(1),...[...east].reverse().slice(1)]         // 東の町から 買い物に 来て、また 町へ 帰る
else P=[...door,...browse(-3.05,-3.05).slice(1),...[...door].reverse().slice(1)]            // 電車で 来て、買い物をして、また 電車で
P=P.filter((q,i)=>!i||Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1])>.05)
p.P=P;p.k=0;p.u=0;p.gone=0;p.pause=0}
for(let n=0;n<140;n++){const p={trip:true,w:SHOPW.w,L:1,d:1,sp:.45+rand()*.3,ph:rand()*6,off:(rand()-.5)*.3,pause:0,sc:rand()<.12?.7+rand()*.08:.9+rand()*.2,hair:pick([0x1c1712,0x2a211a,0x3b2c20,0x5a4535,0x8a8580,0x1c1712]),skin:pick([0xe8c3a0,0xd7a982,0xc28f6b,0xf0d0b0]),top:pick([0xd9483b,0x3a6ea5,0xf0e6d2,0x4f8a4f,0xe3b23c,0x8f5aa0,0x2d3a4a,0xe88fa4,0x6b6f72]),leg:pick([0x2e3846,0x4a4038,0x31343a,0x6a5a48])}
shopTrip(p);p.k=Math.floor(rand()*(p.P.length-1));p.u=rand()*Math.hypot(p.P[p.k+1][0]-p.P[p.k][0],p.P[p.k+1][1]-p.P[p.k][1]);people.push(p)}
// 歩道が建物や水にかかる所は歩かせない：通れるいちばん長い区間だけを使う（最初の描画のときに決める）
const RAILFN={}
// 踏切の中（遮断機と遮断機のあいだ）か。海岸通り踏切は 'M'、道路網の踏切は XS の番号
function xZone(x,z){if(Math.abs(x-CX)<3&&Math.abs(z-CZ)<2.55)return 'M';for(let k=0;k<XS.length;k++){let o=XS[k];if((o.x-x)**2+(o.z-z)**2<(o.half+.55)**2)return k}return null}
// 線路の上（地面と同じ高さ・築堤・切り通し）か。高架の下・トンネルの上は ふくめない
function onRail(x,z){if(!RAILFN.near)return false;let R=RAILFN.near(x,z);if(!R||(R[0]-x)**2+(R[1]-z)**2>1.2*1.2)return false;let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS);return RAILFN.kind(cj*GNX+ci)!==0}
// 人は 踏切でしか 線路を わたらない。線路わきを 歩く道も、線路に かかる所は 歩かせない
function walkSpan(w){let L=Math.hypot(w[2]-w[0],w[3]-w[1]);w.xl=[];if(w[4]>.5)return [0,L];let best=[0,0],st=-1
for(let t=0,run=null;t<=L+.01;t+=.2){let x=w[0]+(w[2]-w[0])*t/L,z=w[1]+(w[3]-w[1])*t/L,id=xZone(x,z);if(id!==null){if(run&&run[2]===id)run[1]=t;else{run=[t,t,id];w.xl.push(run)}}else run=null}
for(let r of w.xl){r[0]-=.25;r[1]+=.25}
for(let t=0;t<=L+.01;t+=.5){let x=w[0]+(w[2]-w[0])*t/L,z=w[1]+(w[3]-w[1])*t/L,q=fIdx(x,z),ok=(w[4]!==.13||q>=0&&!BLD[q]&&(groundAt(x,z)>SEA+.05||ROADR[q]===1))&&(xZone(x,z)!==null||!onRail(x,z))
if(ok&&st<0)st=t;if((!ok||t+.5>L+.01)&&st>=0){let e=ok?Math.min(t,L):t-.5;if(e-st>best[1]-best[0])best=[st,e];st=-1}}
if(best[1]-best[0]<2)return [0,0]
// 歩く道の はしが 踏切の中に ならないようにする（踏切の中で 折り返したり 立ち止まったり しない）
for(let [t0,t1] of w.xl){if(best[0]>t0&&best[0]<t1)best[0]=t1+.05;if(best[1]>t0&&best[1]<t1)best[1]=t0-.05}
return best[1]-best[0]>=2?best:[0,0]}
// 人の形：丸みのある胴、ふる腕と脚、髪。背の高さは人ごとに少しちがい、子どももいる
const NP=people.length,limb=new T.CapsuleGeometry(.5,1,1,4),torso=new T.CapsuleGeometry(.5,1,1,6),headG=new T.SphereGeometry(.5,7,5),hairG=new T.SphereGeometry(.5,7,3,0,2*pi,0,pi*.55)
const pLeg=new T.InstancedMesh(limb,mat,NP*2),pArm=new T.InstancedMesh(limb,mat,NP*2),pTop=new T.InstancedMesh(torso,mat,NP),pHead=new T.InstancedMesh(headG,matPlain,NP),pHair=new T.InstancedMesh(hairG,mat,NP)
people.forEach((p,i)=>{pTop.setColorAt(i,new T.Color(p.top));pHead.setColorAt(i,new T.Color(p.skin));pHair.setColorAt(i,new T.Color(p.hair));for(let k of [0,1]){pLeg.setColorAt(i*2+k,new T.Color(p.leg));pArm.setColorAt(i*2+k,new T.Color(p.top))}})
for(let m of [pLeg,pArm,pTop,pHead,pHair]){m.castShadow=true;m.frustumCulled=false;m.userData.masks=[];if(!SOFT)scene.add(m)}
const lm=new T.Matrix4(),lq=new T.Quaternion(),le=new T.Euler(),lv=new V(),ls=new V()
function put(mesh,i,x,y,z,sx,sy,sz,ry,rz=0){le.set(0,ry,rz,'YXZ');lq.setFromEuler(le);lm.compose(lv.set(x,y,z),lq,ls.set(sx,sy,sz));mesh.setMatrixAt(i,lm)}
// 交差点の信号：A 方向が 青10秒→黄2秒→赤、1秒だけ両方赤のあと、B 方向が 青10秒→黄2秒→赤（26秒で一回り）
let SIGT=0
const sigAx=(J,d)=>Math.abs(d[0]*J.ax+d[1]*J.az)>.707?0:1
function sigState(J,d){let t=(SIGT+J.off)%26,b=sigAx(J,d)?t-13:t;if(b>=0&&b<10)return [0,10-b];if(b>=10&&b<12)return [1,0];return [2,0]}
const LCOL={g:new T.Color(0x22e0a0),y:new T.Color(0xffb320),r:new T.Color(0xff3324),pg:new T.Color(0x22e0a0),pr:new T.Color(0xff3324),off:new T.Color(0x1c2224)}
function sigUpdate(){if(!LAMPM)return;let ch=false;LAMPS.forEach((l,i)=>{let [st,left]=sigState(l.J,l.dir),on=l.k==='g'?st===0:l.k==='y'?st===1:l.k==='r'?st===2:l.k==='pg'?st===0&&(left>2.5||Math.floor(SIGT*4)%2===0):!(st===0)
if(on!==l.on){l.on=on;LAMPM.setColorAt(i,on?LCOL[l.k]:LCOL.off);ch=true}});if(ch)LAMPM.instanceColor.needsUpdate=true}
let lifePrev=performance.now(),LIFEF=0
function life(now){LIFEF++
if(SOFT)return
let dt=Math.min(.1,(now-lifePrev)/1000);lifePrev=now;SIGT+=dt;sigUpdate()
const gate=gateState.f>.01
const tmid=wrap(x/10-5.1),tps=[];for(let k=-10;k<=10;k++)tps.push(track(tmid+k*2.4));const xsOn=XS.filter(o=>tps.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<4.5))
// 道路網の踏切の警報：電車が 近づく 少し前から 鳴らす（人は 渡りはじめない、車は 止まる）
const tpw=[];for(let k=-16;k<=16;k++)tpw.push(track(tmid+k*2.4));for(const q of OPPW)tpw.push(q)
const xsWarn=new Set(XS.filter(o=>tpw.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<4.5)))
const xWarn=id=>id==='M'?gate:xsWarn.has(XS[id])
// 車線の上の位置（中心線から左へ lane ずらす）
const LP=(c,ds)=>{let r=c.r,a=routeAt(r,c.s+ds-.3),b=routeAt(r,c.s+ds+.3),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;return [(a[0]+b[0])/2+dz/l*r.lane,(a[2]+b[2])/2-dx/l*r.lane]}
// 海岸通りと 踏切の 道は 一段 高い 舗装（上の面 .23 前後）。車が その中に 埋まらないよう、その上を 走らせる
const seaRoadY=(x,z)=>{let y=0;if(Math.abs(x-CX)<1.75&&z>-.2&&z<18.3)y=Math.abs(z-CZ)<1.7?.232:.225
if(Math.abs(z-17.36)<.95&&x>-29.6&&x<-12.5)y=Math.max(y,.235)
if(Math.abs(z-17.36)<.95&&x>=-12.5&&x<-11.2)y=Math.max(y,.235-(x+12.5)/1.3*.15)
if(Math.abs(x-CX)<1.3&&z>=18.3&&z<19.6)y=Math.max(y,.225-(z-18.3)/1.3*.14)
return y}
const pos=vehicles.map(c=>{let r=c.r
for(let q of r.rev){let d=c.s-q.s;d-=Math.round(d/r.L)*r.L;const w=.7,ln=r.lane;if(Math.abs(d)<w){let th=(d+w)/(2*w)*pi,C=Math.cos(th),S=Math.sin(th),ux=q.ux,uz=q.uz,hx=ux*w*C-uz*ln*S,hz=uz*w*C+ux*ln*S,hl=Math.hypot(hx,hz)||1;return [q.V[0]-ux*w*(1-S)+uz*ln*C,q.V[2],q.V[1]-uz*w*(1-S)-ux*ln*C,hx/hl,hz/hl,0]}}
let a=routeAt(r,c.s-.6),b=routeAt(r,c.s+.6),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;{let X=(a[0]+b[0])/2-dz/l*r.lane*-1,Z=(a[2]+b[2])/2+dx/l*r.lane*-1;return [X,Math.max((a[1]+b[1])/2,seaRoadY(X,Z)),Z,dx/l,dz/l,Math.atan2(b[1]-a[1],1.2)]}})
vehicles.forEach((c,i)=>{
let [x,y,z,hx,hz,pt]=pos[i],block=false,hard=false,by=-1
// 18秒たっても ほとんど進めない車は、3秒だけまわりの車を気にせずに抜け出す（車どうしが待ち合って動かなくなるのを防ぐ。信号は守る）
if(!c.ap||Math.hypot(x-c.ap[0],z-c.ap[1])>.4){c.ap=[x,z];c.at=0}else c.at+=dt;if(c.at>18){c.ghost=3;c.gn=(c.gn||0)+1;c.at=0}if(c.ghost>0)c.ghost-=dt;else c.gn=0;const ghost=c.ghost>0
// 前の車との車間：すぐ前（ぶつかる距離）にいるときは、どんなに待っても進まない（車どうしが重ならない）
for(let j=0;j<NV;j++){if(j===i||ghost)continue;let q=pos[j],rx=q[0]-x,rz=q[2]-z;if(rx>4.5||rx<-4.5||rz>4.5||rz<-4.5)continue;let ah=rx*hx+rz*hz,lat=Math.abs(rx*hz-rz*hx),L2=(c.len+vehicles[j].len)/2;let dp=q[3]*hx+q[4]*hz,side=Math.abs(dp)<.75
// 交差点で横から来る車（横切る車）も、前にいれば待つ
if(c.wait>5&&!side&&Math.abs(ah)<L2*.6)continue
if((ah>0||ah>-L2&&j<i&&!side)&&ah<L2+(side?1.1:.75)&&lat<(side?.95:.55)&&Math.abs(q[1]-y)<.9&&dp>-.2){if(!block||vehicles[j].blk===i)by=j;block=true;if(ah<L2+.12)hard=true}}
// おたがいに相手を待ってしまったら、番号の小さい車が先に行く。長く待ったときも、ぶつからない間あいがあれば少しずつ進む
if(block&&by>=0&&vehicles[by].blk===i&&i<by)block=false
if(block){c.wait+=dt;if(c.wait>6&&!hard)block=false}else c.wait=0;c.why=block?'car':''
c.blk=block?by:-1
let target=block?0:c.r.speed
// 交差点：横切る車と、この先で道がぶつかるなら、あとから着く車が手前で待つ
if(!block&&!ghost)for(let j=0;j<NV;j++){if(j===i)continue;let q=pos[j];if(Math.abs(q[0]-x)>3.6||Math.abs(q[2]-z)>3.6||Math.abs(q[1]-y)>.9)continue;let dp=q[3]*hx+q[4]*hz;if(Math.abs(dp)>.8)continue
let o=vehicles[j],best=9,ti=0,tj=0;if(o.blk===i)continue
for(let a=0;a<=2.4;a+=.4){let A=a?LP(c,a):[x,z];for(let b=0;b<=2.4;b+=.4){let Bq=b?LP(o,b):[q[0],q[2]],d=Math.hypot(A[0]-Bq[0],A[1]-Bq[1]);if(d<best){best=d;ti=a;tj=b}}}
if(best<.8&&(ti>tj+.2||Math.abs(ti-tj)<=.2&&i>j)){target=Math.min(target,Math.max(0,(ti-1.1)*1.6));c.blk=j;c.why='yield'}}
for(let o of xsWarn){let rx=o.x-x,rz=o.z-z,ah=rx*hx+rz*hz;if(ah>.8&&ah<8&&Math.abs(rx*hz-rz*hx)<1.6)target=Math.min(target,Math.max(0,(ah-2.6)*1.4))}
if(c.bus&&c.r.stops){for(let m of c.r.stops){let d=((m-c.s)%c.r.L+c.r.L)%c.r.L;if(c.lastStop===m)continue;if(d<.3){c.hold=4;c.lastStop=m}else if(d<7)target=Math.min(target,Math.max(.5,d*1.1))}if(c.hold>0){c.hold-=dt;target=0}}
// 交差点の信号：赤（と、止まれる距離での黄）なら停止線の手前で止まる
for(let J of JX){if(Math.abs(J.x-x)>9||Math.abs(J.z-z)>9)continue;let toJ=(J.x-x)*hx+(J.z-z)*hz;for(let w of J.cws){let dx2=(J.x-w.x)/w.o,dz2=(J.z-w.z)/w.o;if(dx2*hx+dz2*hz<.8)continue
let rx=w.x-x,rz=w.z-z,ah=rx*hx+rz*hz,lat=Math.abs(rx*hz-rz*hx),sd=1.02+c.len/2;if(lat>w.half+.2||toJ<w.o+.15||ah>sd+7)continue
// 停止線を少しこえて止まっていた車も、赤なら横断歩道の手前で待つ（勢いよく通りぬけている車だけはそのまま行く）
if(ah<sd-.25){if(ah>c.len/2+.45&&c.v<.6&&!ghost&&sigState(J,[hx,hz])[0]===2){target=0;c.why='sig'}continue}
let [st]=sigState(J,[hx,hz]),stop=!(ghost&&c.gn>1)&&st===2||!ghost&&st===1&&ah>sd+.25+c.v*c.v/9
// 青でも、交差点の先が車でつまっていて出られないときは入らない（交差点の中で止まって横の車をふさがない）
if(!stop&&!ghost&&ah<sd+3&&(c.boxw||0)<6){let far=ah+2*w.o+c.len+.8;for(let k=0;k<NV;k++){if(k===i)continue;let q=pos[k],qx=q[0]-x,qz=q[2]-z;if(qx>9||qx<-9||qz>9||qz<-9)continue;let a2=qx*hx+qz*hz;if(a2<=ah||a2>far||Math.abs(qx*hz-qz*hx)>.8||q[3]*hx+q[4]*hz<.5)continue;if(vehicles[k].v<.5){stop=true;break}}}
if(stop){target=Math.min(target,Math.max(0,(ah-sd)*1.5));c.why=st?'sig':'box'}}}
// 横断歩道を人がわたっているときは、その手前で止まる（曲がる車も、まっすぐの車も）
for(let J of JX){if(Math.abs(J.x-x)>7||Math.abs(J.z-z)>7)continue;for(let w of J.cws){if(!w.pn||Math.abs(w.ux*hx+w.uz*hz)>.5)continue;let rx=w.x-x,rz=w.z-z,ah=rx*hx+rz*hz,lat=Math.abs(rx*hz-rz*hx),sd=1.02+c.len/2;if(lat>w.half+.3||ah<sd-.6||ah>sd+2.5)continue;target=Math.min(target,Math.max(0,(ah-sd)*1.5));c.why='ped'}}
c.boxw=c.why==='box'&&c.v<.05?(c.boxw||0)+dt:0
if(gate)for(let sc of c.r.cross){let d=((sc-c.s)%c.r.L+c.r.L)%c.r.L;if(d>1.2&&d<9){target=Math.min(target,Math.max(0,(d-2.75-c.len/2)*1.4))}}
let brake=target<c.v-.05||c.v<.08
c.v+=Math.max(-6*dt,Math.min(2.2*dt,target-c.v));c.s=(c.s+c.v*dt)%c.r.L
let ry=-Math.atan2(hz,hx)
{let kd=vKind(c),G=VG[kd],k=c.len/G.L,kz=c.wid/G.W
{let o=VM[kd];for(let m of [o.body,o.glass,o.roof])if(m)put(m,c.vi,x,y+.02,z,k,k,kz,ry,pt)}
let lx=-hz,lz=hx,n=0;for(let w of G.wh)for(let sd of [-1,1]){let ax=w*k,az=sd*(c.wid/2-.035);put(vWheel,i*6+n,x+hx*ax+lx*az,y+.02+G.wy*k,z+hz*ax+lz*az,G.wr*k,G.wr*k,.24*kz,ry);n++}
for(;n<6;n++)put(vWheel,i*6+n,0,-60,0,0,0,0,0)}
{let ly=y+.02+VG[vKind(c)].lamp*c.len/VG[vKind(c)].L,fx=c.len/2+.01,lx=-hz,lz=hx
if(c.brk!==brake){c.brk=brake;for(let k of [0,1])vTail.setColorAt(i*2+k,brake?TAIL1:TAIL0);vTail.instanceColor.needsUpdate=true}
let ah=routeAt(c.r,c.s+2.6),bh=routeAt(c.r,c.s+3.4),ax=bh[0]-ah[0],az=bh[2]-ah[2],al=Math.hypot(ax,az)||1,turn=(hx*az-hz*ax)/al,blink=Math.abs(turn)>.4&&Math.floor(now/380)%2===0
for(let k of [0,1]){let o=(k?1:-1)*c.wid*.32
put(vHead,i*2+k,x+hx*fx+lx*o,ly,z+hz*fx+lz*o,.03,.07,.1,ry)
put(vTail,i*2+k,x-hx*fx+lx*o,ly,z-hz*fx+lz*o,.03,.07,.1,ry)
let on=blink&&(turn>0?k===1:k===0),io=(k?1:-1)*(c.wid/2+.005)
put(vInd,i*2+k,on?x-hx*(fx-.06)+lx*io:0,on?ly:-60,on?z-hz*(fx-.06)+lz*io:0,.08,.06,.03,ry)}}})
for(let m of [vWheel,vHead,vTail,vInd,...Object.values(VM).flatMap(o=>[o.body,o.glass,o.roof]).filter(Boolean)])m.instanceMatrix.needsUpdate=true
for(let c of CW){c.pn=c.pc||0;c.pc=0}
if(window.PARKANIM)for(const f of window.PARKANIM)f(now)
people.forEach((p,i)=>{
if(p.trip){let hide=()=>{for(let m of [pTop,pHead,pHair])put(m,i,0,-60,0,0,0,0,0);for(let k of [0,1]){put(pLeg,i*2+k,0,-60,0,0,0,0,0);put(pArm,i*2+k,0,-60,0,0,0,0,0)}}
if(p.gone>0){p.gone-=dt;if(p.gone<=0)shopTrip(p);else{hide();return}}
let a=p.P[p.k],b=p.P[p.k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||.01,arc=a[2]<.1&&b[2]<.1&&Math.abs(a[1]-b[1])<.01
if(p.pause>0)p.pause-=dt;else{p.u+=p.sp*dt;p.ph+=p.sp*dt*11
// 商店街の中では ときどき 店の前で 立ち止まる
if(arc&&rand()<dt*.09){p.pause=1.5+rand()*4;p.face=rand()<.5?pi/2:-pi/2}
if(p.u>=L){p.u-=L;p.k++;if(p.k>=p.P.length-1){p.gone=1+rand()*9;hide();return}a=p.P[p.k];b=p.P[p.k+1];L=Math.hypot(b[0]-a[0],b[1]-a[1])||.01}}
let t=Math.min(1,p.u/L),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,ry=p.pause>0&&arc?p.face:-Math.atan2(dz,dx),x=a[0]+(b[0]-a[0])*t-dz*p.off,z=a[1]+(b[1]-a[1])*t+dx*p.off,y=a[2]+(b[2]-a[2])*t,sw=p.pause>0?0:Math.sin(p.ph)*.36,bob=p.pause>0?0:Math.abs(Math.cos(p.ph))*.012
if((x-camera.position.x)**2+(z-camera.position.z)**2>2000&&(i+LIFEF)%3)return
drawMan(i,p,x,y,z,ry,sw,bob);return}
if(!p.w.ab)p.w.ab=walkSpan(p.w);if(!p.ab){p.ab=p.w.ab;if(p.ab[1]>p.ab[0])p.u=p.ab[0]+(p.u/p.L)*(p.ab[1]-p.ab[0])}
if(p.ab[1]<=p.ab[0]){for(let m of [pTop,pHead,pHair])put(m,i,0,-60,0,0,0,0,0);for(let k of [0,1]){put(pLeg,i*2+k,0,-60,0,0,0,0,0);put(pArm,i*2+k,0,-60,0,0,0,0,0)}return}
let pw=p.w,pu=p.u+p.d*p.sp*dt,hurry=1
// 踏切：警報が 鳴っていたら 遮断機の 手前で 待つ。渡っている とちゅうなら 急いで 渡りきる
for(let [t0,t1,id] of pw.xl||[]){let inn=v=>v>=t0&&v<=t1;if(!xWarn(id))continue;if(inn(p.u)){hurry=2.2;p.pause=0}else if(inn(pu))p.pause=Math.max(p.pause,.3)}
// 横断歩道：信号が青（のこり2.5秒より前）でなければ、渡りはじめないで歩道のはしで待つ
if(!pw.cwl){pw.cwl=[];let L=Math.hypot(pw[2]-pw[0],pw[3]-pw[1]),dx=(pw[2]-pw[0])/L,dz=(pw[3]-pw[1])/L;for(let c of CW){if(!c.j||Math.abs(c.ux*dx+c.uz*dz)<.97)continue;let rx=c.x-pw[0],rz=c.z-pw[1],t=rx*dx+rz*dz,lat=Math.abs(rx*dz-rz*dx);if(lat>.3||t<-1||t>L+1)continue;pw.cwl.push([t-c.half-.06,t+c.half+.06,c])}}
for(let [t0,t1,c] of pw.cwl){let inn=v=>v>=t0&&v<=t1;if(inn(p.u))c.pc++;if(!inn(p.u)&&inn(pu)){let [st,left]=sigState(c.j,[c.ux,c.uz]);if(st!==0||left<2.5)p.pause=Math.max(p.pause,.25)}}
if(p.pause>0)p.pause-=dt;else{p.u+=p.d*p.sp*hurry*dt;p.ph+=p.sp*hurry*dt*11;if(p.u<p.ab[0]||p.u>p.ab[1]){p.d*=-1;p.u=Math.max(p.ab[0],Math.min(p.ab[1],p.u));if(rand()<(p.w[5]?.04:.3))p.pause=1+rand()*3}}
let w=p.w,t=p.u/p.L,dx=(w[2]-w[0])/p.L*p.d,dz=(w[3]-w[1])/p.L*p.d,x=w[0]+(w[2]-w[0])*t-dz*p.off,z=w[1]+(w[3]-w[1])*t+dx*p.off,y=w[4],ry=-Math.atan2(dz,dx),sw=p.pause>0?0:Math.sin(p.ph)*.36,bob=p.pause>0?0:Math.abs(Math.cos(p.ph))*.012
// カメラから遠い人は小さく見えるので、形の動きは3コマに1回だけ計算する（軽くするため）
if((x-camera.position.x)**2+(z-camera.position.z)**2>2000&&(i+LIFEF)%3)return
drawMan(i,p,x,y,z,ry,sw,bob)})
function drawMan(i,p,x,y,z,ry,sw,bob){
const S=p.sc,cr=Math.cos(ry),sr=Math.sin(ry),P=(fx,fy,fz)=>[x+(fx*cr+fz*sr)*S,y+fy*S+bob,z+(-fx*sr+fz*cr)*S]
// 脚：腰から下へ。前後にふる
for(let k of [0,1]){let a=k?sw:-sw,L=.2,q=P(Math.sin(a)*L/2,.2-Math.cos(a)*L/2,k?.026:-.026);put(pLeg,i*2+k,q[0],q[1],q[2],.044*S,L/2*S,.048*S,ry,a)}
// 胴と、脚と反対にふる腕
{let q=P(0,.265,0);put(pTop,i,q[0],q[1],q[2],.07*S,.085*S,.112*S,ry)}
for(let k of [0,1]){let a=(k?-sw:sw)*.8,L=.14,q=P(Math.sin(a)*L/2,.33-Math.cos(a)*L/2,k?.068:-.068);put(pArm,i*2+k,q[0],q[1],q[2],.028*S,L/2*S,.03*S,ry,a)}
{let q=P(0,.385,0);put(pHead,i,q[0],q[1],q[2],.072*S,.085*S,.07*S,ry);let h=P(-.006,.392,0);put(pHair,i,h[0],h[1],h[2],.08*S,.09*S,.078*S,ry)}}
for(let m of [pLeg,pArm,pTop,pHead,pHair])m.instanceMatrix.needsUpdate=true
shinUpdate(dt)}
function shinUpdate(dt){const S=SHIN[0];let ib=0,is=0
for(let Tn of S.SHT){let len=S.SH_CARS*S.SH_L,a=1.5,vmax=17
if(Tn.dwell>0){Tn.dwell-=dt;Tn.v=0;if(Tn.dwell<=0)Tn.done=true}
else if(Tn.stop&&!Tn.done){let d=(SX+Tn.dir*len/2-Tn.x)*Tn.dir;if(d<=.03){Tn.v=0;Tn.dwell=10}else Tn.v=Math.min(vmax,Math.sqrt(2*a*d)+.15,Tn.v+a*dt*2)}
else Tn.v=Math.min(vmax,Tn.v+a*dt)
Tn.x+=Tn.dir*Tn.v*dt
if(Tn.dir>0&&Tn.x>S.XE+70||Tn.dir<0&&Tn.x<SHIN_W-len-20){Tn.stop=!Tn.stop;Tn.plat=Tn.stop;Tn.done=false;Tn.v=vmax;Tn.x=Tn.dir>0?SHIN_W-60:S.XE+70}
let tk=(Tn.dir>0?0:2)+(Tn.plat?1:0)
for(let k=0;k<S.SH_CARS;k++){let cx=Tn.x-Tn.dir*S.SH_L*(k+.5),cz=S.zt(tk,cx),sl=S.zt(tk,cx+.5)-S.zt(tk,cx-.5),ry=-Math.atan2(Tn.dir*sl,Tn.dir),c=Math.cos(ry),sn=Math.sin(ry),sc=cx<SHIN_W+S.SH_L/2||cx>S.XE?0:1
let last=k===S.SH_CARS-1,parts=k===0||last?S.LEAD:S.MID,flip=last?-1:1
for(let p of parts){let dx=p[0]*flip,x=cx+dx*c+p[2]*sn,z=cz-dx*sn+p[2]*c;if(p[7]==='b')put(S.shBox,ib++,x,S.SYx(x)+p[1],z,p[3]*sc,p[4]*sc,p[5]*sc,ry);else put(S.shBall,is++,x,S.SYx(x)+p[1],z,p[3]*sc,p[4]*sc,p[5]*sc,ry)}}}
S.shBox.instanceMatrix.needsUpdate=true;S.shBall.instanceMatrix.needsUpdate=true}
// Central station: an open gallery above a two-storey concourse（2027-01-02 中央ビル駅は消した）
if(false){
const concourse=new T.Group();concourse.position.y=-1.8;scene.add(concourse);building=concourse
B(0,1.36,-23.35,17,2.84,5.5,0xd3cbb7)
for(let k of [-1,1]){
for(let j=-8;j<=8;j++){
for(let y of [.78,2.13])B(j,y,-23.35+k*2.78,.88,1,.085,glass)
B(j,1.43,-23.35+k*2.83,.077,2.8,.1,0x8f9694)
}
B(0,2.96,-23.35+k*2.78,17.3,.36,.34,0x227e88)
}
B(0,3,-23.35,17.4,.35,5.95,0xbebfb8)
B(0,3.55,-22.21,16.7,.46,2.04,0xaca99d)
B(0,3.79,-23.08,16.8,.045,.18,0xffc035)
for(let i=-8;i<=8;i+=2){
B(i,4.68,-21.48,.21,3.28,.22,0x747f82)
B(i,5.99,-23.35,.15,.24,5.9,0x727876)
B(i,4.26,-22.11,.19,.67,.24,pick([0x394957,0xb95b3b,0x2e8188]))
B(i,4.68,-22.11,.2,.22,.21,0xe1b499,0,0,0,ball)
}
for(let i of [-8,8])B(i,4.63,-26.18,.28,3.19,.32,0x929b98)
const upper=new T.Group();concourse.add(upper);building=upper
B(0,4.61,-21.13,16.8,2.42,.15,0x58757b)
B(0,6.2,-23.35,17.5,.43,6.1,0xc6bda9)
B(0,6.37,-26.42,17.45,.19,.1,0x18778b)
sign('中 央 ビ ル 駅',0,5.19,-21.24,3.25,.68,'#13495a','#fff',scene,pi)
sign('中央ビル駅',0,6.24,-26.51,3.3,.63,'#13495a','#fff',scene,pi)
for(let X of [-5,3.65]){
let n=X<0?3:7,w=X<0?6.65:7.68
for(let j=0;j<n;j++){
let y=7+j*1.033,W=w-(j>=5?1.38:0)
B(X,y,-22.76,W,.99,4.1,0x365363)
B(X,y-.51,-22.76,W+.39,.114,4.45,0xd7d3c6)
for(let k of [-1,1]){
for(let t=-5;t<=5;t++){let x=X+t*W/11;B(x,y,-22.76+k*2.073,W/11-.047,.84,.066,rand()<.11?glow:pick(facadeGlass));B(x-.25,y,-22.76+k*2.144,.045,.94,.115,X<0?0x926247:0x223d43)}
for(let a=-3;a<=3;a++)B(X+k*(W*.5+.02),y,-22.76+a*.573,.07,.92,.051,0xb2bdb3)
}
}
B(X,6.55+n*1.033,-22.76,w-1,.15,4.33,0xbbb6a7)
B(X+1,6.88+n*1.033,-22.76,1.65,.68,1.57,0x536469)
}
for(let j=-16;j<=16;j++)B(j*.505,6.48,-26.29,.167,.42,.46,0x98663f)
building=concourse
for(let k of [-1,1]){
B(7.32*k,4.03,-26.23,.073,1.77,.08,0x50534e)
B(7.32*k,4.93,-26.23,.46,.46,.09,amber,0,pi/4)
}
}
// （昔の平らな道の板はやめた。道は道路網のひと続きの面で描く。板が残ると、少しずれて二重の道に見える）
building=null

// Lined mountain bore and portals：大環状線の 杉山トンネル（x=-35）。2027-01-02 利用者：入口が トンネルに 見えない → 石の 坑門と 中の 壁を つける
{const pa=active;setup(12)
// 山の 中に 入る 所（地面が 線路より 2.2 以上 高い）を さがし、その 両はしに 坑門を 立てる
let s0=null,s1=null;for(let u=P-6;u<=Q+6;u+=.1){let q=track(u);if(groundAt(q.x,q.z)>q.y+1.9-.26+.0&&groundAt(q.x+Math.sin(yaw(u))*1.6,q.z+Math.cos(yaw(u))*1.6)>q.y+1.6&&groundAt(q.x-Math.sin(yaw(u))*1.6,q.z-Math.cos(yaw(u))*1.6)>q.y+1.6){if(s0===null)s0=u;s1=u}}
if(s0!==null){s0-=.5;s1+=.5
const fr=u=>{let q=track(u),a=yaw(u);return {q,y:q.y-.26,fx:Math.cos(a),fz:-Math.sin(a),nx:Math.sin(a),nz:Math.cos(a),a:a+pi/2}}  // yaw は 進む向きが 箱の x。横（n）を 箱の x に するため +90°
// 中の 壁と 天井（暗い コンクリート）と あかり
for(let u=s0+.5;u<s1-.3;u+=1){let {q,y,nx,nz,a}=fr(u)
for(let k of [-1,1]){B(q.x+nx*1.6*k,y+.8,q.z+nz*1.6*k,.3,1.6,1.08,0x444343,a);B(q.x+nx*1.2*k,y+1.62,q.z+nz*1.2*k,.7,.2,1.08,0x3f3d3b,a,0,-k*.6)}
B(q.x,y+1.8,q.z,3.5,.2,1.1,0x3a3938,a)}  // 山の 地面より 低く おさめ、外から 見えない
// 坑門：石の 壁に アーチの 穴、上に 名前の 板。穴の 奥は 暗く
for(const [u,e] of [[s0,-1],[s1,1]]){let {q,y,fx,fz,nx,nz,a}=fr(u),W=1.4,R=1.2
for(let k of [-1,1]){let o=W+1.25;B(q.x+nx*o*k,y+1.1,q.z+nz*o*k,2.5,2.3,.5,0x918d81,a)}
// アーチの 上の 壁
for(let j=0;j<=18;j++){let t=j/18*pi,ax=Math.cos(t)*W,ay=1.05+Math.sin(t)*R*.75;B(q.x+nx*ax,y+ay+.55,q.z+nz*ax,.5,1.1,.5,0x918d81,a,0,0)}
B(q.x,y+2.45,q.z,2*W+2.6,.5,.52,0x918d81,a)
// アーチの ふちの 石（うすい 色）
for(let j=0;j<=16;j++){let t=j/16*pi,ax=Math.cos(t)*(W+.05),ay=1.05+Math.sin(t)*R*.75;B(q.x+nx*ax+fx*e*.02,y+ay,q.z+nz*ax+fz*e*.02,.24,.26,.56,0xb1ab98,a,0,0,box);}
for(let k of [-1,1])B(q.x+nx*(W+.05)*k,y+.52,q.z+nz*(W+.05)*k,.24,1.05,.56,0xb1ab98,a)
B(q.x,y+2.74,q.z,2*W+2.9,.12,.6,0x7f7b70,a)
for(let k of [-1,1])for(let t=0;t<4;t++){let o=W+2.5+t*.55,hh=2.4-t*.55;B(q.x+nx*o*k+fx*e*t*.25,y+hh/2,q.z+nz*o*k+fz*e*t*.25,.56,hh,.45,0x8a867a,a+k*e*.35)}
// 奥の 暗がり（アーチの 中に 山の 地面が 見えないように。電車は ここで 暗やみに 消えていく）
for(let j=0;j<8;j++){let t=j/7,hw=W*Math.sqrt(1-t*t)+.02;B(q.x-fx*e*-.2,y+1.05+t*R*.75,q.z-fz*e*-.2,2*hw,R*.75/7+.02,.04,0x0d0f10,a)}B(q.x-fx*e*-.2,y+.52,q.z-fz*e*-.2,2*W,1.06,.04,0x0d0f10,a)
sign('杉山トンネル',q.x+fx*e*.3,y+2.4,q.z+fz*e*.3,1.5,.36,'#253f3f','#fff',scene,a+(e>0?0:pi))}}
setup(pa)}
for(let i=0;i<680;i++){let X=-94+rand()*71,Z=-21+rand()*21;if(groundAt(X,Z)>2.2&&(Math.abs(X+35.7)>3.4||Math.abs(Z+11)<4)&&(Math.abs(X+57)>3.4||Math.abs(Z+22)<4))tree(X,Z,.75+rand()*.5,rand()<.8?'c':'b')}
// 森林まわりの杉の森トンネル（同じ山並みを西でくぐる）
{const hy=[];for(let t=0;t<=hills.N;t+=.2){let p=hills.pos(t);if(Math.abs(p.x+57)<.8&&p.z>-32&&p.z<-8)hy.push([p.z,.26+hills.height(t)])}
const Y=z=>{let b=hy[0];for(let h of hy)if(Math.abs(h[0]-z)<Math.abs(b[0]-z))b=h;return b[1]}
if(false&&hy.length){let L0=layer,zn=-14,zs=-26;layer=2
for(let z=-31;z<=-11;z+=.25)if(groundAt(-57,z)>Y(z)+.45){zn=Math.min(zn,z);zs=Math.max(zs,z)}
zn-=.3;zs+=.3
for(let z=zn+.5;z<=zs-.5;z++){let base=Y(z)
for(let k of [-1,1]){B(-57+1.5*k,base+1,z,.4,3,1.05,0x444343);B(-57+k*1.15,base+2.15,z,.8,.24,1.04,0x635e56,0,-k*.76)}
B(-57,base+2.5,z,3.6,.36,1.1,0x4c4946)}
for(let z of [zn,zs]){let y=Y(z)
for(let k of [-1,1])B(-57+k*2.1,(y+1.6)/2,z,1.3,y+1.8,.49,0x918d81)
for(let j=0;j<=14;j++){let a=j*pi/14;B(-57+Math.cos(a)*1.4,y+1.3+Math.sin(a)*1.1,z,.34,.38,.61,0xb1ab98,0,a)}
B(-57,y+2.75,z,4.9,.6,.57,0x938f84)
sign('杉の森隧道',-57,y+2.75,z+(z===zn?-.3:.3),1.3,.34,'#253f3f','#fff',scene,z===zn?pi:0)}
layer=L0}}
// Island, promenade, harbour light
const LHX=54.5,LHZ=31
{const g0=groundAt(LHX,LHZ),tap=new T.CylinderGeometry(.36,.5,1,24),dome=new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2),H=5.2
for(let i=0;i<9;i++){let a=i/9*6.28+.3,r=1.7+rand()*.8;B(LHX+Math.cos(a)*r,g0+.1,LHZ+Math.sin(a)*r,.7+rand()*.6,.45+rand()*.3,.6+rand()*.5,pick([0x8a857a,0x9b958a,0x77736a]),rand()*3,rand()*.3,0,lump1)}
B(LHX,g0+.08,LHZ,3.2,.16,3.2,0xd2cdc0,0,0,0,disk)
B(LHX,g0+H/2,LHZ,1.9,H,1.9,0xf6f4ee,0,0,0,tap)
for(let i=0;i<3;i++){let a=i*2.1+.4,y=g0+1.3+i*1.2,r=.86-i*.08;B(LHX+Math.cos(a)*r,y,LHZ+Math.sin(a)*r,.16,.28,.16,0x2e3b40,-a)}
B(LHX,g0+.5,LHZ+.93,.42,.8,.08,0x5d4a3a)
B(LHX,g0+H+.06,LHZ,1.9,.12,1.9,0x2e3b40,0,0,0,disk)
for(let i=0;i<16;i++){let a=i/16*6.283;B(LHX+Math.cos(a)*.9,g0+H+.3,LHZ+Math.sin(a)*.9,.03,.36,.03,0x2e3b40)}
B(LHX,g0+H+.47,LHZ,1.84,.03,1.84,0x2e3b40,0,0,0,disk)
B(LHX,g0+H+.25,LHZ,1.15,.3,1.15,0xf6f4ee,0,0,0,disk)
B(LHX,g0+H+.75,LHZ,.95,.7,.95,glow,0,0,0,disk)
for(let i=0;i<8;i++){let a=i/8*6.283;B(LHX+Math.cos(a)*.48,g0+H+.75,LHZ+Math.sin(a)*.48,.04,.72,.04,0x2e3b40)}
B(LHX,g0+H+1.12,LHZ,1.05,.06,1.05,0x2e3b40,0,0,0,disk)
B(LHX,g0+H+1.15,LHZ,1.0,.55,1.0,0xb3352a,0,0,0,dome)
B(LHX,g0+H+1.75,LHZ,.04,.5,.04,0x2e3b40);B(LHX,g0+H+1.98,LHZ,.12,.12,.12,0x2e3b40,0,0,0,ball)
B(LHX-2.1,g0+.5,LHZ+.4,1.6,1,1.3,0xf6f4ee);B(LHX-2.1,g0+1.06,LHZ+.4,1.75,.12,1.45,0x6d7b80);B(LHX-2.1,g0+.45,LHZ+1.06,.36,.7,.04,0x5d4a3a)
markBld(LHX,LHZ,2.2);markBld(LHX-2.1,LHZ+.4,1.2)}
for(let i=0;i<4;i++){let X=31+3.7*i;B(X,.3,38,.17,2,.17,0x51565a);boat(X,39.3,Math.PI/2+(rand()-.5)*.2,1.05,pick([0xf3f1ea,0xe7ecef,0x2f5f8a]),pick([0xb6382c,0x2f6aa5,0xe8a83a]))}
for(let i=0;i<16;i++){let X=-60+rand()*10,Z=-38+rand()*44;if(Math.abs(X+55)>4&&Z>-29&&Z<2)tree(X,Z,1+rand())}
for(let row=0;row<3;row++)for(let i=0;i<5;i++){
let X=31+i*5.2,Z=-16-row*4.1
if((X<41&&row===0)||(X<36&&row===1))continue
B(X,.01,Z,4.92,.105,3.76,pick([0xa8b05f,0xb8b972,0x778d44,0xc6ae60]))
for(let j=0;j<8;j++)B(X+j*.59-2.1,.085,Z,.08,.06,3.71,0x81894b)
}
for(let i=0;i<26;i++)tree(38+rand()*17,-28-rand()*7,.7+rand()*1.7)
home(23.14,-33.3,2);home(27.3,-33.3,2)
for(let i=0;i<28;i++){
let X=-60+rand()*3,Z=-25+rand()*28
tree(X,Z,1.12+rand()*.68)
}
const HALTS=[]
const PEXT={'みなと町':[-17.5,11],'稲穂':[-16,12.3],'汐見島':[-10,18.6],'杉の森':[-8,20.6],'灯台前':[-18.5,10]}
function halt(X,Z,rot,y,name,color,mask=0,osh=0){
HALTLIST.push({X,Z,rot,y,name,color,mask,osh})
let g=new T.Group();g.position.set(X,y,Z);g.rotation.y=rot;scene.add(g);if(mask)HALTS.push([g,mask])
let b=(x,h,z,w,H,d,c)=>B(x,h,z,w,H,d,c,0,0,0,box,g)
// 自分の線路のホーム：6両（約28）がおさまる長さ。道・建物・山のある側はさけて、反対側へのばす
const PX=PEXT[name.replace(/ /g,'')]||[-14.3,14.3],PC=(PX[0]+PX[1])/2,PW=PX[1]-PX[0];HALTLIST.at(-1).pc=PC
b(PC,.23,-1.86,PW,.83,1.91,0x959892);b(PC,-.6,-1.86,PW,.9,1.89,0x8d8f89);b(PC,.67,-1.86,PW,.07,1.93,0xe3d8c3);b(PC,.718,-1.112,PW-.1,.026,.149,amber)
for(let k of [-1,1]){b(7.33*k,1.03,2.25,.08,1.99,.08,inkColor);b(7.33*k,2,2.25,.35,.35,.081,amber)}
for(let j=-3;j<4;j+=2){b(j,1.52,-2.28,.13,1.82,.13,0x72523c);b(j,2.26,-1.85,.14,.12,1.86,0x795844);b(j,.89,-2.07,1.12,.17,.34,0x965d3c)}
b(0,2.42,-1.82,8.47,.17,2.15,color)
b(0,2.553,-1.82,8.42,.1,2.12,0xc8c5bc)
for(let i=-15;i<16;i++)b(i*.266,2.621,-1.82,.034,.045,2.13,color)
for(let i of [-5.4,5.4]){b(i,1.28,-2.38,.062,1.16,.072,0x333a39);b(i,1.67,-2.38,1.84,.54,.082,white);b(i,1.55,-2.38,1.83,.086,.11,color)}
for(let i of [-4.6,-2.2,1.4,3.5,5.8]){b(i,.86,-1.59,.09,.3,.11,pick([0xe8b239,0x3e545b,0x913928]));b(i,1.06,-1.59,.09,.1,.095,0xd9b188)}
sign(name,0,2.05,-.88,2.35,.57,'#153a43','#fff',g)
// ホームの明かり：屋根の下の蛍光灯と、屋根のない所は柱の灯り。夜はホームの床に光の輪
{const W=(lx,lz)=>[X+lx*Math.cos(rot)+lz*Math.sin(rot),Z-lx*Math.sin(rot)+lz*Math.cos(rot)]
for(let lx=PX[0]+2.5;lx<=PX[1]-2.4;lx+=5.2){let roof=Math.abs(lx)<4;if(roof)b(lx,2.31,-1.8,1.1,.05,.12,[FACM.LAMP,0xf4f0e0]);else{b(lx,1.25,-2.62,.06,1.15,.06,0x5b6266);b(lx,1.86,-2.45,.07,.04,.4,0x5b6266);b(lx,1.83,-2.25,.18,.05,.14,[FACM.LAMP,0xf4f0e0])}let [wx,wz]=W(lx,-1.86);GLOWPTS.push([wx,y+.74,wz,1.25,0xfff0cf,mask])}
for(let lx=osh-10.5;lx<=osh+10.6;lx+=5.25){let [wx,wz]=W(lx,3.32);GLOWPTS.push([wx,y+.74,wz,1.15,0xfff0cf,mask])}}
// 反対側（対向の電車の線路）のホーム：土台は地面まで下ろす。小さな屋根・ベンチ・駅名
let Z2=3.32,PL=26,O=osh;b(O,-.85,Z2,PL,2.99,1.91,0x959892);b(O,.67,Z2,PL,.07,1.93,0xe3d8c3);b(O,.718,Z2-.748,PL-.1,.026,.149,amber)
for(let j=-2+O;j<3+O;j+=2){b(j,1.52,Z2+.42,.13,1.82,.13,0x72523c);b(j,2.26,Z2,.14,.12,1.86,0x795844)}
b(O,2.42,Z2-.02,5.6,.17,2.1,color);b(O,2.553,Z2-.02,5.55,.1,2.08,0xc8c5bc)
for(let i of [-1.1+O,1.1+O])b(i,.89,Z2+.25,1.12,.17,.34,0x965d3c)
for(let i of [-5.4+O,5.4+O]){b(i,1.28,Z2+.52,.062,1.16,.072,0x333a39);b(i,1.67,Z2+.52,1.84,.54,.082,white);b(i,1.55,Z2+.52,1.83,.086,.11,color)}
sign(name,O,2.05,Z2-.94,2.35,.57,'#153a43','#fff',g,pi)
}
var HALTLIST=[];const inkColor=0x262d33
halt(44,27,0,0,'灯 台 前',0x157c86,1)
halt(-57,-13,-pi/2,.64,'杉 の 森',0x85432c,2)

// Irrigated plots, levees and farm access lanes
const rice=[0x99b345,0xb4bf55,0xc6bd63,0x86a04c,0xb7b446]
function plot(x,z,w,d,kind='rice',across=false){
let own=!block&&!bsc;if(own){block={parts:[],x,z,r:Math.hypot(w,d)/2,h:.3};PLOTS.push([x,z,w/2,d/2,block])}
let water=kind==='water',veg=kind==='veg',color=water?0x79a8a1:veg?0x896d4b:pick(rice)
B(x,.001,z,w,.083,d,0x788545)
B(x,.05,z,w-.25,.052,d-.25,color)
let count=Math.max(4,Math.floor((across?d:w)/(veg?.39:.305)))
for(let i=0;i<count;i++){
let n=(i+.5)/count-.5
B(x+(across?0:n*(w-.32)),veg?.132:.098,z+(across?n*(d-.32):0),across?w-.39:veg?.21:water?.037:.084,veg?.134:.048,across?veg?.21:water?.037:.084:d-.39,veg?pick([0x587b30,0x65943f,0x6c8c38]):water?0x749340:pick([color,0x9ca945,0xc7c954]))
}
for(let k of [-1,1]){
B(x+k*(w-.12)/2,.084,z,.122,.094,d,0x798448)
B(x,.084,z+k*(d-.12)/2,w,.094,.118,0x8d9756)
}
if(own)block=null
}
function lane(x,z,w,d){let own=!block&&!bsc;if(own){block={parts:[]};PLOTS.push([x,z,w/2+.4,d/2+.4,block,1])}B(x,.018,z,w,.093,d,0xb2a690);if(own)block=null}
function stream(x,z,w,d){let own=!block&&!bsc;if(own){block={parts:[]};PLOTS.push([x,z,w/2+.4,d/2,block,1])}
B(x,.02,z,w,.14,d,0x908d76);B(x,.096,z,w-.14,.03,d-.14,0x55929a)
if(own)block=null}
function shed(x,z,k=1){
startBlock(x,z,1.85*k,2*k)
B(x,.685*k,z,2.65*k,1.37*k,1.93*k,0xdad1b6)
for(let side of [-1,1]){
B(x,1.627*k,z+side*.56*k,3.05*k,.113*k,1.32*k,0x465562,0,0,side*.45)
B(x,.65*k,z+side*.974*k,1.43*k,1.21*k,.058,0x7b7969)
for(let j=-3;j<=3;j++)B(x+j*.208*k,.65*k,z+side*1.014*k,.04,1.17*k,.03,0x554c3e)
}
B(x,1.53*k,z,2.6*k,.38*k,1.33*k,0xaaa48c)
B(x,1.897*k,z,3.12*k,.131,.14,0x303b46)
block=null
}
function greenhouse(x,z,n){
for(let i=0;i<n;i++){
let a=x+i*1.91
B(a,.29,z,1.56,.57,4.25,0xb4c6b4)
for(let j=-2;j<=2;j++){
let t=j*pi/6
B(a+.8*Math.sin(t),.46+.74*Math.cos(t),z,.45,.063,4.3,j<0?0xb5c9c0:0xe3ebda,0,-t)
for(let h=-3;h<=3;h++)B(a+.818*Math.sin(t),.47+.763*Math.cos(t),z+h*.695,.46,.045,.029,0x839692,0,-t)
}
for(let k of [-1,1]){B(a,.51,z+k*2.13,1.3,1,.036,0xbecfc0);B(a,.46,z+k*2.16,.5,.9,.04,0x788d88)}
}}
function poles(x,z,count,dx,dz){
for(let i=0;i<count;i++){
let X=x+dx*i,Z=z+dz*i
B(X,1.37,Z,.081,2.76,.082,0x66675f)
B(X,2.57,Z,dx?.067:.71,.066,dx?.71:.067,0x5e625f)
if(i)for(let k of [-.25,.25]){
let a=new V(X+(dx?0:k),2.62,Z+(dx?k:0)),b=a.clone().sub(new V(dx,0,dz)),m=a.clone().lerp(b,.5);m.y-=.14
beam(a,m,.012,0x40474a);beam(m,b,.012,0x40474a)
}
}}
for(let [x,z,w,d,kind,flip] of [
[-25,1,5,5,'veg',1],[-20,5.55,3.6,5,'rice'],[-20,-5.42,3.7,4.95,'water'],
[-25,-5.42,5,5,'rice'],[-10.9,5.6,3.66,4.66,'rice'],[-7,5.6,3.83,4.66,'water'],[5.85,5.54,2.31,4.74,'veg',1],
[19.3,6.47,5.35,5.33,'rice'],[25.56,6.07,6.36,4.59,'water'],[31.41,5.12,4.55,3.2,'rice'],
[29,-6.43,4.8,4.5,'veg'],[20,-6.76,6.5,5,'rice',1],[20,-11.36,6.5,3.73,'water',1],
[-19.05,-12.55,3.2,5.91,'rice'],[-23.85,-23.57,4.77,4.12,'water'],[-18.58,-22.6,5.1,2.6,'veg',1],
[-26.3,-31.25,3.1,2.13,'rice'],[-22.1,-36.8,3.55,3.95,'water'],[-13.48,-35.57,4.64,6.55,'rice',1],
[-44,-31,5.83,8.91,'rice'],[-37.71,-31.36,6.18,8.45,'water'],[-49.42,-26.75,4.27,6.43,'veg'],

[-40,4.45,6.5,3.97,'veg'],[-32,16.9,5.3,4,'rice'],[-38,16.81,6,5.44,'water']
])if(x<-30||x>36)plot(x,z,w,d,kind,flip)
lane(-21,8.98,16,.87);lane(-25.15,-1.94,6,.71);lane(23.03,3.14,13,.78)
// 2027-01-02 利用者：商店街の 道を ふさぐ 水色の 花壇のような もの ＝ 小さな 水路。商店街を 横切るので 作らない
stream(-40.98,-31.1,.53,9.73);lane(-47.42,-21.8,8.82,1.15)
lane(-21.8,-39.5,19,.91);lane(-12.78,-30,9.6,.99)
shed(-48.92,-31.67);shed(-13.72,-29.11,.74)
greenhouse(-41.35,-24.32,2);greenhouse(-18.83,-36.2,2)
greenhouse(51.8,-8.91,2);shed(55.2,-8.6,.74)
poles(-12.77,8.7,4,5.5,0);poles(17,2.66,4,5.51,0)
for(let i=0;i<12;i++)tree(-30+rand()*3,-12+rand()*9,.58+rand()*.54)
for(let x of [-45,-43])for(let z of [-24.6,-22.6])tree(x,z,.77+rand()*.3)
for(let i=0;i<10;i++)tree(18+i*.85,8.96,.42+rand()*.36)
// Edge of town: small station shopping street, local bus and pavements
function street(x,z,w,d){
if(!bsc&&zKill(x,z))return
if(!bsc)markRect(x,z,w,d,autoLift?null:.09)
if(!bsc&&Math.max(w,d)>5){let L=Math.max(w,d),n=Math.max(1,Math.round((L-1.2)/6.5)),side=hash2(x*3,z*7)<.5?-1:1,P=[];for(let i=0;i<=n;i++){let t=-L/2+.6+i*(L-1.2)/n;P.push(w>d?[x+t,z+side*(d/2+.5)]:[x+side*(w/2+.5),z+t])}POLES.push(P)}
// 道はすべて道路網のひと続きの面で描く（平らな板を置くと、地面の高い所では埋まり、低い所では浮いて見える）
if(!bsc){if(w>d)for(let i=-w/2+1;i<w/2-.35;i+=1.85)DASH.push([x+i-.41,z,x+i+.41,z]);else for(let i=-d/2+1;i<d/2-.4;i+=1.85)DASH.push([x,z+i-.41,x,z+i+.41]);return}
if(!bsc)markKeep(x,z,w,d)
B(x,.013,z,w,.148,d,0x626969)
if(w>d){for(let i=-w/2+1;i<w/2-.35;i+=1.85)B(x+i,.094,z,.82,.014,.043,white)}
else for(let i=-d/2+1;i<d/2-.4;i+=1.85)B(x,.094,z+i,.045,.014,.82,white)
}
MARKP=true
street(-2.5,-9.97,36.58,1.85)
street(-9.1,-12.96,1.32,6.2)
street(5.89,-13.55,1.34,6.43)
street(-2.72,-3.01,21.14,1.49)
street(-5.26,-6.2,1.12,6.39)
street(1.98,-6,1.33,6.56)
street(1.06,-28.52,23.82,2.0)
street(-.8,-37.31,14.9,2.24)
street(-8.68,-33.2,1.68,8.1)
street(4.99,-32.81,1.58,7.75)
MARKP=false
for(let x of [-17.1,-12.8,-7.13,-3.01,1.13,5.35]){
for(let z of [-8.45]){
let Z=z===-8.45?z-.18:z+.2
if(x===-17.1)continue
for(let i=0;i<4;i++)B(x+i*.29,.181,Z,.215,.146,.27,0x7a9356)
}}
for(let x of [-17,-9.12,5.87,19]){
for(let j=-4;j<=4;j++)B(x,.126,-18.55+j*.312,.97,.019,.155,white)
}
for(let i=-5;i<6;i++){
let x=i*3.68
if(x>7&&x<16)continue
B(x,1.21,-16.81,.061,2.42,.06,0x405154)
B(x,2.388,-17.06,.062,.067,.6,0x405154)
B(x,2.338,-17.32,.138,.082,.26,glow)
if(i%2)tree(x+1,-16.79,.69)
}
function shop(x,z,color){
startBlock(x,z,2.47,2.04)
B(x,.77,z,3.84,1.57,2.37,0xd5d0c0)
B(x,1.59,z,4.06,.16,2.62,0x434b4d)
for(let k of [-1,1]){
for(let j=-2;j<=2;j++){
B(x+.688*j,.69,z+k*1.2,.642,1.04,.07,0x39555a)
B(x+.688*j,.92,z+k*1.24,.581,.04,.04,0xe2b779)
}
B(x,1.37,z+k*1.26,3.88,.32,.17,color)
B(x,1.15,z+k*1.44,3.97,.092,.67,0xf0e6cf)
B(x,1.16,z+k*1.77,3.97,.088,.04,color)
for(let j=-2;j<=2;j++)B(x+j*.21,1.4,z+k*1.36,.112,.155,.034,white)
}
block=null
}
shop(-13.88,-13.62,0xa35638);shop(20.22,-14.91,0x217c75)
B(-2.41,.48,-19.45,3.19,.84,.78,0xf3edda)
B(-2.41,.398,-19.45,3.2,.154,.79,0x118a87)
for(let i=0;i<6;i++)B(-3.69+i*.491,.706,-19.45,.414,.304,.808,glass)
for(let k of [-1,1])B(-2.41+k*1.07,.27,-19.45,.37,.856,.37,0x282e33,0,0,pi/2,disk)
// Mixed-height skyline and stepped apartments
function tower(x,z,w,d,n,palette){
let h=1.16*n,trim=[0xdedacc,0xabb9bc,0x995d44,0x414e56][palette],skin=[0x405963,0x416479,0x716765,0x455469][palette]
startBlock(x,z,Math.hypot(w,d)*.51,h+1)
B(x,.051,z,w+.53,.18,d+.67,0xb7b8ad)
B(x,.68,z,w-.32,1.27,d-.26,0x293d44)
B(x,1.24,z,w+.5,.19,d+.54,trim)
for(let j=1;j<n;j++){
let W=w-(j>=n-2&&n>6?.88:0),y=1.16*j+.64
B(x,y,z,W,1.17,d,skin)
B(x,y-.54,z,W+.12,palette===1?.095:.23,d+.14,trim)
for(let k of [-1,1]){
let Z=z+k*(d*.5+.045)
for(let b=-2;b<=2;b++){
B(x+b*W*.178,y,Z,W*.167,.79,.049,rand()<.09?glow:pick(facadeGlass))
}
if(palette===0||palette===2){
B(x,y-.5,z+k*(d*.5+.26),W,.121,.54,trim)
B(x,y-.25,z+k*(d*.5+.5),W,.37,.064,0x7f979d)
}
B(x+W*k*.505,y,z,.07,.87,d*.65,0x334952)
}}
for(let k of [-1,1]){
B(x+w*.41*k,.67,z+d*.46,.19,1.3,.19,trim)
B(x+w*.41*k,.67,z-d*.46,.19,1.3,.19,trim)
if(palette===1||palette===3)for(let i=-2;i<=2;i++)B(x+i*w*.183,h*.5,z+k*(d*.5+.13),.065,h,.09,trim)
}
B(x,h+.12,z,w*.91,.18,d+.06,trim)
// 屋上：機械室の位置と、その横の設備をビルごとにかえる
{let r=hash2(x*3.3,z*7.1),sd=r<.5?1:-1,r2=hash2(z*2.9,x*1.7)
B(x+.31*sd,h+.52,z+(r2-.5)*d*.3,w*.43,.71,d*.48,[0x788486,0x8e9290,0x6c7a7e][Math.floor(r2*3)])
if(r2<.3)for(let i=0;i<3;i++)for(let j=0;j<2;j++)B(x-w*.3*sd+(i-1)*.42*w/3,h+.27,z+(j-.5)*d*.4,w*.13,.03,d*.18,0x2b3d55,0,0,.25)
else if(r2<.55){B(x-w*.28*sd,h+.22,z,w*.36,.03,d*.7,0x6f9a48);for(let i=0;i<3;i++)B(x-w*.28*sd+(hash2(x+i,z)-.5)*w*.25,h+.3,z+(i-1)*d*.22,.3,.2,.3,0x4f7d3a,0,0,0,ball)}
else if(r2<.8){B(x-w*.29*sd,h+.5,z+d*.2,.55,.7,.55,0xd2d4d0,0,0,0,disk);B(x-w*.29*sd,h+.86,z+d*.2,.4,.04,.4,0x3a3f42,0,0,0,disk)}
else for(let k of [-1,1])B(x-w*.29*sd,h+.33,z+k*.44,.75,.36,.71,0xb4b5aa)}
block=null
}
for(let a of [[-6.17,-13.8,3.78,3.57,4,2],[-1.97,-13.8,3.86,3.57,8,1],[2.44,-13.8,4.03,3.57,6,0],[-5.67,-33.02,3.95,4.18,5,0],[-.98,-33.02,4.65,4.81,10,1],[2.7,-33.02,2.13,4.32,4,3],[-4.8,-40.41,4.76,3.35,11,3],[1.26,-40.3,5.41,3.47,7,0],[18.5,-32.58,4.24,3.1,5,2]])tower(...a)

// River crossings and the station's northern forecourt
for(let [z,w] of [[-37.3,2.2],[-28.66,2.53],[-18.55,3.18],[-9.99,1.89],[0,4.7]]){  // z=0：大通り（陸橋を やめたので 地面の 高さの 橋）
// 橋の床：上の面を両側の道の面とほぼ同じ高さ（段差が出ない）にして。道の面の丸い端は床でかくれる
B(12,-.068,z,8.48,.372,w,0x5f676d)
for(let x=8.6;x<=15.4;x+=1.3)B(x,.121,z,.6,.006,.06,white)
for(let x of [8,12,16])B(x,-.59,z,.41,.96,w-.28,0x9a9589)
for(let k of [-1,1]){
let Z=z+k*(w/2-.049)
B(12,.327,Z,8.34,.044,.044,0xd1cabc)
B(12,-.109,Z,8.4,.223,.18,0x47676f)
for(let i=0;i<=12;i++)B(7.87+i*.687,.2,Z,.045,.32,.045,0x8b999c)
}
for(let i=0;i<4;i++)B(8.65+i*2.08,.112,z,1.14,.013,.054,white)
}
street(19.9,-9.97,9.1,1.85)
// 店のまわりを道が一周して輪に見えるので、西側の短い道は作らない


street(15.98,-33.22,1.46,9.24)
street(23.55,-37.3,14.72,1.78)
street(30.05,-32.93,1.75,8.42)
B(-1,.036,-27.12,17.58,.135,1.01,0xbebcb0)
for(let i=-7;i<8;i+=2){
B(i,.234,-27.08,1.31,.257,.548,0xa79d89)
B(i,.411,-27.08,1.2,.26,.478,0x68834b,0,0,0,ball)
}
for(let X of [-11.2,6.95]){
for(let j=0;j<7;j++)B(X,.125,-29.39+j*.274,.79,.023,.127,white)
}
for(let [x,z] of [[5.54,-39.88],[32.84,-29.94],[-28.4,3.78],[18.41,17.63]]){
home(x,z,2)
}
for(let [x,z,k] of [[-12.01,-25.74,.65],[7.04,-31,.92],[6.83,-33.57,.96],[16.7,-38.83,.82],[18.07,-38.73,.84],[17.66,-11.35,.62],[17.64,-12.54,.67],[-11.2,-21,.67],[28,-16,.86],[-23.45,8.03,.62],[24,15.93,.81]])tree(x,z,k)
for(let j=0;j<15;j++){
let X=26.8+j*.77
B(X,.11,-25.4,.585,.205,.52,0x8e906b)
B(X,.43,-25.41,.69,.62,.81,pick([0x688440,0x7e913e,0x648444]),0,0,0,ball)
}
for(let [X,Z] of [[-7,-28.91],[-3,-28.96],[2.43,-28.18],[18.2,-28.54],[1.15,-9.56],[-12.85,-10.43],[-18.01,-18.97],[7.12,-18.28],[16.47,-18.82],[22.8,-18.46]]){
let col=pick([0xfaf8e8,0x304954,0xc9b39d,0x447786,0x813e32])
B(X,.386,Z,1.24,.39,.57,col)
B(X,.64,Z,.77,.206,.54,glass)
B(X,.75,Z,.72,.039,.545,col)
for(let k of [-1,1])B(X+k*.41,.234,Z,.251,.61,.25,black,0,0,pi/2,disk)
}

// Coastal archipelago, upland terraces and valley bridges
setup(12)
function landTile(x,z,w,d,col){
B(x,-.61,z,w,1.12,d,col)
}
layer=4
const arch=ARCH
var ARCHI=[],JSKIP=0,SCENES=[]
for(let [X,Z,W,D] of arch){
if(X!==170&&X!==353&&X!==399){
for(let side of [-1,1]){
let Zr=Z+side*(D/2-6),inner=X!==92&&(Z<70?side>0:side<0)
if(!inner)islandRoad(X-W/2+.7,X+W/2-.3,Zr)
for(let u=-W/2+3;u<W/2-2;u+=4.6){
let x=X+u,z=Zr+side*2.9
if(!separated(ocean,x,z,4.7))continue
if(rand()<.25){block={parts:[],x,z,r:2.5,h:1};plot(x,z,4.22,3.54,'veg',0);ARCHI.push([x,z,2.2,1.85,block]);block=null}
else {placeRot=side>0?pi:0;let lb=lastBlock;home(x,z,rand()<.55?1:2);if(lastBlock!==lb)ARCHI.push([x,z,1.5,1.4,lastBlock]);lb=lastBlock;tree(x+1.8,z-side*1.17,.68);if(lastBlock!==lb)ARCHI.push([x+1.8,z-side*1.17,.5,.5,lastBlock])}
}
}
for(let k=0;k<3;k++){
let u=X+W*.21-k*4,z=Z+D/2
if(!separated(ocean,u,z+3,6))continue
// 桟橋は根もとが陸、先と船のところが海のときだけ置く（海岸線が変わって陸に取り残された船をなくす）
if(!(groundAt(u,z-.3)>SEA+.15&&groundAt(u,z+6.2)<SEA-.25&&groundAt(u+1.53,z+4)<SEA-.3&&groundAt(u+1.53,z+2.2)<SEA-.15)){JSKIP++;continue}
B(u,-.11,z+3,.94,.29,7.1,0x896c50)
B(u+1.53,-.51,z+4,1.6,1.17,4.12,0xf7efdf,0,0,0,ball)
B(u+1.53,.17,z+4,.93,.58,1.58,0xdee5d9)
B(u+1.53,.43,z+4,1,.2,1.69,0x315568)
B(u+1.53,1.17,z+4,.06,1.63,.06,0x3d4847)
}}
for(let j=0;j<48;j++){
let x=X+(rand()-.5)*W,z=Z+(rand()-.5)*D
if(X===170||X===353||X===399||Math.abs(z-Z)>D*.22)continue
if(separated(ocean,x,z,4.5)){let lb=lastBlock
if(j%5===0)shed(x,z,.8)
else tree(x,z,.8+rand())
if(lastBlock!==lb)ARCHI.push([x,z,.8,.8,lastBlock])
}}
}

// 建物と施設（fac.js）：メートルで設計した模型を 1m＝0.235 にして置く。敷地は平らにならし、まわりの地面との差は土台で埋める
function facility(kind,x,z,rot=0,opt={}){const [Wm,Dm]=opt.lw?[opt.lw,opt.ld]:FAC.SIZE[kind],wu=Wm*FM,du=Dm*FM,c=Math.cos(rot),s=Math.sin(rot)
let lo=1e9,hi=-1e9;for(let a=-.5;a<=.5;a+=.25)for(let b=-.5;b<=.5;b+=.25){let g=groundAt(x+a*wu*c+b*du*s,z-a*wu*s+b*du*c);lo=Math.min(lo,g);hi=Math.max(hi,g)}
const y0=Math.max(hi,SEA+.2)+.012,al=autoLift;autoLift=false
const prev=bsc;startBlock(x,z,Math.hypot(wu,du)/2,(FAC.SIZE[kind][2]||12)*FM)
B(x,(y0+lo)/2-.05,z,wu+.02,y0-lo+.1,du+.02,0xb3ad9f,rot)
for(let a=-.5;a<=.5;a+=1/Math.ceil(wu))for(let b=-.5;b<=.5;b+=1/Math.ceil(du))markBld(x+a*wu*c+b*du*s,z-a*wu*s+b*du*c,.75)
bsc={ox:x,oz:z,k:FM,r:rot,y0,loc:1};let info=FAC[kind](opt)||{};bsc=prev;block=null;autoLift=al
let fx=x+du/2*s,fz=z+du/2*c;PLACES.push([fx,fz,.5]);FACS.push([kind,x,z,rot,y0]);FACR.push([x,z,wu/2+.4,du/2+.4,c,s]);return info}
// 大きめの町：碁盤の目の道、通りに面した家、まん中に商店街と事務所（職場）。線路と水はよける
// ===== 街区の設計：格子の線（通り）を先に決め、ちゃんと囲まれた街区だけを使う。行き止まりの切れはしは残さない =====
// GX,GZ：通りの線の位置。own(cx,cz)：その街区をどの町が使うか（使わないなら-1）。okR(x,z)：道を通せるか。blk(x,z)：街区の中が建てられるか
const XROADS=[],PATHS=[]
// 駅前の町の道（ROADS）は、決めた幅のまま面にする（ラスターの骨格からだと幅が細くなり、歩道とのあいだに草のすき間ができる）
for(let [a,b,w] of ROADS){let L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/.5)),D=[];for(let i=0;i<=n;i++)D.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);PATHS.push([D,w])}
// 大通り（z=0）の地面の部分（高架へ上がる前、x=-23.5〜-12.5）も同じ面にして、南北の道とすき間なくつなぐ
// 中央ビル北口の川の橋（z=-28.6）：車が渡れるよう、橋の床の高さで道をつなぐ（別にななめの橋を重ねていたのはやめた）
{MARKP=true;for(const [z,w] of [[-28.6,2.0],[-37.3,2.0],[-9.97,1.9],[-18.55,3.1]])markSeg([7.75,z],[16.25,z],w,.118);MARKP=false}
{MARKP=true;markSeg([CX,0],[58,0],3.44,.08);MARKP=false;let D=[];for(let x=CX;x<=58+1e-6;x+=.5)D.push([x,0]);for(const [x,z] of RAMP.slice(1))D.push([x,z]);PATHS.push([D,3.44])}  // 陸橋を やめて、大通りは 地面の まま 東へ、そこから 南の 道へ
function planGrid(GX,GZ,own,okR,blk,anchorOnly=false,minFill=.6){const O=new Map(),E=new Set(),pre=(x,z)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let q=fIdx(x+i,z+j);if(q>=0&&ROADR[q]===1)return true}return false}
for(let i=0;i+1<GX.length;i++)for(let j=0;j+1<GZ.length;j++){let a=GX[i],b=GX[i+1],c=GZ[j],d=GZ[j+1],id=own((a+b)/2,(c+d)/2);if(id<0)continue
let n=0,g=0;for(let x=a+1.2;x<=b-1.2;x+=1.3)for(let z=c+1.2;z<=d-1.2;z+=1.3){n++;if(blk(x,z))g++}if(n&&g/n>=minFill)O.set(i+','+j,id)}
// okR が 2 を返すところは踏切で渡れる線路。線路に沿って長く走る道はだめ
const X=new Set(),edgeOK=(ax,az,bx,bz,key)=>{let L=Math.hypot(bx-ax,bz-az),m=Math.ceil(L/.5),rl=0;for(let t=0;t<=m;t++){let v=okR(ax+(bx-ax)*t/m,az+(bz-az)*t/m);if(!v)return false;if(v===2)rl++}if(rl*.5>5.5)return false;if(rl&&key)X.add(key);return true}
for(let k of O.keys()){let [i,j]=k.split(',').map(Number)
for(let [key,ax,az,bx,bz] of [['h,'+i+','+j,GX[i],GZ[j],GX[i+1],GZ[j]],['h,'+i+','+(j+1),GX[i],GZ[j+1],GX[i+1],GZ[j+1]],['v,'+i+','+j,GX[i],GZ[j],GX[i],GZ[j+1]],['v,'+(i+1)+','+j,GX[i+1],GZ[j],GX[i+1],GZ[j+1]]])
if(!E.has(key)&&edgeOK(ax,az,bx,bz,key))E.add(key)}
// 両はしがもう通りになっている線は、間の街区がなくても通す（高架の下・空き地をぬける道）
{const used=new Set();for(let k of E){let [t,i,j]=k.split(','),I=+i,J=+j;used.add(I+','+J);used.add(t==='h'?(I+1)+','+J:I+','+(J+1))}
for(let i=0;i<GX.length;i++)for(let j=0;j<GZ.length;j++)if(pre(GX[i],GZ[j]))used.add(i+','+j)
for(let i=0;i<GX.length;i++)for(let j=0;j<GZ.length;j++){if(!used.has(i+','+j))continue
// となりの通りまで（間に通りのない交差点が2つまで）まっすぐのばして結ぶ
for(let [t,di,dj] of [['h',1,0],['v',0,1]])for(let m=1;m<=3;m++){let ii=i+di*m,jj=j+dj*m;if(ii>=GX.length||jj>=GZ.length)break;if(!used.has(ii+','+jj))continue
let keys=[],good=true;for(let s2=0;s2<m;s2++){let a=i+di*s2,b=j+dj*s2,k=t+','+a+','+b;if(!E.has(k)&&!edgeOK(GX[a],GZ[b],GX[a+di],GZ[b+dj],k)){good=false;break}keys.push(k)}
if(good)for(let k of keys)E.add(k);break}}}
// 行き止まりを消す（すでにある道につながる端は残す）
const ends=k=>{let [t,i,j]=k.split(','),I=+i,J=+j;return t==='h'?[[I,J],[I+1,J]]:[[I,J],[I,J+1]]}
let changed=true;while(changed){changed=false;const deg=new Map();for(let k of E)for(let [i,j] of ends(k))deg.set(i+','+j,(deg.get(i+','+j)||0)+1)
for(let k of [...E]){for(let [i,j] of ends(k)){if(deg.get(i+','+j)>1)continue;if(pre(GX[i],GZ[j]))continue;E.delete(k);changed=true;break}}}
// ほかの道につながらない小さな島のような通りは使わない
{const nodes=new Map();for(let k of E)for(let [i,j] of ends(k)){let n=i+','+j;if(!nodes.has(n))nodes.set(n,[]);nodes.get(n).push(k)}
const seen=new Set(),comps=[];for(let k0 of [...E]){if(seen.has(k0))continue;let st=[k0],comp=[],anc=false;seen.add(k0);while(st.length){let k=st.pop();comp.push(k);for(let [i,j] of ends(k)){if(pre(GX[i],GZ[j]))anc=true;for(let k2 of nodes.get(i+','+j))if(!seen.has(k2)){seen.add(k2);st.push(k2)}}}
comps.push([comp,anc])}
// 小さな町は、いちばん大きなまとまりだけ残す
let big=comps.reduce((b,c)=>c[0].length>(b?b[0].length:0)?c:b,null);for(let c of comps)if(anchorOnly?!c[1]:c!==big)for(let k of c[0])E.delete(k)}
for(let k of [...X])if(!E.has(k))X.delete(k)
return {GX,GZ,O,E,X}}
// 計画どおりに通りを引く：ひとつながりのまっすぐな通りは一本の道としてまとめる
function drawPlan(P,wide){const {GX,GZ,E,X}=P,pre=(x,z)=>{let q=fIdx(x,z);return q>=0&&ROADR[q]===1}
const has=(t,i,j)=>E.has(t+','+i+','+j)&&!X.has(t+','+i+','+j)
for(let k of X){let [t,i,j]=k.split(','),I=+i,J=+j,w=wide(t,t==='h'?J:I),a=[GX[I],GZ[J]],b=t==='h'?[GX[I+1],GZ[J]]:[GX[I],GZ[J+1]];XROADS.push([a,b,w]);markSeg(a,b,w)}
for(let j=0;j<GZ.length;j++){let i=0;while(i<GX.length-1){if(!has('h',i,j)){i++;continue}let a=i;while(has('h',i,j))i++;let x0=GX[a],x1=GX[i],z=GZ[j],w=wide('h',j)
let segs=[],cur=null;for(let k=a;k<i;k++){let m=pre((GX[k]+GX[k+1])/2,z);if(!m){if(!cur)cur=[GX[k],GX[k+1]];cur[1]=GX[k+1]}else if(cur){segs.push(cur);cur=null}}if(cur)segs.push(cur)
for(let [u,v] of segs)street((u+v)/2,z,v-u+w,w)}}
for(let i=0;i<GX.length;i++){let j=0;while(j<GZ.length-1){if(!has('v',i,j)){j++;continue}let a=j;while(has('v',i,j))j++;let x=GX[i],w=wide('v',i)
let segs=[],cur=null;for(let k=a;k<j;k++){let m=pre(x,(GZ[k]+GZ[k+1])/2);if(!m){if(!cur)cur=[GZ[k],GZ[k+1]];cur[1]=GZ[k+1]}else if(cur){segs.push(cur);cur=null}}if(cur)segs.push(cur)
for(let [u,v] of segs)street(x,(u+v)/2,w,v-u+w)}}}
function bigTown(x0,x1,z0,z1,o={}){
const bx=o.bx||9,bz=o.bz||8.5,dens=o.p??1,near=TS.filter(([x,z])=>x>x0-6&&x<x1+6&&z>z0-6&&z<z1+6),ex=[...(o.ex||[])]
const ok=(x,z,r=0)=>{let g=groundAt(x,z);if(g<SEA+.45||g>(o.maxH??99)||slopeAt(x,z)>.3||GW[Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS)])return false;for(let [tx,tz] of near)if((tx-x)**2+(tz-z)**2<(3.2+r)**2)return false;for(let [ex0,ex1,ez0,ez1] of ex)if(x>ex0-r&&x<ex1+r&&z>ez0-r&&z<ez1+r)return false;return true}
const free=(x,z,r)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let q=fIdx(x+i*r,z+j*r);if(q<0||BLD[q])return false}let c=fIdx(x,z);return c>=0&&!ROADR[c]}
let al=autoLift;autoLift=true;let gx=[],gz=[],n={home:0,shop:0,office:0}
let P=o.plan,gi0=0,gj0=0
if(P){let I=P.GX.map((x,i)=>[x,i]).filter(([x])=>x>=x0-16&&x<=x1+16),J=P.GZ.map((z,j)=>[z,j]).filter(([z])=>z>=z0-16&&z<=z1+16);gx=I.map(a=>a[0]);gz=J.map(a=>a[0]);gi0=I[0]?.[1]??0;gj0=J[0]?.[1]??0}
else{for(let x=x0;x<=x1+.01;x+=bx)gx.push(x);for(let z=z0;z<=z1+.01;z+=bz)gz.push(z)}
const mine=(i,j)=>P?P.O.get((i+gi0)+','+(j+gj0))===o.id:true,road=(t,i,j)=>P?P.E.has(t+','+(i+gi0)+','+(j+gj0)):true
const SITES=[],cxm0=(x0+x1)/2,czm0=(z0+z1)/2
for(let kind of o.sites||[]){const wu=FAC.SIZE[kind][0]*FM,du=FAC.SIZE[kind][1]*FM;let best=null
for(let ni=1;ni<=2&&!best;ni++)for(let nj=1;nj<=2;nj++)for(let i=0;i+ni<gx.length;i++)for(let j=0;j+nj<gz.length;j++){
let ax=gx[i]+.95,bx2=gx[i+ni]-.95,az=gz[j]+.95,bz2=gz[j+nj]-.95;if(bx2-ax<wu||bz2-az<du)continue;{let m=true;for(let a=0;a<ni;a++)for(let b=0;b<nj;b++)if(!mine(i+a,j+b))m=false;if(!m||!road('h',i,j+nj))continue}
let cx=ni>1?(ax+bx2)/2:ax+wu/2+(hash2(i*7+3,j*5)<.5?0:bx2-ax-wu),cz=bz2-du/2,R=[cx-wu/2,cx+wu/2,cz-du/2,cz+du/2],good=true
for(let a=R[0];a<=R[1]+.01&&good;a+=.8)for(let b=R[2];b<=R[3]+.01;b+=.8){if(!ok(a,b,0)){good=false;break}let q=fIdx(a,b);if(q>=0&&(BLD[q]||ROADR[q])&&!(ni>1||nj>1)){good=false;break}}
for(let S of SITES)if(R[0]<S[1][1]+1&&R[1]>S[1][0]-1&&R[2]<S[1][3]+1&&R[3]>S[1][2]-1)good=false
if(!good)continue;let sc=Math.hypot(cx-cxm0,cz-czm0)+(ni*nj-1)*40;if(!best||sc<best[0])best=[sc,R,cx,cz,ni,nj]}
if(best){SITES.push([kind,best[1],best[2],best[3]]);ex.push(best[1])}}
const cxm=(x0+x1)/2,czm=(z0+z1)/2
const okR=(x,z)=>{let g=groundAt(x,z);if(g<SEA+.45||g>(o.maxH??99)||slopeAt(x,z)>.3||GW[Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS)])return 0;for(let [ex0,ex1,ez0,ez1] of ex)if(x>ex0-.4&&x<ex1+.4&&z>ez0-.4&&z<ez1+.4)return 0
let r=1;for(let [tx,tz,ty,f] of near)if((tx-x)**2+(tz-z)**2<3.4**2){if(f===1||ty-g>2.4)continue;if((tx-x)**2+(tz-z)**2<2.2**2&&Math.abs(ty-.26-g)>.45)return 0;r=2}return r}
if(!P){P=planGrid(gx,gz,(cx,cz)=>cx>x0&&cx<x1&&cz>z0&&cz<z1?0:-1,okR,(x,z)=>ok(x,z,0));o.id=0;let zc=gz.reduce((b,z,j)=>Math.abs(z-czm)<Math.abs(gz[b]-czm)?j:b,0);drawPlan(P,(t,k)=>t==='h'&&k===zc?2.1:1.5)}
if(o.dense)for(let i=0;i<gx.length-1;i++)for(let j=0;j<gz.length-1;j++){if(!mine(i,j))continue
let ax=gx[i]+1.15,bxx=gx[i+1]-1.15,za=gz[j]+1.2,zb=gz[j+1]-1.2,dd=(zb-za)/2-.08
for(let [zz,f,jj] of [[za+dd/2,-1,j],[zb-dd/2,1,j+1]]){if(!road('h',i,jj))continue;let x=ax
while(x<bxx-1.4){let w=Math.min(bxx-x,1.7+rand()*1.9);if(bxx-x-w<1.5)w=bxx-x;let cx=x+w/2;x+=w+.16
if(!ok(cx,zz,.5)||!free(cx,zz,.45))continue
if(rand()>o.dense){placeRot=f>0?0:pi;home(cx,zz,2);n.home++;continue}
if(rand()<.05){B(cx,.05,zz,w-.1,.1,dd-.1,0x7ea35a);tree(cx,zz,.55,'b');continue}
let dS=Math.hypot(cx-SX,zz-SZ),fl=Math.max(2,Math.round(Math.max(2.5,15-dS*.085)*(.55+rand()*.75))),r=rand()
let type=fl>=9?[0,1,5,4,0,3][Math.floor(r*6)]:fl>=5?[1,2,3,4,2,0][Math.floor(r*6)]:[2,3,6,3,2,1][Math.floor(r*6)]
markBld(cx,zz,Math.max(w,dd)/2);let pl=[cx,zz,Math.max(w,dd)/2];PLACES.push(pl);lastBlock=null
cityBld(cx,zz,w-.12,dd-.12,fl,type,f);BUILDS.push({x:cx,z:zz,r:pl[2],b:lastBlock,pl});n.office++}}}
if(o.dense){for(let zz=z0+1.5;zz<=z1-1.5;zz+=2.9)for(let xx=x0+1.5;xx<=x1-1.5;xx+=2.9){let cx=xx+(hash2(xx,zz)-.5)*.6,cz=zz+(hash2(zz,xx)-.5)*.6
let sz=2.3;if(!ok(cx,cz,.2))continue;if(!free(cx,cz,1.1)){if(!free(cx,cz,.75))continue;sz=1.5}let nr=false;for(let r=1;r<=7&&!nr;r++)for(let k of [[r,0],[-r,0],[0,r],[0,-r]]){let q=fIdx(cx+k[0]*1.3,cz+k[1]*1.3);if(q>=0&&ROADR[q]===1){nr=true;break}}if(!nr)continue
let fl=1+Math.floor(rand()*(sz>2?4:3)),type=[6,3,2,6,1,0][Math.floor(rand()*6)];markBld(cx,cz,sz/2+.1);let pl=[cx,cz,sz/2+.1];PLACES.push(pl);lastBlock=null
cityBld(cx,cz,sz,sz,fl,type,hash2(cx,cz)<.5?1:-1);BUILDS.push({x:cx,z:cz,r:pl[2],b:lastBlock,pl});n.office++}}
else for(let i=0;i<gx.length-1;i++)for(let j=0;j<gz.length-1;j++){if(!mine(i,j))continue;let ax=gx[i]+1.75,bxx=gx[i+1]-1.75
for(let [zz,f,rot,jj] of [[gz[j]+1.95,-1,pi,j],[gz[j+1]-1.95,1,0,j+1]]){if(!road('h',i,jj))continue;for(let x=ax+1.05;x<=bxx-1.05+.01;x+=2.35){
if(!ok(x,zz,.9)||!free(x,zz,.65))continue
if(hash2(x*1.7+3,zz*2.3)>dens){if(hash2(x,zz*5)<.5)tree(x,zz,.7+hash2(zz,x)*.4);continue}
let dc=Math.hypot((x-cxm)/(x1-x0),(zz-czm)/(z1-z0))
if(o.hotel&&dc<.35&&!n.hotel&&free(x,zz,1.8)){hotel(x,zz);n.hotel=1}
else if(o.inn&&(n.inn||0)<o.inn&&hash2(x*2.3,zz*1.9)<.55){placeRot=rot;pension(x,zz);n.inn=(n.inn||0)+1}
else if(o.shops&&dc<.3&&n.shop<o.shops&&hash2(x*3,zz*7)<.8){storefront(x,zz,f,2.5);n.shop++}
else if(o.office&&dc<.42&&n.office<o.office&&hash2(x*5,zz*3)<.45){tower(x,zz,2.1,1.9,3+Math.floor(hash2(x,zz)*4),Math.floor(hash2(zz,x)*4));n.office++}
else if(o.apt&&hash2(x*7,zz)<o.apt){tower(x,zz,1.9,1.7,(o.fl||2)+Math.floor(hash2(x*2,zz)*3),Math.floor(hash2(zz,x*3)*2));n.office++}
else{facility('house',x,zz+(rot?.55:-.55),rot);n.home++}}}}
for(let [kind,R,cx,cz] of SITES){facility(kind,cx,cz,0);n[kind]=(n[kind]||0)+1}
autoLift=al;return n}
// 島の町の道：途中で線路を横切るところは踏切にする（道は切らない）
function islandRoad(x0,x1,z){
let segs=[],cur=null
for(let x=x0;x<=x1+.01;x+=.5){let ok=groundAt(x,z)>-.12&&groundAt(x,z)<1.8;if(ok){if(!cur)cur=[x,x];cur[1]=x}else if(cur){segs.push(cur);cur=null}}
if(cur)segs.push(cur)
for(let [a,b] of segs){if(b-a<4)continue
street((a+b)/2,z,b-a+.5,1.56)
let best=null;for(let j=0;j<ocean.N;j+=.25){let p=ocean.pos(j);if(p.x<a-1||p.x>b+1)continue;let d=Math.abs(p.z-z);if(d<.8&&(!best||d<best[0]))best=[d,j]}
if(best){let p=ocean.pos(best[1]),y=.26+ocean.height(best[1]),ang=yaw0(ocean,best[1])
if(y>1.05){for(let k of [-1,1]){B(p.x,(y-.3)/2,z+k*1.15,3.2,y-.3,.3,0xa9a79f);B(p.x,y-.36,z+k*.4,3.4,.3,.25,0x6d7478)}continue}
B(p.x,y-.1,z,2.4,.14,1.5,0x8f8a7c,0)
for(let k of [-1,1])for(let q of [-1,1]){let px=p.x+q*1.9,pz=z+k*.98
B(px,.45,pz,.07,.9,.07,0x222222);B(px,.86,pz,.55,.08,.03,0xf1c232,0,.6);B(px,.86,pz,.55,.08,.03,0xf1c232,0,-.6);B(px,.68,pz,.16,.16,.05,0xd3382c,0,0,0,disk)}}}}
function yaw0(sec,j){let a=sec.pos(j-.5),b=sec.pos(j+.5);return -Math.atan2(b.z-a.z,b.x-a.x)}
function separated(path,x,z,r){
for(let j=0;j<path.N;j+=1.5){let p=path.pos(j);if((p.x-x)**2+(p.z-z)**2<r*r)return false}
return true
}
layer=4
{const ES=starts[1]+M20+10,ep=track(ES),SI=starts[1]+bayM+ISLE[0],sp=track(SI)
const stEx=(p)=>[p.x-6,p.x+6,p.z-11,p.z+11]
window.__towns={shiomi:bigTown(331,377,108,143,{shops:10,office:4,ex:[[sp.x-11,sp.x+11,sp.z-6,sp.z+6]]}),higashi:bigTown(381,417,68,96,{shops:7,office:2,ex:[stEx(ep)]})}}
layer=0
{const sh=[SHIN_W-2,500,SZ-5.5,SZ+5.5],cy=[CITY[0]-2,CITY[1]+2,CITY[2]-2,CITY[3]+2],ex=[sh,cy],T={}
const ring=[]
// まん中（新幹線駅の街）から外へ：ビル→マンション→家の多い町→まばらな家
const L=[[22,{dense:.97}],[22,{dense:.8}],[20,{p:.8,apt:.14,fl:2}],[20,{p:.6}],[18,{p:.38}]]
let r0=3;L.forEach(([w,o],k)=>{let r1=r0+w,[x0,x1,z0,z1]=CITY
for(let [nm,R] of [['n',[x0-r1,x1+r1,z0-r1,z0-r0]],['s',[x0-r1,x1+r1,z1+r0,z1+r1]],['w',[x0-r1,x0-r0,z0-r0,z1+r0]],['e',[x1+r0,x1+r1,z0-r0,z1+r0]]]){
R[2]=Math.max(R[2],-322);if(R[3]-R[2]<8||R[1]-R[0]<8)continue;ring.push([nm+(k+1),R,{...o,maxH:4.5}])}
r0=r1+1})
const SITE={s2:['hospital','koban','conbini'],e2:['mansion','fire'],s3:['school','gas'],e3:['conbini','mansion'],n2:['mansion','gas']}
// 街全体でひとつの格子：中心街の大通り（STX・AV）をそのまま外へのばし、外側は 9×8.5 の街区
const GXs=[...STX],GZs=[...AV].sort((a,b)=>a-b);while(GXs[0]>-140)GXs.unshift(GXs[0]-9);while(GXs.at(-1)<182)GXs.push(GXs.at(-1)+9);while(GZs[0]>-322)GZs.unshift(GZs[0]-8.5);while(GZs.at(-1)<-80)GZs.push(GZs.at(-1)+8.5)
const nearT=TS.filter(([x,z])=>x>-150&&x<190&&z>-330&&z<-70),okCity=(x,z,r,soft)=>{let g=groundAt(x,z);if(g<SEA+.45||g>4.5||slopeAt(x,z)>.3||GW[Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS)])return false
// 道（soft）は、高架の下とトンネルの上なら線路のそばを通ってよい
for(let [tx,tz,ty,f] of nearT)if((tx-x)**2+(tz-z)**2<(3.2+r)**2){if(soft&&(f===1||ty-g>2.4))continue;return false}
for(let [k,[a,b,c,d]] of ex.entries())if(!soft&&k!==1&&x>a-r&&x<b+r&&z>c-r&&z<d+r)return false;return true}
const PLN=planGrid(GXs,GZs,(cx,cz)=>ring.findIndex(([nm,[a,b,c,d]])=>cx>a-1&&cx<b+1&&cz>c-1&&cz<d+1),(x,z)=>okCity(x,z,.4,true),(x,z)=>okCity(x,z,0,false)&&!(x>CITY[0]-2&&x<CITY[1]+2&&z>CITY[2]-2&&z<CITY[3]+.5),true,.75)
const main=new Set([...STX,...AV]);drawPlan(PLN,(t,k)=>main.has(t==='h'?GZs[k]:GXs[k])?2.1:1.5)
ring.forEach(([nm,[a,b,c,d],o],k)=>T[nm]=bigTown(a,b,c,d,{...o,ex,sites:SITE[nm],plan:PLN,id:k}))
window.__towns=Object.assign(window.__towns||{},{suburbs:T})}
for(let [X,Z,r] of [[20,62,.4],[143,163,2.1],[210,99,-.6],[122,55,1.2],[70,56,2.8],[189,118,.2]])boat(X,Z,r,1.5,pick([0xf3f1ea,0xe9eef2,0xf2ede0]),pick([0x2f6aa5,0xb6382c,0x2f7d5b]))
street(169,144,46,1.7)
// 青海岬：漁村の家なみ（間口も向きも少しずつちがい、物置・石垣・干し物）
for(let i=0;i<10;i++){let X=147+4.65*i+(hash2(i,41)-.5)*1.9,Z=140.86-(hash2(i,43))*2.2,pr=placeRot;placeRot=(hash2(i,47)-.5)*.5;home(X,Z,hash2(i,53)<.6?2:1);placeRot=pr;if(i%2)tree(X,146,.68)
{let r=lrng(X,Z);DETL=true;if(r()<.6){let sx=X+(r()<.5?-1.55:1.55);B(sx,.25,Z-.3,.55,.5,.6,[0x8a8478,0x6f6a5f,0x9a7a5a][Math.floor(r()*3)]);B(sx,.53,Z-.3,.62,.04,.68,0x6e7478,0,.12)}
if(r()<.5)for(let t=0;t<6;t++)B(X-1.1+t*.44,.12,Z+1.25,.42,.22,.16,[0x9a958a,0x8a857a,0xa8a296][Math.floor(r()*3)])
if(r()<.45){let hx=X+(r()-.5)*1.2;for(let sd of [-.45,.45])B(hx+sd,.3,Z-1.25,.03,.6,.03,0x8a8b84);B(hx,.58,Z-1.25,.95,.02,.02,0x8a8b84);for(let t=-.3;t<=.31;t+=.15)B(hx+t,.5,Z-1.25,.1,.14,.015,[0xf2f0ea,0x2c5d9b,0xe8a8b8,0xe0b23a][Math.floor(r()*4)])}DETL=false}}
// 青海岬の漁港：岸壁・係船柱・防舷材、物揚げ場、作業小屋、船揚げ場、網干し、魚箱、漁師
{const r=lrng(171,160),G=-.03
B(171,G+.02,160.9,44,.05,7.2,0xa9a69c);B(171,-.35,164.6,44,.8,.3,0xb5b2a8);DETL=true;for(let x=150;x<192;x+=1.1)B(x,G+.03,160.9,.02,.01,7.1,0x8e8b82);DETL=false
for(let x=151;x<192;x+=3.1){if([158,170,182].some(a=>Math.abs(x-a)<1.3))continue;B(x,G+.13,164.25,.14,.2,.14,0x3a3d3e,0,0,0,disk);B(x,G+.24,164.25,.2,.05,.2,0x3a3d3e,0,0,0,disk);B(x+1.5,-.2,164.78,.22,.22,.08,0x1d2124,0,0,pi/2,disk)}
// 作業小屋（波板屋根）と漁具小屋
for(let [x,w,c] of [[153,4.2,0xc9c4b0],[176,3.4,0x9aa3a0],[188,2.6,0xb8a07a]]){B(x,.55,157.5,w,1.1,2.2,c);B(x,1.16,157.5,w+.3,.06,2.5,0x8e9aa0,0,0,.06);B(x,.5,158.62,w*.45,.95,.03,0x5a6266);DETL=true;for(let t=-w/2;t<w/2;t+=.12)B(x+t,1.2,157.5,.02,.02,2.5,0x7a868c,0,0,.06);DETL=false}
// 船揚げ場：海へ下るスロープと引き上げた小船
B(164,-.25,163.6,4.2,.1,3.4,0xb0ada2,0,.14,0);for(let [x,ry,c] of [[162.9,.1,0x2f6aa5],[165.1,-.08,0xb6382c]]){let ca=Math.cos(ry),sa=Math.sin(ry),h=[[0,1.7,.6],[.75,1.1,.5],[1.2,.5,.34]];for(let [o,l,w] of h)B(x+sa*o,.18,161.4+ca*o,w,.26,l,0xf3f1ea,ry);B(x,.3,161.2,.62,.05,2.4,c,ry);B(x-sa*.6,.42,161.4-ca*.6,.42,.3,.45,0xe8e6de,ry);B(x,.02,161.4,.08,.05,2.6,0x6f4a33,ry);B(x-sa*1.15,.28,161.4-ca*1.15,.08,.22,.08,0x3a3d3e,ry)}
// 網干し・ブイ・魚箱・漁師
DETL=true;for(let k=0;k<2;k++){let x=178.5+k*3.2;for(let sd of [-1.2,1.2])B(x+sd,.45,161.2,.05,.9,.05,0x6f4a33);B(x,.86,161.2,2.5,.03,.03,0x6f4a33);B(x,.55,161.2,2.3,.6,.04,[0x2f7d5b,0x4a6a8a][k])}
for(let i=0;i<14;i++)B(149.5+r()*3+(i%2)*36,.12,159.5+r()*3,.22,.22,.22,[0xe8692a,0xe0b23a,0xf2f0ea][Math.floor(r()*3)],0,0,0,ball)
for(let k=0;k<5;k++){let x=156+r()*30,z=159.6+r()*2.4,c=[0x2c6fb0,0xe8e6de,0xe0b23a][Math.floor(r()*3)],n=1+Math.floor(r()*4);for(let t=0;t<n;t++)B(x,.08+t*.13,z,.42,.12,.28,c,r()*.2)}
DETL=false
for(let [x,z,ry,c] of [[167,161.5,1.2,0x2c5d9b],[179.5,160.4,0,0xf2f0ea],[184,162.3,2.6,0x3f6e4c],[154.5,159.6,.6,0xe0b23a]]){B(x,G+.13,z,.1,.26,.07,0x2b3438,ry);B(x,G+.35,z,.13,.2,.09,c,ry);B(x,G+.5,z,.085,.085,.085,0xc69a76,ry,0,0,ball);B(x,G+.56,z,.11,.03,.11,0xf2f0ea,ry,0,0,disk)}}
for(let j=0;j<3;j++){
let x=158+j*12
B(x,.03,163,1.89,.21,9,0x916c48)
for(let k of [-1,1])boat(x+k*2.1,165.6+k*.4,pi/2+k*.08,1.1,0xf3f1ea,k>0?0x2f6aa5:0x2f7d5b)
}
for(let j=0;j<9;j++)B(186,j*.82+.41,156,2.32-j*.11,.83,2.32-j*.11,j%3===1?0xc2412e:white,0,0,0,disk)
B(186,7.82,156,1.24,1.1,1.24,glow,0,0,0,disk);B(186,8.46,156,2.02,.32,2.02,0x2b3744,0,0,0,disk)
for(let j=54;j<98;j+=2){
let p=track(starts[1]+j),a=yaw(starts[1]+j)
for(let side of [-1,1]){
let u=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(u,.72+side*1.68)
let r=track(starts[1]+j+2).addScaledVector(new V(Math.sin(yaw(starts[1]+j+2)),0,Math.cos(yaw(starts[1]+j+2))),.72+side*1.68)
beam(q,r,.145,0xb34328);beam(q.clone().setY(q.y+1.43),r.clone().setY(r.y+1.43),.115,0xc64f32)
beam(q,r.clone().setY(r.y+1.43),.101,0xc64f32);beam(q,q.clone().setY(q.y+1.43),.089,0xbe4229)
}}
layer=8;autoLift=true
for(let j=ALP_OFF+4;j<alpine.N-85;j+=1.65){
let p=alpine.pos(j),q=alpine.pos(j+.1).sub(p).normalize(),k=(rand()<.5?1:-1)*(5.5+rand()*10)
let X=p.x+k*q.z,Z=p.z-k*q.x
if(Math.abs(j-gorge)<21||Math.abs(j-pineM)<20)continue
tree(X,Z,.8+rand()*.6,'c')
}
// 区画の幅を行ごとにばらつかせる（同じ大きさの畑が碁盤目に並ばないように）。行の全体の幅は変えない
const CUTS=(x0,n,step,seed)=>{let w=Array.from({length:n},(_,i)=>.62+hash2(seed,i*7+1)*.76),S=w.reduce((a,b)=>a+b,0),x=x0-step/2,out=[];for(let i=0;i<n;i++){let W=w[i]/S*n*step;out.push([x+W/2,W]);x+=W}return out}
for(let j=0;j<4;j++)CUTS(-215,4,7,j*13+5).forEach(([X,W],i)=>plot(X,-100+j*8,W-.46,7.58,j%2?'rice':'veg',i%2))
// 畑ごとにちがう作物と使い方：ビニールハウス・休耕地・とうもろこし・キャベツ。区画の列のあいだに用水路
var farm;{farm=(x,z,w,d,h)=>{let y=autoLift?0:groundAt(x,z),r=lrng(x,z)
if(h<.16){for(let k of [-1.6,0,1.6]){B(x,y+.05,z+k,1.3,w-1,1.3,0xdfe8ea,0,pi/2,0,disk);DETL=true;for(let t=-w/2+.6;t<w/2-.5;t+=.6)B(x+t,y+.05,z+k,.03,1.34,1.34,0xb8c4c8,0,pi/2,0,disk);DETL=false}}
else if(h<.3){B(x,y+.21,z,w-.3,.02,d-.3,0x8a6e4e);DETL=true;for(let k=0;k<26;k++)B(x+(r()-.5)*(w-.6),y+.24,z+(r()-.5)*(d-.6),.25,.12,.25,[fMat,0x9aa058],r()*6,0,0,lump1);DETL=false}
else if(h<.42){for(let t=-w/2+.5;t<w/2-.3;t+=.42)B(x+t,y+.4,z,.18,.7,d-.6,[fMat,[0x6f9a3a,0x7fa840][Math.floor(r()*2)]],0,0,0)}
else if(h<.55){DETL=true;for(let t=-w/2+.5;t<w/2-.3;t+=.4)for(let u=-d/2+.5;u<d/2-.3;u+=.4)B(x+t,y+.14,z+u,.24,.16,.24,[fMat,[0x8fb860,0x9ac46a,0x7aa850][Math.floor(r()*3)]],r()*6,0,0,lump1);DETL=false}}
for(let j=0;j<4;j++)CUTS(-215,4,7,j*13+5).forEach(([X,W],i)=>farm(X,-100+j*8,W-.46,7.58,hash2(i*7+3,j*5+1)))
for(let j=0;j<3;j++){let z=-100+j*8+3.98,y=autoLift?0:groundAt(-204.5,z);B(-204.5,y+.07,z,28,.06,.32,0x5f8a8a);for(let k of [-1,1])B(-204.5,y+.12,z+k*.17,28,.1,.05,0xb5b2a8)}}
for(let i=0;i<7;i++){let X=-218+(hash2(i,61)-.5)*1.8,Z=-94+i*4.75+(hash2(i,67)-.5)*1.4;shed(X,Z,1.1);tree(X-2,Z-1,1.22)}
street(-221,-80,1.96,48)
{let P=[];for(let i=0;i<=70;i++){let X=-171+i*1.15,Z=-43+Math.sin(i*.115)*6;P.push([X,Z,groundAt(X,Z)+.05])}
const n=P.length,N=P.map((p,i)=>{let a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [-dz/L,dx/L]}),off=(i,o,dy)=>[P[i][0]+N[i][0]*o,P[i][2]+dy,P[i][1]+N[i][1]*o]
for(let i=0;i<n-1;i++){stripQuad(off(i,1.6,0),off(i,-1.6,0),off(i+1,1.6,0),off(i+1,-1.6,0),0x589ca9);for(let k of [-1,1])stripQuad(off(i,k*2.1,-.02),off(i,k*1.6,-.01),off(i+1,k*2.1,-.02),off(i+1,k*1.6,-.01),0x7e9a5a)
for(let o of [-2,-1,0,1,2])markBld(P[i][0]+N[i][0]*o,P[i][1]+N[i][1]*o,.7)}}
for(let j=0;j<2;j++)CUTS(-142,7,7,j*31+9).forEach(([X,W])=>plot(X,-34+j*8,W-.24,7.5))
for(let j=0;j<2;j++)CUTS(-142,7,7,j*31+9).forEach(([X,W],i)=>farm(X,-34+j*8,W-.24,7.5,hash2((j*7+i)*11+5,29)))
for(let [X,Z] of [[-118,-66],[-154,-123],[-201,-20],[-110,1]]){for(let i=-1;i<=1;i++){shed(X+4*i+(hash2(X+i,Z)-.5)*1.4,Z+(hash2(Z+i,X)-.5)*2,.96);tree(X+4*i,Z+3,1.3)}}
window.__towns=Object.assign(window.__towns||{},{inaho:bigTown(-128,-104,-76,-56,{p:.65,maxH:10,bx:8,bz:8}),shirakaba:bigTown(-216,-190,-70,-44,{shops:6,office:0,inn:6,hotel:1})})
autoLift=false
// 深緑峡：谷底の川の白波・岩、高原から落ちる滝、上路アーチ橋
for(let i=0;i<260;i++){let z=-330+rand()*210,cx=-126+(z<-178?10*Math.sin((z+178)/32):0),x=cx+(rand()-.5)*4.4,y=groundAt(x,z)
if(y>6||z>-123)continue
if(rand()<.45)B(x,y+.04,z,.07,.03,.4+rand()*1.4,0xd9f0ee)
else B(x,y+.2,z,.6+rand()*1.4,.5+rand()*.8,.6+rand()*1.4,pick([0x8a8678,0x76746a,0x9b968a]),rand()*3,rand(),0,ball)}
const WFT={value:0},WMIST=[]
// 滝：池からの小川が峡谷の奥の崖を落ちる
{let zl=-121,top=13.35,bot=groundAt(-126,-124.5)+.05
{// 流れ落ちる水：崖から少し浮いた水のカーテン。白い筋が上から下へ流れ続け、ふちは透けて岩が見える
let P=[];for(let z=-119.3;z>=-124.7;z-=.15){let y=groundAt(-126,z);P.push([z,Math.max(y,bot)])}
const n=P.length,C=12,pos=[],uv=[],idx=[]
for(let k=0;k<n;k++){let t=k/(n-1),w=.7+.75*t+.12*Math.sin(t*9),lift=.18+.25*Math.sin(Math.PI*Math.min(1,t*1.3))
for(let c=0;c<=C;c++){let u=c/C,o=(u-.5)*2*w,bulge=Math.cos((u-.5)*Math.PI)*.12;pos.push(-126+o,P[k][1]+.12+(lift+bulge)*.35,P[k][0]-lift-bulge);uv.push(u,t)}}
for(let k=0;k<n-1;k++)for(let c=0;c<C;c++){let a=k*(C+1)+c,b=a+1,d=a+C+1,e=d+1;idx.push(a,d,b,b,d,e)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
const wm=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide})
wm.onBeforeCompile=sh=>{sh.uniforms.uT=WFT;sh.vertexShader='varying vec2 vU;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvU=uv;')
sh.fragmentShader='uniform float uT;varying vec2 vU;\nfloat wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+1.),f.x),f.y);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float sp=uT*(1.1+vU.y*1.6);float n1=wn(vec2(vU.x*22.,vU.y*2.2-sp*1.8)),n2=wn(vec2(vU.x*55.+3.,vU.y*4.-sp*3.2)),n3=wn(vec2(vU.x*6.,vU.y*1.2-sp*1.1));
float streak=smoothstep(.35,.85,n1*.6+n2*.4);float foam=smoothstep(.72,1.,vU.y)+smoothstep(.06,0.,vU.y)*.6;
vec3 deep=vec3(.42,.62,.64),white=vec3(.96,.99,1.);diffuseColor.rgb=mix(deep,white,clamp(streak*.85+foam+n3*.2,0.,1.));
float edge=smoothstep(0.,.16,vU.x)*smoothstep(1.,.84,vU.x);diffuseColor.a=clamp(edge*(.55+.45*streak+foam),0.,1.)*(.8+.2*n3);}`)}
const wf=new T.Mesh(g,wm);wf.renderOrder=3;wf.receiveShadow=false;scene.add(wf)
// 水にぬれて黒っぽい岩肌（滝の幅より少し広く）
{const W=k=>1.05+.6*k/(n-1)+.18*Math.sin(k*.37)+.08*Math.sin(k*1.1),W2=k=>1.05+.6*k/(n-1)+.18*Math.sin(k*.29+2)+.08*Math.sin(k*.9+1)
for(let k=0;k<n-1;k++){let a=P[k],b=P[k+1];stripQuad([-126-W(k),a[1]+.04,a[0]-.05],[-126+W2(k),a[1]+.04,a[0]-.05],[-126-W(k+1),b[1]+.04,b[0]-.05],[-126+W2(k+1),b[1]+.04,b[0]-.05],0x51574c)
}}
// 落ち口の岩と白い泡
for(let i=0;i<6;i++)B(-126+(i-2.5)*.45,top+.08,-119.5+(rand()-.5)*.3,.35+rand()*.3,.22,.3,i%2?0x6f6a60:0x837d70,rand()*3,0,0,lump1)
for(let i=0;i<4;i++)B(-126+(i-1.5)*.35,top+.12,-119.75,.4,.14,.3,0xffffff,0,0,0,lump1)
// 滝つぼ：濃い青の深み、白い泡、まわりの岩
B(-126,bot+.03,-125.7,3.8,.04,2.8,0x3f7f8a,0,0,0,disk);B(-126,bot+.045,-125.7,2.4,.04,1.7,0x5f9ea6,0,0,0,disk)
for(let i=0;i<14;i++){let a=rand()*6.28,r=.3+rand()*1.1;B(-126+Math.cos(a)*r*1.3,bot+.08+rand()*.12,-125.2+Math.sin(a)*r*.6,.5+rand()*.5,.18+rand()*.2,.5+rand()*.5,0xf6fcfc,rand()*3,0,0,lump1)}
for(let i=0;i<16;i++){let a=rand()*6.28,r=1.8+rand()*.9;B(-126+Math.cos(a)*r*1.2,bot+.12,-125.7+Math.sin(a)*r*.8,.4+rand()*.7,.3+rand()*.4,.4+rand()*.7,pick([0x6b675e,0x58564f,0x7d786c]),rand()*3,rand(),0,lump1)}
// しぶきの霧：ふわふわ動く半透明の白
{let c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)
const tx=new T.CanvasTexture(c);for(let i=0;i<7;i++){let m=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:.35}));m.position.set(-126+(rand()-.5)*2.4,bot+.6+rand()*1.2,-125+(rand()-.5)*1.2);let sc=1.6+rand()*1.6;m.scale.set(sc,sc,1);m.userData={y:m.position.y,s:sc,p:rand()*6.28};scene.add(m);WMIST.push(m)}}}
B(-126,top+.02,zl+.4,1.9,.04,1.4,0xe6f4f3)
for(let i=0;i<14;i++)B(-126+(rand()-.5)*3,bot+.1,zl-3.2+(rand()-.5)*2,.8+rand()*.8,.25,.8+rand()*.8,0xf3fbfb,0,0,0,ball)
for(let i=0;i<10;i++)B(-126+(rand()-.5)*4.5,bot+.15,zl-2.5-rand()*3,.5+rand()*.8,.4,.5+rand()*.8,pick([0x8a8678,0x76746a]),rand()*3,0,0,ball)}
{let pine=0
const G=A3+gorge,deck=i=>track(G+i).y-.47
for(let side of [-1,1]){
let z=-162.73+side*1.61,foot=Math.min(Math.max(groundAt(-126-7.5,z),groundAt(-126+7.5,z))+.2,deck(0)-8),crown=deck(0)-1.25,prev=null
for(let i=-15;i<=15;i+=1.5){
let x=-126-i,top=new V(x,deck(i),z),g=groundAt(x,z)
if(Math.abs(i)<=7.5){let ap=new V(x,crown-(crown-foot)*(i/7.5)**2,z)
if(prev&&Math.abs(i-1.5)<=7.5)beam(prev,ap,.5,0xc14429)
if(Math.abs(i)%3<.1)beam(top,ap,.18,0x9f3826)
if(side===1)beam(ap,ap.clone().setZ(z-3.22),.24,0x9b392a)
prev=ap}
else if(g<top.y-.4&&Math.abs(i)%3<.1){beam(top,new V(x,g-.2,z),.34,0xb03c28);if(side===1)beam(new V(x,(top.y+g)/2,z),new V(x,(top.y+g)/2,z-3.22),.14,0x9b392a)}
if(i<15)beam(top,new V(x-1.5,deck(i+1.5),z),.36,0xcd472c)
beam(top,top.clone().setZ(-162.73-side*1.61),.12,0x87372b)
}}}
layer=0
for(let [m,from,to,top,lift] of [[at(2)+BEACH_SHIFT,-14.5,.2,.36,0],[A,-14.6,-5.4,.37,1],[A,11.4,14.6,.37,1]])for(let i=from;i<to;i+=.5){
let s=m+i,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.95)
if(lift){B(q.x,p.y+top-.12,q.z,.55,.2,2.04,0x949490,a);if(Math.abs(i%3)<.5)B(q.x,(p.y+top)/2-.2,q.z,.5,p.y+top,.5,0x91918c,a)}
else B(q.x,(p.y+top-.3)/2,q.z,.55,p.y+top+.04,2.18,0x81817b,a)
B(q.x,p.y+top-.04,q.z,.55,.1,lift?2.04:2.22,lift?0xaca99d:0xbdb9ac,a)
q.addScaledVector(n,1.04);B(q.x,p.y+top+.02,q.z,.55,.03,.17,0xf2c332,a)
}
setup(3)
for(let [m,lay] of [[starts[1]+coast.marks[4],1],[starts[3]+hills.marks[7]-2,2]])for(let k of [-1,1])for(let i=8.3;i<16.3;i+=.5){
layer=lay;let t=m+i*k,p=track(t),a=yaw(t),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.86)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0x949490,a);B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a)
q.addScaledVector(n,.74);B(q.x,p.y+.458,q.z,.55,.025,.15,amber,a)
}
layer=0;setup(12)
halt(171,150,0,0,'青 海 岬',0x207a9b,4)
halt(-227,-83,-pi/2,track(A3+pineM).y-.26,'白 樺 高 原',0x8a3b29,8)
for(let [m,mask] of [[starts[1]+bayM,4],[A3+pineM,8]]){
layer=mask
for(let k of [-1,1])for(let i=8.55;i<31;i+=.5){
let s=m+i*k,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a))
let q=p.clone().addScaledVector(n,-1.86)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0x949490,a)
B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a)
q.addScaledVector(n,.74);B(q.x,p.y+.458,q.z,.55,.025,.15,amber,a)
if(i%4<.5){
q.addScaledVector(n,-1.33)
B(q.x,p.y+1.51,q.z,.063,2.25,.063,0x435459,a)
B(q.x,p.y+2.63,q.z,.64,.096,.16,white,a)
}
}}
// 図鑑版：青海岬と中央ビルのあいだが長いので、島の町に駅を2つ足す
layer=4
for(let [o,name,col] of [[ISLE[0],'汐 見 島',0x2f7f6a],[M20+10-bayM,'東 浜',0x3a6ea5],[ISLE[1],'み な と 町',0x9a5a2a]]){let m=starts[1]+bayM+o,c=track(m);halt(c.x,c.z,yaw(m),c.y-.26,name,col,4)
for(let k of [-1,1])for(let i=8.55;i<15.3;i+=.5){
let s=m+i*k,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.86)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0x949490,a);B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a)
q.addScaledVector(n,.74);B(q.x,p.y+.458,q.z,.55,.025,.15,amber,a)}
// 新中央駅（在来線）：大通りの上の高架ホーム（両側）と屋根。新幹線の駅のとなり
if(o===ISLE[0]){let L0=layer,sg=new T.Group();scene.add(sg);sg.position.copy(track(NC)).setY(0);HALTS.push([sg,4]);layer=4;for(let k of [-1,1]){for(let i=-12.5;i<=12.5;i+=.5){let s2=NC+i,p=track(s2),a=yaw(s2),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,1.86*k)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0xd8d2c2,a);B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a)
let e=q.clone().addScaledVector(n,-.74*k);B(e.x,p.y+.458,e.z,.55,.025,.15,amber,a)
let r=q.clone().addScaledVector(n,.35*k);B(r.x,p.y+2.05,r.z,.55,.08,1.6,0xe8eae6,a)
if(Math.abs(i%3)<.01){let c=q.clone().addScaledVector(n,.75*k);B(c.x,p.y+1.25,c.z,.1,1.6,.1,0x8c9497)}}
for(let i of [-8,0,8]){let p=track(NC+i),q=p.clone().addScaledVector(new V(Math.sin(yaw(NC+i)),0,Math.cos(yaw(NC+i))),1.86*k);sign('新 中 央',q.x-sg.position.x,p.y+1.55,q.z-sg.position.z,1.6,.4,'#1c3f6e','#fff',sg,k>0?0:pi)}}
layer=L0}
stationHouse(m,c,name)}
function stationHouse(m,c,name){{let nx2=Math.sin(yaw(m)),nz2=Math.cos(yaw(m)),bx=c.x-nx2*4.3,bz=c.z-nz2*4.3,g=new T.Group();g.position.set(bx,c.y-.26,bz);g.rotation.y=yaw(m);scene.add(g)
let b=(x,y,z,w,h,d,col)=>B(x,y,z,w,h,d,col,0,0,0,box,g)
b(0,.7,0,7,1.6,2.4,0xe8e0cf);b(0,1.6,0,7.6,.2,2.9,0x6e3f2a);b(0,1.95,0,4,.6,1.6,0xe8e0cf);b(0,2.3,0,4.4,.14,2,0x6e3f2a)
for(let i=-3;i<=3;i+=1.5)b(i,.6,-1.22,1,.9,.04,glass)
sign(name.replace(/ /g,'')+'駅',0,1.3,-1.25,2.6,.5,'#6e3f2a','#fff',g,pi)
b(0,.02,-2.9,9,.06,3,0xcdc6b6);for(let i of [-3,3]){b(i,.6,-3.8,.07,1.2,.07,0x3e4a4f);b(i,1.2,-3.6,1.3,.06,.7,0xd9dcdc)}
b(1.5,.35,-3.9,2.4,.55,.55,0x2f8f6f);b(1.5,.66,-3.9,2.3,.1,.5,glass)}
// 駅の裏に小さな町並み
let ya=yaw(m),nx=Math.sin(ya),nz=Math.cos(ya),tx=Math.cos(ya),tz=-Math.sin(ya),cnt=0;autoLift=true
for(let row=0;row<3;row++)for(let i=-6;i<=6;i++){let off=-(5.2+row*2.9),X=c.x+nx*off+tx*i*2.75,Z=c.z+nz*off+tz*i*2.75
let fi=Math.round((X-GX0)/GS),fj=Math.round((Z-GZ0)/GS),q=fj*GNX+fi,fq=fIdx(X,Z);if(fq<0||BLD[fq]||GW[q]||GD[q]<3.2||groundAt(X,Z)<SEA+.5||slopeAt(X,Z)>.25||hash2(X*9,Z*7)<.18)continue
placeRot=ya;home(X,Z,hash2(X,Z)<.6?2:1);cnt++}
autoLift=false}
// 北山（山あいの小さな村：小さな駅）、ひがし野（新中央の郊外：駅舎のある駅）、稲穂（田んぼの村：小さな駅）
{layer=4;let m=starts[1]+KITA_U,c=track(m);halt(c.x,c.z,yaw(m),c.y-.26,'北 山',0x4f7a3a,4)
m=starts[1]+HIGA_U;c=track(m);halt(c.x,c.z,yaw(m),c.y-.26,'ひ が し 野',0x3a6ea5,4)
for(let k of [-1,1])for(let i=8.55;i<15.3;i+=.5){let s=m+i*k,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.86)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0x949490,a);B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a);q.addScaledVector(n,.74);B(q.x,p.y+.458,q.z,.55,.025,.15,amber,a)}
stationHouse(m,c,'ひがし野')
layer=8;m=A3+INAHO_U;c=track(m);halt(c.x,c.z,yaw(m),c.y-.26,'稲 穂',0x9a7a2a,8)}
layer=0
const fleet=[]
for(let n=0;n<9;n++){
let train=[],paint=[0xf38921,0x25abe3,0xcb3737,0xf5c72d,0x8267ac,0x1dac9f,0xc64d85,0x204b82,0xe89129][n]
for(let j=0;j<CARS;j++){
let car=new T.Group();car.scale.set(CAR_L,CAR_H,CAR_W);train.push(car);scene.add(car)
let part=(x,y,z,w,h,d,c,rx=0,geo=box)=>B(x,y,z,w,h,d,c,0,0,rx,geo,car)
const body=n%3===2?paint:0xe2e5df,band=n%3===2?white:paint,steel=0xb9c0c2,dark=0x2a3236,cab=j===0?1:j===CARS-1?-1:0
// 車体・屋根（角をまるめた雨どい）
part(0,.94,0,4.81,.89,.78,body);part(0,1.42,0,4.75,.1,.7,0xc9cfcf);for(let k of [-1,1])part(0,1.38,k*.37,4.77,.07,.07,0xaab3b4,k*.6)
// 床下の機器と台車・車輪
part(0,.4,0,4.6,.12,.66,0x2f3539);for(let x of [-.9,-.2,.55])part(x,.3,0,.5,.16,.5,0x3a4044)
for(let k of [-1,1]){part(k*1.62,.24,0,.92,.12,.62,0x2a2f33);for(let w of [-.27,.27])for(let sd of [-1,1])part(k*1.62+w,.16,sd*.3,.21,.06,.21,0x4c5256,pi/2,disk)
for(let sd of [-1,1])part(k*1.62,.24,sd*.33,.7,.07,.04,0x555c60)}
// 側面：4つのドア、窓、帯
for(let sd of [-1,1]){let z=sd*.395
part(0,.795,z*1.01,4.79,.15,.03,band);part(0,1.3,z*1.01,4.79,.05,.03,band)
for(let X of [-1.83,-.61,.61,1.83]){part(X,.9,z*1.02,.4,.74,.02,steel);for(let u of [-.09,.09])part(X+u,1.07,z*1.04,.15,.3,.012,glass);part(X,.9,z*1.03,.012,.72,.012,0x555c60)}
for(let X of [-1.22,0,1.22]){part(X,1.08,z*1.02,.72,.36,.02,dark);part(X,1.08,z*1.035,.66,.3,.012,[FACM.TWIN,glass]);part(X,1.08,z*1.045,.014,.32,.012,0x9aa3a5)}
for(let X of [-2.22,2.22])part(X,1.08,z*1.02,.26,.34,.02,glass)}
// 屋根：クーラー、パンタグラフ（2両目と5両目）
for(let x of [-1.2,1.2]){part(x,1.53,0,.9,.13,.52,0xb7bebf);for(let t=-3;t<=3;t++)part(x+t*.11,1.6,0,.04,.02,.44,0x8d9698)}
if(j===1||j===4){part(.4,1.52,0,.5,.06,.5,0x555c60);for(let a of [-1,1])for(let zz of [-.16,.16]){B(.4+a*.15,1.7,zz,.025,.4,.025,0x30363a,0,-a*.6,0,box,car);B(.4+a*.15,2.03,zz,.025,.4,.025,0x30363a,0,a*.6,0,box,car)}part(.4,2.23,0,.05,.025,.5,0x30363a)}
// 連結部（ほろ）と運転台
for(let k of [-1,1]){
if(k===cab){part(2.43*k,.98,0,.06,.86,.76,body);part(2.47*k,1.12,0,.03,.38,.66,0x15232b);part(2.48*k,1.33,0,.025,.09,.4,0xf29a2e);part(2.47*k,.8,0,.03,.12,.72,band)
for(let t of [-1,1]){part(2.48*k,.68,t*.27,.03,.07,.13,lit);part(2.48*k,.68,t*.16,.03,.06,.07,0xe03826)}
B(2.5*k,.36,0,.12,.22,.74,0x3b4246,0,0,0,box,car);part(2.55*k,.42,0,.08,.06,.1,0x30363a)}
else{part(2.43*k,1,0,.043,.72,.73,0x213845);part(2.47*k,.95,0,.05,.66,.5,0x2b2f31)}}
}
fleet.push(train)
}

// 海浜駅の海側：防潮堤と海辺の遊歩道、黒松の防砂林、小さな公園、駐輪場、海岸通りの先の駐車場、釣り人や散歩の人
{const r=lrng(-8,25),X0=-60,X1=7.4,G=-.03,wood=0x9a6a44,iron=0x4c5559,white=0xf2f0ea
const markB=(x0,x1,z0,z1)=>{for(let i=Math.floor(x0);i<=Math.ceil(x1);i++)for(let j=Math.floor(z0);j<=Math.ceil(z1);j++)BLD[(j-FZ0)*FW+(i-FX0)]=1}
const fig=(x,z,ry,c,lg=0x34383c,y=G,s=1)=>{B(x,y+.13*s,z,.1*s,.26*s,.07*s,lg,ry);B(x,y+.35*s,z,.13*s,.2*s,.09*s,c,ry);B(x,y+.5*s,z,.085*s,.085*s,.085*s,0xe0b896,ry,0,0,ball)}
const pine=(x,z,k)=>{let la=r()*6.28,lean=.12+r()*.18,h=2.1*k,tx=x+Math.cos(la)*Math.sin(lean)*h,tz=z+Math.sin(la)*Math.sin(lean)*h;B((x+tx)/2,G+h/2,(z+tz)/2,.08*k,h,.08*k,0x5a4632,-la,lean*Math.cos(la)*-1,lean*Math.sin(la));for(let t=0;t<4;t++){let f=.45+t*.17,a=r()*6.28,rr=.3*k;B(x+(tx-x)*f+Math.cos(a)*rr,G+h*f+.15*k,z+(tz-z)*f+Math.sin(a)*rr,(1.05-t*.16)*k,.2*k,(.85-t*.12)*k,[fMat,[0x2f5a3a,0x355f3c,0x2b5236,0x3a6440][t]],r()*6,0,0,lump1)}}
const stair=[-31,-4]
// 防潮堤：目地ごとに少しずつ色の違うコンクリート、笠木、水抜き穴
for(let x=X0;x<X1;x+=2.4){let w=Math.min(2.37,X1-x),cx=x+w/2;B(cx,-.4,26.95,w,.92,.36,[0xb9b6ac,0xb2afa4,0xc0bdb2][Math.floor(r()*3)]);B(cx,.09,26.95,w+.02,.06,.42,0xc9c6bc)
DETL=true;B(cx,-.62,27.15,w,.16,.06,0x8a8a7e);if(r()<.6)B(cx+(r()-.5)*w*.6,-.28,27.14,.06,.06,.02,0x4a4d4a);DETL=false}
// 遊歩道：目地の見えるタイル舗装、陸側の縁石
B((X0+X1)/2,G-.01,25.42,X1-X0,.05,2.76,0xa9a294);B((X0+X1)/2,G+.02,24.02,X1-X0,.08,.1,0xd6d3ca)
DETL=true;for(let x=X0+.3;x<X1-.2;x+=.55)for(let j=0;j<5;j++)B(x,G+.012,24.36+j*.55,.51,.02,.51,[0xd2c8b4,0xcabfaa,0xd8cfbd,0xc4b8a2][Math.floor(r()*4)]);DETL=false
// 手すり（階段のところは開ける）・街灯・ベンチ
for(let x=X0+.6;x<X1;x+=1.2){if(stair.some(a=>Math.abs(x-a)<.8))continue;B(x,.32,26.82,.04,.42,.04,iron)}
for(let x=X0;x<X1;x+=6){let a=x,b=Math.min(X1,x+6);for(let s0 of stair)if(s0>a&&s0<b){B((a+s0-.8)/2,.5,26.82,s0-.8-a,.03,.03,iron);B((a+s0-.8)/2,.3,26.82,s0-.8-a,.025,.025,iron);a=s0+.8}B((a+b)/2,.5,26.82,b-a,.03,.03,iron);B((a+b)/2,.3,26.82,b-a,.025,.025,iron)}
for(let x=X0+3;x<X1;x+=7){B(x,.68,24.3,.06,1.4,.06,iron);B(x,1.36,24.48,.04,.04,.36,iron);B(x,1.33,24.66,.16,.05,.13,glow)
let bx=x+3.5;if(bx<X1-.5){B(bx,.15,24.5,.72,.04,.22,wood);B(bx,.29,24.38,.72,.16,.03,wood);for(let sd of [-.3,.3])B(bx+sd,.07,24.47,.04,.14,.22,iron)}}
// 砂浜へおりる階段
for(let s0 of stair){for(let k=0;k<4;k++)B(s0,-.04-k*.13,27.23+k*.2,1.4,.13+k*.13,.2,0xc4c1b7,0,0,0);for(let sd of [-.72,.72])B(s0+sd,-.15,27.6,.08,.5,.8,0xb5b2a8)}
// 河口の消波ブロック
DETL=true;for(let i=0;i<12;i++){let x=3.6+r()*3.6,z=27.4+r()*1.2;for(let t=0;t<3;t++)B(x,-.5+r()*.08,z,.42,.12,.12,0xb3b0a6,r()*6,r()*1.5-.75,r()*1.5-.75)}DETL=false
// 黒松の防砂林（西の家なみの南）
for(let i=0;i<26;i++){let x=-58+r()*24,z=19+r()*4.4;pine(x,z,.85+r()*.4)}
for(let i=0;i<6;i++)pine(-11.5+i*3.4+(r()-.5),23.35,.7+r()*.2)
markB(-60,-33,18.5,23.6)
// 小さな公園：土の広場・ブランコ・すべり台・砂場・水飲み・ベンチ・木
B(-3.5,G+.005,21.1,13.4,.03,4.3,0xc2ae8a);for(let [cx,cz,w,d] of [[-3.5,18.93,13.5,.08],[-3.5,23.27,13.5,.08],[-10.24,21.1,.08,4.4],[3.24,21.1,.08,4.4]])B(cx,G+.03,cz,w,.07,d,0xc9c6bc);DETL=true;for(let i=0;i<60;i++)B(-10+r()*13,G+.025,19.1+r()*4,.06+r()*.1,.01,.06+r()*.1,[0xb8a47e,0xd6c39e,0xa99670][Math.floor(r()*3)],r()*3,0,0,disk);DETL=false
// 2027-01-02 利用者：遊具が 変な形・人が 立っているだけ → 作り直して、子どもが ブランコを こぎ、すべり台を すべる
window.PARKANIM=window.PARKANIM||[]
const kid=(g,x,y,z,sh,sit)=>{B(x,y+.1,z,.1,.17,.08,sh,0,0,0,box,g);B(x,y+.24,z,.085,.085,.085,0xe0b896,0,0,0,ball,g);B(x,y+.28,z-.005,.09,.04,.09,0x2a2420,0,0,0,box,g)
if(sit){B(x,y+.02,z+.06,.09,.05,.14,0x34383c,0,0,0,box,g);B(x,y-.06,z+.13,.08,.12,.05,0x34383c,0,0,0,box,g)}else for(let k of [-.025,.025])B(x+k,y-.07,z,.04,.16,.05,0x34383c,0,0,0,box,g)}
{let x=-7.6,z=20.6;for(let sd of [-.8,.8])for(let k of [-1,1])B(x+sd,G+.38,z+k*.22,.05,.8,.05,0xd04a3a,0,0,k*.28);B(x,G+.76,z,1.75,.06,.06,0xd04a3a)
;[[-.4,0xe0b23a,1.9,0],[.4,0x6a8fc8,1.6,1.7]].forEach(([sd,sh,w,ph])=>{let g=new T.Group();g.position.set(x+sd,G+.76,z);scene.add(g)
for(let k of [-.08,.08])B(k,-.29,0,.012,.56,.012,0x8e918f,0,0,0,box,g);B(0,-.58,0,.24,.03,.1,0x2f6f9f,0,0,0,box,g);kid(g,0,-.56,0,sh,1);for(let k of [-.08,.08])B(k,-.42,.015,.02,.02,.02,0xe0b896,0,0,0,ball,g)
window.PARKANIM.push(now=>{g.rotation.x=.55*Math.sin(now*.001*w+ph)})})}
// すべり台：台の 高さ .42、屋根は 子どもが 立てる .95 の 三角屋根。手すり、はしご、両がわに かべの ある すべり面
{let x=-3.6,z=20.2,hp=.42
for(let i of [-.24,.24])for(let j of [-.24,.24])B(x+i,G+.47,z+j,.045,.94,.045,0x2f6f9f)
B(x,G+hp,z,.56,.04,.56,0xe0b23a)
for(let j of [-.27,.27])B(x,G+hp+.14,z+j,.5,.03,.03,0x2f6f9f);for(let j of [-.27,.27])for(let i of [-.12,0,.12])B(x+i,G+hp+.07,z+j,.02,.14,.02,0x2f6f9f)
for(let k of [-1,1])B(x,G+.98,z+k*.15,.62,.025,.36,0xc8402f,0,0,k*.55)
for(let k of [-.14,.14])B(x-.42,G+.24,z+k,.04,.56,.04,0x2f6f9f,0,-.35);for(let k=0;k<4;k++)B(x-.47+k*.055,G+.07+k*.11,z,.04,.025,.28,0xd8d8d0)
const L=1.2,an=Math.atan2(hp-.05,1.08),cx=x+.28+.54,cy=G+(hp+.05)/2+.02
B(cx,cy,z,L,.03,.32,0xe8e4dc,0,-an);for(let sd of [-.16,.16])B(cx,cy+.05,z+sd,L,.1,.025,0xe0b23a,0,-an);B(x+1.42,G+.05,z,.2,.03,.32,0xe8e4dc)
// すべる 子ども：はしごを のぼる → 台の 上 → すべる → 走って もどる
let g=new T.Group();scene.add(g);kid(g,0,0,0,0xd06a2a,0);let g2=new T.Group();g2.position.set(x+.08,G+hp+.09,z-.1);scene.add(g2);kid(g2,0,0,0,0x7ca23c,0)
window.PARKANIM.push(now=>{let u=(now*.00012)%1,X,Y,ry=0
if(u<.25){let t=u/.25;X=x-.55+t*.35;Y=G+.1+t*(hp-.02)}else if(u<.35){let t=(u-.35+.1)/.1;X=x-.2+t*.45;Y=G+hp+.09}else if(u<.5){let t=(u-.35)/.15,e=t*t;X=x+.28+e*1.1;Y=G+hp+.06-e*(hp-.02)}else{let t=(u-.5)/.5;X=x+1.38-t*1.9;Y=G+.09+.02*Math.abs(Math.sin(t*40));ry=pi}
g.position.set(X,Y,z+(u>=.5?.55*Math.sin(Math.min(1,(u-.5)/.5)*pi):0));g.rotation.y=u<.5?-pi/2:pi/2})}
{let x=.8,z=21.9;for(let [dx,dz,w,d] of [[0,-.7,1.5,.1],[0,.7,1.5,.1],[-.7,0,.1,1.5],[.7,0,.1,1.5]])B(x+dx,G+.06,z+dz,w,.1,d,0x8a6a4a);B(x,G+.03,z,1.3,.04,1.3,0xe6d6a8)}
// 広場のすみは芝、遊具のまわりはすり減った土、入口からの踏み跡、縁の植え込みと花壇
for(let [cx,cz,w,d] of [[-9.2,19.6,1.9,1.2],[2.3,22.6,1.8,1.2],[-5.6,22.75,3.2,.9],[-1.2,19.5,2.2,.9]])B(cx,G+.022,cz,w,.012,d,[fMat,0x7fa055]);DETL=true
for(let [px,pz,w,d] of [[-7.6,20.6,2.6,1.3],[-3.2,20.3,2.2,1.6]]){B(px,G+.022,pz,w,.008,d,0xb39c76,0,0,0,disk);B(px,G+.025,pz,w*.6,.008,d*.6,0xa8906a,0,0,0,disk)}
B(-3.2,G+.023,21.75,.45,.008,3.1,0xb6a07a,.17)
for(let x=-10;x<3.2;x+=.45){if(Math.abs(x+3.2)<.7)continue;B(x,G+.13,23.5,.42,.22,.32,[fMat,[0x4f8a3a,0x5f9a40][Math.floor(r()*2)]],r()*6,0,0,lump1)}
for(let i=0;i<14;i++)B(-9.6+r()*.9,G+.08,22.4+r()*.6,.08,.08,.08,[0xe04a5a,0xf0d040,0xf4f2ea,0xd070c0][Math.floor(r()*4)],0,0,0,ball);DETL=false
B(2.6,G+.2,19.7,.12,.4,.12,0xb8b5ac);B(2.6,G+.41,19.7,.2,.04,.2,0xb8b5ac)
for(let [bx,bz,ry] of [[-10,22.6,0],[-1,22.9,0]]){B(bx,.15,bz,.72,.04,.22,wood,ry);B(bx,.29,bz+.11,.72,.16,.03,wood,ry);for(let sd of [-.3,.3])B(bx+sd,.07,bz,.04,.14,.22,iron)}
for(let [tx,tz,k] of [[-10.2,19.4,1],[3.6,22.6,.9],[-5.4,23,.8]]){B(tx,G+.45*k,tz,.13*k,.9*k,.13*k,0x5e4a36);for(let t=0;t<3;t++){let a=r()*6.28;B(tx+Math.cos(a)*.28*k,G+(1.05+t*.18)*k,tz+Math.sin(a)*.28*k,(1-t*.2)*k,.8*k,(1-t*.2)*k,[fMat,[0x5a9a3c,0x67a540,0x4f8d3a][t]],r()*6,0,0,lump1)}}
// 駐輪場（屋根つき）
{let x=4.4,z=19.2;B(x,G+.02,z,5.4,.03,1.4,0x9a9a94);for(let sd of [-2.5,2.5])for(let k of [-.55])B(x+sd,G+.4,z+k,.05,.8,.05,iron);B(x,G+.82,z-.1,5.4,.03,1.25,0x9fb3b8,0,0,.08)
for(let i=0;i<13;i++){if(r()<.2)continue;let bx=x-2.3+i*.38,c=[0xb8312a,0x2c5d9b,0xe8e6de,0x3a3d40,0xe0b23a,0x7a8f9a][Math.floor(r()*6)];DETL=true;for(let sd of [-.14,.14])B(bx,G+.1,z+sd,.015,.18,.18,0x2b2f31,pi/2,0,0,disk);B(bx,G+.17,z,.02,.025,.29,c);B(bx,G+.24,z-.1,.03,.02,.06,0x2b2f31);DETL=false}}
markB(-11,8,18.4,23.8)
// 海岸通りの行き止まりは海辺の駐車場に
B(-23.5,G+.03,20.45,2.2,.04,4.7,0x55585a);B(-23.5,G+.03,23.35,7.4,.04,1.3,0x55585a);for(let sd of [-1.15,1.15])B(-23.5+sd,G+.05,20.6,.1,.08,4.2,0xd6d3ca);for(let i=0;i<=6;i++)B(-26.75+i*1.08,G+.052,23.4,.04,.004,1.,white)
for(let i of [0,2,3,5]){let cx=-26.2+i*1.08,c=CAR_COLS[Math.floor(r()*CAR_COLS.length)];B(cx,G+.17,23.45,.46,.2,.86,c);B(cx,G+.33,23.5,.42,.16,.48,0x2b3438);B(cx,G+.42,23.5,.4,.02,.46,c);DETL=true;for(let sd of [-.24,.24])for(let k of [-.28,.28])B(cx+sd,G+.08,23.45+k,.05,.14,.14,0x1d2124,0,0,pi/2,disk);DETL=false}
markB(-27.5,-19.5,21.3,24);markB(-24.6,-22.4,18,21.3)
// 人：釣り人（竿と糸）、犬の散歩、ベンチの二人、公園の親子、浜を歩く人
// 2027-01-02 利用者：糸の 先が 砂浜に 落ちていた → 波打ちぎわまで おりて、竿の 先から 海へ 糸を たらす
for(let [x,z,c] of [[-44,27.55,0x3f6e4c],[-38.6,27.15,0xb8312a]]){let g=groundAt(x,z),L=1.5,rx=-.6,cz=z+.15+Math.cos(-rx)*L/2,cy=g+.42+Math.sin(-rx)*L/2,tz=z+.15+Math.cos(-rx)*L,ty=g+.42+Math.sin(-rx)*L
fig(x,z,pi,c,0x34383c,g);B(x,cy,cz,.02,.02,L,0x3a3d40,0,0,rx);B(x,(ty+SEA)/2,tz,.006,ty-SEA,.006,0xe8e8e8);B(x,SEA+.02,tz,.05,.05,.05,0xe8402e,0,0,0,ball);B(x+.3,g+.08,z-.05,.3,.16,.2,0x2c5d9b)}
fig(-17,25.1,pi/2,0xe8e6de,0x3f4a5a);B(-16.3,G+.1,25.1,.3,.14,.12,0xc89a5a,pi/2);B(-16.65,.15,25.1,.4,.01,.01,0xb8312a)
fig(-28.5,24.6,0,0x2c5d9b,0x34383c,.08);fig(-27.9,24.6,0,0xd06a2a,0x34383c,.08)
fig(-6.8,21.4,1,0xe0b23a);fig(-3.1,21.2,2,0x7ca23c,0x2c3a40,G,.62);fig(.6,22.3,0,0x6a8fc8,0x34383c,G,.55);fig(1.1,21.5,3,0xe8a8b8,0x34383c,G,.55)
fig(-20,27.9,-.4,0xf4f2ea,0x2c5d9b,-.5);fig(-19.6,28.1,-.4,0xe0b23a,0x34383c,-.5,.65)
}
// 図鑑版：町のすき間に家を建てこむ（道に面して、線路・川・道路・ほかの建物をよける）
{
const OX=-66,OZ=-46,R=.5,NX=Math.ceil(136/R),NZ=Math.ceil(69/R),occ=new Uint8Array(NX*NZ),road=new Uint8Array(NX*NZ)
const ROADC=new Set([0x50575d,0x515960,0x626969,0x696b69,0x575d60,0x5c5146,0x50575d])
const mark=(g,x0,x1,z0,z1)=>{let i0=Math.max(0,Math.floor((x0-OX)/R)),i1=Math.min(NX-1,Math.floor((x1-OX)/R)),j0=Math.max(0,Math.floor((z0-OZ)/R)),j1=Math.min(NZ-1,Math.floor((z1-OZ)/R));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)g[j*NX+i]=1}
const tmp=new T.Color(),soft=[],placed=[]
const wm=new T.Matrix4();scene.updateMatrixWorld(true)
for(let {parent,items,layer,geo} of batches.values()){if(layer)continue
for(let [m0,col] of items){let m=parent===scene?m0:wm.multiplyMatrices(parent.matrixWorld,m0),e=m.elements,hx=.5*(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8])),hz=.5*(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10])),top=e[13]+.5*(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))
if(hx>40||hz>40||top<-.25)continue
let isRoad=col&&ROADC.has(col.getHex())
if(isRoad)mark(road,e[12]-hx,e[12]+hx,e[14]-hz,e[14]+hz)
else if(top<.2&&hx*hz<20){soft.push([items,m0,e[12],e[14],hx,hz]);continue}
mark(occ,e[12]-hx-.1,e[12]+hx+.1,e[14]-hz-.1,e[14]+hz+.1)}}
const free=(x0,x1,z0,z1)=>{if(x0<OX||z0<OZ||x1>OX+NX*R||z1>OZ+NZ*R)return false;for(let j=Math.floor((z0-OZ)/R);j<=Math.floor((z1-OZ)/R);j++)for(let i=Math.floor((x0-OX)/R);i<=Math.floor((x1-OX)/R);i++)if(occ[j*NX+i])return false;return true}
const roadAt=(x,z)=>{let i=Math.floor((x-OX)/R),j=Math.floor((z-OZ)/R);return i>=0&&j>=0&&i<NX&&j<NZ&&road[j*NX+i]}
const inBand=(x,z)=>x>-22&&x<64&&z<-25.5,okGround=(x,z)=>!inBand(x,z)&&okBase(x,z),okBase=(x,z)=>{let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS),q=fj*GNX+fi;return !GW[q]&&GD[q]>2.9&&RD[q]>2.5&&Math.abs(groundAt(x,z))<.25}
const cand=[];for(let x=OX+2;x<OX+NX*R-2;x+=.5)for(let z=OZ+2;z<OZ+NZ*R-2;z+=.5)cand.push([x,z,hash2(x*17,z*29)])
const cand2=cand.slice();cand.sort((a,b)=>a[2]-b[2])
let built=0,H=1.16
for(let pass of [0,1])for(let [x,z] of pass?cand2:cand){if(built>=(pass?420:320))break
if(pass&&(x<-30||z<-44||z>20))continue
if(!okGround(x,z)||!okGround(x-H,z-H)||!okGround(x+H,z+H)||!okGround(x-H,z+H)||!okGround(x+H,z-H))continue
if(!free(x-H,x+H,z-H,z+H))continue
// 2.2以内に道があり、その向きに玄関を向ける
let best=null;for(let [dx,dz,r] of [[0,1,0],[0,-1,pi],[1,0,-pi/2],[-1,0,pi/2]])for(let t=1.4;t<=6.6;t+=.4)if(roadAt(x+dx*t,z+dz*t)){if(!best||t<best[0])best=[t,r];break}
if(!best)continue
placeRot=best[1]+(hash2(x*5,z*7)-.5)*.14
// ところどころ家のかわりに家庭菜園・月極駐車場・空き地（同じ家がずらりと並ばないように）
let vk=hash2(x*7+1,z*11+3);if(vk<.11&&z>-25){let r=lrng(x,z),g=groundAt(x,z)
if(vk<.045){B(x,g+.02,z,2.1,.05,2.1,0x7a5f44,placeRot);for(let t=-.8;t<=.81;t+=.32){let c=Math.cos(placeRot),sn=Math.sin(placeRot);B(x+c*t,g+.08,z-sn*t,.16,.08+r()*.08,1.8,[fMat,[0x5f9a3c,0x7aa844,0x4f8a34][Math.floor(r()*3)]],placeRot,0,0,lump1)}
for(let k of [-1,1])B(x+k*1.05,g+.18,z,.03,.36,2.1,0x8a6a4a,placeRot)}
else if(vk<.08){B(x,g+.02,z,2.2,.04,2.2,0x9a978e,placeRot);let c=CAR_COLS[Math.floor(r()*CAR_COLS.length)];B(x,g+.17,z,.46,.2,.86,c,placeRot);B(x,g+.33,z+.05,.42,.16,.48,0x2b3438,placeRot)}
else{for(let i=0;i<10;i++)B(x+(r()-.5)*2,g+.06,z+(r()-.5)*2,.3+r()*.3,.15+r()*.15,.3+r()*.3,[fMat,[0x8a9a4a,0x9aa058,0x7a8a42][Math.floor(r()*3)]],r()*6,0,0,lump1);B(x+.6,g+.3,z-.6,.04,.6,.04,0x8a6a4a);B(x+.6,g+.52,z-.6,.4,.26,.03,0xf2f0ea)}}
else home(x,z,hash2(x,z*3)<.65?2:1)
mark(occ,x-H,x+H,z-H,z+H);placed.push([x,z]);built++}
// 中央ビル駅と新中央のあいだはビルで埋める
{let tb=0;for(let [x,z] of cand){if(tb>=110)break;if(!(x>-20&&x<62&&z<-26&&z>-42.5))continue;let W=1.6+hash2(x*3,z)*.6
if(!okBase(x-W,z-W)||!okBase(x+W,z+W)||!okBase(x-W,z+W)||!okBase(x+W,z-W)||!free(x-W,x+W,z-W,z+W))continue
// 道の面（道路網の面で描く道は occ に入らない）の上には建てない
{let onR=false;for(let i=Math.floor(x-W-.6);i<=Math.ceil(x+W+.6)&&!onR;i++)for(let j=Math.floor(z-W-.6);j<=Math.ceil(z+W+.6);j++){let q=fIdx(i,j);if(q>=0&&ROADR[q]===1){onR=true;break}}if(onR)continue}
tallBuilding(x,z,W*2-.2,W*2-.2,Math.round(6+rand()*16),Math.floor(rand()*7));mark(occ,x-W,x+W,z-W,z+W);placed.push([x,z]);tb++}}
for(let [items,m0,x,z,hx,hz] of soft)if(placed.some(([a,b])=>Math.abs(a-x)<H+hx-.05&&Math.abs(b-z)<H+hz-.05)){let i=items.indexOf(m0);if(i<0)i=items.findIndex(t=>t[0]===m0);if(i>=0)items.splice(i,1)}

}
const LINKR=new Uint8Array(FW*FH)
// 2027-01-02：作り直す 範囲の 古い 家・行き先は すてる。道路網の 路地や 近道が 範囲に 入らないよう、道で ない マスは 建物あつかいに する
{for(let k=PLACES.length-1;k>=0;k--)if(zKill(PLACES[k][0],PLACES[k][1]))PLACES.splice(k,1)
for(let k=BUILDS.length-1;k>=0;k--)if(zKill(BUILDS[k].x,BUILDS[k].z))BUILDS.splice(k,1)
for(let k=POLES.length-1;k>=0;k--)if(POLES[k].some(p=>zKill(p[0],p[1])))POLES.splice(k,1)
for(let q=0;q<FW*FH;q++){let x=FX0+q%FW,z=FZ0+((q/FW)|0);if(x<-23||x>64||z>-2||z<-46)continue;if(zKill(x,z)&&ROADR[q]!==1)BLD[q]=1}}
// ===== 図鑑版：道路網（ばらばらの道を橋・踏切でつなぐ）、すべての家から道への路地、バスとバス停 =====
const XS=[],NETSTAT={},AUTOLINK=false
{const t0=performance.now(),NG=GNX*GNZ,FN=FW*FH,INF=1e30
// 小さな二分ヒープ
const heap=()=>{let k=[],v=[];return {push(key,val){k.push(key);v.push(val);let i=k.length-1;while(i){let p=(i-1)>>1;if(k[p]<=k[i])break;[k[p],k[i]]=[k[i],k[p]];[v[p],v[i]]=[v[i],v[p]];i=p}},
pop(){let r=v[0],lk=k.pop(),lv=v.pop();if(k.length){k[0]=lk;v[0]=lv;let i=0;for(;;){let a=2*i+1,b=a+1,m=i;if(a<k.length&&k[a]<k[m])m=a;if(b<k.length&&k[b]<k[m])m=b;if(m===i)break;[k[m],k[i]]=[k[i],k[m]];[v[m],v[i]]=[v[i],v[m]];i=m}}return r},
key(){return k[0]},get size(){return k.length}}}
// 線路（粗い格子）：高さと、どの路線の線路か
const RY=new Float32Array(NG).fill(-99),RM=new Int8Array(NG).fill(-1)
for(let [sec,m] of [[beach,0],[ocean,4],[alpineB,8]])for(let s=0;s<sec.N;s+=.5){let p=sec.pos(s),y=.26+sec.height(s),ci=Math.round((p.x-GX0)/GS),cj=Math.round((p.z-GZ0)/GS)
for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){if(i<0||j<0||i>=GNX||j>=GNZ)continue;if(Math.hypot(GX0+i*GS-p.x,GZ0+j*GS-p.z)>GS*.5+1.1)continue;let q=j*GNX+i;if(y>RY[q])RY[q]=y;RM[q]=RM[q]<0?m:RM[q]===0||m===0?0:RM[q]}}
// 線路の中心の点（向きつき）。踏切が本当に線路を横切っているかを見るのに使う
const RPT=[];for(const sec of [beach,ocean,alpineB])for(let s=0;s<sec.N;s+=.5){const p=sec.pos(s),q=sec.pos(Math.min(sec.N,s+.5));let dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;RPT.push([p.x,p.z,dx/l,dz/l])}
const nearRail=(x,z)=>{let b=null,bd=1e9;for(const r of RPT){const d=(r[0]-x)**2+(r[1]-z)**2;if(d<bd){bd=d;b=r}}return b}
const gC=q=>GH[q],wC=q=>GW[q]>0||GH[q]<SEA+.25
// 線路を渡れるか：高架の下・トンネルの上は自由、地面と同じ高さなら踏切、築堤や切り通しは通れない
const railKind=q=>{if(RY[q]<-90)return 0;let gap=RY[q]-.26-GH[q];if(gap<-1.3||gap>2.1)return 0;if(Math.abs(gap)<.5)return 1;return 2}
RAILFN.near=nearRail;RAILFN.kind=railKind
// 道路の塊（細かい格子）。つながるまで最大3回くりかえす
const LV=new Uint8Array(FN),lab=new Int32Array(FN),fg=(i,j)=>groundAt(FX0+i,FZ0+j),seedOK=q=>{if(LV[q])return true;if(HW[q])return false;let i=q%FW,j=(q/FW)|0;return isNaN(ROADH[q])||ROADH[q]-fg(i,j)<.6}
let roadLen=0,bridgeLen=0;NETSTAT.rounds=[]

// 道を描く（中心線の点列）：地面に沿わせ、水の上は橋、線路と同じ高さなら踏切
const drawPath=(D,RW=1.85,low=false)=>{PATHS.push([D,RW]);MARKP=true;let G=D.map(([x,z])=>groundAt(x,z)),W=D.map(([x,z],k)=>G[k]<SEA+.2),wy=low?.13:.48,Y=D.map((p,k)=>W[k]?wy:G[k]+.08)
// 先に引いた道（手づくりの道）の上に重なる所は、その道の高さにそろえる（交差点に段差をつくらない）
const HS=D.map(([x,z])=>{let q=fIdx(x,z);return q>=0&&ROADR[q]===1&&!isNaN(ROADH[q])&&Math.abs(ROADH[q]-groundAt(x,z))<.45?ROADH[q]+(OTHR[q]?.03:0):NaN})
for(let k=0;k<D.length;k++)if(HS[k]===HS[k])Y[k]=HS[k]
for(let it=0;it<8;it++)for(let k=1;k<D.length-1;k++){if(HS[k]===HS[k])continue;let m=(Y[k-1]+Y[k]*2+Y[k+1])/4;Y[k]=Math.max(G[k]+.06,W[k]?Math.max(m,wy-.06):m)}
// 路盤づくり：道にそって地面を切り盛りして平らにする（山の斜面でも道が地面に埋もれない）。水の上と線路ぎわはさわらない
{const best=new Map(),R0=RW/2+.7,R1=RW/2+3.2,GP=GROUND_GEO.attributes.position.array
for(let k=0;k<D.length;k++){if(W[k])continue;let [x,z]=D[k],i0=Math.floor((x-R1-GX0)/GS),i1=Math.ceil((x+R1-GX0)/GS),j0=Math.floor((z-R1-GZ0)/GS),j1=Math.ceil((z+R1-GZ0)/GS)
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){if(i<0||j<0||i>=GNX||j>=GNZ)continue;let g=j*GNX+i,d=Math.hypot(GX0+i*GS-x,GZ0+j*GS-z);if(d>R1)continue;let b=best.get(g);if(!b||d<b[0])best.set(g,[d,Y[k]-.1])}}
for(let [g,[d,t]] of best){if(GH[g]<SEA+.2||GW[g]||GD[g]<2.4)continue;let w=d<R0?1:1-ss(R0,R1,d);let v=GH[g]+(t-GH[g])*w;GH[g]=v;GP[g*3+1]=v}}
// 道路の両端は、つながる道の高さにそろえる
let P3=D.map((p,k)=>[p[0],p[1],Y[k]])
ribbon(P3,RW,false)
for(let [x,z] of D)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let q=fIdx(x+i,z+j);if(q>=0)LINKR[q]=1}
if(RW>=2){let acc=0;for(let k=1;k<D.length;k++){let a=D[k-1],b=D[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=L;if(acc<1.85||W[k])continue;acc=0;let ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;DASH.push([b[0]-ux*.41,b[1]-uz*.41,b[0]+ux*.41,b[1]+uz*.41])}}
for(let k=0;k<D.length-1;k++){roadLen+=Math.hypot(D[k+1][0]-D[k][0],D[k+1][1]-D[k][1]);if(W[k])bridgeLen+=1.2;markSeg(D[k],D[k+1],RW,[Y[k],Y[k+1]]);{let a=D[k],b=D[k+1];for(let t=0;t<=4;t++){let px=a[0]+(b[0]-a[0])*t/4,pz=a[1]+(b[1]-a[1])*t/4;for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){let q=fIdx(px+di,pz+dj);if(q>=0&&ROADR[q]===1)LV[q]=1}}}}
// 踏切
let run=null;for(let k=0;k<=D.length;k++){let on=false;if(k<D.length){let ci=Math.round((D[k][0]-GX0)/GS),cj=Math.round((D[k][1]-GZ0)/GS),c=cj*GNX+ci;on=railKind(c)===1}
if(on){if(!run)run=[k,k];run[1]=k}else if(run){let m=(run[0]+run[1])>>1,[x,z]=D[m],a=D[Math.max(0,m-1)],b=D[Math.min(D.length-1,m+1)],ry=-Math.atan2(b[1]-a[1],b[0]-a[0])
// 道が 線路の片がわから反対がわへ 本当に横切るときだけ 踏切にする（線路のわきを並んで走るだけなら 置かない）
const A0=D[Math.max(0,run[0]-3)],A1=D[Math.min(D.length-1,run[1]+3)],R=nearRail(x,z),side=P=>(P[0]-R[0])*R[3]-(P[1]-R[1])*R[2]
const cross=R&&side(A0)*side(A1)<0&&Math.abs((b[0]-a[0])*R[2]+(b[1]-a[1])*R[3])<.8*Math.hypot(b[0]-a[0],b[1]-a[1])
if(!cross){run=null;continue}
let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS),c=cj*GNX+ci,ty=RY[c],L0=layer;layer=Math.max(0,RM[c])
// 警報機は 線路の外がわ（いちばん外の線路から 0.9 はなす）。複線でも 線路のあいだに立たない
let ux=Math.cos(-ry),uz=Math.sin(-ry),far=0;for(const r of RPT){const dx=r[0]-x,dz=r[1]-z;if(dx*dx+dz*dz>16)continue;const along=dx*ux+dz*uz,lat=Math.abs(-dx*uz+dz*ux);if(lat<1.2)far=Math.max(far,Math.abs(along))}
const half=Math.max(1.5,far+.95)
B(x,ty-.17,z,2*half-.6,.14,1.9,0x8f8a7c,ry)
const clr=(px,pz)=>{for(const r of RPT)if((r[0]-px)**2+(r[1]-pz)**2<.8*.8)return false;return true}
for(let s1 of [-1,1])for(let s2 of [-1,1]){let h=half,px,pz;for(let t=0;t<12;t++){px=x+ux*h*s1-uz*1.05*s2;pz=z+uz*h*s1+ux*1.05*s2;if(clr(px,pz))break;h+=.25}let py=groundAt(px,pz)
B(px,py+.45,pz,.07,.9,.07,0x222222);B(px,py+.86,pz,.55,.08,.03,0xf1c232,ry+pi/2,.6);B(px,py+.86,pz,.55,.08,.03,0xf1c232,ry+pi/2,-.6);B(px,py+.68,pz,.16,.16,.05,0xd3382c,ry+pi/2,0,0,disk)}
layer=L0;XS.push({x,z,half});run=null}}MARKP=false}
// ===== 幹線道路：町と町・駅を結ぶ道を先に設計する（地形・線路を見て線形を決め、なめらかな曲線で引く） =====
// 両はしは近くの道にぴったりつなぐ。中間点は曲線の通り道（Catmull-Rom）
const ART=[
['海岸通り',[[60,-1],[60,21],[60,38],[60,52.5]],2.1],
['島めぐり北線',[[60,21],[92,22],[121,28],[173,37],[228,39.5],[285,44],[351,57],[372,66],[381,76.5]],2.1],
['島めぐり南線',[[60,52.5],[73,62],[83,80],[85,104],[97,128],[119,134.5],[138,140.5],[150,144.5],[170,144.5],[190,144.5],[209,137.5],[231,134.5],[258,131],[294,127.5],[331,125]],2.1],
['汐見島東浜線',[[376,116.5],[386,105],[390,93.5]],1.85],
['東の幹線',[[399,68],[387,48],[375,20],[370,-20],[362,-60],[345,-88],[310,-112],[282,-127],[264,-131.5],[246,-133],[222,-146],[196,-164],[172,-178],[151.5,-185]],2.1],
['西の幹線',[[-22,-21],[-36,-27],[-55,-39],[-78,-50],[-104,-60]],2.1],
['西の幹線（稲穂から白樺高原）',[[-128,-68],[-150,-66],[-172,-63],[-190,-61.5]],2.1],
['中央通り',[[18,-28],[17.6,-44],[16.9,-58],[16.8,-100],[16.9,-136],[17.6,-146],[18,-150]],2.1],
// 川の低い橋（となりの川の橋と同じ高さ）
['白樺高原駅前',[[-222,-61.5],[-216,-61.5]],1.85],
// 線路は直角にわたる（ななめに線路を横切らない）
['稲穂駅前通り',[[-107,-1],[-100,-2.5],[-96.6,-4.6],[-97.6,-8.3],[-99,-11.6],[-100.3,-15.4],[-99.5,-19.5],[-94,-23.5],[-87,-26.5],[-82,-31],[-80,-41],[-79,-49]],1.85],
// 稲穂駅：ホームは線路の北側。北口から駅前通りへ
['稲穂駅北口',[[-114.2,-12.2],[-108,-15.6],[-103,-18.4],[-99.5,-19.5]],1.85,'s'],
// 北山駅：駅の北口から幹線まで
['北山駅前',[[258.5,-132.4],[259.6,-138.5],[260.5,-144.9]],1.85,'e']]
const snapRoad=(x,z,r=12)=>{let b=null,bd=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){let q=fIdx(x+i,z+j);if(q<0||ROADR[q]!==1)continue;let d=Math.hypot(i,j);if(d<bd){bd=d;b=[x+i,z+j]}}return b}
const spline=(P,step=1.2)=>{let out=[P[0]];for(let k=0;k<P.length-1;k++){let p0=P[Math.max(0,k-1)],p1=P[k],p2=P[k+1],p3=P[Math.min(P.length-1,k+2)],L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),n=Math.max(1,Math.ceil(L/step))
for(let t=1;t<=n;t++){let u=t/n,u2=u*u,u3=u2*u,f=(a,b,c,d)=>.5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3);out.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])])}}return out}
NETSTAT.arterial=[];const ARTD={}
for(let [a,b,w] of XROADS){let L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/1.2),D=[];for(let t=0;t<=n;t++)D.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n]);drawPath(D,w)}
NETSTAT.xroads=XROADS.length
for(let [nm,P,w,ns=''] of ART){let Q=P.map(p=>[...p]);let a=ns.includes('s')?Q[0]:snapRoad(...Q[0]),b=ns.includes('e')?Q.at(-1):snapRoad(...Q.at(-1));if(a)Q[0]=a;if(b)Q[Q.length-1]=b
let D=spline(Q);drawPath(D,w,ns.includes('L'));ARTD[nm]=D;let L=0;for(let k=1;k<D.length;k++)L+=Math.hypot(D[k][0]-D[k-1][0],D[k][1]-D[k-1][1]);NETSTAT.arterial.push(nm+':'+Math.round(L)+(a?'':'（始点つながらず）')+(b?'':'（終点つながらず）'))}
// 街道ぞいの村：道を引いたあとで、その道に玄関を向けて家を建てる（山の斜面に格子はつくらない）
const roadside=(D,inBox,step,kinds)=>{let n=0,last=-1e9;let acc=0
for(let k=1;k<D.length-1;k++){acc+=Math.hypot(D[k][0]-D[k-1][0],D[k][1]-D[k-1][1]);if(acc-last<step)continue
let [x,z]=D[k],tx=D[k+1][0]-D[k-1][0],tz=D[k+1][1]-D[k-1][1],L=Math.hypot(tx,tz);tx/=L;tz/=L;let placed=false
for(let sd of [-1,1]){let nx=-tz*sd,nz=tx*sd,cx=x+nx*3.5,cz=z+nz*3.5;if(!inBox(cx,cz))continue
let g=groundAt(cx,cz);if(g<SEA+.4||slopeAt(cx,cz)>.28)continue;let bad=false
for(let a=-1.6;a<=1.6&&!bad;a+=.8)for(let b=-1.6;b<=1.6;b+=.8){let q=fIdx(cx+a,cz+b);if(q<0||BLD[q]||ROADR[q]){bad=true;break}}
for(let [px,pz] of TS)if((px-cx)**2+(pz-cz)**2<4.5**2){bad=true;break}
if(bad)continue;facility(kinds[n%kinds.length],cx,cz,Math.atan2(-nx,-nz));n++;placed=true}
if(placed)last=acc}return n}
NETSTAT.kitayama=roadside(ARTD['東の幹線'],(x,z)=>x>236&&x<292&&z>-150&&z<-112,3.4,['house'])
// 島の町の店と職場：東浜とみなと町の駅に近い幹線ぞいに、コンビニ・交番・ガソリンスタンド
{const dry=(x,z)=>{for(let a=-4.5;a<=4.5;a+=1.5)for(let b=-4.5;b<=4.5;b+=1.5)if(groundAt(x+a,z+b)<SEA+.45)return false;return true}
NETSTAT.islandShops=roadside(ARTD['汐見島東浜線'],(x,z)=>dry(x,z),5,['conbini','koban'])+roadside(ARTD['東の幹線'],(x,z)=>x>370&&x<400&&z>40&&z<66&&dry(x,z),9,['conbini'])+roadside(ARTD['東の幹線'],(x,z)=>x>340&&x<372&&z>-96&&z<-58&&dry(x,z),9,['conbini','koban','house'])}
// 島の生活道路：外側の通りと幹線を、直角に交わる道（丁字路）で結ぶ
const lineD=(a,b,step=1.2)=>{let L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/step)),o=[];for(let t=0;t<=n;t++)o.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n]);return o}
NETSTAT.islandLinks=0
for(let [X,Z,W,D] of ARCH){if(X===170||X===353||X===399)continue
const out=X===92?[[Z-(D/2-6),1],[Z+(D/2-6),-1]]:[[Z+(Z<70?-1:1)*(D/2-6),Z<70?1:-1]]
for(let [zo,dir] of out)for(let fx of W>40?[-.28,.28]:[0]){let x=Math.round(X+fx*W),hit=null
for(let t=2;t<34;t+=.5){let z=zo+dir*t,q=fIdx(x,z);if(groundAt(x,z)<SEA+.2)break;if(q>=0&&ROADR[q]===1&&t>2.5){hit=z;break}}
if(hit===null)continue;let rail=false;for(let z=Math.min(zo,hit);z<=Math.max(zo,hit);z+=.5){let c=Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS);if(railKind(c)===2)rail=true}if(rail)continue
drawPath(lineD([x,zo],[x,hit+dir*.6]),1.56);NETSTAT.islandLinks++}}
for(let round=0;round<4;round++){lab.fill(-1)
let nc=0,sizes=[];const FARC=new Set(),MINC=150
for(let q=0;q<FN;q++){if(ROADR[q]!==1||lab[q]>=0||!seedOK(q))continue;let st=[q];lab[q]=nc;let n=0
while(st.length){let c=st.pop();n++;let i=c%FW,j=(c/FW)|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){let a=i+di,b=j+dj;if(a<0||b<0||a>=FW||b>=FH)continue;let e=b*FW+a;if(ROADR[e]===1&&lab[e]<0&&seedOK(e)){lab[e]=nc;st.push(e)}}}
sizes.push(n);nc++}
const nc0=nc
// 道から遠い家や物置は、そのまわりを行き先として道路網に入れる（農道ができる）
const STFAR=[];{for(let id of [12]){setup(id);for(let s0 of window.railStops){let p=track(s0),a=yaw(s0);for(let k of [-1,1]){let x=p.x+Math.sin(a)*4.6*k,z=p.z+Math.cos(a)*4.6*k,f=true;for(let di=-9;di<=9&&f;di++)for(let dj=-9;dj<=9&&f;dj++){let q=fIdx(x+di,z+dj);if(q>=0&&ROADR[q]===1&&seedOK(q))f=false}if(f&&groundAt(x,z)>SEA+.3)STFAR.push([x,z,.6])}}}setup(12)}
const farP=[];for(let [x,z,r] of PLACES){let f=true;for(let di=-9;di<=9&&f;di++)for(let dj=-9;dj<=9&&f;dj++){let q=fIdx(x+di,z+dj);if(q>=0&&ROADR[q]===1&&seedOK(q))f=false}if(f)farP.push([x,z,r])}
for(let [x,z,r] of round?[]:STFAR){let q=-1;for(let a=0;a<16&&q<0;a++){let an=a/16*2*pi,c=fIdx(x+Math.cos(an)*(r+1.2),z+Math.sin(an)*(r+1.2));if(c>=0&&!BLD[c]&&groundAt(x+Math.cos(an)*(r+1.2),z+Math.sin(an)*(r+1.2))>SEA+.3)q=c}if(q<0)continue
let near=-1;for(let di=-1;di<=1&&near<0;di++)for(let dj=-1;dj<=1&&near<0;dj++){let e=fIdx(FX0+q%FW+di*GS,FZ0+((q/FW)|0)+dj*GS);if(e>=0&&lab[e]>=nc0)near=lab[e]}
if(near>=0)continue;lab[q]=nc;sizes.push(99);FARC.add(nc);nc++}
NETSTAT.farPlaces=farP.length
// 粗い格子に写す
const cl=new Int32Array(NG).fill(-1),cb=new Uint8Array(NG)
for(let q=0;q<FN;q++){let i=q%FW,j=(q/FW)|0,ci=Math.round((FX0+i-GX0)/GS),cj=Math.round((FZ0+j-GZ0)/GS);if(ci<0||cj<0||ci>=GNX||cj>=GNZ)continue;let c=cj*GNX+ci
if(lab[q]>=0&&(sizes[lab[q]]>=MINC||FARC.has(lab[q]))&&cl[c]<0)cl[c]=lab[q];if(BLD[q]||HW[q])cb[c]=1}
// 町どうしをつなぐ：すべての道から同時に広げて、出会ったところを候補にする
const dist=new Float64Array(NG).fill(INF),src=new Int32Array(NG).fill(-1),par=new Int32Array(NG).fill(-1),H=heap()
for(let q=0;q<NG;q++)if(cl[q]>=0){dist[q]=0;src[q]=cl[q];H.push(0,q)}
const cost=(q,n,d)=>{let wq=wC(q),wn=wC(n)
if(cl[n]>=0)return !wq&&Math.abs(GH[n]-GH[q])/d>.4?INF:d*.4
let k=railKind(n);if(k===2)return INF
let c
if(wn){if(!wq&&Math.abs(GH[q]-.45)/d>.36)return INF;c=d*3.4}
else{let hq=wq?.45:GH[q],sl=Math.abs(GH[n]-hq)/d;if(sl>.36)return INF;c=d*(1+22*Math.max(0,sl-.05)+(GW[n]?2:0))}
if(cb[n])c+=d*4
if(k===1)c+=24
if(GD[n]<3&&!wn)c+=d*1.5
return c}
const cand=new Map(),NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
while(H.size){let dq=H.key(),q=H.pop();if(dq>dist[q])continue;if(dq>900)break;let i=q%GNX,j=(q/GNX)|0
for(let [di,dj] of NB){let a=i+di,b=j+dj;if(a<1||b<1||a>=GNX-1||b>=GNZ-1)continue;let n=b*GNX+a,d=GS*(di&&dj?1.414:1)
if(src[n]>=0&&src[n]!==src[q]){let c=cost(q,n,d);if(c<INF){let A=Math.min(src[q],src[n]),Bn=Math.max(src[q],src[n]),key=A*100000+Bn,tot=dist[q]+c+dist[n];let o=cand.get(key);if(!o||o[0]>tot)cand.set(key,[tot,q,n,A,Bn])}}
let c=cost(q,n,d);if(c>=INF)continue;let nd=dq+c;if(nd<dist[n]){dist[n]=nd;src[n]=src[q];par[n]=q;H.push(nd,n)}}}
const uf=[...Array(nc).keys()],find=a=>{while(uf[a]!==a)a=uf[a]=uf[uf[a]];return a}
const links=[];for(let e of [...cand.values()].sort((a,b)=>a[0]-b[0])){let a=find(e[3]),b=find(e[4]);if(a===b)continue;uf[a]=b;links.push(e)}
NETSTAT.rounds.push(sizes.filter(s=>s>=6).length+'塊/'+links.length+'本');{let roots=new Map();for(let k=0;k<nc;k++){if(sizes[k]<MINC&&!FARC.has(k))continue;let r=find(k);roots.set(r,(roots.get(r)||0)+1)}NETSTAT.groups=[...roots.values()];{let big=[...roots.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0],o=[];for(let q=0;q<FN&&o.length<6;q+=97)if(lab[q]>=0&&sizes[lab[q]]>=6&&find(lab[q])!==big)o.push([FX0+q%FW,FZ0+((q/FW)|0)]);NETSTAT.lone=o}}
// 道を描く：曲がりをなめらかにして、地面に沿わせ、水の上は橋
const drawLink=cells=>{if(cells.length<2)return
let pts=cells.map(c=>[GX0+(c%GNX)*GS,GZ0+((c/GNX)|0)*GS])
{const rdp=(P,eps)=>{if(P.length<3)return P;let a=P[0],b=P.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,mi=0,md=0;for(let k=1;k<P.length-1;k++){let d=Math.abs((P[k][0]-a[0])*dz-(P[k][1]-a[1])*dx)/L;if(d>md){md=d;mi=k}}return md<eps?[a,b]:[...rdp(P.slice(0,mi+1),eps).slice(0,-1),...rdp(P.slice(mi),eps)]}
if(pts.length>6){
// 見通しで近道：建物・水・急な坂・新しい踏切をよけられる所はまっすぐにする（階段状のカクカクをなくす）
const n=pts.length,cr=cells.map(c=>railKind(c)===1?1:0),wt=cells.map(c=>GW[c]?1:0)
const los=(i,j)=>{let a=pts[i],b=pts[j],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),m=Math.ceil(L/.6),nx=-dz/L,nz=dx/L,pg=groundAt(a[0],a[1]),okR=false,okW=false
for(let k=i;k<=j;k++){if(cr[k])okR=true;if(wt[k])okW=true}
for(let t=1;t<m;t++){let x=a[0]+dx*t/m,z=a[1]+dz*t/m
let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS),c=cj*GNX+ci;if(GW[c]&&!okW)return false;let rk=railKind(c);if(rk===2||rk===1&&!okR)return false
let g=groundAt(x,z);if(Math.abs(g-pg)>.3)return false;pg=g}return true}
let out=[pts[0],pts[1]],i=1;while(i<n-2){let j=i+1;for(let k=i+2;k<=n-2&&k<=i+60;k++)if(los(i,k))j=k;out.push(pts[j]);i=j}
out.push(pts.at(-1));pts=out}}
for(let it=0;it<4;it++){let o=[pts[0]];for(let k=0;k<pts.length-1;k++){let [a,b]=[pts[k],pts[k+1]];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(pts.at(-1));pts=o}
let D=[pts[0]];for(let k=1;k<pts.length;k++){let a=D.at(-1),b=pts[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.9&&k<pts.length-1)continue;let n2=Math.ceil(L/1.2);for(let t=1;t<=n2;t++)D.push([a[0]+(b[0]-a[0])*t/n2,a[1]+(b[1]-a[1])*t/n2])}
// 折れ線をなめらかなカーブにならす（水・線路・急な坂には入れない、両はしは動かさない）
if(D.length>6){const cellOf2=(x,z)=>Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS),wet=D.map(([x,z])=>GW[cellOf2(x,z)]?1:0)
for(let it=0;it<140;it++)for(let k=2;k<D.length-2;k++){let tx=0,tz=0;for(let o=-2;o<=2;o++){tx+=D[k+o][0];tz+=D[k+o][1]}tx/=5;tz/=5
let nx=D[k][0]+(tx-D[k][0])*.6,nz=D[k][1]+(tz-D[k][1])*.6,c=cellOf2(nx,nz);if((GW[c]?1:0)!==wet[k])continue;let rk=railKind(c);if(rk===2)continue
if(rk===1&&railKind(cellOf2(D[k][0],D[k][1]))!==1)continue;if(Math.abs(groundAt(nx,nz)-groundAt(D[k][0],D[k][1]))>.5)continue;D[k]=[nx,nz]}
let E=[D[0]];for(let k=1;k<D.length;k++){let a=E.at(-1),b=D[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.6&&k<D.length-1)continue;let n2=Math.ceil(L/1.2);for(let t=1;t<=n2;t++)E.push([a[0]+(b[0]-a[0])*t/n2,a[1]+(b[1]-a[1])*t/n2])}D=E}
drawPath(D)}
if(AUTOLINK)for(let [tot,q,n] of links){let A=[],Bq=[];for(let c=q;c>=0;c=par[c])A.push(c);for(let c=n;c>=0;c=par[c])Bq.push(c);drawLink([...A.reverse(),...Bq])}
if(AUTOLINK&&links.length===0){
// 町と町の近道：道のりがまっすぐの距離よりずっと長いところは、新しい道（橋）で結ぶ
const rc=new Uint8Array(NG);for(let q=0;q<FN;q++)if(ROADR[q]===1&&seedOK(q)){let ci=Math.round((FX0+q%FW-GX0)/GS),cj=Math.round((FZ0+((q/FW)|0)-GZ0)/GS);if(ci>=0&&cj>=0&&ci<GNX&&cj<GNZ)rc[cj*GNX+ci]=1}
const cellOf=(x,z)=>{let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS);for(let r=0;r<14;r++){let b=-1,bd=1e9;for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;let c=(cj+dj)*GNX+ci+di;if(c>=0&&c<NG&&rc[c]){let d=Math.hypot(di,dj);if(d<bd){bd=d;b=c}}}if(b>=0)return b}return -1}
const search=(a,b,cf)=>{let d=new Map([[a,0]]),pr=new Map(),h=heap();h.push(0,a);while(h.size){let dq=h.key(),q=h.pop();if(dq>d.get(q))continue;if(q===b)break;let i=q%GNX,j=(q/GNX)|0
for(let [di,dj] of NB){let a2=i+di,b2=j+dj;if(a2<1||b2<1||a2>=GNX-1||b2>=GNZ-1)continue;let n=b2*GNX+a2,c=cf(q,n,GS*(di&&dj?1.414:1));if(c>=INF)continue;let nd=dq+c;if(nd<(d.get(n)??INF)){d.set(n,nd);pr.set(n,q);h.push(nd,n)}}}
if(!pr.has(b))return null;let out=[];for(let c=b;c!==undefined;c=pr.get(c))out.push(c);return {cost:d.get(b),cells:out.reverse()}}
const P={};{setup(12);let nm=['海浜','青海岬','汐見島','東浜','みなと町','新中央','白樺高原','北山','ひがし野','稲穂'];window.railStops.forEach((s,i)=>P[nm[i]]=track(s))}
const pairs=[['海浜','青海岬'],['青海岬','汐見島'],['汐見島','東浜'],['東浜','みなと町'],['みなと町','新中央'],['新中央','海浜'],['新中央','白樺高原'],['白樺高原','海浜'],['海浜','汐見島']]
NETSTAT.short=[]
for(let [a,b] of pairs){let ca=cellOf(P[a].x,P[a].z),cb2=cellOf(P[b].x,P[b].z);if(ca<0||cb2<0)continue
let eu=Math.hypot(P[a].x-P[b].x,P[a].z-P[b].z),net=search(ca,cb2,(q,n,d)=>rc[n]?d:INF)
if(net&&net.cost<eu*1.4+20){NETSTAT.short.push(a+'-'+b+' ok '+Math.round(net.cost/eu*100)/100);continue}
let sp=search(ca,cb2,(q,n,d)=>{if(rc[n])return d*.75;let c=cost(q,n,d);if(c>=INF)return INF;return wC(n)?d*2.2:c})
if(!sp){NETSTAT.short.push(a+'-'+b+' 道なし');continue}
let runs=[],cur=null;sp.cells.forEach((c,k)=>{if(!rc[c]){if(!cur)cur=[Math.max(0,k-1),k];cur[1]=Math.min(sp.cells.length-1,k+1)}else if(cur){runs.push(cur);cur=null}});if(cur)runs.push(cur)
let built=0;for(let [r0,r1] of runs){let cs=sp.cells.slice(r0,r1+1);drawLink(cs);for(let c of cs)rc[c]=1;built+=cs.length*GS}
NETSTAT.short.push(a+'-'+b+' '+(net?Math.round(net.cost/eu*100)/100:'x')+'→新しい道'+built)}
break}}
// 仕上げ：わずかにとぎれた所は、いちばん近い本線の道へ短い道でつなぐ
{const cc=new Int32Array(FN).fill(-1);let n=0,sz=[]
for(let q=0;q<FN;q++){if(ROADR[q]!==1||cc[q]>=0)continue;let st=[q];cc[q]=n;let c=0;while(st.length){let e=st.pop();c++;let i=e%FW,j=(e/FW)|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){let f=(j+dj)*FW+i+di;if(f>=0&&f<FN&&ROADR[f]===1&&cc[f]<0){cc[f]=n;st.push(f)}}}sz.push(c);n++}
let main=sz.indexOf(Math.max(...sz)),fixed=0
const segOK=(q,f)=>{let ax=FX0+q%FW,az=FZ0+((q/FW)|0),bx=FX0+f%FW,bz=FZ0+((f/FW)|0),L=Math.hypot(bx-ax,bz-az),m=Math.ceil(L/.7),pg=groundAt(ax,az);for(let t=1;t<m;t++){let x=ax+(bx-ax)*t/m,z=az+(bz-az)*t/m,c=Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS);if(GW[c]||railKind(c)===2)return false;let e=fIdx(x,z);if(BLD[e])return false;let g=groundAt(x,z);if(Math.abs(g-pg)>.35)return false;pg=g}return true}
for(let k=0;k<(AUTOLINK?n:0);k++){if(k===main||sz[k]<20)continue;let best=null
for(let q=0;q<FN;q++){if(cc[q]!==k)continue;let i=q%FW,j=(q/FW)|0;for(let dj=-26;dj<=26;dj+=2)for(let di=-26;di<=26;di+=2){let f=(j+dj)*FW+i+di;if(f<0||f>=FN||cc[f]!==main)continue;let d=Math.hypot(di,dj)+4*Math.abs((isNaN(ROADH[f])?0:ROADH[f])-(isNaN(ROADH[q])?0:ROADH[q]));if((!best||d<best[0])&&segOK(q,f))best=[d,q,f]}}
if(!best)continue;{let hq=isNaN(ROADH[best[1]])?groundAt(FX0+best[1]%FW,FZ0+((best[1]/FW)|0)):ROADH[best[1]],hf=isNaN(ROADH[best[2]])?groundAt(FX0+best[2]%FW,FZ0+((best[2]/FW)|0)):ROADH[best[2]];if(Math.abs(hq-hf)>best[0]*.3+.5)continue}let [d,q,f]=best,a=[FX0+q%FW,FZ0+((q/FW)|0)],b=[FX0+f%FW,FZ0+((f/FW)|0)],ya=ROADH[q],yb=ROADH[f]
ya=isNaN(ya)?Math.max(.08,groundAt(...a)+.08):ya;yb=isNaN(yb)?Math.max(.08,groundAt(...b)+.08):yb
ribbon([[...a,ya],[...b,yb]],1.85,false);markSeg(a,b,1.85,[ya,yb]);for(let t=0;t<=8;t++){let e=fIdx(a[0]+(b[0]-a[0])*t/8,a[1]+(b[1]-a[1])*t/8);if(e>=0){cc[e]=main;LV[e]=1}}
for(let q=0;q<FN;q++)if(cc[q]===k)cc[q]=main;fixed++}
NETSTAT.gapFixed=fixed}
NETSTAT.roadLen=Math.round(roadLen);NETSTAT.bridge=Math.round(bridgeLen);NETSTAT.crossings=XS.length
// 道を先にきれいに引き、その道にかかる建物は建てない（取りこわし）
{let n=0;for(let B0 of BUILDS){if(!B0.b)continue;let hit=false,R=B0.r*.85;for(let i=Math.floor(B0.x-R);i<=Math.ceil(B0.x+R)&&!hit;i++)for(let j=Math.floor(B0.z-R);j<=Math.ceil(B0.z+R);j++){if(Math.hypot(i-B0.x,j-B0.z)>R)continue;let q=fIdx(i,j);if(q>=0&&LINKR[q]){hit=true;break}}
if(!hit){let ci=Math.round((B0.x-GX0)/GS),cj=Math.round((B0.z-GZ0)/GS),c=cj*GNX+ci;if(c>=0&&c<NG&&GD[c]<B0.r+1.2&&!(RY[c]>-90&&RY[c]-GH[c]>2.4)){hit=true;NETSTAT.onRail=(NETSTAT.onRail||0)+1}}
if(!hit)continue;B0.b.gone=true;n++;if(B0.pl)B0.pl.gone=true
for(let i=Math.floor(B0.x-B0.r);i<=Math.ceil(B0.x+B0.r);i++)for(let j=Math.floor(B0.z-B0.r);j<=Math.ceil(B0.z+B0.r);j++){let q=fIdx(i,j);if(q>=0)BLD[q]=0}}
for(let k=PLACES.length-1;k>=0;k--)if(PLACES[k].gone)PLACES.splice(k,1)
for(let k=blockers.length-1;k>=0;k--)if(blockers[k].gone)blockers.splice(k,1)
NETSTAT.demolished=n}
// すべての家・店・駅から道へ：道から広げて、いちばん近い道へ路地（あぜ道）をつなぐ
const fd=new Float64Array(FN).fill(INF),fp=new Int32Array(FN).fill(-1),FHp=heap()
// 路地は、大きな道路網（いちばん大きなつながり）からだけのばす。短い道の切れはしは道路網につながない
const MAINR=new Uint8Array(FN);{const cc=new Int32Array(FN).fill(-1);let best=-1,bs=0,n=0
for(let q=0;q<FN;q++){if(ROADR[q]!==1||cc[q]>=0)continue;let st=[q],c=0;cc[q]=n;while(st.length){let e=st.pop();c++;let i=e%FW,j=(e/FW)|0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){let f=(j+dj)*FW+i+di;if(f>=0&&f<FN&&ROADR[f]===1&&cc[f]<0){cc[f]=n;st.push(f)}}}if(c>bs){bs=c;best=n}n++}
for(let q=0;q<FN;q++)if(cc[q]===best)MAINR[q]=1}
for(let q=0;q<FN;q++)if(MAINR[q]&&seedOK(q)){fd[q]=0;FHp.push(0,q)}
const fcost=(q,n,d)=>{if(ROADR[n]===1&&seedOK(n))return d*.3;if(BLD[n])return INF
let i=n%FW,j=(n/FW)|0,x=FX0+i,z=FZ0+j,g=groundAt(x,z);if(g<SEA+.2)return INF
let ci=Math.round((x-GX0)/GS),cj=Math.round((z-GZ0)/GS),k=railKind(cj*GNX+ci);if(k===2)return INF
let gq=groundAt(FX0+q%FW,FZ0+((q/FW)|0)),sl=Math.abs(g-gq)/d;if(sl>.7)return INF
return d*(1+2.5*sl)+(k===1?30:0)+(ROADR[n]===2?-.3*d:0)}
const NB8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]
while(FHp.size){let dq=FHp.key(),q=FHp.pop();if(dq>fd[q])continue;if(dq>150)break;let i=q%FW,j=(q/FW)|0
for(let [di,dj,d] of NB8){let a=i+di,b=j+dj;if(a<1||b<1||a>=FW-1||b>=FH-1)continue;let n=b*FW+a,c=fcost(q,n,d);if(c>=INF)continue;let nd=dq+c;if(nd<fd[n]){fd[n]=nd;fp[n]=q;FHp.push(nd,n)}}}
const used=new Uint8Array(FN);let alleyLen=0,ok=0,near=0,miss=[]
const dests=PLACES.slice()
for(let id of [12]){setup(id);for(let s of window.railStops){let p=track(s),a=yaw(s);for(let k of [-1,1])dests.push([p.x+Math.sin(a)*3.4*k,p.z+Math.cos(a)*3.4*k,.6,1])}}
setup(12)
const ALLEYMAX=9,BLDOF=new Map();let far2=0,dests_k=[null];for(let B0 of BUILDS)if(B0.pl)BLDOF.set(B0.pl,B0)
for(let dd of dests){let [x,z,r,st]=dd;dests_k[0]=dd;let best=-1,bd=INF
for(let a=0;a<24;a++){let an=a/24*2*pi,rr=r+.9;let q=fIdx(x+Math.cos(an)*rr,z+Math.sin(an)*rr);if(q>=0&&fd[q]<bd){bd=fd[q];best=q}}
// 道から遠い建物は建てない（長い路地で道に結ばない）。路地は短く、まっすぐ
if(best<0||bd>=INF||bd>ALLEYMAX){if(!st){let B0=BLDOF.get(dests_k[0]);if(B0&&B0.b){B0.b.gone=true;B0.pl.gone=true;far2++}else miss.push([Math.round(x),Math.round(z)])}continue}
if(bd<1.2){near++;ok++;continue}
let chain=[];for(let c=best;c>=0&&!(MAINR[c]&&seedOK(c));c=fp[c]){chain.push(c);if(used[c])break}
ok++
// 路地は1マスずつの箱でなく、なめらかな細い帯にする
let pts=[],farm=false
for(let k=0;k<chain.length;k++){let c=chain[k],nx=k+1<chain.length?chain[k+1]:fp[c];if(nx<0)break
let x1=FX0+c%FW,z1=FZ0+((c/FW)|0),x2=FX0+nx%FW,z2=FZ0+((nx/FW)|0)
if(!pts.length){pts.push([x1,z1]);farm=GF[Math.round((z1-GZ0)/GS)*GNX+Math.round((x1-GX0)/GS)]>8}
if(!used[c]){used[c]=1;ROADR[c]=ROADR[c]||2;alleyLen+=Math.hypot(x2-x1,z2-z1)}
pts.push([x2,z2]);if(used[nx]&&k+1<chain.length)break}
if(pts.length>=2){
const rdp=(P,eps)=>{if(P.length<3)return P;let a=P[0],b=P.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,mi=0,md=0;for(let k=1;k<P.length-1;k++){let d=Math.abs((P[k][0]-a[0])*dz-(P[k][1]-a[1])*dx)/L;if(d>md){md=d;mi=k}}return md<eps?[a,b]:[...rdp(P.slice(0,mi+1),eps).slice(0,-1),...rdp(P.slice(mi),eps)]}
pts=rdp(pts,1.6)
for(let it=0;it<2;it++){let o=[pts[0]];for(let k=0;k<pts.length-1;k++){let [a,b]=[pts[k],pts[k+1]];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(pts.at(-1));pts=o}
let D=[pts[0]];for(let k=1;k<pts.length;k++){let a=D.at(-1),b=pts[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3&&k<pts.length-1)continue;let n2=Math.ceil(L/.8);for(let t=1;t<=n2;t++)D.push([a[0]+(b[0]-a[0])*t/n2,a[1]+(b[1]-a[1])*t/n2])}
const n=D.length,Y=D.map(([x,z])=>groundAt(x,z)+.06),N=D.map((p,i)=>{let a=D[Math.max(0,i-1)],b=D[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;return [-dz/L,dx/L]}),w=(farm?.62:.72)/2,col=farm?0xb7a985:0x9c9a92
const off=(i,o)=>[D[i][0]+N[i][0]*o,Y[i],D[i][1]+N[i][1]*o]
for(let i=0;i<n-1;i++)stripQuad(off(i,w),off(i,-w),off(i+1,w),off(i+1,-w),col)}}
for(let k=PLACES.length-1;k>=0;k--)if(PLACES[k].gone)PLACES.splice(k,1)
NETSTAT.farRemoved=far2;NETSTAT.places=dests.length-far2;NETSTAT.reached=ok;NETSTAT.nearRoad=near;NETSTAT.alley=Math.round(alleyLen);NETSTAT.miss=miss.length;NETSTAT.missAt=miss.slice(0,12)
// 電柱と電線：道の片側に立て、となりの電柱と電線でつなぐ
{let L0=layer;layer=0;let np=0;for(let P of POLES){let prev=null
for(let i=0;i<P.length;i++){let [x,z]=P[i],q=fIdx(x,z);let ok=q>=0&&!ROADR[q];if(ok){let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS),gq=fj*GNX+fi;if(GW[gq]||GD[gq]<1.6)ok=false}
let g=ok?groundAt(x,z):0;if(ok&&(g<SEA+.3||slopeAt(x,z)>.6))ok=false
if(!ok){prev=null;continue}
let o=P[i+1]||P[i-1],ry=-Math.atan2(o[1]-z,o[0]-x)+Math.PI/2
B(x,g+1.1,z,.085,2.2,.085,0x9b978d);B(x,g+2.02,z,.56,.05,.06,0x5b5e60,ry);B(x,g+1.65,z,.05,.18,.12,0x6d7072,ry)
if(np%3===0)B(x,g+1.78,z,.13,.2,.13,0x8e9294)
// 2本に1本は街灯：道のほうへ腕を出し、夜は灯りと地面の光の輪
if(np%2===0){let near=null;for(let r=1;r<=3&&!near;r++)for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let q2=fIdx(x+dx*r,z+dz*r);if(q2>=0&&ROADR[q2]===1){near=[dx,dz];break}}if(near){let [dx,dz]=near,ax=x+dx*.45,az=z+dz*.45;B(x+dx*.22,g+1.92,z+dz*.22,dx?.45:.04,.035,dz?.45:.04,0x5b5e60);B(ax,g+1.88,az,.16,.05,.16,[FACM.LAMP,0xf4f0e0]);GLOWPTS.push([x+dx*1.1,g+.1,z+dz*1.1,1.5,0xffc977])}}
np++
if(prev){let [px,pz,pg]=prev;if(Math.hypot(px-x,pz-z)<9.5)for(let k of [-1,1]){let ox=Math.cos(-ry)*.22*k,oz=Math.sin(-ry)*.22*k;beam(new V(px+ox,pg+2.06,pz+oz),new V(x+ox,g+2.06,z+oz),.018,0x2c2c2c)}}
prev=[x,z,g]}}
layer=L0;NETSTAT.poles=np}
// 道や路地にかかる森の木はよける
{const tmp=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);let hid=0
// 施設の敷地を地図に塗っておく（木ごとに全部の敷地を調べると遅い）
const FR=new Uint8Array(FW*FH);for(let [fx,fz,hw,hd,c,s] of FACR){let R=Math.hypot(hw,hd);for(let i=Math.floor(fx-R);i<=Math.ceil(fx+R);i++)for(let j=Math.floor(fz-R);j<=Math.ceil(fz+R);j++){let lx=(i-fx)*c-(j-fz)*s,lz=(i-fx)*s+(j-fz)*c;if(Math.abs(lx)<hw+.5&&Math.abs(lz)<hd+.5){let q=fIdx(i,j);if(q>=0)FR[q]=1}}}
for(let [o] of FOREST){let a=o.instanceMatrix.array,ch=false;for(let i=0;i<o.count;i++){let x=a[i*16+12],z=a[i*16+14];let hit=false
for(let dx=-1;dx<=1&&!hit;dx++)for(let dz=-1;dz<=1&&!hit;dz++){let q=fIdx(x+dx*1.1,z+dz*1.1);if(q>=0&&ROADR[q])hit=true}
if(!hit){let q=fIdx(x,z);if(q>=0&&FR[q])hit=true}
if(hit){o.setMatrixAt(i,zero);ch=true;hid++}}if(ch)o.instanceMatrix.needsUpdate=true}NETSTAT.treesMoved=hid
// 町の木も、あとから引いた道にかかるものは植えない
let tg=0;for(let [x,z,k,b] of TREEBLK){let r=Math.max(.6,k*.75),hit=false;for(let dx=-1;dx<=1&&!hit;dx++)for(let dz=-1;dz<=1&&!hit;dz++){let q=fIdx(x+dx*r,z+dz*r);if(q>=0&&ROADR[q]===1)hit=true}if(hit){b.gone=true;tg++}}NETSTAT.treesGone=tg}
// ===== バス：駅と駅を道路でむすぶ。バス停で止まる =====
const roadOnly=new Uint8Array(FN);for(let q=0;q<FN;q++)roadOnly[q]=ROADR[q]===1
const depth=new Uint8Array(FN);{let fr=[];for(let q=0;q<FN;q++)if(roadOnly[q]){let i=q%FW,j=(q/FW)|0;if(!roadOnly[q-1]||!roadOnly[q+1]||!roadOnly[q-FW]||!roadOnly[q+FW]){depth[q]=1;fr.push(q)}}
for(let lv=2;lv<6&&fr.length;lv++){let nx=[];for(let q of fr)for(let e of [q-1,q+1,q-FW,q+FW])if(roadOnly[e]&&!depth[e]){depth[e]=lv;nx.push(e)}fr=nx}}
const ry=q=>{let v=ROADH[q];return isNaN(v)?Math.max(.08,groundAt(FX0+q%FW,FZ0+((q/FW)|0))+.07):v+.05}
const nearestRoad=(x,z)=>{let b=-1,bd=INF;for(let r=0;r<30&&b<0;r++)for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;let q=fIdx(x+di,z+dj);if(q>=0&&roadOnly[q]&&seedOK(q)){let d=Math.hypot(di,dj);if(d<bd){bd=d;b=q}}}return b}
const roadPath=(a,b)=>{let d=new Map([[a,0]]),pr=new Map(),h=heap();h.push(0,a)
while(h.size){let dq=h.key(),q=h.pop();if(dq>d.get(q))continue;if(q===b)break;let i=q%FW,j=(q/FW)|0
for(let [di,dj,dd] of NB8){let n=(j+dj)*FW+i+di;if(!roadOnly[n])continue;{let dy=Math.abs(ry(n)-ry(q));if(dy>1.5||HW[n]!==HW[q]&&dy>.3)continue}let nd=dq+dd*(1+3/(depth[n]||1));if(nd<(d.get(n)??INF)){d.set(n,nd);pr.set(n,q);h.push(nd,n)}}}
if(!pr.has(b))return null;let out=[];for(let c=b;c!==undefined;c=pr.get(c))out.push(c);return out.reverse()}
const simplify=(P,eps)=>{if(P.length<3)return P;let a=P[0],b=P.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,mi=0,md=0
for(let k=1;k<P.length-1;k++){let d=Math.abs((P[k][0]-a[0])*dz-(P[k][1]-a[1])*dx)/L+Math.abs(P[k][2]-(a[2]+(b[2]-a[2])*k/(P.length-1)))*3;if(d>md){md=d;mi=k}}
if(md<eps)return [a,b];return [...simplify(P.slice(0,mi+1),eps).slice(0,-1),...simplify(P.slice(mi),eps)]}
const STN={}
{setup(12);let nm=['海浜駅','青海岬駅','汐見島駅','東浜駅','みなと町駅','新中央駅','白樺高原駅','北山駅','ひがし野駅','稲穂駅'];window.railStops.forEach((s,i)=>STN[nm[i]]=track(s))}
NETSTAT.stn=Object.fromEntries(Object.entries(STN).map(([k,p])=>{let q=nearestRoad(p.x,p.z);return [k,q<0?'none':Math.round(Math.hypot(FX0+q%FW-p.x,FZ0+((q/FW)|0)-p.z))]}))
// 大通りの車：海浜駅の前から 大通りを 東へ 走り、南へ まがって 中央通りを 新中央の 街へ 行く（帰りは その逆。折り返すのは 両はしの 駅前だけ）
{const r0=routes[3],a=nearestRoad(61.5,-28.6),b=nearestRoad(STN['新中央駅'].x,STN['新中央駅'].z),p=a>=0&&b>=0?roadPath(a,b):null
if(p&&r0){let P=simplify(p.map(q=>[FX0+q%FW,FZ0+((q/FW)|0),ry(q)]),.45),h0=nearestRoad(STN['海浜駅'].x,STN['海浜駅'].z),h1=nearestRoad(-17,0),hp=h0>=0&&h1>=0?roadPath(h0,h1):null,pre=hp?simplify(hp.map(q=>[FX0+q%FW,FZ0+((q/FW)|0),ry(q)]),.45).slice(0,-1):[],head=[...pre,...mainRoad(1),...rampR(1)],fwd=[...head,...P.slice(1)],all=[...fwd,...fwd.slice(0,-1).reverse()]
 let oldL=r0.L,r=route(all,r0.lane,r0.speed);routes.pop();Object.assign(r0,{P:r.P,S:r.S,L:r.L,cross:r.cross,rev:r.rev})
 for(const c of vehicles)if(c.r===r0)c.s=c.s/oldL*r0.L;NETSTAT.viaductRoute=Math.round(r0.L)}else NETSTAT.viaductRoute='none'}
const LINES=[['島めぐりバス',['新中央駅','海浜駅','青海岬駅','汐見島駅','東浜駅','みなと町駅'],0x2f8f6f,4],['高原バス',['新中央駅','白樺高原駅'],0xe6a52e,2]]
NETSTAT.bus=[]
for(let [name,stops,col,nbus] of LINES){let cells=[stops.map(s=>nearestRoad(STN[s].x,STN[s].z))][0];if(cells.some(c=>c<0)){NETSTAT.bus.push(name+':駅の近くに道なし');continue}
let path=[],stopIdx=[0],okL=true;for(let k=0;k<cells.length-1;k++){let p=roadPath(cells[k],cells[k+1]);if(!p){okL=false;NETSTAT.bus.push(name+':'+stops[k]+'→'+stops[k+1]+' 道がつながらない');break}path.push(...(k?p.slice(1):p));stopIdx.push(path.length-1)}
if(!okL)continue
let P=path.map(q=>[FX0+q%FW,FZ0+((q/FW)|0),ry(q)])
// 行きと帰り。バス停の位置（行き）を印にして単純化
let segs=[];for(let k=0;k<stopIdx.length-1;k++)segs.push(simplify(P.slice(stopIdx[k],stopIdx[k+1]+1),.45))
let fwd=[segs[0][0]];for(let s of segs)fwd.push(...s.slice(1))
let all=[...fwd,...fwd.slice(0,-1).reverse()]
let r=route(all,.48,3.6),stopS=[];{let acc=0,si=0;let marks=[0];for(let s of segs){acc+=s.length-1;marks.push(acc)}
for(let m of marks)stopS.push(r.S[m]);for(let m of marks.slice(0,-1).reverse())stopS.push(r.S[fwd.length-1+(fwd.length-1-m)])}
r.stops=[...new Set(stopS.map(v=>Math.round(v*10)/10))]
for(let k=0;k<nbus;k++)vehicles.push({r,s:r.L*k/nbus+1,v:0,len:2.6,hgt:.68,wid:.58,col,bus:true,truck:false,wait:0,hold:0,lastStop:-1})
for(let k=0;k<(nbus>2?6:3);k++)vehicles.push({r,s:r.L*(k+.5)/(nbus>2?6:3),v:0,len:1.05,hgt:.36,wid:.44,col:pick(CAR_COLS),bus:false,truck:false,wait:0})
// バス停：のりば両側に標識とベンチ、大きな駅には屋根
for(let m of r.stops){let p=routeAt(r,m),q=routeAt(r,m+.6),dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,ryy=-Math.atan2(dz,dx)
let sx=p[0]+nx*1.55,sz=p[2]+nz*1.55,gy=Math.max(p[1]-.05,groundAt(sx,sz))
B(sx,gy+.6,sz,.05,1.2,.05,0x5f6669);B(sx,gy+1.2,sz,.32,.32,.04,col,ryy+pi/2,0,pi/2,disk);B(sx,gy+1.2,sz,.2,.2,.05,0xffffff,ryy+pi/2,0,pi/2,disk)
let bx=sx+dx/l*.9,bz=sz+dz/l*.9;B(bx,gy+.18,bz,.9,.06,.3,0x8a6a48,ryy);B(bx,gy+.09,bz,.8,.12,.06,0x5f6669,ryy)
B(bx+nx*.25,gy+.62,bz+nz*.25,1.3,.05,.7,0x9fb8c4,ryy);for(let s of [-1,1])B(bx+dx/l*.6*s+nx*.5,gy+.32,bz+dz/l*.6*s+nz*.5,.05,.62,.05,0x5f6669)}
NETSTAT.stopsAt=(NETSTAT.stopsAt||[]).concat(r.stops.map(m=>{let p=routeAt(r,m);return [Math.round(p[0]),Math.round(p[2])]}));NETSTAT.bus.push(name+':'+stops.length+'停留所/'+Math.round(r.L)+'/'+r.stops.length+'のりば')}
NETSTAT.xs=XS.map(o=>[Math.round(o.x),Math.round(o.z)]);NETSTAT.ms=Math.round(performance.now()-t0)}
window.__net=NETSTAT
// ジオラマ風：平野の草地に小さな草むら（植え込み）の粒をまく
{let L0=layer;layer=0;let n=0;const GC=[0x4f7a34,0x5d8a3a,0x6a8f3e,0x3f6a30,0x557f36]
for(let i=0;i<16000&&n<2400;i++){let x=-110+rand()*290,z=-318+rand()*190,q=fIdx(x,z);if(q<0||ROADR[q]||BLD[q])continue
let fi=Math.round((x-GX0)/GS),fj=Math.round((z-GZ0)/GS),gq=fj*GNX+fi;if(GW[gq]||GD[gq]<3.5)continue
let g=groundAt(x,z);if(g<SEA+.5||g>12||slopeAt(x,z)>.3)continue
let ok=true;for(let di=-1;di<=1&&ok;di++)for(let dj=-1;dj<=1;dj++){let f=fIdx(x+di*1.2,z+dj*1.2);if(f>=0&&(ROADR[f]||BLD[f])){ok=false;break}}if(!ok)continue
let k=.45+rand()*.55,c=pick(GC);B(x,g+k*.26,z,k,k*.7,k*(.8+rand()*.4),c,rand()*3,0,0,lump1)
if(rand()<.45)B(x+(rand()-.5)*.9,g+k*.18,z+(rand()-.5)*.9,k*.6,k*.5,k*.6,pick(GC),rand()*3,0,0,lump1);n++}
layer=L0;NETSTAT.tufts=n}
initVehicles()
// 高架の橋脚が道の上に立たないように：道が高架に沿って下を走るところは、橋脚の列を中央分離帯にする。道が高架の下を横切るところは、その橋脚を抜く（橋げたで道をまたぐ）
{let med=0,rm=0;const R=(x,z)=>{let q=fIdx(x,z);return q>=0&&ROADR[q]===1}
for(let [x,z,a,b,h,len,sh] of PIERS){let tx=Math.cos(a),tz=-Math.sin(a),nx=Math.sin(a),nz=Math.cos(a),hit=0
for(let u=-.4;u<=.4;u+=.4)for(let v of sh===2?[-4.9,-4.2,-3.5,3.5,4.2,4.9]:sh?[-1.6,-.8,0,.8,1.6]:[-.5,0,.5])if(R(x+tx*u+nx*v,z+tz*u+nz*v))hit++
if(!hit)continue
let along=0,across=0;for(let k of [-2.4,-1.6,1.6,2.4]){if(R(x+tx*k,z+tz*k))along++;if(R(x+nx*k,z+nz*k))across++}
if(along>=3&&(sh||h>1.2)){let v0=0,v1=0;if(!R(x,z)){let f=null;for(let v=.25;v<5&&f===null;v+=.25){if(R(x+nx*v,z+nz*v))f=v;else if(R(x-nx*v,z-nz*v))f=-v}if(f===null){continue}v0=v1=f}
while(v0>-9&&R(x+nx*(v0-.25),z+nz*(v0-.25)))v0-=.25;while(v1<9&&R(x+nx*(v1+.25),z+nz*(v1+.25)))v1+=.25
if(v1-v0>15){b.gone=true;rm++;continue}
// 門型の橋脚：道の両わきに脚を立て、上の梁で高架を受ける
b.gone=true;let top=sh?h:h-.5,lo=v0-.45,hi=v1+.45,mid=(lo+hi)/2,cx=x+nx*mid,cz=z+nz*mid,sp=hi-lo
for(let v of [lo,hi]){let lx=x+nx*v,lz=z+nz*v,g=groundAt(lx,lz);B(lx,(g+top)/2,lz,sh?.9:.55,top-g,.55,sh?0xa9aca7:0x918d81,a);B(lx,g+.06,lz,sh?1.1:.75,.12,.75,0x8c897f,a)}
B(cx,top-.2,cz,sh?1:.6,.42,sp+.5,sh?0xa9aca7:0x918d81,a);med++}
else{b.gone=true;rm++}}NETSTAT.pierMedian=med;NETSTAT.pierRemoved=rm}
// 島の家・畑・小屋・木：道路網ができたあとで、道や海にかかるものは置かない
{let rm=0,pr=0;for(let [x,z,hx,hz,b,thin] of PLOTS){let hit=0,k=thin?1:.8;for(let a=-hx*k;a<=hx*k+.01;a+=.5)for(let c=-hz*k;c<=hz*k+.01;c+=.5){let q=fIdx(x+a,z+c);if(q>=0&&ROADR[q]===1)hit++}if(hit>(thin?0:1)){b.gone=true;pr++}}NETSTAT.plotRemoved=pr
for(let [x,z,hx,hz,b] of ARCHI){if(!b)continue;let bad=groundAt(x,z)<SEA+.15
for(let a=-hx*.55;a<=hx*.55+.01&&!bad;a+=.4)for(let c=-hz*.55;c<=hz*.55+.01;c+=.4){let q=fIdx(x+a,z+c);if(q>=0&&ROADR[q]===1){bad=true;break}}
if(bad){b.gone=true;for(let [mesh,i] of b.parts||[])if(i<0)mesh.visible=false;rm++}}NETSTAT.archRemoved=rm;NETSTAT.jettySkip=JSKIP}
// 2027-01-02 利用者：大通りの北を 碁盤の目の 街区に 作り直す。区画は 全部 舗装し、道に 面して 建物を すきまなく 建てる（地面が 見えない）
ZCUT=false
{const XS_=[[-17,.95],[-8,.95],[.5,.95],[7.75,0],[16.25,0],[22,.95],[30.5,.95],[39,.95],[47.5,.95],[56,.95],[61.5,1.25]],ZS_=[[0,1.72],[-9.97,.95],[-18.55,1.55],[-28.6,1],[-37.3,1],[-44.6,0]]
const SW=.85,rng=lrng(2027,102);let nb=0
const lot=(x0,x1,z0,z1,face,kind)=>{// 面する 向きに 間口を 区切って 建てる
 let W=x1-x0,D=z1-z0;if(W<1||D<1)return;let x=x0
 while(x<x1-.6){let w=Math.min(x1-x,kind===2?2.4+rng()*1.6:1.6+rng()*1.5);if(x1-(x+w)<1.1)w=x1-x
 let cx=x+w/2,cz=(z0+z1)/2,d=D-.08,n=kind===2?3+Math.floor(rng()*6):kind===1?2+Math.floor(rng()*3):2+Math.floor(rng()*2)
 if(kind===2&&rng()<.18)n+=4
 tallBuilding(cx,cz,w-.1,d,n,Math.floor(rng()*21));nb++;x+=w}}
// 海岸通りと 南北の道（x=-17）の あいだの 細い 帯：一列
{let x0=-23.5+1.25+SW,x1=-17-.95-SW;for(const [za,zb] of [[-2.35,-9.97+.95+SW],[-9.97-.95-SW,-18.55+1.55+SW]]){B((x0+x1)/2,.03,(za+zb)/2,x1-x0+.2,.06,za-zb+.2,0x9a958b);let z=za;while(z>zb+.8){let d=Math.min(z-zb,2+rng()*1.4);if(z-d-zb<1)d=z-zb;tallBuilding((x0+x1)/2,z-d/2,x1-x0-.1,d-.1,2+Math.floor(rng()*3),Math.floor(rng()*21));nb++;z-=d}}}
for(let i=0;i<XS_.length-1;i++)for(let j=0;j<ZS_.length-1;j++){
 let [xa,ha]=XS_[i],[xb,hb]=XS_[i+1];if(xa===7.75)continue
 let [za,wa]=ZS_[j],[zb,wb]=ZS_[j+1]
 let x0=xa+(ha?ha+SW:.6),x1=xb-(hb?hb+SW:.6),z0=zb+(wb?wb+SW:.3),z1=za-(j===0?.63:wa+SW)
 if(x1-x0<1.5||z1-z0<1.5)continue
 B((x0+x1)/2,.03,(z0+z1)/2,x1-x0+.3,.06,z1-z0+.3,0x9a958b)   // 敷地の 舗装（草を 見せない）
 // 中心（大通り・川ぞい・駅に 近い）ほど 高く
 let cx=(x0+x1)/2,cz=(z0+z1)/2,core=Math.abs(cz)<12||Math.abs(cx-12)<16,kind=core?2:Math.abs(cz)<30?1:0
 let D=z1-z0
 if(!wb){lot(x0,x1,z0,z1,-1,kind);continue}             // 森の 手前の 列は 一列
 if(D<5.2){lot(x0,x1,z0,z1,1,kind);continue}
 let zm=(z0+z1)/2;lot(x0,x1,zm+.02,z1,1,kind);lot(x0,x1,z0,zm-.02,-1,kind)}
// 大通りの 北の 歩道（西がわ）
B(-4.6,.07,-2.1,24.6,.12,.5,WALK_C)
NETSTAT.gridBld=nb}
// 道路面：車が走る道のデータからひと続きの面を作る（継ぎ目・重なり・すき間が出ない。交差点は角が丸くつながる）
{const FN2=FW*FH,occ=new Float32Array(FN2),hy=new Float32Array(FN2),O=new Float32Array(FN2),HY=new Float32Array(FN2),tmp=new Float32Array(FN2),tw=new Float32Array(FN2),KW=[.02,.22,.52,.22,.02]
for(let q=0;q<FN2;q++){if(ROADR[q]!==1||HW[q])continue;let x=FX0+q%FW,z=FZ0+((q/FW)|0),g=groundAt(x,z),h=ROADH[q];if(!isNaN(h)&&h-g>.45)continue;occ[q]=1;hy[q]=isNaN(h)?g+.085:h+.03}
const blur=(src,dst)=>{tmp.fill(0);for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){let s=0;for(let k=-2;k<=2;k++){let ii=i+k;if(ii>=0&&ii<FW)s+=src[j*FW+ii]*KW[k+2]}tmp[j*FW+i]=s}
for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){let s=0;for(let k=-2;k<=2;k++){let jj=j+k;if(jj>=0&&jj<FH)s+=tmp[jj*FW+i]*KW[k+2]}dst[j*FW+i]=s}}
blur(occ,O);for(let q=0;q<FN2;q++)tw[q]=occ[q]*hy[q];blur(tw,HY);for(let q=0;q<FN2;q++)HY[q]=O[q]>1e-4?HY[q]/O[q]:groundAt(FX0+q%FW,FZ0+((q/FW)|0))+.085
const TH=.6,SC=2,W2=FW*SC+1,H2=FH*SC+1,bil=(A,u,v)=>{let i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j;if(i<0||j<0||i>=FW-1||j>=FH-1)return 0;let q=j*FW+i;return (A[q]*(1-fu)+A[q+1]*fu)*(1-fv)+(A[q+FW]*(1-fu)+A[q+FW+1]*fu)*fv}
// 中心線（骨格）を取り出す → 短い切れ端を取る → 中心線をなめらかに → 標準の幅で道の面を作り直す
const Bm=new Uint8Array(FN2);for(let q=0;q<FN2;q++)Bm[q]=occ[q]?1:0
const DT=new Float32Array(FN2);{for(let q=0;q<FN2;q++)DT[q]=Bm[q]?1e9:0;const pass=(q,n,w)=>{if(DT[n]+w<DT[q])DT[q]=DT[n]+w}
for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){let q=j*FW+i;if(!Bm[q])continue;pass(q,q-1,1);pass(q,q-FW,1);pass(q,q-FW-1,1.414);pass(q,q-FW+1,1.414)}
for(let j=FH-2;j>0;j--)for(let i=FW-2;i>0;i--){let q=j*FW+i;if(!Bm[q])continue;pass(q,q+1,1);pass(q,q+FW,1);pass(q,q+FW+1,1.414);pass(q,q+FW-1,1.414)}}
// 設計した道（幹線など）は、その中心線から面を作る。ラスターの骨格からは外す
const PM=new Uint8Array(FN2),PCAP=[]
const lowP=q=>{if(q<0||ROADR[q]!==1||HW[q])return false;if(occ[q])return true;let h=ROADH[q],g=groundAt(FX0+q%FW,FZ0+((q/FW)|0));return !isNaN(h)&&h-g<.9}
for(let [Dp,RW] of PATHS){let r=RW/2;for(let k=0;k<Dp.length;k++){let [x,z]=Dp[k],q=fIdx(x,z);if(!lowP(q))continue;PCAP.push([k,Dp,r]);for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){if(Math.hypot(di,dj)>r+.6)continue;let n=fIdx(x+di,z+dj);if(n>=0)PM[n]=1}}}
for(let q=0;q<FN2;q++)if(PM[q]&&!OTHR[q])Bm[q]=0
const SK=Bm.slice(),NB=[-FW,-FW+1,1,FW+1,FW,FW-1,-1,-FW-1]
for(let ch=1,it=0;ch&&it<40;it++){ch=0;for(let st=0;st<2;st++){let del=[];for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){let q=j*FW+i;if(!SK[q])continue;let p=NB.map(o=>SK[q+o]),b=p.reduce((a,c)=>a+c,0);if(b<2||b>6)continue;let a=0;for(let k=0;k<8;k++)if(!p[k]&&p[(k+1)%8])a++;if(a!==1)continue
if(st===0?(p[0]*p[2]*p[4]===0&&p[2]*p[4]*p[6]===0):(p[0]*p[2]*p[6]===0&&p[0]*p[4]*p[6]===0))del.push(q)}for(let q of del)SK[q]=0;ch+=del.length}}
const nbc=q=>NB.reduce((a,o)=>a+(SK[q+o]?1:0),0)
const anchor=new Uint8Array(FN2);for(let q=0;q<FN2;q++)if(ROADR[q]===1&&!occ[q]||KEEP[q]||PM[q]){let i=q%FW,j=(q/FW)|0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){let n=(j+dj)*FW+i+di;if(n>=0&&n<FN2)anchor[n]=1}}
let pruned=0;for(let r=0;r<3;r++)for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){let q=j*FW+i;if(!SK[q]||nbc(q)!==1||anchor[q])continue
let path=[q],prev=-1,cur=q,end=false;while(path.length<9){let nx=-1,c=0;for(let o of NB){let n=cur+o;if(SK[n]&&n!==prev&&!path.includes(n)){c++;nx=n}}if(c!==1)break;if(nbc(nx)>=3){end=true;break}prev=cur;cur=nx;path.push(nx)}
if(path.length<9&&(end||path.length<9)){for(let n of path)SK[n]=0;pruned+=path.length}}
// 中心線の点をとなりの点の平均でならす
const SP=new Map();for(let q=0;q<FN2;q++)if(SK[q])SP.set(q,[q%FW,(q/FW)|0])
for(let it=0;it<4;it++){let nw=new Map();for(let [q,[x,z]] of SP){if(nbc(q)>=3){nw.set(q,[x,z]);continue}let sx=x*2,sz=z*2,c=2;for(let o of NB){let n=q+o,v=SP.get(n);if(v){sx+=v[0];sz+=v[1];c++}}nw.set(q,[sx/c,sz/c])}for(let [q,v] of nw)SP.set(q,v)}
const F=new Float32Array(W2*H2).fill(-9),D=F
const rad=q=>Math.min(.95,Math.max(.68,DT[q]-.75))
const cap=(a,b,ra,rb)=>{let x0=Math.min(a[0],b[0])-1.4,x1=Math.max(a[0],b[0])+1.4,z0=Math.min(a[1],b[1])-1.4,z1=Math.max(a[1],b[1])+1.4,dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9
for(let v=Math.max(0,Math.floor(z0*SC));v<=Math.min(H2-1,Math.ceil(z1*SC));v++)for(let u=Math.max(0,Math.floor(x0*SC));u<=Math.min(W2-1,Math.ceil(x1*SC));u++){let px=u/SC,pz=v/SC,t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/L2)),d=Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t),val=ra+(rb-ra)*t-d,k=v*W2+u;if(val>F[k])F[k]=val}}
for(let [q,a] of SP){cap(a,a,rad(q),rad(q));for(let o of [1,FW-1,FW,FW+1]){let b=SP.get(q+o);if(b)cap(a,b,rad(q),rad(q+o))}}
for(let [k,Dp,r] of PCAP){let a=[Dp[k][0]-FX0,Dp[k][1]-FZ0];cap(a,a,r,r);if(k+1<Dp.length){let q2=fIdx(...Dp[k+1]);if(lowP(q2))cap(a,[Dp[k+1][0]-FX0,Dp[k+1][1]-FZ0],r,r)}}
// 道の行き止まり：向かい合う通りの端や、すぐ先にある道とは舗装でつなぐ（交差点にする）。つなげない端は、その先へ未舗装の農道をのばす
const DIRT=[],BARS=[];{const ENDS=[],TRK=new Uint8Array(FN2)
for(let [x,z,y,f] of TS){if(f===1)continue;let g=groundAt(x,z);if(y-.26-g>1.2)continue;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){let q=fIdx(x+i,z+j);if(q>=0)TRK[q]=1}}
for(let [q,a] of SP){if(nbc(q)!==1)continue;let path=[q],prev=-1,cur=q;for(let s=0;s<6;s++){let nx=-1;for(let o of NB){let n=cur+o;if(SK[n]&&n!==prev&&!path.includes(n)){nx=n;break}}if(nx<0)break;prev=cur;cur=nx;path.push(nx)}
let b=SP.get(cur);if(!b)continue;let dx=a[0]-b[0],dz=a[1]-b[1],L=Math.hypot(dx,dz);if(L<2)continue
// 先が川で向こう岸がある（橋が続く）なら行き止まりではない
{const W=t=>groundAt(FX0+a[0]+dx/L*t,FZ0+a[1]+dz/L*t)<SEA+.05;if([1,2,3,4,5].some(W)&&[7,9,11,13].some(t=>!W(t)))continue}ENDS.push({q,a,dx:dx/L,dz:dz/L,used:false})}
const Fp=(x,z)=>{let u=Math.round((x-FX0)*SC),v=Math.round((z-FZ0)*SC);return u<0||v<0||u>=W2||v>=H2?-9:F[v*W2+u]}
const okPt=(x,z)=>{let q=fIdx(x,z),g=groundAt(x,z);if(q<0||BLD[q]||g<SEA+.35)return false;let gq=Math.round((z-GZ0)/GS)*GNX+Math.round((x-GX0)/GS);if(GW[gq]>0||TRK[q])return false;return true}
const clear=(x0,z0,x1,z1,skip=.8)=>{let L=Math.hypot(x1-x0,z1-z0);for(let t=skip;t<L-.3;t+=.4)if(!okPt(x0+(x1-x0)*t/L,z0+(z1-z0)*t/L))return false;return true}
const pave=(a,b,ra,rb)=>{cap(a,b,ra,rb);let x0=FX0+a[0],z0=FZ0+a[1],x1=FX0+b[0],z1=FZ0+b[1],L=Math.hypot(x1-x0,z1-z0);for(let t=0;t<=L;t+=.5){let q=fIdx(x0+(x1-x0)*t/L,z0+(z1-z0)*t/L);if(q>=0&&!ROADR[q])ROADR[q]=1}
for(let t=.6;t+.8<L;t+=2.6)DASH.push([x0+(x1-x0)*t/L,z0+(z1-z0)*t/L,x0+(x1-x0)*(t+1.3)/L,z0+(z1-z0)*(t+1.3)/L])}
let nj=0,nt=0,nd=0,nb=0
for(let e of ENDS)for(let f of ENDS){if(e===f||e.used||f.used)continue;let ax=FX0+e.a[0],az=FZ0+e.a[1],bx=FX0+f.a[0],bz=FZ0+f.a[1],d=Math.hypot(bx-ax,bz-az);if(d>14||d<.3)continue;let ux=(bx-ax)/d,uz=(bz-az)/d
if(e.dx*ux+e.dz*uz<.9||-(f.dx*ux+f.dz*uz)<.9||!clear(ax,az,bx,bz,.3))continue;pave(e.a,f.a,rad(e.q),rad(f.q));e.used=f.used=true;nj++}
for(let e of ENDS){if(e.used)continue;let ax=FX0+e.a[0],az=FZ0+e.a[1],L=0,hit=0
for(let s=1.4;s<=8;s+=.4){let x=ax+e.dx*s,z=az+e.dz*s;if(Fp(x,z)>.1){hit=s;break}if(!okPt(x,z))break;L=s}
if(hit){pave(e.a,[e.a[0]+e.dx*(hit+.3),e.a[1]+e.dz*(hit+.3)],rad(e.q),rad(e.q));e.used=true;nt++;continue}
if(L>=2.5){DIRT.push([ax+e.dx*.4,az+e.dz*.4,e.dx,e.dz,Math.min(L,7)]);nd++}else{BARS.push([ax+e.dx*.85,az+e.dz*.85,e.dx,e.dz,rad(e.q)]);nb++}}
NETSTAT.endJoin=nj;NETSTAT.endT=nt;NETSTAT.farmTrack=nd;NETSTAT.endBar=nb}
// 交差点の角を少し丸める
{let G=F.slice();for(let v=1;v<H2-1;v++)for(let u=1;u<W2-1;u++){let k=v*W2+u;if(G[k]<-1.2)continue;let m=0;for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++)m+=G[k+dv*W2+du];m/=9;if(m>F[k])F[k]=m}}
// 歩道：ほかの道を横切る所は切って、そこを横断歩道にする（歩道が交差点の中に入らない）
{const Fw=(x,z)=>{let u=Math.round((x-FX0)*SC),v=Math.round((z-FZ0)*SC);return u<0||v<0||u>=W2||v>=H2?-9:F[v*W2+u]},st=.1
for(let S of SWK){let {mx,mz,ux,uz,nx,nz,o,cw,len,wid,ry,walk}=S,h=len/2,at=(t,off)=>[mx+nx*off+ux*t,mz+nz*off+uz*t],runs=[],gaps=[],r0=-h,inRoad=false,g0=0
for(let t=-h;t<=h+1e-6;t+=st){let [x,z]=at(t,o),rd=Fw(x,z)>-.05
if(rd&&!inRoad){inRoad=true;g0=t}else if(!rd&&inRoad){inRoad=false;if(t-g0>=.6&&g0>-h+.05){runs.push([r0,g0]);gaps.push([g0,t]);r0=t}}}
runs.push([r0,h])
for(let [t0,t1] of runs){if(t1-t0<.12)continue;let tm=(t0+t1)/2,[x,z]=at(tm,o),[cx,cz]=at(tm,cw);if(walk)B(x,.07,z,t1-t0,.12,wid,WALK_C,ry);B(cx,.1,cz,t1-t0,.1,.06,0x9d998e,ry)}
for(let [t0,t1] of gaps){let tm=(t0+t1)/2,[x,z]=at(tm,o),[jx,jz]=at(tm,0)
for(let t=t0+.14;t<t1-.1;t+=.26){let [bx,bz]=at(t,o);B(bx,bil(HY,bx-FX0,bz-FZ0)+.012,bz,.13,.012,wid+.2,white,ry)}
CW.push({x,z,ux,uz,half:(t1-t0)/2,o,jx,jz,ry:bil(HY,x-FX0,z-FZ0),walk:true})}}
// 交差点ごとにまとめる（同じ交差点の横断歩道）
for(let c of CW){let j=JX.find(J=>Math.hypot(J.x-c.jx,J.z-c.jz)<2.4);if(!j){j={x:c.jx,z:c.jz,y:bil(HY,c.jx-FX0,c.jz-FZ0),ax:c.ux,az:c.uz,off:hash2(JX.length,31)*26,cws:[]};JX.push(j)}c.j=j;j.cws.push(c)}
// 交差点のどの道（腕）にも横断歩道を引く：まわりを一周しらべて道の向きを出し、横断歩道のない腕に足す
let added=0;for(let J of JX){let hit=[];for(let k=0;k<72;k++){let an=k/72*2*pi,ok=[2.6,4].every(r=>Fw(J.x+Math.cos(an)*r,J.z+Math.sin(an)*r)>.05);hit.push(ok)}
let arms=[];for(let k=0;k<72;k++){if(!hit[k]||hit[(k+71)%72])continue;let n=0;while(n<72&&hit[(k+n)%72])n++;if(n<3||n>30)continue;let an=(k+(n-1)/2)/72*2*pi;arms.push([Math.cos(an),Math.sin(an)])}
let oo=J.cws.reduce((s,c)=>s+c.o,0)/J.cws.length
for(let [ax,az] of arms){if(J.cws.some(c=>((c.x-J.x)*ax+(c.z-J.z)*az)/c.o>.85))continue
let px=-az,pz=ax,cx=J.x+ax*oo,cz=J.z+az*oo;if(Fw(cx,cz)<.05)continue;let s1=0,s2=0;while(s1<3&&Fw(cx+px*s1,cz+pz*s1)>-.05)s1+=.1;while(s2<3&&Fw(cx-px*s2,cz-pz*s2)>-.05)s2+=.1;if(s1>=3||s2>=3)continue
let mx=cx+px*(s1-s2)/2,mz=cz+pz*(s1-s2)/2,half=(s1+s2)/2,ry=-Math.atan2(pz,px)
for(let t=-half+.14;t<half-.1;t+=.26){let bx=mx+px*t,bz=mz+pz*t;B(bx,bil(HY,bx-FX0,bz-FZ0)+.012,bz,.13,.012,.7,white,ry)}
let c={ry:bil(HY,mx-FX0,mz-FZ0),x:mx,z:mz,ux:px,uz:pz,half,o:((mx-J.x)*ax+(mz-J.z)*az),jx:J.x,jz:J.z,j:J,extra:1};CW.push(c);J.cws.push(c);added++}}
NETSTAT.crosswalks=CW.length;NETSTAT.signals=JX.length;NETSTAT.cwAdded=added}
const J=new Uint8Array(FN2);for(let [q] of SP)if(nbc(q)>=3){let i=q%FW,j=(q/FW)|0;for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){let n=(j+dj)*FW+i+di;if(n>=0&&n<FN2)J[n]=1}}
NETSTAT.roadSkel=SP.size;NETSTAT.pruned=pruned
const pos=[],ed=[],V3=(u,v,d)=>{pos.push(FX0+u,bil(HY,u,v),FZ0+v);ed.push(d)}
let tris=0
for(let b=0;b<H2-1;b++){let a=0;while(a<W2-1){let k=b*W2+a,cq=fIdx(FX0+Math.round(a/SC),FZ0+Math.round(b/SC))
const c=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]].map(([x,y])=>[x,y,F[y*W2+x],D[y*W2+x]])
if(c.every(e=>e[2]<0)||cq>=0&&KEEP[cq]){a++;continue}
if(c.every(e=>e[3]>.45)){let a1=a+1;while(a1<W2-1&&a1-a<4){let k2=b*W2+a1+1;if(D[k2]>.45&&D[k2+W2]>.45){let q2=fIdx(FX0+Math.round((a1)/SC),FZ0+Math.round(b/SC));if(q2>=0&&KEEP[q2])break;a1++}else break}
let u0=a/SC,u1=a1/SC,v0=b/SC,v1=(b+1)/SC;V3(u0,v0,1);V3(u0,v1,1);V3(u1,v0,1);V3(u1,v0,1);V3(u0,v1,1);V3(u1,v1,1);tris+=2;a=a1;continue}
let P=[];for(let e=0;e<4;e++){let p=c[e],n=c[(e+1)%4];if(p[2]>=0)P.push([p[0],p[1],p[3]]);if((p[2]>=0)!==(n[2]>=0)){let t=p[2]/(p[2]-n[2]);P.push([p[0]+(n[0]-p[0])*t,p[1]+(n[1]-p[1])*t,0])}}
for(let e=1;e+1<P.length;e++){for(let w of [P[0],P[e+1],P[e]])V3(w[0]/SC,w[1]/SC,Math.max(0,w[2]));tris++}a++}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('ed',new T.Float32BufferAttribute(ed,1));const nm=new Float32Array(pos.length);for(let i=1;i<nm.length;i+=3)nm[i]=1;g.setAttribute('normal',new T.BufferAttribute(nm,3))
const rm=new T.MeshStandardMaterial({color:ROAD_C,roughness:.92,metalness:0});if(FX31)L31.aged(rm)
rm.onBeforeCompile=sh=>{sh.vertexShader='attribute float ed;varying float vEd;varying vec3 vRW;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvEd=ed;vRW=(modelMatrix*vec4(transformed,1.)).xyz;')
sh.fragmentShader='varying float vEd;varying vec3 vRW;\nfloat rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float ln=smoothstep(.08,.1,vEd)*(1.-smoothstep(.14,.16,vEd));float curb=1.-smoothstep(0.,.05,vEd);float gr=rh(floor(vRW.xz*9.));
vec3 c=diffuseColor.rgb*(.94+.1*gr);vec3 gut=vec3(.52,.52,.5)*(.92+.12*gr);float gt=step(.82,fract((vRW.x+vRW.z)*.31))*step(.5,fract((vRW.x-vRW.z)*14.));gut=mix(gut,vec3(.2,.21,.21),gt*.85);c=mix(c,gut,curb);diffuseColor.rgb=mix(c,vec3(.93,.93,.9),ln*.92);}`)}
const rmesh=new T.Mesh(g,rm);rmesh.receiveShadow=true;rmesh.userData.masks=[];scene.add(rmesh);NETSTAT.roadTris=tris
// 道の細部（近くで見るときだけ）：マンホール、交差点の角のカーブミラー
{DETL=true;let nm=0,nmi=0;const Fat=(u,v)=>{let a=Math.round(u*SC),b=Math.round(v*SC);return a<0||b<0||a>=W2||b>=H2?-9:F[b*W2+a]}
for(let [q,[u,v]] of SP){let h=hash2(q,77);if(nbc(q)===2&&!J[q]&&h<.045&&DT[q]>1.6){let x=FX0+u,z=FZ0+v,y=bil(HY,u,v)+.012,o=(hash2(q,5)-.5)*.6;B(x+o,y,z+o*.3,.22,.006,.22,0x3e4244,0,0,0,disk);B(x+o,y+.002,z+o*.3,.13,.006,.13,0x505557,0,0,0,disk);nm++}
if(nbc(q)>=3&&h<.2){for(let [du,dv] of [[1,1],[-1,1],[1,-1],[-1,-1]]){let a=u+du*1.9,b=v+dv*1.9;if(Fat(a,b)>-.15||Fat(a-du*.5,b)>-.1||Fat(a,b-dv*.5)>-.1)continue;let x=FX0+a,z=FZ0+b,gy=groundAt(x,z),fq=fIdx(Math.round(x),Math.round(z));if(fq<0||BLD[fq]||Math.abs(gy-bil(HY,u,v))>.3)continue
let ry=Math.atan2(-du,-dv);B(x,gy+.5,z,.035,1,.035,0xe07a2a);B(x,gy+1.03,z,.21,.04,.21,0xe07a2a,ry,0,pi/2,disk);B(x+Math.sin(ry)*.012,gy+1.03,z+Math.cos(ry)*.012,.17,.04,.17,0xdfe6ea,ry,0,pi/2,disk);nmi++;break}}}
DETL=false;NETSTAT.manholes=nm;NETSTAT.mirrors=nmi}
// 未舗装の農道（2本のわだちと、まん中の草）と、行き止まりの車止め
for(let [x0,z0,dx,dz,L] of DIRT){let nx=-dz,nz=dx,P=[];for(let t=0;t<=L+.01;t+=.5)P.push([x0+dx*t,z0+dz*t]);for(let i=0;i+1<P.length;i++){let [x1,z1]=P[i],[x2,z2]=P[i+1],g1=groundAt(x1,z1)+.035,g2=groundAt(x2,z2)+.035,f=i/(P.length-1),w=.62*(1-.2*f)
stripQuad([x1+nx*w,g1,z1+nz*w],[x1-nx*w,g1,z1-nz*w],[x2+nx*w,g2,z2+nz*w],[x2-nx*w,g2,z2-nz*w],0x9c8a68);stripQuad([x1+nx*.13,g1+.004,z1+nz*.13],[x1-nx*.13,g1+.004,z1-nz*.13],[x2+nx*.13,g2+.004,z2+nz*.13],[x2-nx*.13,g2+.004,z2-nz*.13],0x6f8040)}}
for(let [x,z,dx,dz,r] of BARS){if(Math.hypot(x-CX,z-CZ)<7||XS.some(o=>Math.hypot(o.x-x,o.z-z)<o.half+4))continue  // 踏切の 近くは 道の 行き止まりでは ない（宙に 浮いた 車止めを 置かない）
let g=groundAt(x,z),ry=-Math.atan2(-dx,dz)+pi/2,nx=-dz,nz=dx;for(let k of [-1,1])B(x+nx*r*.85*k,g+.17,z+nz*r*.85*k,.05,.34,.05,0xd9d9d4);for(let i=-2;i<=2;i++)B(x+nx*i*r*.34,g+.29,z+nz*i*r*.34,.05,.06,r*.34,i%2?0xf2f2ee:0xd0402e,ry)}
// センターライン：交差点の中、道でない所、線路の近くには引かない
const J0=new Uint8Array(FN2);for(let j=3;j<FH-3;j++)for(let i=3;i<FW-3;i++){let q=j*FW+i;if(O[q]<TH)continue;let tr=0,prev=null,first=null;for(let k=0;k<20;k++){let an=k/20*6.2832,v=bil(O,i+Math.cos(an)*2.8,j+Math.sin(an)*2.8)>TH;if(prev!==null&&v!==prev)tr++;if(first===null)first=v;prev=v}if(prev!==first)tr++;if(tr>=6)J0[q]=1}
const near=(x,z,r)=>{for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){let q=fIdx(x+di,z+dj);if(q>=0&&J[q])return true}return false}
let nd=0;for(let [x0,z0,x1,z1] of DASH){let mx=(x0+x1)/2,mz=(z0+z1)/2,u=mx-FX0,v=mz-FZ0;if(F[Math.round(v*SC)*W2+Math.round(u*SC)]<.35||near(Math.round(mx),Math.round(mz),2))continue
let fi=Math.round((mx-GX0)/GS),fj=Math.round((mz-GZ0)/GS);if(GD[fj*GNX+fi]<1.6)continue
let L=Math.hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/L*.03,nz=(x1-x0)/L*.03,y0=bil(HY,x0-FX0,z0-FZ0)+.012,y1=bil(HY,x1-FX0,z1-FZ0)+.012
stripQuad([x0+nx,y0,z0+nz],[x0-nx,y0,z0-nz],[x1+nx,y1,z1+nz],[x1-nx,y1,z1-nz],white);nd++}NETSTAT.dashes=nd}
// 道の下の地面を道より少し低くする（地面の三角形が道の上に突き出してギザギザに見えるのを防ぐ）
{const P=GROUND_GEO.attributes.position.array,low=new Float32Array(GNX*GNZ).fill(1e9);let n=0
for(let q=0;q<FW*FH;q++){if(!ROADR[q])continue;let x=FX0+q%FW,z=FZ0+((q/FW)|0),y=isNaN(ROADH[q])?groundAt(x,z)+.0:ROADH[q]-.02,lv=y-.09
let i0=Math.floor((x-1.6-GX0)/GS),i1=Math.ceil((x+1.6-GX0)/GS),j0=Math.floor((z-1.6-GZ0)/GS),j1=Math.ceil((z+1.6-GZ0)/GS)
for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){if(i<0||j<0||i>=GNX||j>=GNZ)continue;let gx=GX0+i*GS,gz=GZ0+j*GS,d=Math.hypot(gx-x,gz-z);if(d>2.3)continue;let v=lv+Math.max(0,d-1.2)*.5;let g=j*GNX+i;if(v<low[g])low[g]=v}}
for(let g=0;g<GNX*GNZ;g++)if(low[g]<P[g*3+1]){P[g*3+1]=low[g];n++}
GROUND_GEO.attributes.position.needsUpdate=true;GROUND_GEO.computeVertexNormals();NETSTAT.groundLowered=n}
// 古い町の道の端：ほかの道につながる端だけ横断歩道。つながらない端は縁石と車止めで行き止まりの形に
{const sd=(p,[a,b,w])=>{let dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L2));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)-w/2}
let nx0=0,nd=0;for(let [a,b,e,w,ry,ux,uz,nx,nz,L] of XW){let p=e?b:a,ox=e?ux:-ux,oz=e?uz:-uz,me=ROADS.find(r=>r[0]===a&&r[1]===b)
let jn=Math.abs(p[0]-7.75)<.05||Math.abs(p[0]-16.25)<.05||p[0]>-30&&p[0]<-12&&p[1]>16&&p[1]<18.5||ROADS.some(r=>r!==me&&sd(p,r)<.35)||CITY_ROADS.some(r=>sd(p,r)<.35);for(let d=w/2+.5;d<=w/2+2.1&&!jn;d+=.4){let q=fIdx(Math.round(p[0]+ox*d),Math.round(p[1]+oz*d));if(q>=0&&ROADR[q])jn=true}
if(jn){let t0=e?L-1.75:1.75;if(L>7&&!CW.some(c=>Math.hypot(c.x-(a[0]+ux*t0),c.z-(a[1]+uz*t0))<1.6)){let t=t0;for(let i=-3;i<=3;i++){let o=i*w/8;B(a[0]+ux*t+nx*o,.084,a[1]+uz*t+nz*o,.9,.012,w/14,white,ry)}nx0++}}
else{let R=w/2+1,cx=p[0]+ox*.6,cz=p[1]+oz*.6;B(cx,.03,cz,2*R,.1,2*R,ROAD_C,0,0,0,disk);for(let k=0;k<20;k++){let an=k/20*6.2832,ca=Math.cos(an),sa=Math.sin(an);if(ca*ox+sa*oz<-.75)continue;B(cx+ca*(R+.03),.1,cz+sa*(R+.03),.06,.1,2*pi*R/20+.04,0x9d998e,-an);B(cx+ca*(R+.31),.07,cz+sa*(R+.31),.5,.12,2*pi*(R+.31)/20+.04,WALK_C,-an)}markSeg([cx,cz],[cx,cz],2*R,.08);nd++}}
NETSTAT.zebra=nx0;NETSTAT.deadEnds=nd}
// 新中央の道の端の横断歩道（交差点の横断歩道と重なる所には引かない）
for(let [x,z,sx,sz,ry,cx,cz] of CZB)if(!CW.some(c=>Math.hypot(c.x-cx,c.z-cz)<1.6))B(x,.084,z,sx,.012,sz,white,ry)
// 交差点の信号機：車用（横に 青・黄・赤）と歩行者用（上が赤、下が青）。横断歩道ごとに、来る車に向けて立てる
var LAMPS=[],LAMPM=null
{const C_OFF=new T.Color(0x1c2224),pole=0x8b9096
for(let c of CW){let J=c.j,d=[(J.x-c.x)/c.o,(J.z-c.z)/c.o],sv=[d[1],-d[0]],rs=-Math.atan2(sv[1],sv[0]),rd=-Math.atan2(d[1],d[0])
let P=[c.x+sv[0]*(c.half+.25)-d[0]*.5,c.z+sv[1]*(c.half+.25)-d[1]*.5],Q=[c.x-sv[0]*(c.half+.25),c.z-sv[1]*(c.half+.25)],gy=groundAt(P[0],P[1]),qy=groundAt(Q[0],Q[1])
let q1=fIdx(Math.round(P[0]),Math.round(P[1])),q2=fIdx(Math.round(Q[0]),Math.round(Q[1]));if(q1<0||BLD[q1]||q2<0||BLD[q2])continue
// 停止線（来る車の車線に、横断歩道の手前）と、横断歩道のはしの黄色い点字ブロック
{let sx=c.x-d[0]*.95+sv[0]*c.half*.5,sz=c.z-d[1]*.95+sv[1]*c.half*.5;B(sx,c.ry+.013,sz,c.half*.92,.012,.08,white,rs)}
if(c.walk)for(let k of [-1,1]){let bx=c.x+c.ux*k*(c.half+.2),bz=c.z+c.uz*k*(c.half+.2),bq=fIdx(Math.round(bx),Math.round(bz));if(bq>=0&&!BLD[bq])B(bx,.135,bz,.24,.012,.32,0xd9b43c,rd)}
B(P[0],gy+.66,P[1],.045,1.32,.045,pole);B(P[0]-sv[0]*.25,gy+1.3,P[1]-sv[1]*.25,.5,.035,.035,pole,rs)
let H=[P[0]-sv[0]*.48,P[1]-sv[1]*.48];B(H[0],gy+1.28,H[1],.44,.14,.1,0x2a2f33,rs);B(H[0]-d[0]*.06,gy+1.36,H[1]-d[1]*.06,.44,.02,.05,0x2a2f33,rs)
// 運転する人から見て左から 青・黄・赤
;[['g',.14],['y',0],['r',-.14]].forEach(([k,o])=>LAMPS.push({J,dir:d,k,x:H[0]+sv[0]*o-d[0]*.056,y:gy+1.28,z:H[1]+sv[1]*o-d[1]*.056,f:[-d[0],-d[1]],r:.1}))
// 歩行者用：横断歩道の両はし。向こう岸の人に見えるように向ける
for(let [E,ey,f,own] of [[P,gy,[-sv[0],-sv[1]],1],[Q,qy,[sv[0],sv[1]],0]]){if(!own)B(E[0],ey+.45,E[1],.04,.9,.04,pole)
B(E[0]+f[0]*.05,ey+.8,E[1]+f[1]*.05,.12,.24,.12,0x2a2f33,rd);for(let [k,yy] of [['pr',.86],['pg',.74]])LAMPS.push({J,dir:[c.ux,c.uz],k,x:E[0]+f[0]*.112,y:ey+yy,z:E[1]+f[1]*.112,f,r:.08})}}
const lg=new T.CylinderGeometry(.5,.5,1,10);lg.rotateX(pi/2);LAMPM=new T.InstancedMesh(lg,new T.MeshBasicMaterial({color:0xffffff}),Math.max(1,LAMPS.length))
LAMPS.forEach((l,i)=>{le.set(0,Math.atan2(l.f[0],l.f[1]),0,'YXZ');lq.setFromEuler(le);lm.compose(lv.set(l.x,l.y,l.z),lq,ls.set(l.r,l.r,.025));LAMPM.setMatrixAt(i,lm);LAMPM.setColorAt(i,C_OFF);l.on=false})
LAMPM.frustumCulled=false;LAMPM.userData.masks=[];if(!SOFT)scene.add(LAMPM);NETSTAT.sigLamps=LAMPS.length}
// 小さな情景：近くで見ると見つかる人や車（動かない模型の人形）。向きと、まわりの物との関係を決めて置く
{const NEAR=TS.filter(([x,z,y,f])=>f!==1),freeAt=(x,z,r=.7,road=false)=>{let g=groundAt(x,z);if(g<SEA+.4||slopeAt(x,z)>.3)return false
for(let a=-r;a<=r;a+=r)for(let b=-r;b<=r;b+=r){let q=fIdx(x+a,z+b);if(q<0||BLD[q]||!road&&ROADR[q])return false}for(let [tx,tz] of NEAR)if((tx-x)**2+(tz-z)**2<2.4**2)return false;return true}
const spot=(x,z,r=.7,road=false,R=7)=>{for(let d=0;d<=R;d+=.5)for(let k=0;k<Math.max(1,d*6);k++){let an=k/Math.max(1,d*6)*6.283,px=x+Math.cos(an)*d,pz=z+Math.sin(an)*d;if(freeAt(px,pz,r,road))return [px,pz,groundAt(px,pz)]}return null}
const gy=(x,z)=>{let q=fIdx(x,z);return groundAt(x,z)+(q>=0&&ROADR[q]?.1:0)}
const face=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z)
// 人：ry は顔の向き（+z が 0）。shirt/pants、帽子やヘルメット、反射ベスト、しゃがみ
const man=(x,z,ry,o={})=>{let g=o.y??gy(x,z),s=o.s||1,sq=o.crouch?.62:1,sh=o.shirt??pick([0x3a6aa5,0xd94f4f,0xf2f0ea,0x5a7a4a,0xe6a52e,0x6b5b8a]),pt=o.pants??pick([0x2f3540,0x3d4a5c,0x5a4a3a])
B(x,g+.13*s*sq,z,.1*s,.26*s*sq,.07*s,pt,ry);B(x,g+(.26*sq+.1)*s,z,.13*s,.2*s,.09*s,o.vest?0xf28c28:sh,ry);if(o.vest)B(x,g+(.26*sq+.13)*s,z,.135*s,.025*s,.095*s,0xe8f05a,ry)
let hy=g+(.26*sq+.25)*s;B(x,hy,z,.085*s,.085*s,.085*s,0xe0b896,ry,0,0,ball);if(o.helmet)B(x,hy+.035*s,z,.1*s,.05*s,.1*s,o.helmet,ry,0,0,ball);else if(o.cap)B(x,hy+.035*s,z,.09*s,.03*s,.09*s,o.cap,ry,0,0,disk)
if(o.arm){let ax=x+Math.sin(ry)*.08*s,az=z+Math.cos(ry)*.08*s;B(ax,g+(.26*sq+.15)*s,az,.03*s,.03*s,.12*s,sh,ry)}}
const dog=(x,z,ry,c=0xe8b06a)=>{let g=gy(x,z),fx=Math.sin(ry),fz=Math.cos(ry),nx=Math.cos(ry),nz=-Math.sin(ry);B(x,g+.13,z,.1,.1,.28,c,ry);B(x+fx*.17,g+.2,z+fz*.17,.1,.1,.11,c,ry);B(x+fx*.23,g+.18,z+fz*.23,.05,.04,.06,0x3a2a20,ry);for(let k of [-1,1])B(x+fx*.15+nx*.04*k,g+.26,z+fz*.15+nz*.04*k,.03,.05,.02,0x8a5a30,ry);B(x-fx*.16,g+.2,z-fz*.16,.025,.1,.025,c,ry,0,.5);for(let a of [-1,1])for(let b of [-1,1])B(x+fx*.1*a+nx*.035*b,g+.04,z+fz*.1*a+nz*.035*b,.03,.08,.03,c,ry)}
const bikeAt=(x,z,ry,c)=>{let g=gy(x,z),fx=Math.sin(ry),fz=Math.cos(ry),nx=Math.cos(ry),nz=-Math.sin(ry)
for(let k of [-1,1]){B(x+fx*.2*k,g+.13,z+fz*.2*k,.26,.025,.26,0x1d1f21,ry+pi/2,0,pi/2,disk);B(x+fx*.2*k,g+.13,z+fz*.2*k,.06,.03,.06,0xb9bcb8,ry+pi/2,0,pi/2,disk)}
B(x,g+.2,z,.03,.03,.4,c,ry);B(x-fx*.06,g+.2,z-fz*.06,.03,.16,.03,c,ry,0,-.3);B(x+fx*.15,g+.24,z+fz*.15,.03,.2,.03,c,ry,0,.25);B(x-fx*.08,g+.3,z-fz*.08,.06,.025,.12,0x2a2a2a,ry);B(x+fx*.17,g+.34,z+fz*.17,.2,.025,.025,0x2a2a2a,ry+pi/2)
B(x+fx*.24,g+.3,z+fz*.24,.12,.08,.1,0xcfd3d6,ry);B(x-fx*.2,g+.22,z-fz*.2,.1,.025,.12,0x3a3a3a,ry)}
const kei=(x,z,ry,load)=>{let g=gy(x,z),fx=Math.sin(ry),fz=Math.cos(ry),nx=Math.cos(ry),nz=-Math.sin(ry);B(x-fx*.12,g+.2,z-fz*.12,.42,.06,.62,0xf2f2ee,ry);for(let k of [-1,1])B(x-fx*.12+nx*.2*k,g+.27,z-fz*.12+nz*.2*k,.02,.1,.62,0xf2f2ee,ry);B(x-fx*.42,g+.27,z-fz*.42,.42,.1,.02,0xf2f2ee,ry)
B(x+fx*.3,g+.27,z+fz*.3,.42,.32,.26,0xf2f2ee,ry);B(x+fx*.43,g+.33,z+fz*.43,.38,.13,.02,0x22363f,ry);for(let a of [-.3,.3])for(let k of [-1,1])B(x+fx*a+nx*.19*k,g+.08,z+fz*a+nz*.19*k,.11,.05,.11,0x1d1f21,ry+pi/2,0,pi/2,disk)
if(load==='fish')for(let i=0;i<3;i++)B(x-fx*(.05+i*.12),g+.27,z-fz*(.05+i*.12),.3,.1,.1,0x3a7ab8,ry);if(load==='crop')for(let i=0;i<4;i++)B(x-fx*(.02+i*.1)+nx*(i%2?.08:-.08),g+.27,z-fz*(.02+i*.1)+nz*(i%2?.08:-.08),.14,.1,.12,0xc99a5a,ry)}
const tractor=(x,z,ry)=>{let g=gy(x,z),fx=Math.sin(ry),fz=Math.cos(ry),nx=Math.cos(ry),nz=-Math.sin(ry);B(x+fx*.12,g+.2,z+fz*.12,.18,.14,.34,0xd23c2c,ry);B(x-fx*.08,g+.3,z-fz*.08,.22,.06,.2,0x2f2f2f,ry)
for(let k of [-1,1]){B(x-fx*.1+nx*.15*k,g+.14,z-fz*.1+nz*.15*k,.28,.08,.28,0x1d1f21,ry+pi/2,0,pi/2,disk);B(x+fx*.26+nx*.11*k,g+.08,z+fz*.26+nz*.11*k,.16,.05,.16,0x1d1f21,ry+pi/2,0,pi/2,disk)}
for(let a of [-1,1])for(let k of [-1,1])B(x-fx*(.02+a*.1)+nx*.1*k,g+.44,z-fz*(.02+a*.1)+nz*.1*k,.015,.26,.015,0x2f2f2f);B(x-fx*.02,g+.58,z-fz*.02,.26,.02,.3,0x2f2f2f,ry);man(x-fx*.05,z-fz*.05,ry,{y:g+.13,s:.8,cap:0xe8e4d8,shirt:0x5a7a4a})}
const tripod=(x,z,ry)=>{let g=gy(x,z);for(let k=0;k<3;k++){let an=ry+k*2.09;B(x+Math.sin(an)*.06,g+.22,z+Math.cos(an)*.06,.015,.44,.015,0x2a2a2a,0,Math.sin(an)*.14,Math.cos(an)*.14)}B(x,g+.47,z,.12,.09,.13,0x1d1f21,ry);B(x+Math.sin(ry)*.1,g+.47,z+Math.cos(ry)*.1,.07,.07,.09,0x3a3a3a,ry,0,pi/2,disk);B(x,g+.53,z,.05,.03,.05,0xd23a2a,ry)}
let n=0,lab='';const put=(x,z,f,r=.7,road=false,R=6)=>{let p=spot(x,z,r,road,R);if(p){SCENES.push({x:p[0],z:p[1],y:p[2],name:lab});f(p[0],p[1]);markBld(p[0],p[1],r*.8);n++}}
// 海浜駅：柵ごしに電車を見る親子
lab='電車を見る親子';put(-1.5,17.3,(x,z)=>{man(x,z,pi,{shirt:0xd94f4f});man(x+.22,z+.02,pi,{s:.62,shirt:0xf2c230,cap:0xf2c230,arm:1})},.4)
// 海岸通り踏切：遮断機の前で待つ自転車、電車を撮る人（三脚）
lab='踏切で待つ自転車';put(-21.35,15.5,(x,z)=>{bikeAt(x,z,pi,0x3a6aa5);man(x+.24,z,pi,{shirt:0xf2f0ea,cap:0x3a6aa5,arm:1})},.1,true,1)
lab='踏切で電車をとる人';put(-27.2,15.3,(x,z)=>{let ry=face(x,z,-21,12.6);tripod(x+Math.sin(ry)*.25,z+Math.cos(ry)*.25,ry);man(x,z,ry,{shirt:0x5a7a4a,cap:0x2f3540})},.5)
// 赤い鉄橋：川べりで鉄道写真
lab='鉄橋で電車をとる人';put(17.5,19.5,(x,z)=>{let ry=face(x,z,12,13);tripod(x+Math.sin(ry)*.25,z+Math.cos(ry)*.25,ry);man(x,z,ry,{shirt:0x6b5b8a,cap:0xe8e4d8})},.5)
// 線路わき：保線作業員と資材
// 2027-01-02 利用者：線路で ない 所で 直して いたので（対向の 線路は +n 側 1.46 に ある。その 反対の 外がわ）、線路の 砂利（バラスト）の 上で 作業させる。電車に ぶつからない 線路の わきで、レールの 方を 向く
lab='線路をなおす人たち';{setup(12);let best=null;for(let s0=0;s0<L;s0+=.5){let p=track(s0),d=Math.hypot(p.x+54.8,p.z-13);if(Math.abs(p.y-.26-groundAt(p.x,p.z))<.2&&(!best||d<best[0]))best=[d,s0]}
if(best){let s0=best[1],p=track(s0),a=yaw(s0),h=p.y-.26,fx=Math.cos(a),fz=-Math.sin(a),nx=Math.sin(a),nz=Math.cos(a),side=-1,at=(u,o)=>[p.x+fx*u+nx*o*side,p.z+fz*u+nz*o*side],ry=Math.atan2(-nx*side,-nz*side)
for(let [u,o,cr] of [[-.5,.95,1],[.3,1.05,1],[1.1,1.2,0]]){let [x,z]=at(u,o);man(x,z,cr?ry:ry+pi/2,{y:h+.12,vest:1,helmet:0xf2f2ee,pants:0x3d4a5c,crouch:cr})}
// 見張りの人（旗）と、わきに 置いた 交換用の レールと まくら木
{let [x,z]=at(3,1.25);man(x,z,ry+pi/2,{y:h+.1,vest:1,helmet:0xf2f2ee,pants:0x3d4a5c});B(x+fx*.15,h+.55,z+fz*.15,.02,.35,.02,0x5a5a5a);B(x+fx*.15,h+.68,z+fz*.15,.02,.12,.16,0xe8402e,-a)}
for(let k=0;k<2;k++){let [x,z]=at(.2,1.55+k*.12);B(x,h+.06,z,1.8,.05,.04,0x8a8478,a)}
for(let k=0;k<3;k++){let [x,z]=at(-1.6+k*.35,1.6);B(x,h+.05+k*.0,z,.12,.08,.9,0x6f6a60,a+pi/2)}
let [x,z]=at(0,1.1);SCENES.push({x,z,y:h+.12,name:lab});markBld(x,z,1.2);n++}}
// 住宅街：犬の散歩、宅配の車と配達の人、庭の手入れ
lab='犬のさんぽ';put(-12,-6.5,(x,z)=>{man(x,z,pi/2,{shirt:0xe6a52e});dog(x+.45,z+.05,pi/2);{let g=gy(x,z);beam(new V(x+.06,g+.31,z+.06),new V(x+.6,g+.22,z+.05),.014,0xd23a2a)}},.6,true,4)
lab='荷物の配達';put(10,-6.5,(x,z)=>{kei(x,z,pi/2,'crop');man(x+.1,z+.45,0,{shirt:0x2c5d9b,cap:0x2c5d9b});B(x+.1,gy(x,z)+.4,z+.62,.2,.16,.16,0xc99a5a)},.5,true,4)
// 港：魚箱を積んだ軽トラと漁師、釣り人
lab='港の漁師さん';put(148,160,(x,z)=>{kei(x,z,pi/2,'fish');man(x-.2,z+.5,pi,{shirt:0x3d4a5c,cap:0xe8e4d8,pants:0x2f6aa5});for(let i=0;i<3;i++)B(x-.6,gy(x,z)+.05+i*.1,z+.5,.3,.1,.2,0x3a7ab8)},.6,false,8)
// 農村：畑でトラクター、農道に軽トラ、収穫する人
lab='畑のトラクター';put(-201,-84,(x,z)=>tractor(x,z,0),.5,false,3);lab='野菜をつんだ軽トラ';put(-219.6,-95,(x,z)=>{kei(x,z,0,'crop');man(x+.45,z+.2,-pi/2,{cap:0xe8e4d8,shirt:0x8a6a4c})},.6,false,5)
lab='田んぼのトラクター';put(-128,-30,(x,z)=>tractor(x,z,pi/2),.5,false,3);lab='野菜をとる人たち';put(-135,-22,(x,z)=>{man(x,z,.4,{crouch:1,cap:0xe8e4d8,shirt:0xd94f4f});man(x+.5,z+.3,-.8,{crouch:1,cap:0xf2c230,shirt:0x5a7a4a});B(x+.25,gy(x,z)+.05,z+.6,.25,.1,.18,0xc99a5a)},.4,false,3)
NETSTAT.scenes=n}
// 取りこわした建物の看板も外す
for(let [a,b] of SIGNB)if(b.gone&&a.parent)a.parent.remove(a)
// 焼きこみ：建物などの足もと・道ばた・線路わき・家のまわりを地図にして、地面と道と建物の色づけに使う
if(!SOFT){const RS=1,W=FW*RS,H=FH*RS,FP=[]
for(let {geo,parent,items} of batches.values()){if(parent!==scene||geo!==box&&geo!==disk)continue
for(let it of items){if(it[2]&&it[2].gone)continue;let e=it[0].elements,hx=Math.hypot(e[0],e[1],e[2])/2,hz=Math.hypot(e[8],e[9],e[10])/2,hy=Math.hypot(e[4],e[5],e[6])/2
if(hx*hz<.012||hy<.17)continue;let x=e[12],y=e[13],z=e[14],g=groundAt(x,z);if(y-hy-g>.3||y+hy-g<.32)continue
FP.push([x,z,hx,hz,e[0]/(2*hx),e[2]/(2*hx),e[8]/(2*hz),e[10]/(2*hz),Math.hypot(hx,hz)])}}
// 重い焼きこみは最初の画面を出してから（それまでは陰なしの1画素）
LUU.value=new T.DataTexture(new Uint8Array(4),1,1,T.RGBAFormat,T.UnsignedByteType);LUU.value.needsUpdate=true
const runBake=()=>{const occ=new Float32Array(W*H),rdm=new Float32Array(W*H),rlm=new Float32Array(W*H)
for(let [x,z,hx,hz,ux,uz,vx,vz,R] of FP){
for(let i=Math.max(0,Math.floor((x-R-FX0)*RS));i<=Math.min(W-1,Math.ceil((x+R-FX0)*RS));i++)for(let j=Math.max(0,Math.floor((z-R-FZ0)*RS));j<=Math.min(H-1,Math.ceil((z+R-FZ0)*RS));j++){let px=FX0+(i+.5)/RS-x,pz=FZ0+(j+.5)/RS-z;if(Math.abs(px*ux+pz*uz)<=hx&&Math.abs(px*vx+pz*vz)<=hz)occ[j*W+i]=1}}
// 木の根もと：樹冠の下を少し暗く
for(let [o] of FOREST){if(o.geometry!==box)continue;let a=o.instanceMatrix.array;for(let k=0;k<o.count;k++){let x=a[k*16+12],z=a[k*16+14],r=Math.max(.6,Math.hypot(a[k*16],a[k*16+2])*4.5),ci=Math.round((x-FX0)*RS),cj=Math.round((z-FZ0)*RS),R=Math.ceil(r*RS)
for(let ii=-R;ii<=R;ii++)for(let jj=-R;jj<=R;jj++){let i=ci+ii,j=cj+jj;if(i<0||j<0||i>=W||j>=H)continue;let d=Math.hypot(ii,jj)/RS/r;if(d<1){let v=.55*(1-d*d);if(occ[j*W+i]<v)occ[j*W+i]=v}}}}
for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(ROADR[Math.floor(j/RS)*FW+Math.floor(i/RS)])rdm[j*W+i]=1
for(let sec of [beach,ocean,alpineB])for(let t=0;t<sec.N;t+=.25){let q=sec.pos(t);if(Math.abs(.26+sec.height(t)-groundAt(q.x,q.z))>.9)continue;let ci=Math.round((q.x-FX0)*RS),cj=Math.round((q.z-FZ0)*RS);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){let i=ci+a,j=cj+b;if(i>=0&&j>=0&&i<W&&j<H)rlm[j*W+i]=1}}
const blur=(src,r,n=2)=>{let a=Float32Array.from(src),b=new Float32Array(W*H);for(let k=0;k<n;k++){for(let j=0;j<H;j++){let o=j*W,s=0;for(let i=-r;i<=r;i++)s+=a[o+Math.min(W-1,Math.max(0,i))];for(let i=0;i<W;i++){b[o+i]=s/(2*r+1);s+=a[o+Math.min(W-1,i+r+1)]-a[o+Math.max(0,i-r)]}}
for(let i=0;i<W;i++){let s=0;for(let j=-r;j<=r;j++)s+=b[Math.min(H-1,Math.max(0,j))*W+i];for(let j=0;j<H;j++){a[j*W+i]=s/(2*r+1);s+=b[Math.min(H-1,j+r+1)*W+i]-b[Math.max(0,j-r)*W+i]}}}return a}
const ao=blur(occ,1),st=blur(occ,4),rd=blur(rdm,1,1),rl=blur(rlm,1),D=new Uint8Array(W*H*4)
for(let q=0;q<W*H;q++){D[q*4]=Math.min(255,ao[q]*1.9*255);D[q*4+1]=rd[q]*255;D[q*4+2]=rl[q]*255;D[q*4+3]=Math.min(255,st[q]*3.2*255)}
const t=new T.DataTexture(D,W,H,T.RGBAFormat,T.UnsignedByteType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;LUU.value=t;window.__baked=true}
requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(runBake,50)))
const P=GROUND_GEO.attributes.position.array,hd=new Uint16Array(GNX*GNZ);for(let q=0;q<GNX*GNZ;q++)hd[q]=T.DataUtils.toHalfFloat(P[q*3+1])
const h=new T.DataTexture(hd,GNX,GNZ,T.RedFormat,T.HalfFloatType);h.magFilter=h.minFilter=T.LinearFilter;h.needsUpdate=true;HTU.value=h;HTB.value.set(GX0-GS/2,GZ0-GS/2,GNX*GS,GNZ*GS)
baseAO(mat,'m');baseAO(matPlain,'p');baseAO(fMat,'f');for(let k in PAT)baseAO(PAT[k],'pat'+k)}
const terrain=[]
for(let {geo,m,parent,items,layer,det} of batches.values()){
items=items.filter(it=>!(it[2]&&it[2].gone));if(!items.length)continue
let o=new T.InstancedMesh(geo,m,items.length);o.userData.masks=[];items.forEach(([matrix,col,b],i)=>{if(b){b.parts.push([o,i,matrix]);o.userData.masks[i]=b};o.setMatrixAt(i,matrix);if(col)o.setColorAt(i,col)});o.castShadow=!det;o.receiveShadow=true;parent.add(o)
if(parent===scene){o.computeBoundingSphere();terrain.push([o,layer,o.boundingSphere.clone(),det?48:0]);o.frustumCulled=false}
}
batches.clear()
{const sm=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})
// 道：アスファルトの粒と色むら・補修のあと。建物の足もとの陰
if(!SOFT)sm.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uLU:LUU,uLUB:LUB})
sh.vertexShader='varying vec3 vSW;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSW=(modelMatrix*vec4(transformed,1.)).xyz;')
sh.fragmentShader='uniform sampler2D uLU;uniform vec4 uLUB;varying vec3 vSW;\nfloat sh21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat svn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh21(i),sh21(i+vec2(1,0)),f.x),mix(sh21(i+vec2(0,1)),sh21(i+1.),f.x),f.y);}\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 c=diffuseColor.rgb;vec2 p=vSW.xz;float lu=dot(c,vec3(.3,.59,.11)),gray=1.-smoothstep(.02,.08,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));
float asp=gray*(1.-smoothstep(.2,.42,lu)),k=1.-smoothstep(.4,1.4,length(fwidth(p*30.)));
c*=mix(1.,.9+.18*sh21(floor(p*40.))*k+.08*svn(p*2.3),asp);
float pt=smoothstep(.72,.76,svn(p*.45+3.));c=mix(c,c*vec3(.84,.85,.88),pt*asp*.8);c=mix(c,c*1.12,smoothstep(.8,.83,svn(p*.31+9.))*asp*.6);
c*=1.-.4*texture2D(uLU,(vSW.xz-uLUB.xy)/uLUB.zw).r;diffuseColor.rgb=c;}`)};sm.customProgramCacheKey=()=>'road'
for(let {layer:ly,P,C} of STRIPS.values()){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere()
let o=new T.Mesh(g,sm);o.receiveShadow=true;o.userData.masks=[];scene.add(o);terrain.push([o,ly,g.boundingSphere.clone()])}
STRIPS.clear()}
terrain.push(...FOREST)
for(let [g,m] of HALTS)terrain.push([g,m,new T.Sphere(g.position.clone(),20)])
// ジオラマ風：模型を写真にとったように、ピント（見ている所）から前後に離れるほど奥行きでぼかす。色は控えめに整え、明るい所はやわらかく
// 質感：建物・道・屋根・地面に 総武線と 同じ レシピ（コンクリートの ざらつき・雨だれ・舗装の 補修跡と ひび・白線の かすれ・塗装の むら）。木は 風で ゆれる
if(FX31){L31.edged(mat);L31.aged(matPlain);for(const k in PAT)L31.roof(PAT[k]);L31.sway(fMat)}
const POST=SOFT?null:(()=>{const rt=new T.WebGLRenderTarget(1,1,{samples:MOB?0:4,type:T.HalfFloatType});rt.depthTexture=new T.DepthTexture(1,1)
const m=new T.ShaderMaterial({uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},uN:{value:.1},uF:{value:1000},uFocus:{value:20},uR:{value:7},uPx:{value:new T.Vector2()},uAO:{value:0},uSSR:{value:0},uIP:{value:new T.Matrix4()},uCW:{value:new T.Matrix4()},uVP:{value:new T.Matrix4()},uCam:{value:new T.Vector3()},uTm:{value:0},...SKYU},depthTest:false,depthWrite:false,
vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`#include <common>
${FX31?SKYF:''}
uniform sampler2D tC,tD;uniform float uN,uF,uFocus,uR,uAO,uSSR,uTm;uniform vec2 uPx;uniform mat4 uIP,uCW,uVP;uniform vec3 uCam;varying vec2 vU;
float lin(float d){float z=d*2.-1.;return 2.*uN*uF/(uF+uN-z*(uF-uN));}
float FZ;
float coc(vec2 uv){float z=lin(texture2D(tD,uv).r);return clamp(abs(1.-FZ/z)*.85-.14,0.,1.);}
void main(){FZ=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?(i==1?-.05:.05):0.,i>2?(i==3?-.05:.05):0.);FZ+=min(lin(texture2D(tD,vec2(.5,.52)+o).r),uFocus*1.6);}FZ/=5.;float c0=coc(vU),R=uR*c0;vec3 acc=texture2D(tC,vU).rgb;float ws=1.;
for(int i=0;i<14;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/14.)*R;vec2 uv=vU+vec2(cos(a),sin(a))*r*uPx;float cs=coc(uv)*uR;float w=clamp(cs-r*.7+.6,0.,1.);acc+=texture2D(tC,uv).rgb*w;ws+=w;}
vec3 c=acc/ws;
${FX31?`// 2027-01-02 利用者：水面に 映る 建物 → 総武線と 同じ やり方：水面で はね返った 線を 画面の 奥行きの 中で たどり、ぶつかった 建物・鉄橋・電車・木の 色を 映す（画面の 外の 物は 空の 色）
{vec4 s0=texture2D(tC,vU);if(uSSR>0.&&s0.a>.4&&s0.a<.6){float raw=texture2D(tD,vU).r;vec4 e=uIP*vec4(vU*2.-1.,raw*2.-1.,1.);vec3 w=(uCW*vec4(e.xyz/e.w,1.)).xyz,v=normalize(uCam-w);
 float d0=lin(raw);vec2 wob=vec2(sin(w.x*4.1+uTm*1.3)+sin(w.z*2.7-uTm*1.1),sin(w.z*3.7+uTm*1.2)+sin(w.x*2.3+uTm*.9))*.022;vec3 n=normalize(vec3(wob.x,1.,wob.y)),r=reflect(-v,n);r.y=max(r.y,.02);
 float f=.1+.9*pow(1.-max(dot(v,n),0.),3.),t=(.03+d0*.004)*(1.+.3*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)),prev=0.;vec3 hit=vec3(0.);float ok=0.;
 for(int i=0;i<${MOB?20:30};i++){vec3 p=w+r*t;vec4 q=uVP*vec4(p,1.);if(q.w<.1)break;vec2 uv=q.xy/q.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;float g=q.w-lin(texture2D(tD,uv).r);
  if(g>.01&&g<.1+t*.3){float a=prev,b=t;for(int k=0;k<4;k++){float h=(a+b)*.5;vec4 q2=uVP*vec4(w+r*h,1.);vec2 u2=q2.xy/q2.w*.5+.5;if(q2.w-lin(texture2D(tD,u2).r)>.005)b=h;else a=h;}
   vec4 q3=uVP*vec4(w+r*b,1.);vec2 u3=q3.xy/q3.w*.5+.5;vec4 h4=texture2D(tC,u3);vec2 ed=smoothstep(vec2(0.),vec2(.08),u3)*(1.-smoothstep(vec2(.92),vec2(1.),u3));if(h4.a>.6){hit=h4.rgb;ok=ed.x*ed.y*(1.-smoothstep(60.,120.,t));break;}}
  prev=t;t=t*${MOB?'1.34':'1.25'}+.03;}
 c=mix(c,c*.55+hit*.6,ok*min(1.,f*1.6+.18));}}`:''}
// 接地部分・すき間の 自然な 暗さ（総武線の 仕上げと 同じ：実際の 大きさで 約2mの 範囲で まわりより へこんでいる 所）。模型の 目盛りに 直して 使う
if(uAO>0.){float d0=lin(texture2D(tD,vU).r),R=clamp(uAO/d0,2.,40.),ph=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283,o=0.;
 for(int i=0;i<8;i++){float a=ph+float(i)*2.4,rr=R*sqrt((float(i)+.6)/8.);vec2 q=vec2(cos(a),sin(a))*rr*uPx;float b=2.*d0-lin(texture2D(tD,vU+q).r)-lin(texture2D(tD,vU-q).r);o+=smoothstep(.003,.03,b)*(1.-smoothstep(.1,.3,b));}
 c*=1.-.42*o/8.*(1.-smoothstep(13.,30.,d0));}
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=clamp(c/(1.+c*.12)*1.1,0.,1.);c=mix(c,c*c*(3.-2.*c),.3);
vec2 d=vU-.5;c*=1.-.22*pow(clamp(length(d*vec2(1.,1.2))*1.25,0.,1.),2.6);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})
const q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;const ps=new T.Scene();ps.add(q);stage.classList.add('gl')
return {rt,q,ps,oc:new T.OrthographicCamera(-1,1,1,-1,0,1),sz:new T.Vector2()}})()
let mode=0,angle=0,tilt=.34,drag=null,lastNight=null
// さんぽ（自由に移動）：1本指でドラッグ＝移動、2本指＝回す・つまんで拡大縮小・上下でかたむき
const FREE={x:0,z:0,a:0,d:26,on:false},PT=new Map();let pinch=null,FOLZ=1
let views=el('views');views.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(i===7&&mode!==7){let c=camera.position,f=new V();camera.getWorldDirection(f);let k=c.y>2?Math.min(60,(c.y-1)/Math.max(.2,-f.y)):8;FREE.x=c.x+f.x*k;FREE.z=c.z+f.z*k;FREE.a=Math.atan2(-f.x,-f.z);FREE.d=Math.min(60,Math.max(14,k))}
mode=i;angle=0;tilt=[.34,1.12,.081,.22,.22,.1,.28,.62][i];for(let a of views.children)a.classList.toggle('active',a===b);el('guide').innerHTML=i===7?'さんぽ：1本指でドラッグすると町の中を移動します。2本指で回す・広げる/つまむで拡大縮小・上下にずらすとかたむきが変わります。<br>':el('guide').innerHTML})
// 指の下の地面の点（注視点の高さの平面）。地面をつかんで回すのに使う
const RC=new T.Raycaster(),GPL=new T.Plane(),GP=new V(),NDC=new T.Vector2(),lastTarget=new V();camera.userData.tgt=lastTarget
const groundPt=(cx,cy)=>{let r=canvas.getBoundingClientRect();NDC.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);RC.setFromCamera(NDC,camera);GPL.set(new V(0,1,0),-lastTarget.y);let h=RC.ray.intersectPlane(GPL,GP);if(!h||GP.distanceTo(camera.position)>600)return null;return h.clone()}
const angAt=p=>Math.atan2(p.z-lastTarget.z,p.x-lastTarget.x)
// 2点の位置から、地面がどれだけ回ったか（つかんだ地面が指についてくるように）
const grabTurn=(p0,p1)=>{if(!p0||!p1)return null;if(Math.hypot(p0.x-lastTarget.x,p0.z-lastTarget.z)<.8||Math.hypot(p1.x-lastTarget.x,p1.z-lastTarget.z)<.8)return null;let d=angAt(p1)-angAt(p0);d=Math.atan2(Math.sin(d),Math.cos(d));return Math.max(-.3,Math.min(.3,d))}
const pinchOf=()=>{let [p,q]=[...PT.values()];return {d:Math.hypot(p[0]-q[0],p[1]-q[1]),a:Math.atan2(q[1]-p[1],q[0]-p[0]),y:(p[1]+q[1])/2,p:p.slice(),q:q.slice()}}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];PT.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);if(PT.size===2)pinch=pinchOf()}
canvas.onpointermove=e=>{if(!drag)return;if(PT.has(e.pointerId))PT.set(e.pointerId,[e.clientX,e.clientY])
// 追尾：2本指でつまむと近づく・はなれる
if(mode===0&&PT.size>=2){let n=pinchOf();if(pinch)FOLZ=Math.min(2.2,Math.max(.18,FOLZ*pinch.d/Math.max(20,n.d)));pinch=n;drag=[e.clientX,e.clientY];return}
if(mode===7){if(PT.size>=2){let n=pinchOf();if(pinch){FREE.d=Math.min(160,Math.max(5,FREE.d*pinch.d/Math.max(20,n.d)));{let [p,q]=[...PT.values()],g0=pinch.p&&groundPt(...pinch.p),g1=pinch.q&&groundPt(...pinch.q),h0=groundPt(...p),h1=groundPt(...q);if(g0&&g1&&h0&&h1){let d=Math.atan2(h1.z-h0.z,h1.x-h0.x)-Math.atan2(g1.z-g0.z,g1.x-g0.x);FREE.a+=Math.atan2(Math.sin(d),Math.cos(d))}else FREE.a-=n.a-pinch.a}tilt=Math.min(1.45,Math.max(.12,tilt+(n.y-pinch.y)*.006))}pinch=n}
else{let k=FREE.d/Math.max(200,canvas.clientHeight)*1.6,dx=e.clientX-drag[0],dy=e.clientY-drag[1],c=Math.cos(FREE.a),sn=Math.sin(FREE.a);FREE.x-=(dx*c+dy*sn)*k;FREE.z-=(-dx*sn+dy*c)*k;FREE.x=Math.max(-320,Math.min(460,FREE.x));FREE.z=Math.max(-320,Math.min(210,FREE.z))}
drag=[e.clientX,e.clientY];return}
{let g=grabTurn(groundPt(drag[0],drag[1]),groundPt(e.clientX,e.clientY));angle+=g===null?(e.clientX-drag[0])*.008:g};tilt=Math.min(1.48,Math.max(.07,tilt+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]}
canvas.onpointerup=canvas.onpointercancel=e=>{PT.delete(e.pointerId);pinch=PT.size===2?pinchOf():null;drag=PT.size?[...PT.values()][0].slice():null}
canvas.addEventListener('wheel',e=>{if(mode===0){e.preventDefault();FOLZ=Math.min(2.2,Math.max(.18,FOLZ*Math.exp(e.deltaY*.0012)));return}if(mode!==7)return;e.preventDefault();FREE.d=Math.min(160,Math.max(5,FREE.d*Math.exp(e.deltaY*.0012)))},{passive:false})
const gateState={f:0,prev:performance.now()}
const lines={0:'本線',1:'灯台まわり',2:'森林まわり',3:'大周回',12:'大環状線'};setup(12)
function selection(){
el('route').value=desired
el('lineInfo').textContent=active===desired?('走行中　'+lines[active]+' ／ '+window.railStops.length+'駅'):'次の分岐から '+lines[desired]
}
function changeLine(id){
let mid=wrap(x/10-5.1),i=mid>=starts[3]?3:mid>=starts[2]?2:mid>=starts[1]?1:0
let t=mid-starts[i],change=id^active
if((id===12)!==(active===12)){if(i===0&&Math.abs(signed(mid-starts[1]))>=33&&Math.abs(signed(mid))>=33){setup(id);x=wrap(t+5.1)*10;selection()}return}
if(i===1||Math.abs(signed(mid-starts[1]))<33||Math.abs(signed(mid-starts[2]))<33)change&=10
if(i===3||Math.abs(signed(mid-starts[3]))<33||Math.abs(signed(mid))<33)change&=5
if(change){setup(active^change);x=wrap(starts[i]+t+5.1)*10;selection()}
}
el('route').onchange=e=>{desired=+e.target.value;changeLine(desired);selection()}
selection()

el('jump').onchange=e=>{
if(e.target.value==='')return
let i=+e.target.value
if(i===6)desired=desired===12?3:desired|1
if(i===7)desired=desired===12?3:desired|2
if(i===4&&desired!==12)desired&=1
if(i===2)desired&=2
if(i>=8)desired=12
if((i===2||i===3)&&desired===12)desired=0
setup(desired);selection()
let offset=[10,4,11,11,12,15,11,11,15,15,22,15,15,15,15,15,15,15][i]
let position=i===4&&dir<0?Q+1:jumps[i]
x=wrap(position+5.1-dir*offset)*10
if(auto){dwell=0;set(cruise)}
else if(!v)set(48)
locked=false
if(mode!==0&&mode!==1&&mode!==5)views.children[0].click()
e.target.value=''
}
let distances=[],outerLength=0
function measureSecond(){
let prev=second(0),steps=Math.ceil(L*5)
distances=[0];outerLength=0
for(let j=1;j<=steps;j++){
let p=second(j*L/steps);outerLength+=prev.distanceTo(p);distances.push(outerLength);prev=p
}
}
function outerPosition(d){
d=(d%outerLength+outerLength)%outerLength
let lo=0,hi=distances.length-1
while(hi-lo>1){let k=(lo+hi)>>1;if(distances[k]<d)lo=k;else hi=k}
return L*(lo+(d-distances[lo])/(distances[hi]-distances[lo]))/(distances.length-1)
}
let trafficTime=0,lastTraffic=0,routeId=-1,origin=0,OST=[],OTR=[]
function second(s){let a=yaw(s);return track(s).add(new V(1.46*Math.sin(a),0,1.46*Math.cos(a)))}
// 反対から来る電車の 前後の点（道路網の踏切の警報に使う）
const OPPW=[]
function traffic(now,mid){OPPW.length=0
let count=L>1200?9:L>550?6:3,warning=false
if(active!==routeId){measureSecond();origin=distances[Math.round(mid/L*(distances.length-1))]+74;routeId=active;trafficTime=0
// 対向の電車：駅では減速して止まり、しばらく停車してから ゆっくり発車する
OST=window.railStops.map(s0=>{let p=track(s0),h=HALTLIST.find(h=>Math.hypot(h.X-p.x,h.Z-p.z)<4&&h.osh);if(h){let t=track(s0+1).sub(p);s0+=Math.sign(t.x*Math.cos(h.rot)-t.z*Math.sin(h.rot))*h.osh}return distances[Math.round(wrap(s0)/L*(distances.length-1))]});OTR=fleet.map((t,i)=>({d:origin+i*outerLength/count,v:6.1,w:0,last:-1}))}
let dt=Math.min(.17,(now-lastTraffic)/1000);lastTraffic=now;trafficTime+=dt
for(let i=0;i<count;i++){let t=OTR[i];if(t.w>0){t.w-=dt;t.v=0;continue}
// 進む向きは d が へる向き。次の駅までの距離と、前の電車までの距離
let ahead=1e9,si=-1;OST.forEach((ds,k)=>{if(k===t.last)return;let g=((t.d-ds)%outerLength+outerLength)%outerLength;if(g<ahead){ahead=g;si=k}})
let front=1e9;for(let j=0;j<count;j++)if(j!==i){let g=((t.d-OTR[j].d)%outerLength+outerLength)%outerLength;if(g>0&&g<front)front=g}
let vt=Math.min(6.1,Math.sqrt(Math.max(0,ahead-.05)*2*1.1),Math.max(0,(front-40)*.25))
if(ahead<.25&&t.v<.9){t.d-=ahead;t.v=0;t.w=4.5;t.last=si;continue}
t.v=t.v<vt?Math.min(vt,t.v+.55*dt):Math.max(vt,t.v-1.4*dt);t.d-=t.v*dt
if(t.last>=0){let g=((t.d-OST[t.last])%outerLength+outerLength)%outerLength;if(g>20&&g<outerLength-20)t.last=-1}}
fleet.forEach((train,i)=>{
let d=i<count?OTR[i].d:0,c=outerPosition(d)
let approach=signed(c-C)
// 警報は 電車の 先 22 から、電車の 最後尾が 過ぎるまで（d が へる向きが 前）。駅で 止まっている あいだは 先の 踏切を 鳴らさない
if(i<count){let t=OTR[i],hl=(train.length-1)/2*SP+1.6,lead=t.w>0||t.v<.3?0:22
for(let u=-hl-lead;u<=hl;u+=2.4)OPPW.push(second(outerPosition(d+u)))}
if(i<count&&approach>-34&&approach<46)warning=true
train.forEach((car,j)=>{
car.visible=i<count
if(!car.visible)return
let s=outerPosition(d+(j-(train.length-1)/2)*(SP-.02)),a=second(s+1.65*CAR_L),b=second(s-1.65*CAR_L)
car.position.lerpVectors(a,b,.5);car.rotation.set(0,-Math.atan2(b.z-a.z,b.x-a.x),-pitch(s),'YXZ')
})
})
return warning
}
function updateTrip(mid,dir){
let list=locs.filter(a=>window.railStops.includes(a[0])).sort((a,b)=>a[0]-b[0])
let next=list.map(([s,name])=>[wrap((s-mid)*dir),name]).sort((a,b)=>a[0]-b[0])[0]
let current=list.find(([s])=>Math.abs(signed(mid-s))<2.2)
let km=L/237.6
el('nextStop').textContent=current?current[1]:('次駅　'+next[1]+'　'+Math.round(next[0]*1000/237.6)+' m')
el('length').textContent='1周 '+km.toFixed(1)+' km'
let path=el('trip')
if(path.dataset.id!==String(active)){
path.dataset.id=active;path.innerHTML=list.map(([s,name])=>'<i title="'+name+'" style="left:'+100*wrap(s-H)/L+'%"></i>').join('')+'<b></b>'
}
path.lastElementChild.style.left=100*wrap(mid-H)/L+'%'
}

function bearing(u){
let v=track(u+17).sub(track(u-17))
return -Math.atan2(v.z,v.x)
}
function render(value,dir,zoom,col,night){
if(desired!==active){changeLine(desired);value=x}
let n=window.__NCARS||CARS,half=n*SP/2
let s=value/10,mid=wrap(s-5.1),lead=wrap(mid+dir*(half-.1)),now=performance.now()
WFT.value=now/1000%1000;if(FX31)FX31.x=now/1000%1000;for(let m of WMIST){let u=m.userData,ph=now/1000*.7+u.p;m.position.y=u.y+Math.sin(ph)*.25;let k=u.s*(1+.15*Math.sin(ph*1.3));m.scale.set(k,k,1);m.material.opacity=.22+.14*Math.sin(ph*.9)}
// 信号：電車のうしろの端を過ぎた信号は赤、その一つ手前の区間は黄、それより先は緑（区間の長さ 40）
for(let g of SIG){if(g.s===null)continue;let d=signed(wrap(mid-dir*half)-g.s)*dir,st=d>=-.5&&d<40?0:d>=40&&d<80?1:2;if(g.st!==st){g.st=st;g.lamps.forEach((m,t)=>m.material=t===st?SIGM.on[t]:SIGM.off)}}
let delta=signed(mid-C),warn=traffic(now,mid)||Math.abs(delta)<half+3||Math.abs(delta)<half+17&&delta*dir<0
life(now)
let g=gateState,dt=Math.min(.28,(now-g.prev)/1000);g.prev=now
// 電車が続けて来るときに遮断機がいったん上がらないよう、警報が終わってから3秒は下りたまま
if(warn)g.hold=now+3000
g.f=warn||now<(g.hold||0)?Math.min(1,g.f+dt*.97):Math.max(0,g.f-dt*.82)
if(Math.abs(delta)<half+2)g.f=1
for(let [pole,k] of gates)pole.rotation.z=k*(1-g.f)*1.44
red.forEach((m,i)=>m.color.set((warn||g.f>0)&&Math.floor(now/340)%2===i?0xff2012:0x450e0a))
let here=locs.find(([s0])=>Math.abs(signed(mid-s0))<7.8)
let next=locs.map(([s0,name])=>[wrap((s0-mid)*dir),name]).sort((a,b)=>a[0]-b[0])[0]
el('mode').textContent=warn&&Math.abs(delta)<half+22?'踏切警報・'+(g.f>=1?'遮断中':'下降中'):here?here[1]:'次は '+next[1]
{let kind=col&&col[0]==='#'?'std':CARSETS[col]?col:'toyoko';if(cars!==CARSETS[kind]){for(let c of cars){c.visible=false;for(let o of c.userData.bog||[])o.visible=false}cars=CARSETS[kind]}if(kind==='std')stripe.color.set(col)}
cars.forEach((car,i)=>{car.visible=i<n-1||i===11;if(car.userData.bog)for(let o of car.userData.bog)o.visible=car.visible;if(!car.visible)return
let L2=car.userData.lamps;if(L2){let front=i===0?dir>0:dir<0;for(let m of L2.head)m.visible=front;for(let m of L2.tail)m.visible=!front}
let u=mid+(n-1)*SP/2-(i===11?n-1:i)*SP,b1=track(u-1.67*CAR_L),b2=track(u+1.67*CAR_L);car.position.lerpVectors(b1,b2,.5);car.rotation.set(0,-Math.atan2(b2.z-b1.z,b2.x-b1.x),pitch(u),'YXZ')
let BG=car.userData.bog;if(BG)[[b1,u-1.67*CAR_L],[b2,u+1.67*CAR_L]].forEach(([q,v],k)=>{let o=BG[k],e=track(v+.25),f=track(v-.25);o.visible=true;o.position.copy(q);o.rotation.set(0,-Math.atan2(e.z-f.z,e.x-f.x),pitch(v),'YXZ')})})
{const ord=[...Array(n-1).keys(),11];JOINT.forEach((J,k)=>{if(k>=ord.length-1){J[0].visible=J[1].visible=false;return}let A=cars[ord[k]],Bc=cars[ord[k+1]];A.updateMatrixWorld();Bc.updateMatrixWorld()
A.localToWorld(jA.set(-2.47,.38,0));Bc.localToWorld(jB.set(2.47,.38,0));joint(J[0],jA,jB,.1,.07)
A.localToWorld(jC.set(-2.43,.95,0));Bc.localToWorld(jD.set(2.43,.95,0));joint(J[1],jC,jD,.5,.5)})}
if(lastNight!==night){lastNight=night;sky.intensity=night?.65:1.65;sun.intensity=night?.28:2.15;scene.background.set(night?0x182941:0xb5dae6);scene.fog.color.set(night?0x253648:0xd5e6e3);SKYU.hz31.value.set(night?0x253648:0xd5e6e3);SKYU.zn31.value.set(night?0x0c1628:0x5f9ccc);SKYU.nt31s.value=night?1:0;lit.color.set(night?0xffeb95:0xffffd8);for(let m of NIGHTM)m.emissiveIntensity=night?m.userData.n:m.userData.d;if(night&&!GLOWM&&!SOFT)buildGlow();}
if(GLOWM)for(let [M,mk] of GLOWM)M.visible=night&&(mk===1?!(active&4):mk===2?!(active&8):!mk||!!(mk&active))
let target=track(mid+dir*(zoom?half-5:mode===0&&FOLZ<1?5.8+(1-FOLZ)/.82*Math.max(0,half-6.5):5.8)).add(new V(0,.94*CAR_H,0)),a=bearing(mid)-(dir>0?1.01:1.01-pi)+angle,dist=zoom?21*Math.max(1,1.05/camera.aspect):10+half*1.3,t=tilt
// 中央ビル駅の近くでは、屋根の開いた南側から低く見る（ビルは消さない）
let nearC=mode===0?Math.max(0,Math.min(1,1-(Math.abs(signed(mid-A))-half-4)/22)):0
if(nearC>0){
let f=track(mid+dir*3).sub(track(mid-dir*3)).normalize(),b=.5,hx=-f.x*Math.cos(b),hz=-f.z*Math.cos(b)-Math.sin(b)
let aS=Math.atan2(hx,hz),d=((aS-a)%(2*pi)+3*pi)%(2*pi)-pi,e=nearC*nearC*(3-2*nearC)
a+=d*e;t=t+(.17-t)*e
}
if(mode===0&&!zoom){
let back=new V(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)),right=new V(Math.cos(a),0,-Math.sin(a)),up=new V().crossVectors(back,right)
for(let u=-half;u<=half+.01;u+=SP/2){
let rel=track(mid+u).sub(target),z=rel.dot(back),y=rel.dot(up)
dist=Math.max(dist,z+(Math.abs(rel.dot(right))-2)/(.5*camera.aspect))
}dist*=1.18}
// 2本指・ホイールで近づける（編成ぜんぶが入る距離を もとに）
if(mode===0)dist*=FOLZ
if(mode===1){target.copy(track(mid)).setY(1);a=angle;dist=Math.max(90,140/camera.aspect)*(zoom?.5:1)}
if(mode===2){target.set(0,2.46,-24);a=pi+.37+angle;dist=zoom?10:21}
if(mode===3){target.set(CX,1,13);a=-.5+angle;dist=zoom?7:13}
if(mode===4){target.set(12,.82,13);a=-.52+angle;dist=zoom?8:16}
if(mode===6){target.set(38,2,0);a=1.05+angle;dist=zoom?12:26}
if(mode===7){target.set(FREE.x,Math.max(SEA,groundAt(FREE.x,FREE.z))+.6,FREE.z);a=FREE.a;dist=FREE.d*(zoom?.5:1)}
if(typeof HUNT!=='undefined')HUNT.tick(performance.now())
let cab=mode===5
if(cab){
camera.position.copy(track(lead+dir*.68)).add(new V(0,1.11*CAR_H,0))
target.copy(track(lead+dir*5.9)).add(new V(0,.32,0))
}else camera.position.copy(target).addScaledVector(new V(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)),dist)
EDGE.value=stage.classList.contains('diorama')?1:0;scene.fog.density=mode===1?0:stage.classList.contains('diorama')&&mode!==5?.0042:.0068
if((mode===0||mode===7)&&!cab){let g=groundAt(camera.position.x,camera.position.z)+1.6;if(camera.position.y<g)camera.position.y=g}
camera.lookAt(target);lastTarget.copy(target);clearSight(cab?5:mode)
if(!SOFT)window.treeSight(camera.position,target,(mode===0||mode===7)&&!cab)
let overview=mode===1
for(let [mesh,mask,b,rg] of terrain){
let enabled=mask===1?!(active&4):mask===2?!(active&8):!mask||!!(mask&active)
mesh.visible=enabled&&(rg?b.center.distanceToSquared(camera.position)<(b.radius+rg)**2:overview||b.center.distanceToSquared(camera.position)<(b.radius+172)**2)
}
sun.position.set(target.x-33,46,target.z+24);sun.target.position.set(target.x,0,target.z);sun.target.updateMatrixWorld()
sun.castShadow=!overview
if(MOB)renderer.shadowMap.needsUpdate=(shadowF++&1)===0
{const now=performance.now(),dt=now-perfLast;perfLast=now;if(dt<200){perfT+=dt;perfN++}
 if(perfN>=90){const avg=perfT/perfN;perfN=perfT=0;const nd=avg>40&&dpr>DPRMIN?Math.max(DPRMIN,dpr-.1):avg<15&&dpr<DPRMAX?Math.min(DPRMAX,dpr+.1):dpr;if(nd!==dpr){dpr=nd;renderer.setPixelRatio(dpr);resize()}}}
updateTrip(mid,dir)
if(POST&&stage.classList.contains('diorama')&&!cab){renderer.getDrawingBufferSize(POST.sz);if(POST.rt.width!==POST.sz.x||POST.rt.height!==POST.sz.y)POST.rt.setSize(POST.sz.x,POST.sz.y)
const u=POST.q.material.uniforms;u.uN.value=camera.near;u.uF.value=camera.far;u.uFocus.value=camera.position.distanceTo(target);u.uPx.value.set(1/POST.sz.x,1/POST.sz.y);u.uR.value=5*renderer.getPixelRatio();u.uAO.value=FX31&&L31.FX.finish?.5/4.26*POST.sz.y/2/Math.tan(camera.fov*pi/360):0
renderer.setRenderTarget(POST.rt);renderer.render(scene,camera);renderer.setRenderTarget(null);if(FX31){const u=POST.q.material.uniforms;u.uSSR.value=L31.FX.water?1:0;u.uIP.value.copy(camera.projectionMatrixInverse);u.uCW.value.copy(camera.matrixWorld);u.uVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);u.uCam.value.copy(camera.position);u.uTm.value=WFT.value}renderer.render(POST.ps,POST.oc)}
else renderer.render(scene,camera)
}
function resize(){let w=stage.clientWidth,h=canvas.clientHeight||420;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
stage.appendChild(canvas);resize()
// 全画面：ジオラマを画面いっぱいに広げる（iPhoneのSafariでも使えるよう、画面のしくみの全画面が使えなくても表示を広げる）
{const fs=el('fs');fs.style.display='block';const set=on=>{stage.classList.toggle('full',on);document.body.classList.toggle('fsOn',on);fs.textContent=on?'✕ もどる':'⛶ 全画面';requestAnimationFrame(resize);setTimeout(resize,250)}
fs.onclick=()=>{let on=!stage.classList.contains('full');set(on);try{if(on&&stage.requestFullscreen)stage.requestFullscreen().catch(()=>{});else if(!on&&document.fullscreenElement)document.exitFullscreen()}catch(e){}}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&stage.classList.contains('full'))set(false)});addEventListener('resize',()=>setTimeout(resize,60))}
// 画面の右上の小さなボタン：一時停止・視点を元にもどす・ボタンをかくす（かくしたあとは「ボタン」で出す）
{const st=document.createElement('style');st.textContent=`#tools{position:absolute;top:52px;right:10px;z-index:4;display:flex;flex-direction:column;gap:6px;align-items:flex-end}#tools button,#showui{font-size:12px;min-height:32px;padding:0 11px;border-radius:16px;background:#132733d0;color:#fff;box-shadow:none}#tools #pause.on{background:#e8a23a;color:#172f35}#showui{position:absolute;right:10px;bottom:12px;z-index:6;display:none;opacity:.75}#stage.clean #views,#stage.clean #tools,#stage.clean #fs,#stage.clean #hunt,#stage.clean #huntL,#stage.clean #radar{display:none!important}#stage.clean #showui{display:block}#stage.full #tools{top:calc(max(10px,env(safe-area-inset-top)) + 42px)}#pausedMsg{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);white-space:nowrap;font-size:14px;z-index:5;background:#132733d8;color:#fff;font-weight:800;padding:10px 18px;border-radius:16px;display:none;pointer-events:none}#stage.paused #pausedMsg{display:block}`;document.head.appendChild(st)
const box=document.createElement('div');box.id='tools';box.innerHTML='<button id="pause" aria-label="一時停止">⏸ 停止</button><button id="camr" aria-label="視点を もどす">↺ 視点</button><button id="hideui" aria-label="ボタンを かくす">かくす</button>';stage.appendChild(box)
const sh=document.createElement('button');sh.id='showui';sh.textContent='ボタン';stage.appendChild(sh);const pm=document.createElement('div');pm.id='pausedMsg';pm.textContent='⏸ 一時停止中';stage.appendChild(pm)
el('pause').onclick=()=>{let on=!window.__paused;window.__paused=on;stage.classList.toggle('paused',on);el('pause').classList.toggle('on',on);el('pause').textContent=on?'▶ つづき':'⏸ 停止'}
el('camr').onclick=()=>{let b=views.querySelector('.active')||views.children[0],i=[...views.children].indexOf(b);if(i===7){FREE.d=26;FREE.a=0;angle=0;tilt=.62}else b.click()}
el('hideui').onclick=()=>stage.classList.add('clean');sh.onclick=()=>stage.classList.remove('clean')}
// さがすモード：さんぽで町を歩き、小さな情景を探す。レーダーに点がうつり、近づくと「あつい！」と教えてくれる。見つけたものはおぼえておく
var HUNT=(()=>{const st=document.createElement('style');st.textContent=`#hunt{position:absolute;top:10px;left:10px;z-index:4;font-size:12px;min-height:34px;padding:0 12px;border-radius:18px;background:#132733d0;color:#fff;box-shadow:none;display:none}#hunt.on{background:#e8a23a;color:#172f35}#stage.full #hunt{top:max(10px,env(safe-area-inset-top))}
#huntp{position:absolute;top:52px;left:10px;z-index:4;display:none;align-items:center;gap:8px;pointer-events:none}#stage.full #huntp{top:calc(max(10px,env(safe-area-inset-top)) + 42px)}#stage #huntp canvas,#stage.full #huntp canvas{width:96px!important;height:96px!important;flex:none;border-radius:50%;box-shadow:0 2px 10px #0006}#huntm{background:#132733d8;color:#fff;font-size:13px;font-weight:700;border-radius:14px;padding:6px 10px;max-width:150px;line-height:1.35}
#huntt{position:absolute;left:12%;right:12%;top:34%;z-index:5;background:#fff8e6;color:#172f35;border:3px solid #e8a23a;border-radius:18px;padding:12px 18px;font-size:17px;font-weight:800;text-align:center;display:none;pointer-events:none}#huntt.show{display:block;animation:huntIn .3s}@keyframes huntIn{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}#huntL{position:absolute;top:10px;left:auto;margin-left:6px;z-index:4;font-size:12px;min-height:34px;padding:0 10px;border-radius:18px;background:#132733d0;color:#fff;display:none}#stage.full #huntL{top:max(10px,env(safe-area-inset-top))}#huntb{position:absolute;left:8%;right:8%;top:12%;bottom:18%;z-index:6;background:#fff8e6;color:#172f35;border:3px solid #e8a23a;border-radius:18px;padding:12px;display:none;overflow:auto}#huntb.show{display:block}#huntb h3{margin:0 0 8px;font-size:16px;text-align:center}#huntb .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#huntb .g button{min-height:62px;border-radius:12px;background:#fff;border:2px solid #e3d3b0;color:#172f35;font-size:11px;line-height:1.3;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center}#huntb .g button b{font-size:24px;line-height:1}#huntb .g button.no b{filter:brightness(0) opacity(.35)}#huntb .r{display:flex;gap:8px;justify-content:center;margin-top:10px}#huntb .r button{min-height:36px;border-radius:18px;padding:0 14px;background:#e8a23a;color:#172f35;font-weight:700;border:0}#huntt.party{background:linear-gradient(135deg,#fff3c4,#ffd6e8,#d4f5ff);font-size:20px}`;document.head.appendChild(st)
const btn=document.createElement('button');btn.id='hunt';const pan=document.createElement('div');pan.id='huntp';const rc=document.createElement('canvas');rc.width=rc.height=192;const msg=document.createElement('div');msg.id='huntm';pan.append(rc,msg);const toast=document.createElement('div');toast.id='huntt'
const lb=document.createElement('button');lb.id='huntL';lb.textContent='📖 みつけた';const box=document.createElement('div');box.id='huntb'
stage.append(btn,pan,toast,lb,box);btn.style.display='block'
// 情景ごとの絵（絵文字）・ひらがなの名前・遠いときと近いときのヒント
const INFO={'電車を見る親子':['👨‍👧','でんしゃを みている おやこ','せんろの ちかくを さがそう','さくの まえで でんしゃを みているよ'],'踏切で待つ自転車':['🚲','ふみきりで まつ じてんしゃ','ふみきりの ちかくだよ','しゃだんきの よこで まっているよ'],'踏切で電車をとる人':['📷','ふみきりで でんしゃを とる ひと','ふみきりの ちかくだよ','さんきゃくと カメラを さがそう'],'鉄橋で電車をとる人':['📷','てっきょうで でんしゃを とる ひと','てっきょうの ちかくだよ','さんきゃくと カメラを さがそう'],'線路をなおす人たち':['👷','せんろを なおす ひとたち','せんろの そばだよ','せんろの よこで はたらいているよ'],'犬のさんぽ':['🐕','いぬの さんぽ','まちの みちを さがそう','あかい リードの いぬだよ'],'荷物の配達':['📦','にもつの はいたつ','いえの ちかくだよ','にもつを はこんでいるよ'],'港の漁師さん':['🎣','みなとの りょうしさん','うみの ちかくだよ','ふねの そばに いるよ'],'畑のトラクター':['🚜','はたけの トラクター','はたけの ほうだよ','トラクターが はたらいているよ'],'野菜をつんだ軽トラ':['🛻','やさいを つんだ けいトラ','はたけの ほうだよ','にだいに やさいが のっているよ'],'田んぼのトラクター':['🚜','たんぼの トラクター','たんぼの ほうだよ','トラクターが はたらいているよ'],'野菜をとる人たち':['🥬','やさいを とる ひとたち','はたけの ほうだよ','しゃがんで やさいを とっているよ']}
const inf=q=>INFO[q.name]||['❓',q.name,'',''],fx=(q,d)=>{FREE.x=q.x;FREE.z=q.z;FREE.d=d}
let found=new Set();try{found=new Set(JSON.parse(localStorage.getItem('ngFound')||'[]'))}catch(e){}
const MK=new T.Group(),mm=new T.MeshBasicMaterial({color:0xffc83a}),arw=new T.Mesh(new T.CylinderGeometry(.22,0,.42,12),mm),stem=new T.Mesh(new T.CylinderGeometry(.08,.08,.3,10),mm),ring=new T.Mesh(new T.TorusGeometry(.7,.06,6,28),new T.MeshBasicMaterial({color:0xffc83a,transparent:true,opacity:.85}))
stem.position.y=.36;ring.rotation.x=-pi/2;ring.position.y=-1.3;MK.add(arw,stem,ring);MK.visible=false;scene.add(MK)
const H={on:false,zone:3,found},g=rc.getContext('2d'),save=()=>{try{localStorage.setItem('ngFound',JSON.stringify([...found]))}catch(e){}}
const label=()=>{let n=SCENES.filter(q=>found.has(q.name)).length;btn.textContent=H.on?'✕ さがすをやめる':'🔍 さがす '+n+'/'+SCENES.length;lb.style.display=H.on||n?'block':'none';lb.style.left=(btn.offsetLeft+btn.offsetWidth+6)+'px'}
// みつけた リスト：見つけたものは絵と名前、まだのものは かげ。見つけたものを押すと そこへ行ける
const book=()=>{let n=SCENES.filter(q=>found.has(q.name)).length;box.innerHTML='<h3>みつけた じょうけい '+n+' / '+SCENES.length+'</h3><div class="g">'+SCENES.map((q,i)=>{let f=found.has(q.name),a=inf(q);return '<button data-i="'+i+'" class="'+(f?'':'no')+'"><b>'+a[0]+'</b>'+(f?a[1]:'？？？')+'</button>'}).join('')+'</div><div class="r"><button data-a="reset">さいしょから</button><button data-a="close">とじる</button></div>';box.classList.add('show')}
lb.onclick=()=>box.classList.contains('show')?box.classList.remove('show'):book()
box.onclick=e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.a==='close')box.classList.remove('show');else if(b.dataset.a==='reset'){found.clear();save();label();book()}else if(b.dataset.i!=null){let q=SCENES[+b.dataset.i];if(!found.has(q.name))return;box.classList.remove('show');if(!H.on)H.set(true);fx(q,14);H.last={q,t:performance.now()}}}
let tt=0;const pop=(t,party)=>{toast.innerHTML=t;toast.classList.toggle('party',!!party);toast.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('show'),party?6000:3400)}
H.set=on=>{H.on=on;if(!on)MK.visible=false;btn.classList.toggle('on',on);pan.style.display=on?'flex':'none';label();if(on){if(mode!==7)views.children[7].click();if(SCENES.every(q=>found.has(q.name))){found.clear();save();label()}pop('小さな情景が '+SCENES.length+' こ かくれているよ。<br>レーダーの <b style="color:#e8692a">●</b> をめざして 町をあるこう')}}
btn.onclick=()=>H.set(!H.on);label()
H.tick=t=>{if(!H.on){MK.visible=false;return}if(mode!==7){H.set(false);MK.visible=false;return}
const R=48,c=Math.cos(FREE.a),sn=Math.sin(FREE.a),W=192,M=W/2-6;let best=null
g.clearRect(0,0,W,W);g.fillStyle='#0f2a2ae8';g.beginPath();g.arc(W/2,W/2,W/2,0,7);g.fill();g.strokeStyle='#5fd39a55';g.lineWidth=2;for(let r of [M/3,M*2/3,M]){g.beginPath();g.arc(W/2,W/2,r,0,7);g.stroke()}
let sw=t*.0021%6.283;g.fillStyle='#5fd39a33';g.beginPath();g.moveTo(W/2,W/2);g.arc(W/2,W/2,M,sw-.5,sw);g.fill()
for(const q of SCENES){let dx=q.x-FREE.x,dz=q.z-FREE.z,d=Math.hypot(dx,dz),got=found.has(q.name);if(!got&&(!best||d<best.d))best={q,d}
let px=(dx*c-dz*sn)/R*M,py=-(-(dx*sn+dz*c))/R*M,l=Math.hypot(px,py);if(l>M){if(got)continue;px*=M/l;py*=M/l}
g.fillStyle=got?'#5fd39a':'#ff7a3a';g.globalAlpha=got?.7:l>=M?.55:.75+.25*Math.sin(t*.012);g.beginPath();g.arc(W/2+px,W/2+py,got?4:l>=M?5:7,0,7);g.fill();g.globalAlpha=1}
g.fillStyle='#fff';g.beginPath();g.moveTo(W/2,W/2-9);g.lineTo(W/2-6,W/2+6);g.lineTo(W/2+6,W/2+6);g.fill()
// 近づいたら情景の真上に黄色い矢印、見つけた直後はみどりの矢印
let mq=H.last&&t-H.last.t<4000?H.last.q:best&&best.d<10?best.q:null;MK.visible=!!mq
if(mq){let gy=mq.y??groundAt(mq.x,mq.z);MK.position.set(mq.x,gy+1.55+.18*Math.sin(t*.006),mq.z);MK.rotation.y=t*.003;ring.position.y=gy+.05-MK.position.y;let k=1+.25*Math.sin(t*.006);ring.scale.set(k,k,k);mm.color.set(mq===H.last?.q?0x5fd39a:0xffc83a);ring.material.color.copy(mm.color)}
if(!best){msg.innerHTML='ぜんぶ みつけた！<br>すごい！';return}
let d=best.d,z=d<4?0:d<10?1:d<24?2:3
if(z<H.zone&&navigator.vibrate)navigator.vibrate(z===0?60:25);H.zone=z
let k=1-Math.min(1,d/30);g.strokeStyle=z===0?'#ff4a2a':z===1?'#ff8a3a':'#ffd35a';g.lineWidth=4;g.globalAlpha=k;g.beginPath();g.arc(W/2,W/2,M*((t*(.0006+.003*k))%1),0,7);g.stroke();g.globalAlpha=1
let a=inf(best.q),zoomOut=d<3.2&&FREE.d>=30
msg.innerHTML='<span style="font-size:20px">'+a[0]+'</span> '+a[1]+'<br>'+(zoomOut?'🔍 ここだよ！ ゆびで ひろげて おおきく してみよう':z===0?'🔥 すぐそこ！ '+a[3]:z===1?'あつい！ '+a[3]:z===2?'あたたかい。'+a[2]:'つめたい… '+a[2])+'<br><span style="font-weight:400;font-size:11px">のこり '+SCENES.filter(q=>!found.has(q.name)).length+' こ</span>'
if(d<3.2&&FREE.d<30){found.add(best.q.name);H.last={q:best.q,t};save();label();H.zone=3;if(navigator.vibrate)navigator.vibrate([80,60,120]);let left=SCENES.filter(q=>!found.has(q.name)).length;let a2=inf(best.q);if(left)pop('<span style="font-size:34px">'+a2[0]+'</span><br>みつけた！<br>「'+a2[1]+'」<br><span style="font-size:13px">のこり '+left+' こ</span>');else pop('🎉🎊🏆🎊🎉<br>ぜんぶ みつけたよ！ すごい！<br><span style="font-size:13px">「📖 みつけた」から もういちど あそべるよ</span>',true)}}
return H})()
try{render(100,1,false,'#88c730',false)}catch(e){canvas.remove();stage.classList.remove('loading');throw e}
stage.classList.remove('loading')
el('world').style.display='none';views.style.display='flex';el('mode').textContent='3D 模型';el('guide').innerHTML='斜め後ろから全編成を追尾します。ドラッグで角度を変え、2本指でつまむ（パソコンはホイール）と近づけます。<br>';window.renderRail=render;new ResizeObserver(resize).observe(canvas)
