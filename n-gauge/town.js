import * as T from './three.js'
import {soft} from './soft.js'
const el=id=>document.getElementById(id), stage=el('stage'), renderer=document.createElement('canvas').getContext('webgl2')?new T.WebGLRenderer({antialias:true}):soft(T), canvas=renderer.domElement, scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.12,2600)
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const sky=new T.HemisphereLight(0xfffaff,0xc5b598,1.65),sun=new T.DirectionalLight(0xffecd0,2.15)
sun.position.set(-33,46,24);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-39,right:39,top:36,bottom:-36,near:1,far:130});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.022;sun.shadow.bias=-.00014
scene.add(sky,sun);scene.background=new T.Color(0xb5dae6);scene.fog=new T.FogExp2(0xd5e6e3,.016)
const pi=Math.PI,V=T.Vector3,box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,1),disk=new T.CylinderGeometry(.5,.5,1,12),obj=new T.Object3D(),batches=new Map(),mat=new T.MeshStandardMaterial({roughness:.84}),lit=new T.MeshBasicMaterial(),stripe=new T.MeshStandardMaterial({color:0x88c730}),glass=0x254352
// 図鑑版の調整：編成は6両、車体は実車に近い比率（幅を広く・背を低く）
const CARS=6,CAR_L=.92,CAR_W=.92,CAR_H=.65,SP=4.7,BEACH_SHIFT=-7.1,CX=-23.5,CZ=13.28
const blockers=[]
let block=null
function startBlock(x,z,r,h){block={x,z,r,h,parts:[],hidden:false};blockers.push(block)}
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
mesh.setMatrixAt(i,hide?hiddenMatrix:matrix);mesh.instanceMatrix.needsUpdate=true
}
}
}
const hiddenMatrix=new T.Matrix4().makeTranslation(0,-900,0)
let seed=3021;const rand=()=> (seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rand()*a.length)]
let building=null,layer=0
function B(x,y,z,w,h,d,col,ry=0,rz=0,rx=0,geo=box,parent=scene){
if(building&&parent===scene)parent=building
let m=typeof col==='object'?col:mat,key=parent.id+'-'+geo.id+'-'+m.id+'-'+layer+(parent===scene?':'+Math.floor(x/32)+':'+Math.floor(z/32):'')
if(!batches.has(key))batches.set(key,{geo,m,parent,layer,items:[]})
obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
batches.get(key).items.push([obj.matrix.clone(),m===mat?new T.Color(col):null,block])
}
function beam(a,b,w,color,parent=scene){let v=b.clone().sub(a),p=a.clone().lerp(b,.5);B(...p,v.length()+.01,w,w,color,-Math.atan2(v.z,v.x),Math.asin(v.y/v.length()),0,box,parent)}
function sign(txt,x,y,z,w,h,bg='#133739',fg='#fff',parent=scene,rot=0){
if(building&&parent===scene)parent=building
let c=document.createElement('canvas');c.width=512;c.height=128;let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);g.font='bold 89px sans-serif';g.fillStyle=fg;g.textAlign='center';g.fillText(txt,256,97,482)
let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
let a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));a.position.set(x,y,z);a.rotation.y=rot;parent.add(a)
}
const knots=[[-21,13],[-14,13],[0,13],[10,13],[16,13],[22,12],[32,9],[38,3],[38,-4],[32,-11],[29,-18],[23,-24],[16,-24],[8,-24],[0,-24],[-10,-24],[-16,-25],[-23,-29],[-31,-27],[-35,-21],[-35,-16],[-35,-6],[-35,-2],[-32,5],[-27,11]]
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
if(via&&via.length>12){if(i===4){for(let j of [12,13,14])tangents[j].set(1,0,0);tangents[1].set(.38,0,.925)}else {for(let j of [13,14,15])tangents[j].set(0,0,1);for(let j of [8,9])tangents[j].set(-1,0,0);tangents[27].set(.29,0,.957);tangents[28].set(0,0,1)}}else if(i===4&&via){for(let u of [3,4,5])tangents[u].set(1,0,0)}
if(i===16&&via&&via.length<12){for(let u of [5,6,7])tangents[u].set(0,0,1)}
if(i===4&&via&&k<=1){tangents[1].set(.38,0,.925);d=via.length>12?4.15:3.85}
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
hills.height=s=>1.26-.62*grade(s,0,hills.marks[6]-9)-.64*grade(s,hills.marks[6]+9,hills.N)
// Long trips share the town section and the two junctions.
const ocean=section(4,9,[[22.5,20],[26,38],[41,54],[59,65],[77,77],[90,93],[96,113],[104,132],[117,144],[130,149],[140,150],[150,150],[171,150],[193,150],[233,147],[273,140],[313,133],[354,126],[393,113],[403,89],[395,64],[361,47],[318,41],[275,36],[225,30],[175,27],[153,20],[130,19],[108,18],[90,16],[75,13],[62,11],[52,8],[48,-2],[42,-8]])
const alpine=section(16,0,[[-23,-33],[-33,-49],[-47,-70],[-61,-91],[-73,-114],[-82,-139],[-94,-156],[-106,-162],[-146,-162],[-169,-157],[-192,-146],[-213,-129],[-227,-105],[-227,-83],[-227,-60],[-221,-31],[-202,-9],[-175,1],[-151,2],[-128,-2],[-107,-10],[-90,-18],[-76,-24],[-65,-28],[-54,-30],[-42,-28],[-35.5,-21],[-35,-16],[-35,-6],[-35,-2],[-32,5],[-27,11]])
const gorge=alpine.marks[8]+20;const bayM=ocean.marks[13],pineM=alpine.marks[14]
ocean.height=s=>1.79*grade(s,0,105)-1.79*grade(s,119,bayM-13)+1.48*grade(s,bayM+15,bayM+122)-.91*grade(s,bayM+132,ocean.N-54)+.24*grade(s,ocean.N-47,ocean.N)
alpine.height=s=>1.26+3.62*grade(s,2,211)-1.26*grade(s,215,pineM-16)-2.36*grade(s,pineM+13,alpine.N-west.N-8)-1.26*grade(s,alpine.N-west.N,alpine.N)
let L,C,H,A,P,Q,O,locs,jumps,parts,starts,active=0,desired=12
const wrap=s=>(s%L+L)%L,signed=s=>wrap(s+L/2)-L/2
const at=i=>i<=4?beach.marks[i]:i<9?starts[1]+east.marks[i-4]:i<=16?starts[2]+north.marks[i-9]:starts[3]+west.marks[i-16]
function setup(id){
active=id;parts=[beach,id&4?ocean:id&1?coast:east,north,id&8?alpine:id&2?hills:west];L=0;starts=parts.map(p=>{let t=L;L+=p.N;return t})
C=at(2)+CX-.05;H=at(2)+BEACH_SHIFT;A=at(14)-3;P=at(20);Q=at(21);if(id&8){P=starts[3]+alpine.marks[28];Q=starts[3]+alpine.marks[29]}O=starts[1]+(id&4?ocean.marks.at(-3)-2:id&1?coast.marks[9]-2:(east.marks[3]+east.marks[4])/2)
let sea=starts[1]+coast.marks[4],hill=starts[3]+hills.marks[6]
locs=[[H,'海浜駅'],[at(4)-4,'赤い鉄橋'],[O,'道路陸橋'],[A,'中央ビル駅'],[C,'海岸通り踏切']]
window.railStops=[H,A]
if(id&4){locs.push([starts[1]+bayM,"青海岬駅"]);window.railStops.push(starts[1]+bayM)}else if(id&1){locs.push([sea,'灯台前駅']);window.railStops.push(sea)}
if(id&8){locs.push([starts[3]+pineM,"白樺高原駅"],[(P+Q)/2,"杉山トンネル"]);window.railStops.push(starts[3]+pineM)}else if(id&2){locs.push([hill,'杉の森駅']);window.railStops.push(hill)}
else locs.push([(P+Q)/2,'杉山トンネル'])
jumps=[H,at(4)-4,O,A,P-2,C-1,sea,hill,starts[1]+bayM,starts[3]+pineM,starts[3]+gorge]
if(id&8)locs.push([starts[3]+gorge,"深緑峡大橋"]);window.railLength=L*10;window.railGap=signed
}
function track(s){
s=wrap(s)
let i=s>=starts[3]?3:s>=starts[2]?2:s>=starts[1]?1:0,p=parts[i],t=s-starts[i]
let pos=p.pos(t);pos.y=.26+p.height(t);return pos
}
function yaw(s){let a=track(s+.05).sub(track(s-.05));return -Math.atan2(a.z,a.x)}
function pitch(s){return Math.atan2(track(s+1.7).y-track(s-1.7).y,3.4)}
setup(0)
// Shoreline and river
for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)B(i*12,-1.05,j*12,12.001,.3,12.001,0x438fa2)
for(let [x,w] of [[-28,72],[42,52]]){for(let j=0;j<8;j++)for(let i=0;i<8;i++)B(x-w/2+w*(i+.5)/8,-.54,-42.5+64*(j+.5)/8,w/8+.002,1,64/8+.002,0x91a66b);B(x,-.55,18.6,w,.95,.32,0xb8b4a2)}
for(let i=0;i<390;i++)B(rand()*90-45,-.885,rand()*72-30,.15+rand()*1.2,.012,.03+rand()*.08,pick([0x7fbdc0,0x66b0b4,0x3c8295]))
for(let i=0;i<70;i++)B(rand()*74-12,-3,-60-rand()*30,14+rand()*23,13+rand()*21,22,pick([0x507e6b,0x688963,0x6b927a]),0,0,0,ball)
for(let i=0;i<350;i++){let x=rand()*69-35,z=rand()*37-18;if(x<8||x>16)B(x,-.024,z,.04+rand()*.22,.035,.1,pick([0xaaba72,0x7e9652,0x879c67]),rand()*3)}
// Decks follow the grade. Leave the road opening free of piers.
for(let id of [0,3,12]){
setup(id)
const count=Math.ceil(L/(id===12?.39:.29)),step=L/count
for(let i=0;i<count;i++){
let s=i*step,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),h=p.y-.26,gr=pitch(s)
let cross=Math.abs(signed(s-C))<1.65,under=Math.abs(p.z)<2.55&&p.x>30,city=Math.abs(s-A)<9,tunnel=s>P-1&&s<Q+1
if(id&&!(s>=starts[1]&&s<starts[2]||s>=starts[3]))continue
if(id===0&&s>starts[3])layer=2
else if(id===3)layer=s<starts[2]?1:2
else if(id===12)layer=s<starts[2]?4:8
else layer=0
let off=p.clone().addScaledVector(n,1.46)
let nextP=track(s+step),aa=yaw(s+step),offB=nextP.clone().addScaledVector(new V(Math.sin(aa),0,Math.cos(aa)),1.46)
let sep=offB.distanceTo(off)+.034
let r=off.clone().lerp(offB,.5)
B(r.x,r.y-.22,r.z,sep,.18,1.18,0x898378,a,gr)
B(off.x,h+.145,off.z,.115,.09,.89,0x594b40,a,gr)
for(let k of [-.22,.22]){
let q=r.clone().addScaledVector(n,k)
B(q.x,q.y-.046,q.z,sep+.021,.074,.045,0xbac0bf,a,gr)}
if(h>.005||p.z>20)B(r.x,r.y-.46,r.z,sep+.05,.41,1.64,0x91918c,a,gr)
if(i%25===0&&!tunnel&&!city&&!under)B(off.x,h+2.53,off.z,.06,.07,1.56,0x43494c,a)
let fork=Math.min(...[0,...starts.slice(1)].map(q=>Math.abs(signed(s-q))))<6
B(p.x,h+.04,p.z,step+.026,.18,1.14,pick([0x817d74,0x948e85,0x807b71]),a,gr)
B(p.x,h+.145,p.z,.115,.09,.89,0x594b40,a,gr)
for(let k of [-.22,.22]){let q=p.clone().addScaledVector(n,k);B(q.x,h+.213,q.z,step+.023,.078,.045,0xb6b6ae,a,gr)}
if(h>.005||p.z>20){
B(p.x,h-.19,p.z,step+.054,.42,1.77,0x91918c,a,gr)
if(!fork)for(let k of [-.83,.83]){let q=p.clone().addScaledVector(n,k);B(q.x,h+.11,q.z,step+.046,.26,.093,0xb2b3ac,a,gr)}
if(i%12===0&&!city&&!under&&!(id===12&&Math.abs(s-starts[3]-gorge)<17)){B(p.x+.73*n.x,(h-.44)/2-.45,p.z+.73*n.z,.62,Math.max(.15,h+.48),.85,0x918d81,a);B(p.x+.73*n.x,h-.52,p.z+.73*n.z,.7,.29,2.98,0x98958a,a)}
}
if(!fork&&i%25===0&&!cross&&!under&&!city&&!tunnel){let q=p.clone().addScaledVector(n,-.76);B(q.x,h+1.29,q.z,.076,2.65,.076,0x656860);B(p.x,h+2.53,p.z,.06,.07,1.98,0x464942,a);B(p.x,h+2.41,p.z,.05,.22,.05,0x323b3d)}
beam(p.clone().add(new V(0,2.06,0)),track(s+step).add(new V(0,2.06,0)),.014,0x373e41)
}
}
layer=0;setup(0)
for(let z of [13]){
B(12,-.16,z+.73,8.3,.35,3.3,0x9f3825)
for(let k of [-1,1]){
let Z=z+.73+k*1.62
for(let i=0;i<8;i++){let X=8+i;beam(new V(X,i%2?1.33:0,Z),new V(X+1,i%2?0:1.33,Z),.09,0xd74a2c);B(X,.65,Z,.066,1.36,.066,0xa73b24)}
B(12,1.35,Z,8.1,.1,.11,0xe25936);B(12,.07,Z,8.2,.17,.12,0xbc4326)}
for(let x of [8,12,16])B(x,-.67,z+.73,.48,.8,3.41,0x928c80)
}
function tree(x,z,k){startBlock(x,z,k,2.8*k);
B(x,.71*k,z,.14*k,1.55*k,.14*k,0x634d37)
for(let i=0;i<10;i++)B(x+(rand()-.5)*k, (1.25+rand()*.98)*k,z+(rand()-.5)*k,k*.97,k*1.04,k*.95,pick([0x487c3e,0x668d3e,0x779846,0x346744,0x53823a]),rand()*3,0,0,ball);block=null}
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
B(x+.66,.63,Z,.54,1.06,.08,wood)
for(let j=0;j<8;j++)B(x+.42+j*.069,.65,Z+.05*k,.016,1,.026,0x513f33)
B(x,1.195,Z,w+.16,.083,.57,roof)
B(x,1.134,Z+k*.215,w-.14,.044,.06,wood)
B(x+.66,.171,Z+k*.2,.76,.16,.54,0xababa3)
if(h>2){
B(x-.47,1.73,Z,1.61,.76,.085,ink)
for(let j of [-1,0,1])B(x-.47+j*.5,1.73,Z+k*.06,.438,.65,.056,pick(facadeGlass))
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
home(-3.05,5.59,2)
home(28.16,-10.3,2)
B(-7,.018,0,30,.12,4.3,0x575d60);B(12,.019,0,8.3,.38,4.3,0x575d60);B(20,.018,0,8,.12,4.3,0x575d60)
for(let i=-21;i<23;i+=2)B(i,.22,0,1,.02,.06,0xf7eede)
for(let k of [-1,1]){B(1,.16,k*2,46,.22,.42,0xb1b0a7);B(1,.11,k*1.68,46,.012,.05,0xf8f1d9)}
for(let i=-20;i<=-15;i+=5){if(i===-15)continue;B(i,1.54,-2,.095,3,.095,0x686b65);B(i,3,-2,.075,.07,1,0x58534e);for(let z of [-2.38,-1.68])B(i+2.5,3.04,z,5,.017,.017,0x343332)}
for(let k of [1]){
let Z=13*k
B(0,.28,Z-2*k,14,.58,2.18,0x81817b);B(0,.57,Z-2*k,14,.1,2.22,0xbdb9ac);B(0,.63,Z-1.15*k,14,.03,.17,0xf2c332)
for(let x=-6;x<=6;x+=2){B(x,1.45,Z-2.45*k,.085,1.85,.085,0x435151);B(x,2.29,Z-2*k,.07,.1,2,0x50605b)}
B(0,2.43,Z-2*k,12.5,.14,1.91,0x55787e)
for(let j=-40;j<=40;j++)B(j*.153,2.51,Z-2*k,.033,.04,1.94,0x7a9496)
sign(k>0?'海 浜 駅':'山 の 手 駅',0,2.08,Z-k,2,.48,'#185349','#fff',scene,k>0?0:pi)
for(let i=0;i<14;i++){let X=rand()*12-6,z=Z-k*(1.4+rand()*.7);B(X,.91,z,.17,.41,.14,pick([0xb14935,0xe8c451,0x30567a,0xeee9df]));B(X,1.2,z,.17,.19,.17,0xe0ae89,0,0,0,ball);B(X,1.26,z,.17,.09,.18,0x302824,0,0,0,ball);for(let j of [-.05,.05])B(X+j,.72,z,.058,.21,.07,0x253344)}
B(4*k,.7,Z+2.24*k,.08,1.4,.08,0x404038);B(4*k,1.42,Z+2.24*k,.45,.45,.08,0xffbe00,0,pi/4)
for(let x of [-7.6,7.6]){B(x,1,Z+k*2.31,.075,2,.075,0x434642);B(x,1.93,Z+k*2.31,.24,.65,.28,0x242b2c);B(x,2.09,Z+k*2.31,.27,.14,.14,0x3eff8f,0,0,0,ball)}
}
// Retaining walls beside the river
for(let k of [-1,1])for(let i=-18;i<18;i++){
B(12+k*4,-.53,i, .18,1.03,.976,0x8d8779)
}
let cars=[]
for(let i=0;i<12;i++){
let g=new T.Group();g.scale.set(CAR_L,CAR_H,CAR_W);cars.push(g);scene.add(g)
const b=(x,y,z,w,h,d,c,rx=0,geo=box)=>B(x,y,z,w,h,d,c,0,0,rx,geo,g)
b(0,.45,0,4.96,.14,.67,0x384049);b(0,.93,0,4.88,.86,.79,0xd3d8d6);b(0,1.39,0,4.85,.1,.74,0xb3bdc2);b(0,1.455,0,4.8,.055,.59,0xc2c9c9)
for(let j of [-1,1]){
b(1.67*j,.23,0,.91,.21,.6,0x262d31)
for(let X of [-.26,.26])b(1.67*j+X,.14,0,.27,.68,.27,0x303233,pi/2,disk)
b(.58*j,.29,0,.97,.28,.56,0x434c4f)
b(.71*j,1.56,0,.98,.16,.55,0xa2a9aa)
for(let t=-5;t<=5;t++)b(.71*j+t*.072,1.65,0,.037,.013,.42,0x626c70)
let z=.4*j
b(0,.81,z,4.87,.154,.015,stripe);b(0,1.308,z,4.87,.048,.017,stripe)
for(let X of [-1.83,-.61,.61,1.83]){
b(X,.907,z,.399,.735,.012,0x787f7d);b(X,.915,z*1.012,.365,.7,.014,0xd2d7d6);b(X,.911,z*1.04,.013,.719,.01,0x414b4c)
for(let u of [-.088,.088])b(X+u,1.065,z*1.043,.139,.313,.012,glass)
b(X,.81,z*1.06,.36,.148,.013,stripe)}
for(let X of [-1.22,0,1.22]){b(X,1.074,z,.736,.383,.025,0x172c36);b(X,1.077,z*1.04,.68,.328,.01,0x3c5b68);b(X,1.08,z*1.06,.022,.35,.012,0xaab4b2);b(X,1.201,z*1.062,.68,.034,.012,0x708b92)}
for(let X of [-2.215,2.215])b(X,1.07,z,.28,.36,.018,glass)
}
// Stainless-steel mouldings, bogie frames, suspension and side glazing
for(let j of [-1,1]){
for(let h of [.56,.59,.62,.65,1.26])b(0,h,j*.405,4.84,.012,.014,0x929da2)
b(0,1.368,j*.381,4.8,.061,.055,0x90999c,j*.56)
b(0,.49,j*.382,4.85,.042,.055,0x939fa4)
for(let X of [-1.67,1.67]){
b(X,.22,j*.35,.83,.085,.065,0x42484d)
for(let d of [-.26,.26]){
b(X+d,.148,j*.37,.117,.04,.117,0x6f7778,pi/2,disk)
for(let t=0;t<4;t++)b(X+d,.265+t*.033,j*.355,.125,.015,.083,0x788089)
}}
for(let X of [-1.22,0,1.22]){
b(X,.91,j*.425,.69,.025,.015,0x8a9699)
b(X,1.159,j*.425,.664,.05,.012,0x607880)
b(X,1.223,j*.425,.664,.026,.012,0x9eacaa)
}
for(let X of [-1.83,-.61,.61,1.83]){
b(X,.519,j*.422,.407,.027,.056,0x687477)
for(let d of [-.18,.18])b(X+d,.99,j*.421,.016,.51,.017,0x818b8f)
}
b(1.22,1.313,j*.415,.43,.103,.017,0x132529)
for(let l=-3;l<=3;l++)b(1.22+l*.049,1.313,j*.43,.03,.045,.012,0xffb265)
}
for(let end of [-1,1])b(end*2.495,.38,0,.12,.12,.2,0x292d2e)
if(i>0&&i<11){if(i%3===1)for(let j of [-.18,.18]){beam(new V(-1.94,1.5,j),new V(-1.39,1.78,j),.026,0x333b40,g);beam(new V(-1.39,1.78,j),new V(-1.86,2.05,j),.025,0x343a3d,g)}b(-1.86,2.05,0,.055,.035,.91,0x30393b)}
else{let f=i===0?1:-1;b(2.451*f,.99,0,.048,.8,.784,0x182e38);b(2.483*f,1.05,0,.021,.333,.71,0x385966);b(2.49*f,.696,0,.037,.197,.79,stripe);b(2.477*f,.515,0,.073,.152,.715,0xb9c1c0)
for(let j of [-.28,.28])b(2.514*f,.833,j,.025,.069,.123,i?0xff3b23:lit)
b(2.502*f,1.035,0,.018,.36,.027,0x16252b)
b(2.513*f,1.158,0,.018,.056,.693,0x5a7b87)
b(2.521*f,.982,0,.016,.015,.68,0x273a3d)
for(let j of [-1,1]){
beam(new V(2.528*f,.906,j*.053),new V(2.528*f,1.038,j*.252),.015,0x131e25,g)
b(2.504*f,.532,j*.279,.05,.094,.135,0x434a4b)
b(2.496*f,.432,j*.23,.05,.095,.255,0x939da3)
}
b(2.501*f,1.3,0,.02,.135,.6,0x0d171b)
sign('各 駅 停 車',2.516*f,1.304,0,.49,.133,'#111','#ffac57',g,f*pi/2)}
}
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
for(let k of [-1,1]){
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
for(let i=0;i<8;i++)B(-15-1.82*i,.245,17.36,1,.016,.042,white)
for(let k of [-1,1]){
B(-21,.29,17.36+k*.91,16.1,.18,.08,0xc8c9bb)
for(let j=0;j<12;j++)B(-15-j*1.3,.37,17.36+k*.91,.053,.34,.07,0x606864)
}
for(let j=0;j<6;j++){let X=-18.7-j*1.84;if(j===2||j===3)continue;B(X,.08,15.05,1.68,.23,2.71,asphalt);B(X+.79,.206,15.05,.038,.025,2.47,white)
if(j%2){B(X,.53,15,.84,.49,1.43,pick([0xf4f4e9,0x205075,0x9e5348]));B(X,.87,15,.75,.29,.92,glass)}}
B(-29,.08,15.7,2.64,.22,5.1,asphalt)
for(let i=0;i<10;i++)if(Math.abs(i*1.73-CZ)>2)B(CX,.23,i*1.73,.044,.012,.84,white)
for(let k of [-1,1]){
for(let [z0,z1] of [[0,CZ-1.9],[CZ+1.9,18]])B(CX+1.38*k,.236,(z0+z1)/2,.053,.019,z1-z0,white)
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
function roadY(x){return .12+3.66*grade(x,-13,37)}
for(let j=-13;j<59;j++){
let h=(roadY(j)+roadY(j+1))*.5,rot=Math.atan(roadY(j+1)-roadY(j))
B(j+.5,h-.14,0,1.013,.28,3.44,asphalt,0,rot)
for(let k of [-1,1]){
B(j+.5,h+.12,k*1.696,1.015,.29,.097,0xb4b3a5,0,rot)
B(j+.5,h+.024,k*1.54,1.01,.025,.054,white,0,rot)
B(j+.5,h-.237,k*1.72,1.012,.094,.025,0x2e5b61,0,rot)
}
if(j%2===0)B(j+.5,h+.022,0,.84,.02,.05,white,0,rot)
if(j%4===1&&Math.abs(j-38)>3&&Math.abs(j-49)>3&&h>.55){B(j+.5,(h-.28)/2,0,.53,h-.18,1.36,0x999992);B(j+.5,h-.41,0,.56,.26,3.23,0xafafa4)}
}
for(let i=0;i<13;i++){
let X=-11+i*5.51,Z=i%2?.77:-.77,h=roadY(X),col=pick([0x9c3524,0xf6eee1,0x426583,0xdbac3b])
B(X,h+.312,Z,1.36,.39,.64,col);B(X,h+.61,Z,.83,.24,.58,glass);B(X,h+.744,Z,.86,.06,.63,col)
for(let j of [-.43,.43])B(X+j,h+.166,Z,.31,.69,.31,0x25282b,0,0,pi/2,disk)
}
B(62,1.67,0,9,3.9,8,0x627c48)
B(62,3.56,0,7,.42,3.44,asphalt)
for(let k of [-1,1])for(let j=0;j<10;j++)B(61+rand()*4,1,k*(4+rand()*3),6,4+rand()*3,5,0x587745,0,0,0,ball)
// Central station: an open gallery above a two-storey concourse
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
for(let k of [-1,1]){
building=null;let x=k===1?25:-22
B(x,.04,-9.5,2.46,.13,20.4,asphalt)
for(let i=0;i<9;i++)B(x,.119,-i*2.16,.04,.025,1,white)
}
B(2,.011,-18.55,49,.17,3.1,asphalt)
for(let i=-20;i<=20;i+=2)B(i,.106,-18.55,1,.02,.073,white)

// Lined mountain bore, raised landscape and portals
for(let i=0;i<15;i++){
let z=-18+i,base=track(P+(Q-P)*(i-2)/10).y
for(let k of [-1,1]){
B(-35.73+2.16*k,base+1.2,z,.42,3.46,1.05,0x444343)
B(-35.73+k*1.73,base+2.52,z,.87,.24,1.04,0x635e56,0,-k*.76)
if(i%3===0)B(-35.73+k*1.89,base+1.1,z,.094,.1,.61,lit)
for(let j=0;j<7;j++){
let h=.18+Math.pow(1-j/7,1.4)*(3.6+5*Math.sin((i+1)/16*pi))*(.54+.46*Math.sin((i+1)/16*pi))+rand()*.55
B(-35.73+k*(3.1+j*1.14),h/2-.39,z,1.28,h+.87,1.28,pick([0x617b49,0x627e46,0x577446]))
B(-35.73+k*(3.1+j*1.14),h,z,2.34,1.93,2.14,0x638446,0,0,0,ball)
if(rand()<.53)B(-35.73+k*(3.1+j*1.14),h+1,z,1.79,2.31,1.75,pick([0x275837,0x38683a,0x44723d]),0,0,0,ball)
}
}
B(-35.73,base+2.95,z,5.1,.39,1.1,0x4c4946)
B(-35.73,base+4.81,z,5.17,3.48,1.12,0x607842)
B(-35,base+6.3,z,4.38,2+3*Math.sin(i/15*pi),3.1,0x53723a,0,0,0,ball)
}
for(let k of [-1,1])for(let i=0;i<32;i++){
let X=-35.73+k*(4.1+rand()*8),Z=-11+(rand()-.5)*19
let size=1+rand()*2.2
B(X,.15,Z,size,1.28+rand(),size*1.6,pick([0x546947,0x5b743e,0x5f6d53]),rand(),0,0,ball)
}
for(let z of [-18.54,-3.46]){
let y=track(P+(Q-P)*(z+16)/10).y
for(let k of [-1,1])B(-35.73+k*2.74,(y+1.95)/2,z,1.62,y+2.13,.49,0x918d81)
for(let j=0;j<=16;j++){let a=j*pi/16;B(-35.73+Math.cos(a)*2.02,y+1.69+Math.sin(a)*1.31,z,.39,.409,.61,0xb1ab98,0,a)}
B(-35.73,y+3.39,z,7.21,.76,.57,0x938f84)
sign('杉山隧道',-35,y+3.38,z+(z<-10?-.3:.3),1.28,.38,'#253f3f','#fff',scene,z<-10?pi:0)
}
// Island, promenade, harbour light
B(42,-.54,30,32,1,13,0xafb97e)
B(42,-.49,36.48,32,1,.36,0x8b867e)
B(41,.028,32.7,29,.12,1.6,0xbba285)
for(let i=0;i<8;i++){let X=30+3.2*i;B(X,.21,33.7,.077,.57,.077,0x484641);B(X+1.6,.46,33.7,3.2,.043,.042,0xf4f1de)}
for(let i=0;i<8;i++)B(50, .36+i*.67,32,1.8-i*.082,.69,1.8-i*.082,i===4||i===5?0xbb422c:0xf4edda,0,0,0,disk)
B(50,5.51,32,1.95,.21,1.95,0x243a46,0,0,0,disk)
B(50,6.04,32,1.03,1.03,1.03,glow,0,0,0,disk)
for(let j=0;j<8;j++)B(50+.56*Math.sin(j*pi/4),6.04,32+.56*Math.cos(j*pi/4),.046,1.04,.047,0x2c4548)
B(50,6.61,32,1.49,.21,1.49,0xb0402c,0,0,0,disk)
B(50,6.75,32,1.24,.64,1.24,0xa33527,0,0,0,ball)
for(let i=0;i<4;i++){let X=31+3.7*i;B(X,.3,38,.17,2,.17,0x51565a);B(X,.02,39,1.31,.7,3.09,pick([0xd2dad5,0xb76344,0x38718c]),0,0,0,ball);B(X,1.11,39,.052,3.5,.052,0x313c40);beam(new V(X,2.8,39),new V(X,.42,40.18),.037,white)}
for(let i=0;i<16;i++){let X=-60+rand()*10,Z=-38+rand()*44;if(Math.abs(X+55)>4&&Z>-29&&Z<2)tree(X,Z,1+rand())}
for(let i=0;i<56;i++){let X=-18-rand()*37;if(X< -25&&X> -44)continue;B(X,.3,-43-rand()*6,5,3+rand()*8,6,pick([0x446a51,0x6d8c59,0x548059]),0,0,0,ball)}
for(let row=0;row<3;row++)for(let i=0;i<5;i++){
let X=31+i*5.2,Z=-16-row*4.1
if((X<41&&row===0)||(X<36&&row===1))continue
B(X,.01,Z,4.92,.105,3.76,pick([0xa8b05f,0xb8b972,0x778d44,0xc6ae60]))
for(let j=0;j<8;j++)B(X+j*.59-2.1,.085,Z,.08,.06,3.71,0x81894b)
}
for(let i=0;i<26;i++)tree(38+rand()*17,-28-rand()*7,.7+rand()*1.7)
home(23.14,-33.3,2);home(27.3,-33.3,2)
for(let i=0;i<16;i++){let X=11+i*1.5;B(X,.04,-28.83,1.54,.12,2.06,asphalt);B(X,.12,-28.83,.91,.02,.052,white)}
for(let i=0;i<28;i++){
let X=-60+rand()*3,Z=-25+rand()*28
tree(X,Z,1.12+rand()*.68)
}
function halt(X,Z,rot,y,name,color){
let g=new T.Group();g.position.set(X,y,Z);g.rotation.y=rot;scene.add(g)
let b=(x,h,z,w,H,d,c)=>B(x,h,z,w,H,d,c,0,0,0,box,g)
b(0,.23,-1.86,16.6,.83,1.91,0x959892);b(0,.67,-1.86,16.6,.07,1.93,0xe3d8c3);b(0,.718,-1.112,16.5,.026,.149,amber)
for(let k of [-1,1]){b(7.33*k,1.03,2.25,.08,1.99,.08,inkColor);b(7.33*k,2,2.25,.35,.35,.081,amber)}
for(let j=-3;j<4;j+=2){b(j,1.52,-2.28,.13,1.82,.13,0x72523c);b(j,2.26,-1.85,.14,.12,1.86,0x795844);b(j,.89,-2.07,1.12,.17,.34,0x965d3c)}
b(0,2.42,-1.82,8.47,.17,2.15,color)
b(0,2.553,-1.82,8.42,.1,2.12,0xc8c5bc)
for(let i=-15;i<16;i++)b(i*.266,2.621,-1.82,.034,.045,2.13,color)
for(let i of [-5.4,5.4]){b(i,1.28,-2.38,.062,1.16,.072,0x333a39);b(i,1.67,-2.38,1.84,.54,.082,white);b(i,1.55,-2.38,1.83,.086,.11,color)}
for(let i of [-4.6,-2.2,1.4,3.5,5.8]){b(i,1.018,-1.59,.16,.59,.21,pick([0xe8b239,0x3e545b,0x913928]));b(i,1.416,-1.59,.16,.18,.169,0xd9b188)}
sign(name,0,2.05,-.88,2.35,.57,'#153a43','#fff',g)
}
const inkColor=0x262d33
halt(44,27,0,0,'灯 台 前',0x157c86)
halt(-57,-13,-pi/2,.64,'杉 の 森',0x85432c)

// Irrigated plots, levees and farm access lanes
const rice=[0x99b345,0xb4bf55,0xc6bd63,0x86a04c,0xb7b446]
function plot(x,z,w,d,kind='rice',across=false){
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
}
function lane(x,z,w,d){B(x,.018,z,w,.093,d,0xb2a690)}
function stream(x,z,w,d){
B(x,.02,z,w,.14,d,0x908d76);B(x,.096,z,w-.14,.03,d-.14,0x55929a)
}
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
[-48.15,-16.7,6.35,6.51,'rice'],[-48.04,-9.4,6.58,7.33,'water'],[-47.4,-2.15,5.9,6.61,'rice',1],
[-40,4.45,6.5,3.97,'veg'],[-32,16.9,5.3,4,'rice'],[-38,16.81,6,5.44,'water']
])plot(x,z,w,d,kind,flip)
lane(-21,8.98,16,.87);lane(-25.15,-1.94,6,.71);lane(23.03,3.14,13,.78)
stream(-8.9,5.61,.45,5.24);stream(16.45,6.55,.42,5.67)
stream(-40.98,-31.1,.53,9.73);lane(-47.42,-21.8,8.82,1.15);lane(-51.85,-10,.97,24)
lane(-21.8,-39.5,19,.91);lane(-12.78,-30,9.6,.99)
shed(-14.6,5.68,.87);shed(-48.92,-31.67);shed(-13.72,-29.11,.74)
greenhouse(-41.35,-24.32,2);greenhouse(-18.83,-36.2,2)
greenhouse(51.8,-8.91,2);shed(55.2,-8.6,.74)
poles(-12.77,8.7,4,5.5,0);poles(-52.43,-21,5,0,5.64);poles(17,2.66,4,5.51,0)
for(let i=0;i<12;i++)tree(-30+rand()*3,-12+rand()*9,.58+rand()*.54)
for(let x of [-45,-43])for(let z of [-24.6,-22.6])tree(x,z,.77+rand()*.3)
for(let i=0;i<10;i++)tree(18+i*.85,8.96,.42+rand()*.36)
// Edge of town: small station shopping street, local bus and pavements
function street(x,z,w,d){
B(x,.013,z,w,.148,d,0x626969)
if(w>d){for(let i=-w/2+1;i<w/2-.35;i+=1.85)B(x+i,.094,z,.82,.014,.043,white)}
else for(let i=-d/2+1;i<d/2-.4;i+=1.85)B(x,.094,z+i,.045,.014,.82,white)
}
street(-2.5,-9.97,36.58,1.85)
street(-3.01,-16.45,34.7,.96)
street(-9.1,-12.96,1.32,6.2)
street(5.89,-13.55,1.34,6.43)
street(-2.72,-3.01,21.14,1.49)
street(-5.26,-6.2,1.12,6.39)
street(1.98,-6,1.33,6.56)
street(1.06,-28.52,23.82,2.0)
street(-.8,-37.31,14.9,2.24)
street(-8.68,-33.2,1.68,8.1)
street(4.99,-32.81,1.58,7.75)
for(let x of [-17.1,-12.8,-7.13,-3.01,1.13,5.35]){
for(let z of [-8.45,-3.94]){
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
shop(2.21,5.55,0x344b55)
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
B(x+.31,h+.52,z,w*.43,.71,d*.48,0x788486)
for(let k of [-1,1])B(x-w*.29,h+.33,z+k*.44,.75,.36,.71,0xb4b5aa)
block=null
}
for(let a of [[-6.17,-13.8,3.78,3.57,4,2],[-1.97,-13.8,3.86,3.57,8,1],[2.44,-13.8,4.03,3.57,6,0],[-5.67,-33.02,3.95,4.18,5,0],[-.98,-33.02,4.65,4.81,10,1],[2.7,-33.02,2.13,4.32,4,3],[-4.8,-40.41,4.76,3.35,11,3],[1.26,-40.3,5.41,3.47,7,0],[18.5,-32.58,4.24,3.1,5,2]])tower(...a)

// River crossings and the station's northern forecourt
for(let [z,w] of [[-28.66,2.53],[-18.55,3.18],[-9.99,1.89]]){
B(12,-.087,z,8.48,.372,w,0x5f676d)
for(let x of [8,12,16])B(x,-.59,z,.41,.96,w-.28,0x9a9589)
for(let k of [-1,1]){
let Z=z+k*(w/2-.049)
B(12,.327,Z,8.34,.044,.044,0xd1cabc)
B(12,-.109,Z,8.4,.223,.18,0x47676f)
for(let i=0;i<=12;i++)B(7.87+i*.687,.2,Z,.045,.32,.045,0x8b999c)
}
for(let i=0;i<4;i++)B(8.65+i*2.08,.112,z,1.14,.013,.054,white)
}
street(20.14,-9.97,8.61,1.85)
street(17.22,-13.61,1.23,7.2)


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
for(let i=-6;i<=10;i++)for(let j=-6;j<=6;j++)if(Math.abs(i)>1||Math.abs(j)>1)B(i*62,i===-2&&j===-3?-16:-1.08,j*62,62.1,.35,62.1,0x438fa2)
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(Math.abs(i)>2||Math.abs(j)>2)B(i*40,i===-3&&j===-4?-16:-1.09,j*40,40.02,.36,40.02,0x438fa2)
B(65,-17,0,2600,1,2600,0x438fa2)
layer=4
const arch=[[47,59,41,25],[92,97,32,47],[119,144,46,31],[170,148,56,25],[231,146,54,35],[294,135,37,27],[353,125,52,41],[399,82,40,32],[351,45,52,37],[285,36,45,28],[228,30,45,31],[173,26,47,38],[121,20,55,30],[76,16,33,22]]
for(let [X,Z,W,D] of arch){
landTile(X,Z,W,D,0xa7b575)
if(X!==170){
for(let side of [-1,1]){
let Zr=Z+side*(D/2-6)
for(let u=-W/2+3;u<W/2-2;u+=4.6){
let x=X+u,z=Zr+side*2.9
if(separated(ocean,x,Zr,3.4)&&(separated(ocean,x+4.6,Zr,3.4)||separated(ocean,x-4.6,Zr,3.4)))street(x,Zr,4.61,1.56)
if(!separated(ocean,x,z,4.7))continue
if(rand()<.25)plot(x,z,4.22,3.54,'veg',0)
else {home(x,z,rand()<.55?1:2);tree(x+1.8,z-side*1.17,.68)}
}
}
for(let k=0;k<3;k++){
let u=X+W*.21-k*4,z=Z+D/2
if(!separated(ocean,u,z+3,6))continue
B(u,-.11,z+3,.94,.29,7.1,0x896c50)
B(u+1.53,-.51,z+4,1.6,1.17,4.12,0xf7efdf,0,0,0,ball)
B(u+1.53,.17,z+4,.93,.58,1.58,0xdee5d9)
B(u+1.53,.43,z+4,1,.2,1.69,0x315568)
B(u+1.53,1.17,z+4,.06,1.63,.06,0x3d4847)
}}
for(let j=0;j<48;j++){
let x=X+(rand()-.5)*W,z=Z+(rand()-.5)*D
if(X===170||Math.abs(z-Z)>D*.22)continue
if(separated(ocean,x,z,4.5)){
if(j%5===0)shed(x,z,.8)
else tree(x,z,.8+rand())
}}
for(let edge of [-1,1])for(let i=0;i<18;i++){
let x=X+edge*W*.5,z=Z+(rand()-.5)*D
if(separated(ocean,x,z,4.5))B(x,-.69,z,2+rand()*6,1.52,3+rand()*5,pick([0x8c9070,0x828564]),rand(),0,0,ball)
}
for(let i=0;i<19;i++)B(X+(rand()-.5)*W,-.52,Z+D*.5,1+rand()*3,.98,rand()*4+1,0x918775,rand(),0,0,ball)
}
function separated(path,x,z,r){
for(let j=0;j<path.N;j+=1.5){let p=path.pos(j);if((p.x-x)**2+(p.z-z)**2<r*r)return false}
return true
}
for(let i=0;i<96;i++){
let x=rand()*409,z=45+rand()*126
if((x-186)**2+(z-156)**2<26**2||arch.some(([X,Z,W,D])=>Math.abs(X-x)<W/2+8&&Math.abs(Z-z)<D/2+8)||!separated(ocean,x,z,18))continue
B(x,-2,z,15+rand()*26,6+rand()*18,14+rand()*17,pick([0x496f58,0x64855a,0x598472]),rand(),0,0,ball)
}
for(let i=0;i<1240;i++)B(rand()*410,-.888,rand()*180,.55+rand()*2,.022,.092,0x7ec3ca)
for(let [X,Z] of [[20,62],[143,163],[210,99],[122,55],[61,43],[189,118]]){
B(X,-.28,Z,4.9,1.36,1.6,0xe8dfc8,0,0,0,ball);B(X,.47,Z,1.9,.8,1.28,0xeff5ef);B(X,.64,Z,1.98,.27,1.32,glass)
B(X,1.09,Z,.68,.72,.62,0xd24c2d)
}
street(169,144,46,1.7)
for(let i=0;i<10;i++){let X=147+4.65*i;home(X,140.86,2);if(i%2)tree(X,146,.68)}
for(let j=0;j<3;j++){
let x=158+j*12
B(x,.03,163,1.89,.21,9,0x916c48)
for(let k of [-1,1]){B(x+k*2,-.09,164,1.53,.84,3.7,white,0,0,0,ball);B(x+k*2,1.43,164,.046,3.21,.046,0x584538)}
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
for(let i=0;i<10;i++){
let X=209+16*i,Z=81+17*Math.sin(i*.6)
B(X,-2,Z,28,9+rand()*12,25,0x60835c,rand(),0,0,ball)
for(let k=0;k<7;k++)B(X+rand()*20-10,-1,Z+rand()*16-8,12,8+rand()*8,13,pick([0x52764d,0x456b55]),rand(),0,0,ball)
}
layer=8
for(let i=-6;i<=-1;i++)for(let j=-4;j<=0;j++){
let X=i*42,Z=j*43;if(i===-3&&j===-4)continue
if(i===-1&&j===0)continue
landTile(X,Z,42.03,43.03,pick([0x8da667,0x91aa69,0x99ad65]))
}
for(let i=0;i<85;i++){
let X=-290+rand()*262,Z=-197-rand()*57
B(X,-2,Z,36,21+rand()*29,36,pick([0x43654b,0x516f55,0x5c7857]),rand(),0,0,ball)
}
for(let i=0;i<174;i++){
let X=-61-rand()*212,Z=25-rand()*217
if(Math.abs(X+126)<26&&Z<-135||!separated(alpine,X,Z,18))continue
B(X,-2,Z,15+rand()*17,11+rand()*27,14+rand()*21,pick([0x355b46,0x527554,0x688464]),rand(),0,0,ball)
}
for(let j=47;j<alpine.N-85;j+=1.65){
let p=alpine.pos(j),q=alpine.pos(j+.1).sub(p).normalize(),k=(rand()<.5?1:-1)*(5+rand()*10)
let X=p.x+k*q.z,Z=p.z-k*q.x
if(Math.abs(j-gorge)<21||Math.abs(j-pineM)<20||!separated(alpine,X,Z,3.6))continue
let h=2+rand()*3
B(X,h*.32,Z,.22,h*.68,.22,0x544838)
for(let t=0;t<3;t++)B(X,h*(.51+t*.19),Z,h*(.58-.11*t),h*.57,h*(.58-.11*t),[0x2f593c,0x41683c,0x598245][t],rand(),0,0,ball)
}
for(let j=0;j<4;j++)for(let i=0;i<4;i++)plot(-215+i*7,-100+j*8,6.54,7.58,j%2?'rice':'veg',i%2)
for(let i=0;i<7;i++){let X=-218,Z=-94+i*4.75;shed(X,Z,1.1);tree(X-2,Z-1,1.22)}
street(-221,-80,1.96,48)
for(let i=0;i<35;i++){let X=-171+i*2.3;B(X,.028,-43+Math.sin(i*.23)*6,3.43,.13,6.22,0x589ca9)}
for(let i=0;i<14;i++)plot(-142+i%7*7,-34+Math.floor(i/7)*8,6.76,7.5)
for(let [X,Z] of [[-118,-66],[-154,-123],[-201,-20],[-110,1]]){for(let i=-1;i<=1;i++){shed(X+4*i,Z,.96);tree(X+4*i,Z+3,1.3)}}
// The gorge is carved out of the plateau, with a river below the steel arch.
B(-126,-12,-177,43,1,60,0x287d82)
for(let i=0;i<42;i++){
let x=-151+rand()*50,z=-149+rand()*6
B(x,1,z,8+rand()*4,6+rand()*8,8,pick([0x4c6948,0x395e49,0x587851]),rand(),0,0,ball)
tree(x,z+4,1+rand())
}
for(let i=0;i<95;i++)B(-126+rand()*15-7.5,-11.48,-151-rand()*45,.06,.03,.6+rand()*3,0x87c9c2)
for(let side of [-1,1]){
B(-126+side*19,-6,-172,4.2,12,43,0x606353)
for(let j=0;j<24;j++){
let z=-151.3-j*1.82,w=3+rand()*4
B(-126+side*(17-w/2),-6.55,z,w,11.7+rand()*1.3,2.6,pick([0x737663,0x666953,0x777361]),0,0,.14*side)
B(-126+side*(13+rand()*2),-.59,z,4,2.4,4,0x577744,rand(),0,0,ball)
B(-126+side*(8+rand()*3),-11.5,z,4,3,3,0x81836e,rand(),0,0,ball)
if(Math.abs(z+162)>5){let h=rand()*9+5;B(-126+side*18,h*.14,z,9,h,7,0x435a49,rand(),0,0,ball);tree(-126+side*14,z,1.7)}
}
let prev
for(let i=-16;i<=16;i+=2){
let p=track(starts[3]+gorge+i),z=-162.73+side*1.61
let top=new V(-126-i,p.y-.47,z),archPt=new V(top.x,2.5-10*(i/16)**2,z)
beam(top,archPt,.21,0x9f3826)
if(prev){beam(prev,archPt,.51,0xc14429);beam(prev,top,.14,0xa03822)}
beam(top,top.clone().setZ(-162.73-side*1.61),.16,0x87372b)
if(i<16)beam(top,new V(top.x-2,track(starts[3]+gorge+i+2).y-.47,z),.37,0xcd472c)
if(side===1)beam(archPt,archPt.clone().setZ(z-3.22),.27,0x9b392a)
prev=archPt
}}

layer=0
for(let [m,from,to,top,lift] of [[at(2)+BEACH_SHIFT,-14.5,.2,.36,0],[A,-14.6,-5.4,.37,1],[A,11.4,14.6,.37,1]])for(let i=from;i<to;i+=.5){
let s=m+i,p=track(s),a=yaw(s),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.95)
if(lift){B(q.x,p.y+top-.12,q.z,.55,.2,2.04,0x949490,a);if(Math.abs(i%3)<.5)B(q.x,(p.y+top)/2-.2,q.z,.5,p.y+top,.5,0x91918c,a)}
else B(q.x,(p.y+top-.3)/2,q.z,.55,p.y+top+.04,2.18,0x81817b,a)
B(q.x,p.y+top-.04,q.z,.55,.1,lift?2.04:2.22,lift?0xaca99d:0xbdb9ac,a)
q.addScaledVector(n,1.04);B(q.x,p.y+top+.02,q.z,.55,.03,.17,0xf2c332,a)
}
setup(3)
for(let [m,lay] of [[starts[1]+coast.marks[4],1],[starts[3]+hills.marks[6],2]])for(let k of [-1,1])for(let i=8.3;i<16.3;i+=.5){
layer=lay;let t=m+i*k,p=track(t),a=yaw(t),n=new V(Math.sin(a),0,Math.cos(a)),q=p.clone().addScaledVector(n,-1.86)
B(q.x,p.y-.03,q.z,.55,.86,1.91,0x949490,a);B(q.x,p.y+.41,q.z,.55,.07,1.91,0xe4dbca,a)
q.addScaledVector(n,.74);B(q.x,p.y+.458,q.z,.55,.025,.15,amber,a)
}
layer=0;setup(12)
halt(171,150,0,0,'青 海 岬',0x207a9b)
halt(-227,-83,-pi/2,3.62,'白 樺 高 原',0x8a3b29)
for(let i=-7;i<8;i+=3)B(-225.15,1.66,-83+i,1.62,3.65,.58,0x89857d)
for(let [m,mask] of [[starts[1]+bayM,4],[starts[3]+pineM,8]]){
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
if(mask===8)B(q.x,p.y/2-.4,q.z,.78,p.y,.69,0x949490,a)
}
}}
layer=0
const fleet=[]
for(let n=0;n<9;n++){
let train=[],paint=[0xf38921,0x25abe3,0xcb3737,0xf5c72d,0x8267ac,0x1dac9f,0xc64d85,0x204b82,0xe89129][n]
for(let j=0;j<CARS;j++){
let car=new T.Group();car.scale.set(CAR_L,CAR_H,CAR_W);train.push(car);scene.add(car)
let part=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,0,0,0,box,car)
part(0,.36,0,4.5,.24,.58,0x363c40)
part(0,.94,0,4.81,.89,.78,n%3===2?paint:0xe2e5df)
part(0,1.43,0,4.71,.115,.71,0xbcc4c2)
for(let k of [-1,1]){
part(k*1.6,.18,0,.88,.33,.68,0x272d31)
part(k*.9,1.555,0,1.05,.15,.48,0x8f9d9f)
part(0,.795,k*.402,4.79,.158,.03,n%3===2?white:paint)
part(0,1.297,k*.402,4.79,.054,.03,n%3===2?white:paint)
for(let i=-6;i<=6;i++)part(i*.353,1.086,k*.403,i%3===0?.182:.32,.295,.035,glass)
part(2.414*k,1,0,.043,.72,.73,0x213845)
part(2.44*k,.763,0,.035,.14,.69,paint)
for(let t of [-1,1])part(2.47*k,.93,t*.262,.028,.063,.107,k>0?lit:0xe03826)
}}
fleet.push(train)
}

const terrain=[]
for(let {geo,m,parent,items,layer} of batches.values()){
let o=new T.InstancedMesh(geo,m,items.length);o.userData.masks=[];items.forEach(([matrix,col,b],i)=>{if(b){b.parts.push([o,i,matrix]);o.userData.masks[i]=b};o.setMatrixAt(i,matrix);if(col)o.setColorAt(i,col)});o.castShadow=o.receiveShadow=true;parent.add(o)
if(parent===scene){o.computeBoundingSphere();terrain.push([o,layer,o.boundingSphere.clone()]);o.frustumCulled=false}
}
batches.clear()
let mode=0,angle=0,tilt=.56,drag=null,lastNight=null
let views=el('views');views.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{mode=i;angle=0;tilt=[.56,1.12,.081,.22,.22,.1,.28][i];for(let a of views.children)a.classList.toggle('active',a===b)})
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.008;tilt=Math.min(1.48,Math.max(.07,tilt+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY]}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
const gateState={f:0,prev:performance.now()}
const lines={0:'本線',1:'灯台まわり',2:'森林まわり',3:'大周回',12:'海と高原の旅'};setup(12)
function selection(){
el('route').value=desired
el('lineInfo').textContent=active===desired?('走行中　'+lines[active]+' ／ '+window.railStops.length+'駅'):'次の分岐から '+lines[desired]
}
function changeLine(id){
let mid=wrap(x/10-5.1),i=mid>=starts[3]?3:mid>=starts[2]?2:mid>=starts[1]?1:0
let t=mid-starts[i],change=id^active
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
setup(desired);selection()
let offset=[10,4,11,11,12,15,11,11,15,15,22][i]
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
let trafficTime=0,lastTraffic=0,routeId=-1,origin=0
function second(s){let a=yaw(s);return track(s).add(new V(1.46*Math.sin(a),0,1.46*Math.cos(a)))}
function traffic(now,mid){
if(active!==routeId){measureSecond();origin=distances[Math.round(mid/L*(distances.length-1))]+74;routeId=active;trafficTime=0}
trafficTime+=Math.min(.17,(now-lastTraffic)/1000);lastTraffic=now
let count=L>1200?9:L>550?6:3,warning=false
fleet.forEach((train,i)=>{
let d=origin-trafficTime*6.1+i*outerLength/count,c=outerPosition(d)
let approach=signed(c-C)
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
let n=CARS,half=n*SP/2
let s=value/10,mid=wrap(s-5.1),lead=wrap(mid+dir*(half-.1)),now=performance.now()
let delta=signed(mid-C),warn=traffic(now,mid)||Math.abs(delta)<half+3||Math.abs(delta)<half+17&&delta*dir<0
let g=gateState,dt=Math.min(.28,(now-g.prev)/1000);g.prev=now
g.f=warn?Math.min(1,g.f+dt*.97):Math.max(0,g.f-dt*.82)
if(Math.abs(delta)<half+2)g.f=1
for(let [pole,k] of gates)pole.rotation.z=k*(1-g.f)*1.44
red.forEach((m,i)=>m.color.set((warn||g.f>0)&&Math.floor(now/340)%2===i?0xff2012:0x450e0a))
let here=locs.find(([s0])=>Math.abs(signed(mid-s0))<7.8)
let next=locs.map(([s0,name])=>[wrap((s0-mid)*dir),name]).sort((a,b)=>a[0]-b[0])[0]
el('mode').textContent=warn&&Math.abs(delta)<half+22?'踏切警報・'+(g.f>=1?'遮断中':'下降中'):here?here[1]:'次は '+next[1]
stripe.color.set(col)
cars.forEach((car,i)=>{car.visible=i<n-1||i===11;if(!car.visible)return
let u=mid+(n-1)*SP/2-(i===11?n-1:i)*SP,b1=track(u-1.67*CAR_L),b2=track(u+1.67*CAR_L);car.position.lerpVectors(b1,b2,.5);car.rotation.set(0,-Math.atan2(b2.z-b1.z,b2.x-b1.x),pitch(u),'YXZ')})
if(lastNight!==night){lastNight=night;sky.intensity=night?.65:1.65;sun.intensity=night?.28:2.15;scene.background.set(night?0x182941:0xb5dae6);scene.fog.color.set(night?0x253648:0xd5e6e3);lit.color.set(night?0xffeb95:0xffffd8)}
let target=track(mid+dir*(zoom?half-5:5.8)).add(new V(0,.94*CAR_H,0)),a=bearing(mid)-(dir>0?1.01:1.01-pi)+angle,dist=zoom?21*Math.max(1,1.05/camera.aspect):half*1.55,t=tilt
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
}}
if(mode===1){target.copy(track(mid)).setY(1);a=angle;dist=Math.max(90,140/camera.aspect)*(zoom?.5:1)}
if(mode===2){target.set(0,2.46,-24);a=pi+.37+angle;dist=zoom?10:21}
if(mode===3){target.set(CX,1,13);a=-.5+angle;dist=zoom?7:13}
if(mode===4){target.set(12,.82,13);a=-.52+angle;dist=zoom?8:16}
if(mode===6){target.set(38,2,0);a=1.05+angle;dist=zoom?12:26}
let cab=mode===5
if(cab){
camera.position.copy(track(lead+dir*.68)).add(new V(0,1.11*CAR_H,0))
target.copy(track(lead+dir*5.9)).add(new V(0,.32,0))
}else camera.position.copy(target).addScaledVector(new V(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)),dist)
scene.fog.density=mode===1?0:.0068
camera.lookAt(target);clearSight(cab?5:mode)
let overview=mode===1
for(let [mesh,mask,b] of terrain){
let enabled=mask===1?!(active&4):mask===2?!(active&8):!mask||!!(mask&active)
mesh.visible=enabled&&(overview||b.center.distanceToSquared(camera.position)<(b.radius+172)**2)
}
sun.position.set(target.x-33,46,target.z+24);sun.target.position.set(target.x,0,target.z);sun.target.updateMatrixWorld()
sun.castShadow=!overview
updateTrip(mid,dir)
renderer.render(scene,camera)
}
function resize(){let w=stage.clientWidth,h=canvas.clientHeight||420;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
stage.appendChild(canvas);resize()
try{render(100,1,false,'#88c730',false)}catch(e){canvas.remove();throw e}
el('world').style.display='none';views.style.display='flex';el('mode').textContent='3D 模型';el('guide').innerHTML='斜め後ろから全編成を追尾します。ドラッグで角度を変え、拡大で先頭車に寄れます。<br>';window.renderRail=render;new ResizeObserver(resize).observe(canvas)
