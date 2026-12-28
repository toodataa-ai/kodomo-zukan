// 建物と施設：メートル単位で設計する（原点＝敷地の中心、+z＝表の道の側、y＝地面から）
// town.js が縮尺（1m）と向きと地面の高さをかけて置く。細かい部品は C.det(1) のあいだに作り、近くでだけ表示する
export function makeFac(C){
const {T,B,box,ball,disk,lump1,coneJ,rand,pick,sign}=C
const P=(x,y,z,w,h,d,c,ry=0,geo=box,rx=0,rz=0)=>B(x,y+h/2,z,w,h,d,c,ry,rz,rx,geo)
const det=f=>{C.det(1);f();C.det(0)}
const geoOf=(pos)=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
// 屋根の形（どれも -0.5..0.5 の箱におさまる）
const tri=(a,b,c)=>[...a,...b,...c],quad=(a,b,c,d)=>[...tri(a,b,c),...tri(a,c,d)]
const GAB=geoOf([...tri([-.5,-.5,.5],[-.5,.5,0],[-.5,-.5,-.5]),...tri([.5,-.5,-.5],[.5,.5,0],[.5,-.5,.5]),...quad([-.5,-.5,.5],[.5,-.5,.5],[.5,.5,0],[-.5,.5,0]),...quad([.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,0],[.5,.5,0])])
const WEDGE=geoOf([...tri([-.5,-.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]),...tri([.5,-.5,-.5],[.5,.5,-.5],[.5,-.5,.5]),...quad([-.5,-.5,.5],[.5,-.5,.5],[.5,.5,-.5],[-.5,.5,-.5]),...quad([.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5])])
const HIPS=new Map(),hipGeo=a=>{a=Math.max(0,Math.min(.49,Math.round(a*20)/20));if(HIPS.has(a))return HIPS.get(a)
let r1=[-a,.5,0],r2=[a,.5,0],p=[[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5]],g=geoOf([...quad(p[0],p[1],r2,r1),...quad(p[2],p[3],r1,r2),...tri(p[1],p[2],r2),...tri(p[3],p[0],r1)]);HIPS.set(a,g);return g}
const BARREL=(()=>{let g=new T.CylinderGeometry(.5,.5,1,20,1,false,0,Math.PI);g.rotateZ(Math.PI/2);g.scale(1,2,1);g.translate(0,-.5,0);return g})()
const CYL=new T.CylinderGeometry(.5,.5,1,16)
// 壁にそって置く：ax='z' なら z=pl の壁（s=+1 で外が +z）、ax='x' なら x=pl の壁。u＝壁にそった位置、off＝壁から外への位置
const W=(ax,s,pl,u,y,off,wu,h,dn,c,geo=box)=>ax==='z'?P(u,y,pl+s*(off+dn/2),wu,h,dn,c,0,geo):P(pl+s*(off+dn/2),y,u,dn,h,wu,c,0,geo)
function win(ax,s,pl,u,y,w,h,o={}){const fc=o.fc??0xf2f1ec
W(ax,s,pl,u,y,-.04,w,h,.11,o.mat??C.win(o.kind))
W(ax,s,pl,u,y+h,-.04,w+.18,.09,.17,fc);W(ax,s,pl,u,y-.09,-.04,w+.18,.09,.17,fc)
W(ax,s,pl,u-w/2-.045,y,-.04,.09,h,.17,fc);W(ax,s,pl,u+w/2+.045,y,-.04,.09,h,.17,fc)
det(()=>{if(w>.95&&!o.fix)W(ax,s,pl,u+.02,y,-.04,.07,h,.15,fc)
if(o.sill!==false)W(ax,s,pl,u,y-.15,-.04,w+.3,.07,.26,o.sc??0xd6d4cc)
if(o.koshi)for(let t=-w/2+.12;t<w/2-.05;t+=.16)W(ax,s,pl,u+t,y,-.04,.045,h,.2,o.koshi)
if(o.rail){W(ax,s,pl,u,y+.85,.05,w+.1,.05,.06,o.rail);for(let t=-w/2;t<=w/2+.01;t+=.14)W(ax,s,pl,u+t,y,.06,.03,.85,.03,o.rail)}
if(o.shut){for(let k of [-1,1])W(ax,s,pl,u+k*(w/2+.32),y,-.02,.42,h,.08,o.shut)}
if(o.hood)W(ax,s,pl,u,y+h+.12,-.04,w+.4,.08,.42,o.hood)})}
function door(ax,s,pl,u,w,h,c,o={}){const fc=o.fc??0x3d3a36
W(ax,s,pl,u,0,-.04,w,h,.12,c);W(ax,s,pl,u,h,-.04,w+.2,.1,.18,fc);for(let k of [-1,1])W(ax,s,pl,u+k*(w/2+.05),0,-.04,.1,h,.18,fc)
det(()=>{W(ax,s,pl,u+w*.33,h*.47,.06,.05,.22,.06,0xc9b56a);if(o.glass)W(ax,s,pl,u,h*.55,.06,w*.3,h*.35,.03,C.win())
if(o.lamp)W(ax,s,pl,u-w/2-.35,h-.2,0,.16,.24,.16,C.LAMP)})}
// 屋根
function gable(x,z,w,d,y,rise,c,o={}){const ov=o.ov??.55,rz=o.rz,ry=rz?Math.PI/2:0,[W_,D_]=rz?[d,w]:[w,d],t=o.t??.16
if(o.wall!==false)P(x,y,z,W_,rise,D_,o.wall??0xeeeeee,ry,GAB)
let hh=D_/2+ov,a=Math.atan(rise/(D_/2)),L=hh/Math.cos(a)+.05
for(let k of [-1,1]){let cz=k*hh/2,cy=y+rise-Math.tan(a)*hh/2+t/2/Math.cos(a)
if(rz)P(x+cz,cy-t/2,z,L,t,W_+2*(o.ovg??.35),c,0,box,0,-k*a);else P(x,cy-t/2,z+cz,W_+2*(o.ovg??.35),t,L,c,0,box,k*a)
det(()=>{if(o.tile)for(let q=.35;q<L-.1;q+=.42){let zz=k*(q*Math.cos(a)),yy=y+rise-q*Math.sin(a)+t/Math.cos(a)+.01
if(rz)P(x+zz,yy,z,.06,.05,W_+2*(o.ovg??.35),o.tc??c,0,box,0,-k*a);else P(x,yy,z+zz,W_+2*(o.ovg??.35),.05,.06,o.tc??c,0,box,k*a)}
let ey=y+rise-Math.tan(a)*hh-.02;if(o.gutter!==false)rz?P(x+k*hh,ey-.12,z,.14,.12,W_+2*(o.ovg??.35),0x8e918f):P(x,ey-.12,z+k*hh,W_+2*(o.ovg??.35),.12,.14,0x8e918f)})}
rz?P(x,y+rise+t*.6,z,.3,.18,W_+2*(o.ovg??.35)+.1,o.ridge??0x4b4f52):P(x,y+rise+t*.6,z,W_+2*(o.ovg??.35)+.1,.18,.3,o.ridge??0x4b4f52)}
function hip(x,z,w,d,y,rise,c,o={}){const ov=o.ov??.6,ww=w+2*ov,dd=d+2*ov,rot=d>w,a=rot?(.5-ww/2/dd):(.5-dd/2/ww)
P(x,y-.14,z,ww,.16,dd,o.soffit??0x5b5d5e)
P(x,y,z,rot?dd:ww,rise,rot?ww:dd,c,rot?Math.PI/2:0,hipGeo(a))
det(()=>{let rl=Math.max(.1,(rot?dd:ww)-(rot?ww:dd)),sh=(rot?ww:dd)/2,hl=Math.hypot(sh*Math.SQRT2,rise),tl=-Math.atan(rise/(sh*Math.SQRT2))
for(let a of [-1,1])for(let b of [-1,1]){let sx=rot?0:a*rl/2,sz=rot?b*rl/2:0;P(x+sx+a*sh/2,y+rise/2-.08,z+sz+b*sh/2,hl,.14,.2,o.ridge??0x3f4346,-Math.atan2(b,a),box,0,tl)}
rot?P(x,y+rise-.04,z,.24,.14,rl,o.ridge??0x3f4346):P(x,y+rise-.04,z,rl,.14,.24,o.ridge??0x3f4346)
for(let k of [-1,1])rot?P(x+k*ww/2,y-.26,z,.13,.12,dd,0x8e918f):P(x,y-.26,z+k*dd/2,ww,.12,.13,0x8e918f)})}
function shed(x,z,w,d,y,rise,c,o={}){const ov=o.ov??.45
P(x,y,z,w,rise,d,o.wall??0xeeeeee,0,WEDGE)
let a=Math.atan(rise/d),L=(d+2*ov)/Math.cos(a),t=.16
P(x,y+rise/2+t/2/Math.cos(a),z,w+2*ov,t,L,c,0,box,a)
det(()=>{if(o.solar)for(let i=0;i<o.solar;i++)for(let j=0;j<2;j++)P(x-w/2+.9+i*1.05,y+rise/2+.2+(j-.5)*Math.sin(a)*1.7*-1,z+(j-.5)*1.7*Math.cos(a)*-1,1,.06,1.6,C.SOLAR,0,box,a)})}
function parapet(x,y,z,w,d,c,h=.5){for(let k of [-1,1]){P(x,y,z+k*(d/2-.08),w,h,.16,c);P(x+k*(w/2-.08),y,z,.16,h,d,c)}
det(()=>{for(let k of [-1,1]){P(x,y+h,z+k*(d/2-.08),w+.04,.06,.24,0xb9bab5);P(x+k*(w/2-.08),y+h,z,.24,.06,d,0xb9bab5)}})}
function fence(x0,z0,x1,z1,h,c,o={}){let L=Math.hypot(x1-x0,z1-z0),ry=-Math.atan2(z1-z0,x1-x0),cx=(x0+x1)/2,cz=(z0+z1)/2
if(o.solid){P(cx,0,cz,L,h,o.t??.15,c,ry);det(()=>P(cx,h,cz,L+.05,.06,(o.t??.15)+.08,o.cap??0xa9aaa5,ry));return}
P(cx,h-.06,cz,L,.06,.05,c,ry);P(cx,.08,cz,L,.06,.05,c,ry)
det(()=>{let n=Math.max(1,Math.round(L/(o.step??.18)));for(let i=0;i<=n;i++){let t=i/n;P(x0+(x1-x0)*t,0,z0+(z1-z0)*t,.04,h,.04,c)}})
for(let t=0;t<=L+.01;t+=2.5){let f=Math.min(1,t/L);P(x0+(x1-x0)*f,0,z0+(z1-z0)*f,.08,h+.05,.08,c)}}
function tree(x,z,h,o={}){const k=o.kind??(rand()<.3?'c':'b'),g=pick([0x4f7a3a,0x5c8a40,0x456f35,0x6b9446])
P(x,0,z,.16*h/4,h*.45,.16*h/4,0x6b4f3a)
if(k==='c'){P(x,h*.25,z,h*.5,h*.8,h*.5,g,rand()*3,coneJ)}else{P(x,h*.4,z,h*.55,h*.5,h*.55,g,rand()*3,lump1);P(x+h*.12,h*.55,z-h*.08,h*.4,h*.4,h*.4,g,rand()*3,lump1)}}
function shrub(x,z,w,d,h=.7,c){P(x,0,z,w,h,d,c??pick([0x4c7a38,0x5a8a42,0x3f6b33]),0,lump1)}
function people(x,z,n,sp=1.2){det(()=>{for(let i=0;i<n;i++){let px=x+(rand()-.5)*sp*2,pz=z+(rand()-.5)*sp,c=pick([0xc8473a,0x2f5d8a,0xe8c451,0xf2efe8,0x5a8f4e,0x8a5aa6])
P(px,0,pz,.32,.8,.24,0x34404c);P(px,.8,pz,.42,.62,.28,c);P(px,1.42,pz,.26,.26,.26,0xe7b796,0,ball);P(px,1.56,pz,.27,.14,.27,0x2d2420,0,ball)}})}
// 車：長さ方向が x（ry で向きを変える）
function vehicle(x,z,ry,kind='car',col){const c=Math.cos(ry),s=Math.sin(ry),Q=(dx,y,dz,w,h,d,cc,geo=box,rx=0)=>P(x+dx*c+dz*s,y,z-dx*s+dz*c,w,h,d,cc,ry,geo,rx)
const wheel=(dx,dz,r=.66)=>{Q(dx,r/2-.12,dz,r,.24,r,0x222426,CYL,Math.PI/2);det(()=>Q(dx,r/2-.07,dz+Math.sign(dz)*.07,r*.55,.12,r*.55,0xb9bdbf,CYL,Math.PI/2))}
if(kind==='car'){col=col??pick([0xf2f2f0,0xc9cfd3,0x2c3e57,0x9b2b2b,0x3a3d42,0xd8d2c4,0x5a7a8c]);Q(0,.3,0,4.3,.55,1.7,col);Q(1.45,.85,0,1.3,.1,1.62,col,box,0);Q(-.3,.85,0,2.3,.5,1.5,col);Q(-.3,1.35,0,2.2,.09,1.5,col);for(let sd of [-1,1])Q(-.3,.92,sd*.76,2.05,.36,.04,C.GLASSM);Q(.86,.9,0,.06,.38,1.36,C.GLASSM);Q(-1.46,.92,0,.06,.32,1.3,C.GLASSM);det(()=>{for(let sd of [-1,1])Q(-.3,.92,sd*.78,.08,.38,.02,col);Q(2.16,.35,0,.06,.22,1.3,0x2a2c2e);Q(-2.16,.35,0,.06,.2,1.5,0x3a3c3e)})
for(let a of [-1.4,1.35])for(let b of [-.78,.78])wheel(a,b,.62)
det(()=>{for(let b of [-.55,.55]){Q(2.16,.6,b,.04,.14,.3,C.HEAD);Q(-2.16,.62,b,.04,.14,.28,C.TAIL)};Q(-.25,.88,0,.06,.56,1.6,col)})}
else if(kind==='kei'){col=col??pick([0xf2f2f0,0xe9d8a6,0xb8d4e0,0xd96a6a]);Q(0,.28,0,3.4,.6,1.48,col);Q(-.1,.88,0,2.4,.7,1.4,C.GLASSM);Q(-.1,1.58,0,2.3,.08,1.42,col);for(let a of [-1.1,1.1])for(let b of [-.68,.68])wheel(a,b,.56)}
else if(kind==='truck'){col=col??0xf2f2f0;Q(2.3,.4,0,1.7,1.7,2,0x2f6aa5);Q(2.95,1.3,0,.1,.7,1.8,C.GLASSM);Q(-.9,.45,0,4.7,2.3,2.1,col);for(let a of [-2.2,-1.3,2.3])for(let b of [-.85,.85])wheel(a,b,.8)}
else if(kind==='pump'||kind==='ladder'){const R=0xc8241e,K=0x3a3d40
// 運転台：大きな前窓・横窓・バンパー・グリル・ライト・ミラー・屋根の赤色灯
Q(3.1,.45,0,1.9,1.95,2.3,R);Q(4.07,1.72,0,.06,.78,2.08,C.GLASSM);Q(4.08,1.72,0,.07,.78,.06,K);Q(4.1,.5,0,.2,.32,2.36,0x9a9d9a);Q(4.07,.98,0,.05,.38,1.3,K)
for(let b of [-1,1]){Q(3.35,1.78,b*1.16,1.15,.62,.04,C.GLASSM);Q(4.2,1.7,b*1.28,.08,.42,.08,K);Q(4.1,.98,b*.85,.06,.2,.3,C.HEAD)}
Q(3.15,2.45,0,.55,.16,1.9,C.RED);det(()=>{for(let b of [-1,1]){Q(2.55,1.2,b*1.16,.03,1.4,.04,0x9e1a16);Q(3.1,.3,b*1.0,1.2,.06,.3,K)}})
Q(-.85,.45,0,5.6,1.6,2.3,R);Q(-.85,.85,0,5.62,.12,2.34,0xf2f2f0);Q(-.85,2.05,0,5.6,.08,2.3,0xb9bdbf)
// 後ろの箱：まき上げシャッターの扉・ホースの巻き取り・泥よけ
det(()=>{for(let b of [-1,1]){for(let a of [-2.9,-1.5,-.1,1.3]){Q(a,1.5,b*1.16,1.3,.95,.03,0xb51f1a);for(let y=1.1;y<1.95;y+=.17)Q(a,y,b*1.175,1.22,.02,.02,0x9e1a16)}for(let a of [-2.1,3.1])Q(a,1.02,b*1.05,1.3,.07,.34,K)}
Q(-3.66,1.2,0,.06,1.3,2.1,0xb51f1a);Q(-3.7,1.3,0,.1,.5,.5,0xd9dcdc,CYL,Math.PI/2)})
for(let a of [-2.6,-1.6,3.1])for(let b of [-.95,.95])wheel(a,b,.9)
if(kind==='ladder'){Q(-.6,2.1,0,1.2,.7,1.2,0xc9cccc,CYL);for(let b of [-.38,.38])Q(.2,2.85,b,7.6,.12,.1,0xd9dcdc);det(()=>{for(let t=-3.4;t<=3.8;t+=.4)Q(.2,2.85,0,.05,.05,.76,0xd9dcdc)})}
else det(()=>{Q(-.85,2.15,0,4,.18,.18,0xd9dcdc);Q(-2.9,2.2,.6,.5,.3,.5,0x6e7478)})}
else if(kind==='amb'){Q(0,.4,0,5.2,2.1,1.95,0xf4f4f2);Q(2.2,1.3,0,.9,.7,1.9,C.GLASSM);Q(0,1.05,0,5.24,.18,1.99,0xd8392e);Q(.7,2.5,0,.9,.14,.35,C.RED);for(let a of [-1.6,1.7])for(let b of [-.82,.82])wheel(a,b,.72)}
else if(kind==='police'){Q(0,.28,0,4.6,.64,1.75,0x1d1f22);Q(0,.62,0,4.62,.3,1.77,0xf4f4f2);Q(-.2,.92,0,2.4,.56,1.6,C.GLASSM);Q(-.2,1.48,0,2.2,.08,1.55,0xf4f4f2);Q(-.2,1.56,0,1.1,.16,.3,C.RED);for(let a of [-1.45,1.45])for(let b of [-.8,.8])wheel(a,b,.64)}}
function bike(x,z,ry,c=0xf2f2f0){det(()=>{const co=Math.cos(ry),s=Math.sin(ry);for(let k of [-.48,.48])P(x+k*co,0,z-k*s,.62,.62,.04,0x2a2c2e,ry,CYL,Math.PI/2);P(x,.5,z,1,.05,.05,c,ry);P(x+.4*co,.55,z-.4*s,.05,.45,.05,c,ry)})}
function vending(x,z,ry){P(x,0,z,1,1.85,.8,C.VEND,ry);det(()=>{let c=Math.cos(ry),s=Math.sin(ry);P(x+.41*s,.9,z+.41*c,.84,.7,.03,C.win('shop'),ry);P(x+.41*s,.3,z+.41*c,.5,.16,.04,0x333333,ry)})}
function acUnit(x,y,z,ry=0){det(()=>{P(x,y,z,.8,.6,.3,0xe4e4de,ry);P(x,y+.1,z,.4,.4,.32,0x9a9d9a,ry,CYL,Math.PI/2)})}
function lightPole(x,z,h=5){P(x,0,z,.14,h,.14,0x6b7175);P(x,h,z,.5,.12,.22,0x6b7175);P(x,h-.08,z,.36,.06,.16,C.LAMP)}
function parking(x0,z0,n,dz,ddx=2.5,stopSide=1,cars=.6){for(let i=0;i<=n;i++)P(x0+i*ddx,0,z0,.12,.03,dz,0xf4f4f0);for(let i=0;i<n;i++){let cx=x0+(i+.5)*ddx;det(()=>P(cx,0,z0+stopSide*(dz/2-.5),1.4,.12,.18,0xd9d6cc));if(rand()<cars)vehicle(cx,z0,Math.PI/2*(stopSide>0?-1:1),rand()<.25?'kei':'car')}}
const conc=0xc9c6bd,ground=0xbfb9ab,asph=0x5d6266
// ① 戸建て住宅：style＝wa（和風）yo（洋風）mo（現代）old（昔ながら）hira（平屋）san（3階建て）mise（店舗併用）
function house(o={}){const st=o.style??pick(['wa','yo','mo','old','hira','yo','mo','san']),LW=o.lw??10,LD=o.ld??14
const R=(a)=>a[Math.floor(rand()*a.length)]
let wall=st==='wa'?R([0xeee6d4,0xe9e2d2,0xf1ebdc]):st==='old'?C.pat('siding',R([0x7a5a41,0x6c4e38,0x8a6a4c])):st==='mo'?(rand()<.5?C.pat('panel',R([0xf4f4f2,0x3d4042,0xe6e4de,0x55595c])):R([0xf4f4f2,0x3d4042,0xe6e4de])):st==='san'?C.pat('tile',R([0xd9d4c8,0xf0eee8,0x8c8f8c,0xb7a48a])):rand()<.25?C.pat('brick',R([0xb06a4f,0x9c5c45,0xc48a6a])):C.pat('siding',R([0xf2ead9,0xe8dcc4,0xf4efe6,0xd9e2e4,0xeadfcf,0xc9d6c4]))
let roofC=C.pat('kawara',st==='wa'||st==='old'||st==='hira'?R([0x4a5560,0x555a5f,0x5f656a,0x3f4a54]):st==='yo'?R([0x9a5a40,0x7b4a38,0x4d6476,0x5d6a53,0xac6b4b]):R([0x3a3d40,0x55595c,0x6c7073]))
// 小さい敷地（cmp）：家を敷地のまん中に寄せ、駐車場はつくらない
const cmp=LD<12,fl=st==='hira'?1:st==='san'?3:st==='mise'?2:2,FH=2.85,Wd=Math.min(st==='san'?6.4:st==='hira'?8.6:o.w??(7+rand()*1.3),cmp?LW-1.8:99),Dd=Math.min(st==='hira'?7.4:st==='san'?8.4:7.2+rand()*.8,cmp?LD-2.8:99)
const hx=cmp?0:st==='san'?(rand()<.5?-1.2:1.2):(rand()<.5?-.9:.9),hz=-LD/2+Dd/2+(cmp?.8:1.4),H=.45+fl*FH,front=hz+Dd/2,back=hz-Dd/2,L=hx-Wd/2,Rr=hx+Wd/2
// 敷地：庭・塀・門・アプローチ・駐車場
P(0,0,0,LW,.05,LD,st==='wa'?0x8fa66a:0x93b06b)
const parkX=cmp?LW/2+1.7:hx>0?-LW/2+1.7:LW/2-1.7
if(!cmp){P(parkX,0,LD/2-3.1,3.2,.07,6,conc);det(()=>{for(let t=-2.4;t<=2.4;t+=1.2)P(parkX,.06,LD/2-3.1+t,3.1,.015,.04,0xb3b0a8)})}
let wallC=st==='wa'?0xd8d2c2:R([0xc9c6bd,0xb9b5ab,0xd6d0c4])
for(let k of [-1,1])fence(k*LW/2-k*.1,-LD/2+.1,k*LW/2-k*.1,LD/2-.1,st==='wa'?1.6:1.1,wallC,{solid:true,cap:st==='wa'?0x3b4550:0xa9aaa5})
fence(-LW/2+.1,-LD/2+.1,LW/2-.1,-LD/2+.1,st==='wa'?1.6:1.1,wallC,{solid:true,cap:st==='wa'?0x3b4550:0xa9aaa5})
const gateX=cmp?(rand()<.5?-1.6:1.6):hx,gw=1.3,fz=LD/2-.12
if(st==='wa'){fence(-LW/2+.1,fz,Math.min(parkX,gateX)-gw/2+(parkX<gateX?-1.7:0)+(parkX<gateX?0:0),fz,1.6,wallC,{solid:true,cap:0x3b4550})
let a1=parkX<gateX?parkX+1.7:gateX+gw/2,b1=parkX<gateX?gateX-gw/2:parkX-1.7;if(b1-a1>.2)fence(a1,fz,b1,fz,1.6,wallC,{solid:true,cap:0x3b4550})
let a2=parkX<gateX?gateX+gw/2:parkX+1.7;if(LW/2-.1-a2>.2)fence(a2,fz,LW/2-.1,fz,1.6,wallC,{solid:true,cap:0x3b4550})
for(let k of [-1,1])P(gateX+k*(gw/2+.12),0,fz,.24,2.2,.24,0x6e4c33);P(gateX,2.2,fz,gw+1,.12,1,0x3b4550);P(gateX,2.32,fz,gw+.6,.18,.5,0x3b4550,0,GAB)}
else{let segs=parkX<gateX?[[parkX+1.7,gateX-gw/2],[gateX+gw/2,LW/2-.1]]:[[-LW/2+.1,gateX-gw/2],[gateX+gw/2,parkX-1.7]],hedge=rand()<.5
for(let [a,b] of segs)if(b-a>.3){if(hedge){P((a+b)/2,0,fz-.05,b-a,.5,.3,conc);shrub((a+b)/2,fz-.1,b-a,.55,.75)}else{P((a+b)/2,0,fz,b-a,.55,.2,wallC);fence(a,fz,b,fz,1.15,st==='mo'?0x3d4042:0xe9e9e4,{step:.14})}}
let pc=st==='mo'?0x3d4042:R([0xb7a48a,0xd8d0c0,0x9c8d7a]);for(let k of [-1,1])P(gateX+k*(gw/2+.2),0,fz,.4,1.3,.4,pc)}
det(()=>{let px=gateX+gw/2+.2+(st==='wa'?-.1:0);P(px,.7,fz+.21,.3,.36,.06,0xe8e4da);P(px,1.05,fz+.21,.28,.16,.03,0x8a7a5a);P(px,1.32,fz,.18,.14,.18,C.LAMP)
for(let t=fz-.8;t>front+.3;t-=.75)P(gateX+(rand()-.5)*.1,0,t,.75,.06,.5,st==='wa'?0x9b958a:0xd5cdbd)})
// 物置・室外機・庭木・花壇
if(!cmp){P(hx>0?-LW/2+1:LW/2-1,0,-LD/2+.8,1.6,1.9,1,R([0xd9d6cc,0xb8c4c4,0xc9bfa9]));det(()=>P(hx>0?-LW/2+1:LW/2-1,1.9,-LD/2+.8,1.7,.08,1.1,0x6b6f70))}
if(cmp){let tx=gateX>0?-LW/2+1:LW/2-1;if(st==='wa'){P(tx,0,LD/2-1.1,.16,1,.16,0x6b4f3a);P(tx,1,LD/2-1.1,1.4,.6,1.2,0x3f6b33,.5,lump1)}else tree(tx,LD/2-1.1,2.4+rand())}
else if(st==='wa'){P(hx<0?LW/2-1.6:-LW/2+1.6,0,-LD/2+1.6,.2,1.2,.2,0x6b4f3a);P(hx<0?LW/2-1.6:-LW/2+1.6,1.2,-LD/2+1.6,2.2,.6,1.6,0x3f6b33,.5,lump1);P(hx<0?LW/2-2:-LW/2+2,1.6,-LD/2+1.9,1.6,.5,1.2,0x456f35,1.2,lump1)
det(()=>{for(let i=0;i<5;i++)P(hx<0?LW/2-1.2-rand()*2.5:-LW/2+1.2+rand()*2.5,0,front+.6+rand()*1.2,.5,.3,.4,0x9b968a,rand()*3,lump1)})}
else{tree(hx<0?LW/2-1.3:-LW/2+1.3,-LD/2+1.6,3.2+rand()*1.2);det(()=>{P(hx,0,front+1.2,Wd*.7,.25,.6,0x8a6a4c);for(let i=0;i<6;i++)P(hx-Wd*.33+i*Wd*.13,.25,front+1.2,.18,.18,.18,pick([0xd94f6a,0xf2c230,0xf4f0f2,0xa25bc8,0x5b8ad9]),0,ball)})}
// 本体
P(hx,0,hz,Wd+.08,.45,Dd+.08,0xbdb9ae)
if(st==='san'){P(hx,.45,hz,Wd,H-.45,Dd,wall)}
else if(st==='mise'){P(hx,.45,hz,Wd,FH,Dd,0xe6e2da);P(hx,.45+FH,hz,Wd,FH,Dd,wall)}
else for(let f=0;f<fl;f++)P(hx,.45+f*FH,hz,f&&st==='yo'?Wd:Wd,FH,f&&st==='old'?Dd-.6:Dd,wall)
if(fl>1)P(hx,.45+FH-.1,hz,Wd+.12,.18,Dd+.12,st==='mo'?0x2e3133:st==='old'?0x5a4030:0xe0dcd2)
det(()=>{if(st==='old')for(let y=.6;y<H-.1;y+=.32)for(let k of [-1,1])P(hx,y,hz+k*Dd/2,Wd+.03,.04,.04,0x5a4030)
if(st==='wa')for(let k of [-1,1])P(hx,.45,hz+k*(Dd/2+.01),Wd,.9,.04,0x5a4535)
for(let [cx,cz] of [[L,front],[Rr,front],[L,back],[Rr,back]])P(cx,.2,cz,.1,H-.2,.1,0x8e918f)})
// 屋根
const top=.45+fl*FH
if(st==='wa'||st==='hira')hip(hx,hz,Wd,Dd,top,st==='hira'?2:2.2,roofC,{ov:.75})
else if(st==='old')gable(hx,hz,Wd,Dd,top,1.9,roofC,{ov:.6,wall,tc:0x2f3840})
else if(st==='yo')gable(hx,hz,Wd,Dd,top,2.1,roofC,{rz:true,wall,ov:.45})
else if(st==='mo'){if(rand()<.5){shed(hx,hz,Wd,Dd,top,1.3,0x3a3d40,{wall,solar:4})}else{P(hx,top,hz,Wd+.3,.3,Dd+.3,0x3a3d40);parapet(hx,top+.3,hz,Wd+.3,Dd+.3,wall,.4)}}
else{P(hx,top,hz,Wd+.2,.25,Dd+.2,0x6c7073);parapet(hx,top+.25,hz,Wd+.2,Dd+.2,wall,.6);det(()=>{P(hx-Wd/4,top+.25,hz-Dd/4,.9,1.1,.9,0xd6d6d0,0,CYL);fence(hx-Wd/2+.3,hz+Dd/2-.3,hx+Wd/2-.3,hz+Dd/2-.3,1,0x9a9d9a)})}
// 表：玄関・窓・ベランダ
const kz=C.winKind??'home',fcol=st==='wa'||st==='old'?0x5a4535:st==='mo'?0x2e3133:0xf4f4f0
let doorU=st==='san'?hx+Wd/2-1.1:hx+(hx>0?-Wd/2+1.1:Wd/2-1.1)
if(st==='san'){P(hx-.9,.45,front-.05,3.2,2.4,.1,0x8e918f);det(()=>{for(let y=.6;y<2.8;y+=.18)P(hx-.9,y,front+.01,3.1,.04,.04,0x7a7d7b)});P(hx-.9,0,front+1.2,3.2,.08,2.4,conc)}
P(doorU,0,front+.6,1.6,.45,1.2,st==='wa'?0x9b958a:0xcfc9bd);det(()=>P(doorU,0,front+1.35,1.2,.22,.4,0xcfc9bd))
door('z',1,front,doorU,.95,2.1,st==='wa'?0x7a5a3a:st==='mo'?0x3d4042:R([0x7a5236,0x8c6a4a,0xf2efe6,0x4a5a6a]),{fc:fcol,glass:st==='wa',lamp:true})
P(doorU,2.75,front+.55,1.8,.12,1.1,st==='mo'?0x2e3133:st==='wa'?0x3b4550:0xe8e6e0)
if(st==='mise'){P(hx,.45,front+.01,Wd-.4,2.3,.12,C.win('shop'));P(hx,2.85,front+.9,Wd+.2,.1,1.8,R([0xc8483a,0x2f7d5b,0x3a6aa5]),0,box,-.25);sign(o.shopName??pick(['やおや','パン','くすり','さかな','おもちゃ']),hx,3.2+.0,front+.07,Wd*.7,.6,'#f4efe2','#7a2a1a')}
else{let u0=st==='san'?hx+.9:hx+(hx>0?Wd/2-2:-Wd/2+2),bw=st==='mo'?2.8:2.2;win('z',1,front,u0,st==='san'?3.4:.9,bw,1.85,{fc:fcol,kind:kz,koshi:st==='wa'||st==='old'?0x5a4535:0,shut:st==='yo'&&rand()<.5?0x5a6b4a:0})}
for(let f=1;f<fl;f++){let y=.45+f*FH+.8
if(st==='yo'||st==='mo'||(st==='san'&&f===1)){let bw=Wd*.6,bu=hx+(hx>0?Wd*.15:-Wd*.15);P(bu,y-.85,front+.55,bw,.15,1.1,st==='mo'?0x3d4042:0xe8e6e0);let rc=st==='mo'?0x3d4042:0xf4f4f0
if(st==='mo')P(bu,y-.7,front+1.08,bw,1,.06,C.GLASSM);else{P(bu,y-.7+.95,front+1.08,bw,.06,.08,rc);det(()=>{for(let t=-bw/2;t<=bw/2+.01;t+=.13)P(bu+t,y-.7,front+1.08,.03,.95,.03,rc)})}
win('z',1,front,bu,y-.75,1.8,1.95,{fc:fcol,kind:kz,sill:false});if(rand()<.35)det(()=>{for(let i=0;i<4;i++)P(bu-.6+i*.35,y+.5,front+.6,.28,.5,.03,pick([0xffffff,0xf2c6c6,0xbcd5ee,0xf6e7a8]))})}
else win('z',1,front,hx-Wd*.2,y,1.4,1.1,{fc:fcol,kind:kz,koshi:st==='wa'||st==='old'?0x5a4535:0,rail:st==='wa'?0x5a4535:0})
win('z',1,front,hx+(st==='san'?-Wd*.28:Wd*.28),y+.3,.9,.8,{fc:fcol,kind:kz})}
// 横と裏
for(let f=0;f<fl;f++){let y=.45+f*FH+.9
for(let k of [-1,1]){win('x',k,hx+k*Wd/2,hz+Dd*.18,y,.85,1,{fc:fcol,kind:kz,koshi:st==='wa'?0x5a4535:0});if(Dd>7.5)win('x',k,hx+k*Wd/2,hz-Dd*.25,y+.3,.6,.6,{fc:fcol,kind:kz})}
win('z',-1,back,hx-Wd*.25,y,1.5,1.1,{fc:fcol,kind:kz});win('z',-1,back,hx+Wd*.28,y+.35,.6,.6,{fc:fcol,kind:kz})}
acUnit(hx+(hx>0?Wd/2+.35:-Wd/2-.35),0,hz+1,Math.PI/2);acUnit(hx-Wd*.1,0,back-.3)
det(()=>{P(hx+(hx>0?Wd/2+.12:-Wd/2-.12),.8,hz-1.5,.08,.5,.35,0xe2e2dc);P(hx+(hx>0?Wd/2+.12:-Wd/2-.12),1.4,hz-1.5,.06,.4,.3,0x9a9d9a)})
if(!cmp&&rand()<.7&&st!=='san')vehicle(parkX,LD/2-3.3,Math.PI/2,rand()<.35?'kei':'car')
if(!cmp&&st==='mo'&&rand()<.6){for(let a of [-1,1])for(let b of [-1,1])P(parkX+a*1.45,0,LD/2-3.1+b*2.6,.1,2.3,.1,0x9a9d9a);P(parkX,2.3,LD/2-3.1,3.3,.12,6,0xc9ced0)}
if(rand()<.5)bike(hx+(hx>0?-Wd/2-.6:Wd/2+.6),front+.4,Math.PI/2,pick([0xd94f4f,0x3a6aa5,0xf2f2f0]))
return {h:top+2}}
// ② マンション
function mansion(o={}){const n=o.units??5,fl=o.fl??5,FH=3,U=4.2,Wd=n*U+1.4,Dd=9.5,H=fl*FH+.5,z0=-1.2,front=z0+Dd/2,back=z0-Dd/2
const wall=C.pat('tile',pick([0xefe9dc,0xe4dccc,0xd9d2c4,0xf2efe8,0xc8b8a0])),acc=pick([0x8a6a52,0x6e7a80,0xb8a07c,0x5d6b70]),rail=pick([0xf2f2ee,0x8e979a,0x5d6466]),LW=Wd+6,LD=Dd+12
P(0,0,0,LW,.05,LD,0x8fa66a)
P(0,0,z0,Wd+.1,.5,Dd+.1,0xbdb9ae);P(0,.5,z0,Wd,H-.5,Dd,wall)
for(let k of [-1,1])P(k*(Wd/2-.4),.5,z0,.9,H-.5,Dd+.2,acc)
// 裏（南）：バルコニー・隔て板・掃き出し窓・室外機・洗濯物
for(let f=0;f<fl;f++){let y=.5+f*FH
P(0,y+FH-.25,back-.7,Wd-1.6,.18,1.4,wall)
if(f>0||true){P(0,y,back-1.37,Wd-1.6,1.1,.1,f%2?wall:0xd9d6cc);det(()=>P(0,y+1.1,back-1.37,Wd-1.5,.07,.16,rail))}
for(let i=0;i<n;i++){let u=-Wd/2+.7+U/2+i*U
win('z',-1,back,u-.5,y+.15,2.3,2.1,{fc:0xd9d9d4,sill:false,kind:'apt'});win('z',-1,back,u+1.5,y+.9,.7,1.1,{fc:0xd9d9d4,kind:'apt'})
if(i<n-1)P(u+U/2,y,back-.7,.06,2.6,1.3,0xe8ecea)
acUnit(u+1.4,y+.05,back-1,0)
if(rand()<.3)det(()=>{for(let t=0;t<4;t++)P(u-1.2+t*.45,y+1.3,back-.6,.36,.6,.03,pick([0xffffff,0xf2c6c6,0xbcd5ee,0xf6e7a8,0xd5e8c8]))})}}
// 表（北・道の側）：外廊下・玄関ドア・外階段・エントランス
for(let f=1;f<fl;f++){let y=.5+f*FH;P(0,y-.15,front+.7,Wd-1.6,.2,1.4,0xcfcac0);P(0,y+.05,front+1.35,Wd-1.6,1.05,.12,wall);det(()=>P(0,y+1.1,front+1.35,Wd-1.5,.07,.18,rail))
for(let i=0;i<n;i++){let u=-Wd/2+.7+U/2+i*U;door('z',1,front,u-1.1,.9,2.05,pick([0x6e5a48,0x8a7058,0x5d6b70]),{fc:0x8e918f});win('z',1,front,u+.8,y+1.1,1.1,.8,{fc:0xd9d9d4,kind:'apt',sill:false});det(()=>P(u-1.7,y+1.4,front+.03,.3,.4,.06,0xe8e4da))}}
// 1階：エントランス（ガラス・ひさし・集合ポスト）、住戸
let ex=-Wd/2+3.2;P(ex,.5,front+.01,3.2,2.5,.12,C.win('shop'));P(ex,3,front+1,4,.18,2.2,acc);for(let k of [-1,1])P(ex+k*1.8,0,front+1.9,.16,3,.16,acc)
P(ex,0,front+1.4,3.6,.5,2,0xd0ccc2);det(()=>{P(ex,.5,front+2.6,2.4,.25,.8,0xd0ccc2);for(let k of [-1,1])P(ex+k*1.35,.5,front+1,.06,.9,1.6,0x9a9d9a);P(ex+2.3,.5,front+.05,1.3,1.2,.3,0xb9bdbf);for(let i=0;i<3;i++)for(let j=0;j<4;j++)P(ex+1.85+j*.3,.6+i*.35,front+.21,.24,.28,.02,0x8e918f)})
sign(o.name??pick(['グランメゾン','パークハイツ','サンコート','リバーサイド']),ex,3.3,front+2.12,2.6,.45,'#3a3e40','#f4efe2')
for(let i=1;i<n;i++){let u=-Wd/2+.7+U/2+i*U;win('z',1,front,u,1.6,1.4,1,{fc:0xd9d9d4,kind:'apt',rail:rail})}
// 外階段
let sx=Wd/2+1.3;P(sx,0,z0+Dd/2-1.6,2.6,H+.9,3.2,0xd6d2c8);det(()=>{for(let f=0;f<fl;f++){P(sx+1.31,.5+f*FH+1.2,z0+Dd/2-1.6,.04,.08,3.2,rail);for(let t=0;t<6;t++)P(sx+1.31,.5+f*FH+.2+t*.45,z0+Dd/2-3.05+t*.5,.04,.06,.9,0x9a9d9a)}})
for(let f=0;f<fl;f++)P(sx+1.3,.5+f*FH+.1,z0+Dd/2-1.6,.08,1.1,2.9,f%2?0xc9c5bb:0xbdb9ae)
// 横の窓
for(let f=0;f<fl;f++)for(let k of [-1])win('x',k,k*Wd/2,z0,.5+f*FH+1,.8,1,{fc:0xd9d9d4,kind:'apt'})
// 屋上
parapet(0,H,z0,Wd,Dd,wall,.7);P(0,H,z0,Wd-.3,.05,Dd-.3,0x9c9a92)
P(-Wd/2+4,H,z0-1,3.2,2.6,3,wall);P(-Wd/2+4,H+2.6,z0-1,3.5,.2,3.3,0x9c9a92);door('z',1,z0+.5,-Wd/2+4,.9,2,0x8e918f)
P(Wd/2-4.5,H,z0+1,2.6,.6,2.6,0x8e918f);P(Wd/2-4.5,H+.6,z0+1,2.2,1.8,2.2,0xd6d6d0,0,CYL)
det(()=>{for(let i=0;i<n;i++)P(-Wd/2+7+i*1.4,H,z0+Dd/2-1.4,1,.6,.5,0xe4e4de);P(Wd/2-2,H+.6,z0-2,.06,3,.06,0x8e918f);P(Wd/2-2,H+3,z0-2,1.3,.06,.06,0x8e918f)})
// 駐輪場・ゴミ置き場・植栽・駐車場
let bx=Wd/2-3.5;P(bx,2.3,front+3.6,6,.1,2.4,0xb9c2c4);for(let a of [-2.8,2.8])P(bx+a,0,front+3.6,.1,2.3,.1,0x8e918f);for(let i=0;i<9;i++)bike(bx-2.4+i*.6,front+3.6,Math.PI/2,pick([0xd94f4f,0x3a6aa5,0xf2f2f0,0x2f2f2f,0xf2c230]))
P(-Wd/2+.8,0,front+3.2,2,1.6,1.4,0xa9b4b6);det(()=>P(-Wd/2+.8,1.6,front+3.2,2.1,.08,1.5,0x6b7376))
for(let i=0;i<6;i++)shrub(-Wd/2+6+i*2.2,front+3.4,1.8,.9,.8);tree(-LW/2+1.2,back-2,4.2);tree(LW/2-1.2,back-2.5,3.8);tree(LW/2-1,front+4.5,3.6)
for(let i=0;i<5;i++)shrub(-Wd/2+2+i*4.2,back-4.6,2.6,1,.9)
fence(-LW/2+.1,-LD/2+.1,LW/2-.1,-LD/2+.1,1.2,0x9a9d9a);for(let k of [-1,1])fence(k*(LW/2-.1),-LD/2+.1,k*(LW/2-.1),LD/2-1,1.2,0x9a9d9a)
lightPole(ex+3,LD/2-.8,3.2)
return {h:H+3}}
// ③ 小学校
function school(o={}){const LW=o.lw??66,LD=o.ld??58,FH=3.6,fl=3,BW=36,BD=10,bz=-LD/2+BD/2+5,bx=-LW/2+BW/2+4,front=bz+BD/2,back=bz-BD/2,H=fl*FH+.5,wall=C.pat('panel',pick([0xefe6d4,0xe9e2d6,0xf2eee6])),acc=pick([0x8a6a52,0x6e8a9a,0xa06a5a])
P(0,0,0,LW,.05,LD,0xc9b48c)
// 校舎：南（+z）に教室の連続窓、北に廊下の窓、昇降口
P(bx,0,bz,BW+.1,.5,BD+.1,0xbdb9ae);P(bx,.5,bz,BW,H-.5,BD,wall)
for(let f=0;f<fl;f++){let y=.5+f*FH
P(bx,y+FH-.3,front+.45,BW+.3,.16,.9,wall);det(()=>P(bx,y+FH-.42,front+.85,BW+.3,.12,.1,0x8e918f))
for(let i=0;i<11;i++){let u=bx-BW/2+1.7+i*3.05;win('z',1,front,u,y+.95,2.6,1.9,{fc:0xdcdcd6,kind:'office',sill:false});det(()=>W('z',1,front,u,y+.1,-.02,2.6,.8,.05,acc))}
for(let i=0;i<8;i++)win('z',-1,back,bx-BW/2+2.5+i*4.4,y+1.3,1.8,1.2,{fc:0xdcdcd6,kind:'office'})
for(let k of [-1,1])win('x',k,bx+k*BW/2,bz,y+1.3,1.4,1.3,{fc:0xdcdcd6,kind:'office'})
P(bx,y,bz+BD/2+.01,BW,.15,.04,acc)}
// 時計・屋上
P(bx,H-.2,front+.05,2.4,2.4,.1,0xf4f4f0,0,CYL,Math.PI/2);P(bx,H+.3,front+.07,1.8,1.8,.1,0xffffff,0,CYL,Math.PI/2);det(()=>{P(bx,H+1.2,front+.15,.08,.8,.04,0x222222);P(bx+.25,H+1.1,front+.15,.6,.07,.04,0x222222)})
P(bx,H,bz,BW-.2,.06,BD-.2,0x9c9a92);parapet(bx,H,bz,BW,BD,wall,.9);det(()=>fence(bx-BW/2+.2,front-.2,bx+BW/2-.2,front-.2,1.3,0x8e918f))
P(bx+BW/2-6,H,bz-1,4,3,4,wall);P(bx+BW/2-6,H+3,bz-1,2.6,1.6,2.6,0x8fb3c4,0,CYL);P(bx-BW/2+5,H,bz,3,2.8,3,wall)
// 昇降口（ひさし・ガラス戸・すのこ）
P(bx,.5,front+.02,6,2.6,.12,C.win('shop'));P(bx,3.2,front+1.6,8,.25,3.4,acc);for(let k of [-1,1])P(bx+k*3.8,0,front+3.1,.3,3.2,.3,acc);P(bx,0,front+1.5,7,.5,3,0xcfc9bd)
// 体育館（かまぼこ屋根・高窓）と渡り廊下
const gx=LW/2-12,gz=-LD/2+11,GW=20,GD=26
P(gx,0,gz,GW+.2,.6,GD+.2,0xbdb9ae);P(gx,.6,gz,GW,6.4,GD,0xd9d6cc);P(gx,7,gz,GW+1,3.4,GD+1,0x6f8a96,Math.PI/2,BARREL)
for(let k of [-1,1]){for(let i=0;i<7;i++)win('x',k,gx+k*GW/2,gz-GD/2+2.4+i*3.55,4.6,2.4,1.5,{fc:0xdcdcd6,kind:'office',sill:false});det(()=>W('x',k,gx+k*GW/2,gz,1.2,0,GD,2.2,.06,0xb9b5aa))
for(let i=0;i<5;i++)W('x',k,gx+k*GW/2,gz-GD/2+3+i*5,.6,0,.45,6.4,.3,0xc9c5bb)}
door('z',1,gz+GD/2,gx,3,2.8,0x8e979a);P(gx,7.2,gz+GD/2+.05,GW-2,3,.1,0xd9d6cc,0,GAB)
P((bx+BW/2+gx-GW/2)/2,0,bz,gx-GW/2-bx-BW/2,3.4,2.6,0xd9d6cc);P((bx+BW/2+gx-GW/2)/2,3.4,bz,gx-GW/2-bx-BW/2+.4,.2,3.2,acc)
// プール
const px=LW/2-12,pz=gz+GD/2+9;P(px,0,pz,20,1,11,0xd9d6cc);P(px,1,pz,17,.05,8.5,0x4aa8d0);det(()=>{for(let i=1;i<6;i++)P(px,1.05,pz-4.25+i*1.42,16.6,.03,.06,0xf2f2f0)});fence(px-10.5,pz-6,px+10.5,pz-6,2,0x7a9a8a,{step:.3});fence(px-10.5,pz+6,px+10.5,pz+6,2,0x7a9a8a,{step:.3});for(let k of [-1,1])fence(px+k*10.5,pz-6,px+k*10.5,pz+6,2,0x7a9a8a,{step:.3})
// 校庭：トラックの白線・サッカーゴール・バスケットゴール・鉄棒・朝礼台・国旗
const yx=-LW/2+24,yz=front+15,R=8,SL=14
det(()=>{for(let rr of [R,R+1.2])for(let t=0;t<40;t++){let a=t/40*2*Math.PI,a2=(t+1)/40*2*Math.PI,p=(a)=>{let ca=Math.cos(a),sa=Math.sin(a),xx=ca*rr+(ca>0?SL/2:-SL/2);return [yx+xx,yz+sa*rr]};let [x1,z1]=p(a),[x2,z2]=p(a2);P((x1+x2)/2,0,(z1+z2)/2,Math.hypot(x2-x1,z2-z1)+.05,.06,.12,0xf8f8f2,-Math.atan2(z2-z1,x2-x1))}
for(let k of [-1,1])P(yx+k*(SL/2+R+.6),0,yz,.12,.06,R*2+2.4,0xf8f8f2)})
for(let k of [-1,1]){let gx2=yx+k*(SL/2+R+3.5);P(gx2,2.1,yz,.12,.12,5,0xf4f4f0);for(let b of [-1,1])P(gx2,0,yz+b*2.5,.12,2.2,.12,0xf4f4f0);det(()=>P(gx2+k*.8,0,yz,1.6,2.1,5,0xdedede,0,box))}
for(let k of [-1,1]){P(-LW/2+3+k*0,0,yz+k*9,.14,3,.14,0xd9d9d4);P(-LW/2+3.4,3,yz+k*9,.9,.7,.06,0xf4f4f0)}
for(let i=0;i<3;i++){let tx=bx-BW/2+3+i*1.6,th=1+i*.35;for(let k of [0,1])P(tx+k*1.5,0,front+3,.08,th,.08,0x8e918f);P(tx+.75,th,front+3,1.5,.05,.05,0xb9bdbf)}
P(bx,0,front+5,3,1.1,2,0xd9d6cc);det(()=>{for(let t=0;t<3;t++)P(bx,0,front+6+t*.3,2,.35*(3-t),.3,0xcfc9bd)})
P(bx+7,0,front+5,.14,9,.14,0xd9d9d4);P(bx+7,7.6,front+5.5,1.6,1.1,.03,0xf4f4f0)
// 外周：フェンス・正門・校名板・桜
fence(-LW/2+.2,-LD/2+.2,LW/2-.2,-LD/2+.2,2.2,0x6e8a7a,{step:.3});for(let k of [-1,1])fence(k*(LW/2-.2),-LD/2+.2,k*(LW/2-.2),LD/2-.2,2.2,0x6e8a7a,{step:.3})
const gateU=bx;fence(-LW/2+.2,LD/2-.2,gateU-3,LD/2-.2,1.8,0xd8d2c2,{solid:true,t:.3});fence(gateU+3,LD/2-.2,LW/2-.2,LD/2-.2,1.8,0xd8d2c2,{solid:true,t:.3})
for(let k of [-1,1])P(gateU+k*3.2,0,LD/2-.2,.7,2.3,.7,0xb7a48a);sign(o.name??'みなみ小学校',gateU-3.2,1.6,LD/2+.16,.55,1.6,'#f4efe2','#2a2a2a',undefined,0);P(gateU,0,LD/2-2,6,.08,4,0xcfc9bd)
for(let i=0;i<9;i++){let t=-LW/2+5+i*7.5;if(Math.abs(t-gateU)>5)P(t,0,LD/2-1.5,.3,2,.3,0x5a4535),P(t,2,LD/2-1.5,4,2.4,4,pick([0xf2c8d4,0xf6d6de,0x6f9a4a]),rand()*3,lump1)}
for(let i=0;i<5;i++)tree(-LW/2+2,-LD/2+6+i*7,5,{kind:'b'})
det(()=>{for(let i=0;i<10;i++)bike(gx-GW/2-3,gz+GD/2+2+i*.6,0)})
people(yx,yz,10,8)
return {h:H+3}}
// ④ 消防署：奥行きのある車庫、上げたシャッター、消防車・はしご車・救急車、訓練塔、ホース乾燥
function fire(o={}){const LW=o.lw??30,LD=o.ld??27,BW=21,BD=13,bz=-LD/2+BD/2+6,front=bz+BD/2,back=bz-BD/2,bx=-LW/2+BW/2+1.5,FH=4.8,H=FH+3.4*2+.5,wall=pick([0xe9e4da,0xd9d6cc]),R=0xc8241e
P(0,0,0,LW,.05,LD,0xbfbcb4);P(0,0,front+(LD/2-front)/2,LW,.07,LD/2-front,0xc9c6bd)
det(()=>{for(let i=0;i<3;i++)P(bx-BW/2+3.6+i*6.9,.07,front+4.6,4.6,.02,9,0xf2d22e);for(let i=0;i<3;i++)P(bx-BW/2+3.6+i*6.9,.08,front+4.6,4.3,.02,8.7,0xc9c6bd)})
P(bx,0,bz,BW+.1,.4,BD+.1,0xbdb9ae);P(bx,.4+FH,bz,BW,H-.4-FH,BD,C.pat('tile',wall));P(bx,.4,back+1,BW,FH,2,wall)
for(let u of [-10.1,-3.45,3.45,10.1])P(bx+u,.4,bz,Math.abs(u)>5?.8:1.3,FH,BD,wall)
P(bx,.4+FH-.05,bz,BW-.2,.1,BD-.2,0xd9d6cc,0,box)
// 車庫：3つの間口（中が見える）
const bays=[[-6.9,'pump'],[0,'ladder'],[6.9,'amb']]
for(let [u,k] of bays){P(bx+u,.4,front-5.5,5.4,.03,10.8,0x8e918f);P(bx+u,.4,back+2.05,5.4,FH,.1,0x6b6f72);det(()=>{P(bx+u,.4+FH-.2,front-5.5,.3,.08,9,C.LAMP);P(bx+u-2.3,.4,back+2.6,.8,1.8,.5,0xd8d4c8);for(let t=0;t<3;t++)P(bx+u+1.6,1.4+t*.5,back+2.3,.6,.08,.3,0x8e918f)})
P(bx+u,.4+4.4,front-.3,5.7,.5,.6,0x8e918f);det(()=>P(bx+u,.4+4.1,front-.1,5.4,.4,.2,0xb9bdbf))
vehicle(bx+u,front-4.8,Math.PI/2*-1,k)
P(bx+u,4.95,front+.2,.5,.3,.3,C.RED)}
P(bx,5.3,front+.02,BW,.6,.1,R);sign(o.name??'消防署',bx,5.6,front+.09,6,1,'#c8241e','#ffffff')
for(let f=1;f<3;f++){let y=.4+FH+(f-1)*3.4;for(let i=0;i<6;i++)win('z',1,front,bx-BW/2+2+i*3.4,y+1,2.2,1.4,{fc:0xdcdcd6,kind:'office'});for(let i=0;i<6;i++)win('z',-1,back,bx-BW/2+2+i*3.4,y+1,2,1.3,{fc:0xdcdcd6,kind:'office'});for(let k of [-1,1])win('x',k,bx+k*BW/2,bz,y+1,1.6,1.3,{fc:0xdcdcd6,kind:'office'})}
for(let k of [-1,1])win('x',k,bx+k*BW/2,bz-2,1.6,1.4,1.2,{fc:0xdcdcd6,kind:'office'})
P(bx,H,bz,BW-.2,.05,BD-.2,0x9c9a92);parapet(bx,H,bz,BW,BD,wall,.8);P(bx-BW/2+3,H,bz-2,3,2.6,3,wall);P(bx+BW/2-3,H,bz,2,1.2,1.2,0xd6d6d0);det(()=>{P(bx+3,H,bz-3,.06,4,.06,0x8e918f);P(bx+5,H+.4,bz+3,1,.6,.5,0xe4e4de)})
// 訓練塔（ホース乾燥をかねる）
const tx=LW/2-4,tz=back+2,TH=18;P(tx,0,tz,4.5,TH,4.5,0xe2ded4);for(let i=0;i<5;i++){let y=2+i*3.3;P(tx,y,tz+2.26,1.4,1.8,.06,0x2a2f33);P(tx+2.26,y,tz,.06,1.8,1.4,0x2a2f33)
P(tx,y-.15,tz+2.6,2.6,.12,.8,0x8e918f)}
P(tx,TH,tz,5,.3,5,R);det(()=>{for(let i=0;i<4;i++)P(tx-1.6+i*1.05,TH-6,tz-2.3,.14,5.5,.04,pick([0xf2f2f0,0xe8d9b0]));fence(tx-2.5,tz-2.5,tx+2.5,tz-2.5,1.1,0x8e918f)})
P(tx,0,tz+4,5,.07,3,0xc9c6bd)
// 署員の車・植栽・掲示
parking(-LW/2+2,back-2,3,4.5,2.5,-1,.8);tree(-LW/2+1.5,LD/2-2,4);shrub(LW/2-2,LD/2-1.5,3,1,.8)
det(()=>{P(bx+BW/2+1.5,0,front+1,.12,2.4,.12,0x8e918f);P(bx+BW/2+1.5,1.8,front+1,1.2,.8,.06,0x3b5a8a)})
return {h:TH}}
// ⑤ 病院：病棟・外来棟・大きなひさしの車寄せ・ガラスの入口・救急入口・駐車場
function hospital(o={}){const LW=o.lw??56,LD=o.ld??46,wall=C.pat('tile',pick([0xf2efe8,0xe8e6e0,0xeceae2])),acc=pick([0x5f8fa8,0x6a9a8a,0x8aa0b0])
P(0,0,0,LW,.05,LD,asph)
// 病棟（7階）
const WW=34,WD=12,wx=-LW/2+WW/2+3,wz=-LD/2+WD/2+3,fl=7,FH=3.2,H=fl*FH+.6,wf=wz+WD/2,wb=wz-WD/2
P(wx,0,wz,WW,.6,WD,0xbdb9ae);P(wx,.6,wz,WW,H-.6,WD,wall)
for(let f=1;f<fl;f++){let y=.6+f*FH;for(let s of [1,-1]){for(let i=0;i<10;i++)win('z',s,s>0?wf:wb,wx-WW/2+2+i*3.3,y+.8,2,1.5,{fc:0xdcdcd6,kind:'apt'});P(wx,y,s>0?wf+.25*s:wb+.25*s,WW+.2,.15,.6,0xd9d6cc)}
for(let k of [-1,1])win('x',k,wx+k*WW/2,wz,y+.8,1.6,1.5,{fc:0xdcdcd6,kind:'apt'})}
for(let k of [-1,1])P(wx+k*(WW/2-.6),.6,wz,1.3,H-.6,WD+.3,acc)
P(wx,H,wz,WW-.2,.05,WD-.2,0x9c9a92);parapet(wx,H,wz,WW,WD,wall,1)
for(let i=0;i<3;i++){P(wx-8+i*5,H,wz-1,4,2.2,3,0xb9bdbf);det(()=>{for(let j=0;j<2;j++)P(wx-9+i*5+j*2,H+2.2,wz-1,1.4,.3,1.4,0x6b7376,0,CYL)})}
P(wx+10,H,wz+2,4,3,4,wall);P(wx+13,H,wz-2,.1,4,.1,0x8e918f)
// 外来棟（2階、ガラスの正面）と車寄せ
const OW=30,OD=12,ox=-LW/2+OW/2+5,oz=wf+OD/2,of=oz+OD/2
P(ox,0,oz,OW,.6,OD,0xbdb9ae);P(ox,.6,oz,OW,7.2,OD,wall)
P(ox+2,.6,of+.02,14,3.2,.12,C.win('shop'));det(()=>{for(let i=0;i<8;i++)P(ox-5+i*2,.6,of+.1,.1,3.2,.1,0xb9bdbf)})
for(let i=0;i<8;i++)win('z',1,of,ox-OW/2+2.5+i*3.5,4.6,2.6,1.6,{fc:0xdcdcd6,kind:'office',sill:false})
P(ox+2,7.8,oz,OW+.2,.4,OD+.2,acc);P(ox,7.8,oz,OW-.2,.05,OD-.2,0x9c9a92)
P(ox+2,4.4,of+4,12,.45,8,0xe8e8e2);for(let a of [-5.5,5.5])for(let b of [2,6.6])P(ox+2+a,0,of+b,.5,4.4,.5,0xd9d9d4);det(()=>P(ox+2,4.38,of+4,11,.04,7.4,C.LAMP))
sign(o.name??'市民病院',ox+2,4.95,of+8.05,6,.9,'#ffffff','#2a5a7a')
P(ox+2,0,of+1.4,14,.25,2.6,0xd0ccc2);det(()=>{for(let k of [-1,1])P(ox+2+k*7.8,0,of+2.5,1.2,.25,5,0xd0ccc2,0,box,k*.05);fence(ox+2+7.2,of+.4,ox+2+7.2,of+4.6,1,0xb9bdbf)})
// 救急入口
const ex=LW/2-9,ez=wz+2;P(ex,0,ez,10,4.5,8,wall);P(ex,4.5,ez+4.5,10,.4,5,0xc8241e);for(let a of [-4.6,4.6])P(ex+a,0,ez+6.8,.4,4.5,.4,0xd9d9d4);door('z',1,ez+4,ex,2.4,2.4,C.win('shop'));sign('救急',ex,4.7,ez+7.05,3.4,.7,'#c8241e','#ffffff')
vehicle(ex,ez+9.5,Math.PI/2,'amb');det(()=>P(ex,.06,ez+9.5,3.4,.02,7,0xf2d22e))
// 駐車場・植え込み・看板
parking(-LW/2+3,LD/2-4,12,5,2.5,1,.75);parking(-LW/2+3,LD/2-11,8,5,2.5,-1,.6)
for(let i=0;i<7;i++)tree(-LW/2+2+i*8,LD/2-.9,4,{kind:'b'});for(let i=0;i<4;i++)shrub(ox+2+(i-1.5)*4,of+9.5,3,.9)
P(LW/2-3,0,LD/2-2,.2,3,.2,0x8e918f);sign('外来 →',LW/2-3,2.6,LD/2-1.88,2.4,.6,'#2a5a7a','#ffffff')
people(ox+2,of+3,8,6)
return {h:H+4}}
// ⑥ コンビニ：ガラスの店頭・自動ドア・帯の看板・店内の棚・駐車場・自販機・室外機・裏の搬入口
function conbini(o={}){const LW=o.lw??28,LD=o.ld??26,SW=17,SD=12,sz=-LD/2+SD/2+1.5,front=sz+SD/2,back=sz-SD/2,band=o.band??pick([[0x2f9a55,0xf2a33a],[0x2f6ab8,0x3ab0e0],[0xd8392e,0xf2a33a]]),wall=0xf4f4f2
P(0,0,0,LW,.05,LD,asph);P(0,0,sz,SW+2,.25,SD+2,0xd0ccc2)
P(0,.25,sz,SW,4.2,SD,wall);P(0,4.45,sz,SW+.3,.9,SD+.3,0xf4f4f2);P(0,4.6,front+.18,SW+.3,.35,.06,band[0]);P(0,4.95,front+.18,SW+.3,.25,.06,band[1])
for(let k of [-1,1])P(k*(SW/2+.16),4.6,sz,.06,.35,SD+.3,band[0])
// 店頭ガラスと店内
P(0,.25,front+.02,SW-.6,3,.1,C.win('shop'));det(()=>{for(let i=0;i<7;i++)P(-SW/2+.6+i*2.6,.25,front+.09,.12,3,.12,0xb9bdbf);P(-3.5,.25,front+.1,2.4,2.5,.05,0x9fc6cf)})
det(()=>{for(let i=0;i<4;i++)P(-5+i*3,.25,sz,1,1.7,SD-4,pick([0xe8c860,0x8ac2e0,0xf2a3a3,0xc8e0a0]));P(5.5,.25,sz+2,3,1,.8,0x8e918f);P(0,4.2,sz,SW-1,.05,SD-1,C.LAMP)})
P(-3.5,3.3,front+.7,3,.1,1.4,0xd9d9d4)
sign(o.name??'まちかどマート',2.5,3.8,front+.1,7,.75,'#ffffff','#2a2a2a')
// 横・裏
win('x',1,SW/2,sz+2,1.2,1.4,1,{fc:0xdcdcd6,kind:'shop'});win('x',-1,-SW/2,sz+3,.25,4,2.8,{fc:0xdcdcd6,kind:'shop',sill:false})
door('z',-1,back,-4,1,2.1,0x8e979a);P(3,.25,back-.05,3,2.8,.1,0x9a9d9a);det(()=>{for(let y=.4;y<3;y+=.2)P(3,y,back-.12,2.9,.04,.04,0x7d807e)})
P(-4,2.6,back-.5,1.6,.1,1,0xd9d9d4)
for(let i=0;i<4;i++)acUnit(SW/2+.5,.3+(i%2)*.7,back+1+Math.floor(i/2)*1.2,Math.PI/2)
P(0,4.45+.9,sz,SW+.2,.08,SD+.2,0x9c9a92);det(()=>{for(let i=0;i<3;i++)P(-4+i*3,5.35,sz-2,1.2,.7,1,0xe4e4de)})
// 駐車場・車止め・自販機・ゴミ箱・照明・看板塔
parking(-LW/2+2,front+5.5,9,5,2.65,-1,.6)
for(let i=0;i<2;i++)vending(SW/2-1.2-i*1.1,front+.7,0);det(()=>{for(let i=0;i<3;i++)P(-SW/2+1.5+i*.7,.25,front+.6,.6,.95,.5,pick([0x2f6ab8,0x2f9a55,0xf2a33a]))})
lightPole(-LW/2+1,LD/2-1,5.2);lightPole(LW/2-1,LD/2-1,5.2)
P(LW/2-2,0,LD/2-1.8,.3,6,.3,0x9a9d9a);P(LW/2-2,6,LD/2-1.8,2.2,2.2,.3,band[0]);P(LW/2-2,6.5,LD/2-1.62,1.6,1.2,.04,C.SIGN)
P(-LW/2+.6,0,0,.3,.5,LD-2,0xd0ccc2);shrub(-LW/2+.8,-LD/2+3,1,3,.9)
vehicle(-SW/2-3,back+2,0,'truck')
people(-1,front+2,3,4)
return {h:6}}
// ⑦ 交番：とがった屋根・赤色灯・ガラスの入口・カウンター・掲示板・自転車・パトカー
function koban(o={}){const LW=o.lw??14,LD=o.ld??13,BW=7,BD=6,bz=-LD/2+BD/2+1.2,front=bz+BD/2,back=bz-BD/2,wall=C.pat('brick',pick([0xb48a6a,0xa8704f,0xc09a7a])),roof=C.pat('kawara',0x4a5560)
P(0,0,0,LW,.05,LD,0xc9c6bd);det(()=>{for(let i=0;i<14;i++)for(let j=0;j<12;j++)if((i+j)%2)P(-LW/2+.5+i,.05,-LD/2+.5+j,.98,.01,.98,0xbdb8ad)})
P(0,0,bz,BW+.1,.35,BD+.1,0xa9a59a);P(0,.35,bz,BW,5.2,BD,wall);P(0,5.55,bz,BW+.2,.3,BD+.2,0xe8e4da)
gable(0,bz,BW,BD,5.85,2.2,roof,{ov:.9,rz:true,wall:0xe8e4da});P(0,8.4,bz+BD/2+.5,.6,.9,.3,0xe8e4da)
P(0,.35,front+.02,3.4,2.6,.1,C.win('shop'));for(let k of [-1,1])P(k*1.75,.35,front+.02,.14,2.6,.16,0x3d3a36)
det(()=>{P(0,.35,bz+1.5,3.4,1.05,.7,0x8a6a4a);P(0,1.4,bz+1.5,3.5,.06,.8,0xd9d0c0);P(-1,1.46,bz+1.5,.4,.3,.3,0x2a2f33)})
P(0,3.1,front+.8,4.2,.14,1.6,roof);P(0,3.32,front+.12,2.9,.8,.08,0x1d2a4a);sign('交番',0,3.72,front+.17,2.6,.68,'#1d2a4a','#ffffff')
P(0,4.4,front+.25,.34,.34,.34,C.RED,0,ball);det(()=>P(0,4.2,front+.08,.1,.3,.3,0x3d3a36))
win('x',1,BW/2,bz,1.4,1.6,1.3,{fc:0x3d3a36,kind:'office'});win('x',-1,-BW/2,bz,1.4,1.6,1.3,{fc:0x3d3a36,kind:'office'});win('z',-1,back,0,3.6,1.4,1,{fc:0x3d3a36,kind:'office'});door('z',-1,back,1.8,.9,2.1,0x6e5a48)
win('z',1,front,0,6.35,1.1,1,{fc:0x3d3a36,kind:'office'});for(let k of [-1,1])win('z',1,front,k*2.4,3.9,1.2,1,{fc:0x3d3a36,kind:'office'})
P(BW/2+.9,0,front-.6,.12,1.8,.12,0x6e5a48);P(BW/2+.9,1.8,front-.6,1.6,1.2,.1,0x3d4a3a);det(()=>{for(let i=0;i<4;i++)P(BW/2+.5+(i%2)*.7,2.1+Math.floor(i/2)*.5,front-.54,.5,.38,.02,pick([0xf2f2f0,0xf2e2a8,0xd8e8f2]))})
for(let i=0;i<2;i++)bike(-BW/2-1.2,front+.2-i*1,0,0xf2f2f0);vehicle(LW/2-2.6,-.2,Math.PI/2,'police')
acUnit(-BW/2-.4,0,back+1,Math.PI/2);tree(-LW/2+1.2,-LD/2+1.2,3.4,{kind:'b'})
lightPole(-LW/2+1,LD/2-1,4.5)
return {h:10}}
// ⑧ ガソリンスタンド：大きなキャノピーと柱、給油機とホース、価格の看板、事務所と整備場、洗車機
function gas(o={}){const LW=o.lw??36,LD=o.ld??27,c1=o.c1??pick([0xd8392e,0x2f6ab8,0x2f9a55]),c2=o.c2??pick([0xf2c230,0xf2f2f0]),CW=20,CD=12,cz=3.5,CH=5.4
P(0,0,0,LW,.05,LD,0x6a6e70);det(()=>{for(let k of [-1,1])P(k*(LW/2-4),.05,LD/2-.6,6,.02,1.2,0xf2f2f0)})
// キャノピー
for(let a of [-1,1])for(let b of [-1,1])P(a*(CW/2-4),0,cz+b*(CD/2-3),.6,CH,.6,0xe6e6e2)
P(0,CH,cz,CW,.9,CD,c1);P(0,CH+.15,cz,CW+.06,.35,CD+.06,c2);P(0,CH-.05,cz,CW-.4,.05,CD-.4,0xf4f4f2);det(()=>{for(let i=0;i<4;i++)for(let j=0;j<2;j++)P(-7.5+i*5,CH-.08,cz-2.5+j*5,2.2,.04,.5,C.LAMP)})
// 給油の島と給油機
for(let b of [-1,1]){let iz=cz+b*(CD/2-3);P(0,0,iz,CW-5,.25,1.3,0xd0ccc2)
for(let a of [-1,1]){let ix=a*(CW/2-4)+ -a*3.6;P(ix,.25,iz,1.2,1.9,.7,0xf4f4f2);P(ix,2.1,iz,1.25,.35,.75,c1);det(()=>{for(let s of [1,-1]){P(ix,1.2,iz+s*.36,.6,.4,.02,C.win('shop'));for(let h=-1;h<=1;h++)P(ix+h*.35,.6,iz+s*.42,.06,.6,.06,[0xf2c230,0xd8392e,0x2f9a55][h+1])}
P(ix+.5,1.1,iz,.06,1,.06,0x2a2a2a)})}}
vehicle(-3,cz-3,0,'car');vehicle(4,cz+3,Math.PI,'kei')
// 価格の看板
P(LW/2-2.5,0,LD/2-2,.5,7.4,.5,0xb9bdbf);P(LW/2-2.5,5,LD/2-2,2.6,3.6,.5,c1);P(LW/2-2.5,8.2,LD/2-2,2.8,1.3,.55,c2)
det(()=>{for(let i=0;i<3;i++){P(LW/2-2.5,5.5+i*1.05,LD/2-1.74,2.2,.8,.04,0x1d1f22);P(LW/2-2.2,5.6+i*1.05,LD/2-1.7,1.2,.55,.02,C.PRICE)}})
sign('ガソリン',LW/2-2.5,8.85,LD/2-1.71,2.4,.7,'#ffffff','#2a2a2a')
// 事務所と整備場
const bx=-4,bz=-LD/2+5,BW=18,BD=8,front=bz+BD/2,back=bz-BD/2
P(bx,0,bz,BW,.3,BD,0xd0ccc2);P(bx,.3,bz,BW,4.2,BD,0xf4f4f2);P(bx,4.5,bz,BW+.4,.8,BD+.4,c1)
P(bx-4.5,.3,front+.02,7,2.9,.1,C.win('shop'));door('z',1,front,bx-1.5,1.4,2.4,C.win('shop'))
P(bx+4.5,.3,front-3.5,6,3.8,7,0x6b6f72);P(bx+4.5,4.1,front+.05,6.2,.4,.3,0xb9bdbf);det(()=>{P(bx+4.5,.3,front-2.5,3,.6,1.6,0xd8392e);P(bx+4.5,.9,front-2.5,.3,1.6,.3,0x8e918f);for(let i=0;i<3;i++)P(bx+2.2+i*.8,.3,back+.8,.7,1.4,.5,pick([0x3a6aa5,0xd8392e,0x8e918f]))})
vehicle(bx+4.5,front-2.6,Math.PI/2,'car')
for(let k of [-1,1])win('x',k,bx+k*BW/2,bz,1.3,1.6,1.1,{fc:0xb9bdbf,kind:'office'})
for(let i=0;i<4;i++)win('z',-1,back,bx-7+i*4.5,1.6,1.8,1,{fc:0xb9bdbf,kind:'office'})
P(bx,5.3,bz,BW+.2,.05,BD+.2,0x9c9a92);for(let i=0;i<3;i++)acUnit(bx-6+i*1.1,5.35,back+.6)
// 洗車機
const wx=LW/2-6,wz=-LD/2+6;P(wx,0,wz,5.5,.08,8,0x8e918f);for(let a of [-1,1])P(wx+a*1.6,0,wz,.4,3.3,2.4,0xe6e6e2);P(wx,3.3,wz,3.6,.5,2.4,c1)
det(()=>{for(let a of [-1,1])P(wx+a*1,0,wz,.7,2.8,.7,0x3a8ad0,0,CYL);P(wx,2.6,wz,2,.7,.7,0x3a8ad0,0,CYL,0,Math.PI/2)})
for(let i=0;i<3;i++)P(-LW/2+.6,0,-LD/2+4+i*8,.4,.5,6,0xd0ccc2);shrub(-LW/2+1,-LD/2+2,1.2,3,.9)
P(-LW/2+2,0,LD/2-1,.12,1.2,.12,0x8e918f);det(()=>P(-LW/2+2,1.2,LD/2-1,.9,.5,.05,0xf2f2f0))
people(0,cz,2,3)
return {h:9}}
const SIZE={house:[10,14],mansion:[29,22],school:[66,58],fire:[30,27],hospital:[56,46],conbini:[28,26],koban:[14,13],gas:[36,27]}
return {house,mansion,school,fire,hospital,conbini,koban,gas,SIZE}}
