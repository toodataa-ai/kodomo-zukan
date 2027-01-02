// Nゲージ「海辺の町」の 光・水・空気・質感。総武線 運転ゲームの sobu-drive/look31.js（第31版）を 写して、模型の 縮尺に 合わせたもの。
// 模型の 1目盛り＝約4.26m（電車1両20m＝4.7）。模様の 細かさは メートルで 決めてあるので、位置と きょりに SC31 を かけてから 使う。
// 総武線の ファイルは 変えない（別の セッションが 持っている）。
// 以下は もとの 説明：光・水・空気・経年変化（第31版）。外部の部品は使わず、すべて自作のシェーダー。
// 効果は 5つに分かれ、1つずつ入り切りできる：?fx=water,light,aging,air,finish（none で全部切る）。画面からは window.__look31.set('water',false)
//   water  川：小波・岸と中央の色・空と街の映り込み・きらめき・船のまわりの波紋
//   light  雲の影・葉の間からもれる光・街が作る影
//   aging  雨だれ・色むら・舗装の補修跡とひび・白線の かすれ・窓ごとの違い
//   air    空の色の変化と雲・遠くの かすみ・風で ゆれる葉
//   finish 接地部分の暗さ・明かりの にじみ・ふちの なめらかさ・色の仕上げ
// 画質：0=軽量 1=標準 2=高品質
export const NAMES=['water','light','aging','air','finish']
export const FX={};{const q=new URLSearchParams(location.search).get('fx');for(const n of NAMES)FX[n]=q===null||q==='all'||q.split(',').includes(n)}
// 全部の材質が共有する値：x=秒, y=経年変化, z=光, w=風。clone しても同じ物を指すようにして、1か所の変更を全材質に届ける
let shared=null,dark=null   // dark.x：夜=1
const NOISE=`
float hs31(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn31(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs31(i),hs31(i+vec2(1.,0.)),f.x),mix(hs31(i+vec2(0.,1.)),hs31(i+vec2(1.,1.)),f.x),f.y);}
`
const COMMON=`
#ifndef FX31
#define FX31
uniform vec4 fx31;
#endif
uniform vec4 nt31;
#define SC31 4.26
// 模型は 遠くから 見るので、細かい 模様を 消す きょりは 3分の1に 数える（模様の 大きさ自体は 実物どおり。細かすぎる 所は 画素の 大きさで 自動で 消える）
${NOISE}`
// ==== 材質のレシピ ====（手順は docs/sobu-drive/look31.md）
// 面の色と向きから 素材を見分けて、世界の位置で 模様を計算する。画像も 手作業の塗り分けも いらない。
//   灰色→コンクリート：ざらつき・気泡の穴・型枠の目地と穴・雨だれ・角の欠け
//   暗い青灰→塗った鉄：塗りむら・さび・角の塗りはげ      色あざやか→塗装：退色・小さな はげ
//   PHOTO31→建物の写真：くっきり化・写真の明暗から でこぼこ・外壁タイルの目地・ガラスの照り
//   古さ wear31（0=新しい 〜 1=古い）：汚れ・さび・欠けは これに比例。新しい面は つるつるのまま 継ぎ目と映り込みだけで見せる
//     写真のある建物=0（古さは写真にまかせる）  計算で描く建物=高い建物は新しい、ほかは 新しい4割・ふつう4割・古い2割（推定）
//     古いコンクリートの橋・高架・護岸=1  塗装や明るい仕上げ=0.25  ホームの屋根・窓わく=0.25  船=0.35〜1（船ごと）
//   BOAT31→船：板目・水ぎわの水あか・さび汁
const AGE=`
#ifdef AGED31
#ifndef WEAR31
#define WEAR31
float wear31=1.;
#endif
#ifdef EDGE31
varying vec3 vE31;
#endif
#ifdef BOAT31
varying float vB31;
#endif
float tile31=1.;
vec3 bump31(vec3 N,float h){vec3 P=-vViewPosition*SC31,sx=dFdx(P),sy=dFdy(P),a=cross(sy,N),b=cross(N,sx);float det=dot(sx,a);vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(det)*N-g*.85+N*1e-9);}
void age31(inout vec3 c,inout float rough,inout float metal,inout vec3 nv,vec3 w,vec3 n,float dist){
 float K=fx31.y,near=1.-smoothstep(35.,120.,dist),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),l=dot(c,vec3(.3,.59,.11)),sat=(hi-lo)/(hi+.01),grey=1.-smoothstep(.18,.5,sat);
 bool up=abs(n.y)>.7;vec2 tn=normalize(vec2(-n.z,n.x)+1e-5),p=up?w.xz:vec2(dot(w.xz,tn),w.y);
 float px=max(length(fwidth(p)),1e-5),f9=clamp(1.3-px*95.,0.,1.),f5=clamp(1.3-px*45.,0.,1.),f2=clamp(1.3-px*17.,0.,1.);
 float big=vn31(w.xz*.31+w.y*.23),mid=vn31(w.xz*1.9+w.y*1.3+9.),fine=vn31(p*41.),grit=vn31(p*97.+3.),h=0.;
 float steel=grey*(1.-smoothstep(.1,.2,l))*step(c.r,c.b*.99),conc=grey*(1.-steel),paint=1.-grey;
 #if defined(EDGE31)
  #if defined(RELIEF31)||defined(ROOF31)
  wear31=.25;
  #else
  conc*=1.-smoothstep(.42,.58,l);paint=1.-conc-steel;wear31=mix(.12,1.,conc)+steel*.4;   // 明るい白（ホームドア・化粧板）は 新しい仕上げ
  #endif
 #elif defined(BOAT31)
  wear31=.35+.65*vB31;
 #endif
 wear31=clamp(wear31,0.,1.);float k=K*wear31,kd=K*mix(.3,1.,wear31);   // k=古さ、kd=新しくても見える 継ぎ目や素地
 c*=1.+k*(.35+.65*grey)*((big-.5)*.24+(mid-.5)*.2*near);
 bool road=up&&w.y<1.2&&w.y>-1.&&grey>.5&&l<.17,mark=up&&l>.55&&w.y<1.2&&w.y>-1.;   // 模型：海の 白波（y=-2.6m）を 白線と まちがえて かすれさせないように、地面より 低い 所は のぞく
 #ifdef BOAT31
 {float wood=step(c.b*1.35,c.r)*step(l,.3)*step(sat,.86);
  float v=up?0.:1.,gr=vn31(vec2(dot(w.xz,vec2(.93,.37))*3.,(up?dot(w.xz,vec2(-.37,.93)):w.y)*60.))*.6+vn31(vec2(dot(w.xz,vec2(.93,.37))*9.,(up?dot(w.xz,vec2(-.37,.93)):w.y)*150.))*.4;
  c*=1.+k*wood*f2*(gr-.5)*1.1;h+=wood*gr*.004*f5;
  float wl=smoothstep(.11,.0,w.y+.03*vn31(p*vec2(9.,1.)));c=mix(c,vec3(.085,.088,.05)*(.7+.6*fine),k*wl*.85);
  float drip=smoothstep(.62,.9,vn31(vec2(p.x*13.,w.y*.8)))*v;c=mix(c,c*vec3(.74,.55,.38),k*drip*.55*(1.-wood));
  c*=1.-k*.28*smoothstep(.5,.85,vn31(p*3.3));rough+=k*(.18*fine+.1);}
 #else
 if(c.g>c.r*1.12&&c.g>c.b*1.25&&n.y>.3){
  float g=vn31(w.xz*1.2+w.y),q=vn31(w.xz*23.+w.y*9.)*.6+vn31(w.xz*61.)*.4;
  c*=mix(vec3(1.),mix(vec3(.78,.84,.74),vec3(1.28,1.14,.86),g)*(1.+(q-.5)*.8*(1.-smoothstep(12.,45.,dist))),k);h+=q*.012*f5;
 }else if(!up){
  float run=vn31(vec2(p.x*4.7,w.y*.3))*.55+vn31(vec2(p.x*17.,w.y*.9+7.))*.45,s=smoothstep(.5,.84,run)*near*k*(.4+.6*grey);
  c=mix(c,c*vec3(.6,.55,.47),s*.68);
  c*=1.-k*.24*near*(1.-smoothstep(0.,.3,w.y+.1*mid));
 }else if(road){
  vec2 q=mat2(.96,.28,-.28,.96)*w.xz*vec2(.62,.4),e=abs(fract(q)-.5);float a=hs31(floor(q)),on=step(.8,a)*step(max(e.x,e.y),.16+.3*fract(a*17.));
  c*=1.+k*near*on*(fract(a*31.)>.4?-.2:.17);
  vec2 cw=w.xz+.5*vec2(vn31(w.xz*1.3),vn31(w.zx*1.3+4.))+.07*vec2(vn31(w.xz*9.),vn31(w.zx*9.+4.));float crack=(1.-smoothstep(.006,.03,abs(vn31(cw*vec2(.9,.55)+3.)-.5)))*smoothstep(.52,.62,vn31(w.xz*.43+5.))*smoothstep(.35,.6,vn31(w.xz*2.3+1.));
  c*=1.-k*(1.-smoothstep(10.,34.,dist))*crack*.45;
  c*=1.-k*near*.2*smoothstep(.66,.9,vn31(w.xz*.9+21.));
  c*=1.+k*((grit-.5)*.5*f9+(vn31(w.xz*9.)-.5)*.2*f2+(fine-.5)*.3*f5);h+=(grit*.6+fine*.4)*.005*f9;
 }else if(mark){
  float rub=vn31(w.xz*27.)*.55+vn31(w.xz*6.)*.45;c=mix(c,vec3(.13),k*near*.62*smoothstep(.5,.78,rub));
 }else{c*=1.-k*.22*near*smoothstep(.45,.85,vn31(w.xz*.8+w.y));
  if(w.y<.3&&grey>.6){vec2 m=vec2(.0705),e=abs(fract(p/m)-.5)*m;float jo=smoothstep(.0325,.0345,max(e.x,e.y))*clamp(1.3-px*30.,0.,1.);c*=1.-k*jo*.2;c*=1.+k*(hs31(floor(p/m))-.5)*.14*clamp(1.3-px*14.,0.,1.);h-=jo*.0015;}}   // 歩道の平板（30cm角）
 if(!road&&!mark){
  #ifdef PHOTO31
  // 外壁タイル（建物の色むらの番号で 横長・正方・なし を選ぶ）と モルタルの ざらつき
  if(!up){float ty=hs31(floor(w.xz*.09)+3.);vec2 ts=ty<.45?vec2(.056,.019):vec2(.024),q=p/ts;if(ty<.45)q.x+=.5*mod(floor(q.y),2.);vec2 e=abs(fract(q)-.5)*ts,d=ts*.5-e;float fd=clamp(1.3-px/ts.y*1.6,0.,1.)*step(ty,.75),jo=(1.-smoothstep(.0008,.0026,min(d.x,d.y)))*fd;
   float dk=smoothstep(.02,.09,l);fd*=tile31;jo*=tile31;c*=1.+K*fd*((hs31(floor(q))-.5)*.14*dk)-K*jo*.2*dk;h-=jo*.001*dk;
   c*=1.+K*tile31*((fine-.5)*.14*f5+(grit-.5)*.1*f9);
   c*=1.+K*(1.-tile31)*((fine-.5)*.06*f5+(grit-.5)*.05*f9);float gl=(1.-smoothstep(.035,.1,l));rough=mix(rough,.22,K*gl*.75);}
  #endif
  // コンクリート
  c*=1.+kd*conc*((fine-.5)*.2*f5+(grit-.5)*.26*f9);h+=wear31*conc*((fine-.5)*.004*f5+(grit-.5)*.0026*f9);
  #ifndef PHOTO31
  {vec2 q=p*58.,i=floor(q);float a=hs31(i),pit=step(.84,a)*(1.-smoothstep(.1,.16+.14*fract(a*7.),length(fract(q)-.5-.3*(vec2(fract(a*13.),fract(a*29.))-.5))))*f5*conc;c*=1.-k*pit*.3;h-=pit*.002;
   if(!up){vec2 m=vec2(.423,.212),u=fract(p/m)*m,d=min(u,m-u);float jo=(1.-smoothstep(.002,.006,min(d.x,d.y)))*conc*f2,ho=(1.-smoothstep(.006,.009,length(abs(u-m*.5)-vec2(.106,.0))))*conc*f5;c*=1.-kd*jo*.3-k*ho*.42;c*=1.+k*conc*near*(hs31(floor(p/m))-.5)*.13;h-=jo*.003+ho*.004;}}
  #endif
  #ifndef PHOTO31
  // 塗った鉄・塗装
  {
   #ifdef RELIEF31
   steel*=.12;
   #endif
   float ru=vn31(p*vec2(7.,2.6)+5.)*.6+fine*.25+grit*.15,
   #ifdef RELIEF31
   gls=1.-smoothstep(.06,.12,l),
   #else
   gls=step(c.r*1.25,c.b)*step(l,.2)*paint,
   #endif
   rs=smoothstep(.64,.76,ru)*(steel*.55+paint*.22)*(1.-gls)*near*k*(up?.25:1.);c=mix(c,vec3(.19,.083,.035)*(.6+.9*grit),rs*.75);rough+=rs*.35;metal*=1.-rs;c*=1.+k*(steel+paint)*(vn31(p*7.)*.4+grit*.35+fine*.25-.5)*.24*f2*(1.-gls);rough=mix(rough,.14,gls*K*.8);h+=rs*fine*.003;}
  #endif
  #ifdef EDGE31
  // 角：欠けて 明るくなり、すぐ内がわに よごれが たまる
  {vec3 e=vE31;float a=min(e.x,min(e.y,e.z)),b=max(e.x,max(e.y,e.z)),d=e.x+e.y+e.z-a-b,t=smoothstep(.3,.7,vn31(p*19.+w.y));float ed=(1.-smoothstep(.003,.011+.012*t,d))*clamp(1.4-px*55.,0.,1.);
   c=mix(c,mix(c*1.5+.03,vec3(.17,.08,.04),steel*t),k*ed*(.25+.55*t));c*=1.-k*.17*smoothstep(.07,.02,d)*(1.-ed)*near*(conc+steel*.5);}
  #endif
 }
 #endif
 if(K>0.)nv=bump31(nv,h);
 rough=clamp(rough+k*((mid-.5)*.18*near+(fine-.5)*.16*f5),.06,1.);
 #ifndef PHOTO31
 rough=mix(rough,mix(.42,max(rough,.82),wear31),K*conc*step(.04,l));metal=mix(metal,metal*.1,K*conc);
 #endif
}
#endif
#ifdef LEAF31
void leafy31(inout vec3 c,inout vec3 nv,vec3 w,vec3 n,vec3 v,float dist){
 if(fx31.y<.5)return;
 float near=1.-smoothstep(28.,85.,dist),a=vn31(w.xy*15.+w.z*12.),b=vn31(w.zy*9.-w.x*8.),f=vn31(w.xz*31.+w.y*27.);
 if(a*.55+b*.3+f*.15>.47+mix(1.2,.62,near)*abs(dot(n,v)))discard;
 float k=smoothstep(.28,.72,a*.5+b*.3+f*.2);
 c*=mix(vec3(1.),mix(vec3(.5,.6,.45),vec3(1.5,1.42,1.05),k),near*.85+.1)*mix(vec3(.9,.98,.86),vec3(1.14,1.04,.84),vn31(w.xz*.45));
 float cl=1.-smoothstep(4.,16.,dist);if(cl>0.){float e=vn31(w.xz*74.+w.y*61.)*.6+vn31(w.zy*52.-w.x*47.)*.4;c*=1.+cl*(smoothstep(.3,.7,e)-.5)*.75;nv+=cl*(e-.5)*.8;}
 nv=normalize(nv+near*1.5*(vec3(a,b,f)-.5));
}
#endif
`
export const SKY=`
uniform vec3 horizon31,zenith31,sunDir31,sunCol31;uniform float night31,airOn31;
vec3 sky31(vec3 d,float t,int fine){
 float y=max(d.y,0.);vec3 c=mix(horizon31,zenith31,1.-exp(-y*2.1));
 c+=sunCol31*(.16*pow(max(dot(d,sunDir31),0.),9.)+.5*pow(max(dot(d,sunDir31),0.),220.));
 if(y>.015){vec2 p=d.xz/(y+.16)*.9+vec2(t*.0042,t*.0016);
  float n=vn31(p)*.5+vn31(p*2.1+3.7)*.27;if(fine>0)n+=vn31(p*4.6-t*.004)*.14+vn31(p*9.7+1.3)*.09;else n+=.115;
  float m=smoothstep(.5,.78,n)*smoothstep(.015,.14,y);
  vec3 cl=mix(vec3(.93,.95,.97),vec3(.66,.72,.79),smoothstep(.6,.95,n));cl=mix(cl,horizon31*1.5+.008,night31);c=mix(c,cl,m*.72);}
 return mix(horizon31,c,airOn31);}
`
// 水面の かたむき。p=位置, m=川の表の値, px=1画素の大きさ（遠くでは 細かい波を消して ちらつきを防ぐ）
export const WAVE=`
uniform sampler2D river31;uniform vec4 riverBox31;
vec4 river(vec2 p){return texture2D(river31,(p-riverBox31.xy)/riverBox31.zw);}
vec3 nd31(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);float a=hs31(i),b=hs31(i+vec2(1.,0.)),c=hs31(i+vec2(0.,1.)),d=hs31(i+vec2(1.,1.));
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
vec2 wave31(vec2 p,float t,vec4 m,float px){
 vec2 fl=m.yz*2.-1.004;float gust=smoothstep(.2,.85,nd31(p*.13-fl*t*.02).x)*1.1+.35;
 float q=fract(t*.12),r=fract(q+.5),k=abs(1.-2.*q);vec2 ad=fl*1.1,s;
 s=mix(nd31((p-ad*q)*2.3).yz,nd31((p-ad*r)*2.3+17.).yz,k)*.05*clamp(1.6-px*2.6,0.,1.);
 mat2 A=mat2(.8,.6,-.6,.8),B=mat2(.28,.96,-.96,.28);
 s+=nd31(A*p*5.3+vec2(t*.33,t*.12)).yz*A*.062*gust*clamp(1.5-px*6.,0.,1.);
 s+=nd31(B*p*11.9-vec2(t*.5,-t*.27)).yz*B*.058*gust*clamp(1.4-px*13.,0.,1.);
 s+=nd31(p*25.+vec2(-t*.7,t*.9)).yz*.04*gust*clamp(1.3-px*27.,0.,1.);
 if(m.w>.02){vec2 e=vec2(riverBox31.z/1790.,0.);vec2 g=vec2(river(p+e).w-river(p-e).w,river(p+e.yx).w-river(p-e.yx).w);float d=(1.-m.w)*3.;s+=g/(length(g)+.02)*sin(d*17.+t*2.4)*.16*exp(-d*1.1)*clamp(1.4-px*9.,0.,1.);}
 return s;}
`
// 材質の共通部分へ 書きたす。いちばん最初の描画より前に 1回だけ呼ぶ
export function install(T){
 if(shared)return shared
 shared=new T.Vector4(0,FX.aging?1:0,FX.light?1:0,FX.air?1:0);shared.clone=function(){return this}
 dark=new T.Vector4();dark.clone=function(){return this}
 const C=T.ShaderChunk,put=(name,a,b)=>{if(!C[name]?.includes(a)){console.warn('look31: '+name);return}C[name]=C[name].replace(a,b)}
 for(const k of ['physical','standard','depth'])if(T.ShaderLib[k]){T.ShaderLib[k].uniforms.fx31={value:shared};T.ShaderLib[k].uniforms.nt31={value:dark}}
 C.common=C.common+'\n'+COMMON
 C.lights_physical_pars_fragment+=AGE
 C.lights_physical_fragment=`
#if defined(AGED31)||defined(LEAF31)
{vec3 w31=(cameraPosition-vViewPosition*mat3(viewMatrix))*SC31,n31=normalize(normal)*mat3(viewMatrix);
#ifdef AGED31
if(fx31.y>0.)age31(diffuseColor.rgb,roughnessFactor,metalnessFactor,normal,w31,n31,length(vViewPosition)*SC31*.3);
#else
leafy31(diffuseColor.rgb,normal,w31,n31,normalize(vViewPosition)*mat3(viewMatrix),length(vViewPosition)*SC31*.3);
#endif
}
#endif
`+C.lights_physical_fragment
 C.emissivemap_fragment+=`
#ifdef BOAT31
if(nt31.x>.5){vec3 c=vColor;totalEmissiveRadiance+=c*(step(.68,c.r)*step(c.b,c.r*.5)*step(c.r*.7,c.g)*1.5+step(.5,c.r)*step(c.g,c.r*.12)*1.1);}   // 客室の窓と ちょうちん
#endif
`
 put('lights_fragment_begin','getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
  #ifdef STANDARD
  {vec3 w31=(cameraPosition-vViewPosition*mat3(viewMatrix))*SC31;vec2 p31=(w31.xz+w31.y*vec2(.72,-.52))*.014+vec2(fx31.x*.0045,fx31.x*.0017);directLight.color*=1.+fx31.z*(.06-.3*smoothstep(.44,.7,vn31(p31)*.68+vn31(p31*2.7)*.32));}
  #endif`)
 put('project_vertex','mvPosition = modelViewMatrix * mvPosition;',`
  #if defined(LEAF31)||defined(SWAY31)
  {float a=dot(mvPosition.xz*SC31,vec2(.9,1.3)),g=.45+.55*vn31(mvPosition.xz*SC31*.09+fx31.x*.13);mvPosition.xz+=fx31.w*g*(.6+position.y)/SC31*(vec2(sin(fx31.x*1.5+a),cos(fx31.x*1.2+a*1.7))*.018+vec2(sin(fx31.x*4.7+a*5.+position.y*7.),cos(fx31.x*5.3+a*4.))*.006);}
  #endif
  #ifdef BOAT31
  {float a=dot(mvPosition.xz,vec2(.31,.17));mvPosition.y+=fx31.w*.013*(sin(fx31.x*.83+a)+.6*sin(fx31.x*1.37+a*2.3));}
  #endif
  #ifdef CLOTH31
  {float a=dot(mvPosition.xz,vec2(1.1,2.3)),u=.5-position.x;mvPosition.z+=fx31.w*u*.055*(sin(fx31.x*4.1-u*5.+a*3.)+.5*sin(fx31.x*6.7-u*8.+a*5.));mvPosition.y+=fx31.w*.013*sin(fx31.x*.83+a*.3);}
  #endif
  #if defined(AGED31)&&defined(EDGE31)
   #ifdef USE_INSTANCING
   vE31=SC31*(.5-abs(position))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   #else
   vE31=vec3(9.);
   #endif
  #endif
  #if defined(BOAT31)&&defined(USE_INSTANCING)
   vB31=fract(sin(instanceMatrix[3].x*12.99+instanceMatrix[3].z*7.1)*437.5);
  #endif
  mvPosition = modelViewMatrix * mvPosition;`)
 C.shadowmap_pars_vertex='#if defined(AGED31)&&defined(EDGE31)\nvarying vec3 vE31;\n#endif\n#ifdef BOAT31\nvarying float vB31;\n#endif\n'+C.shadowmap_pars_vertex
 return shared
}
// 材質に 経年変化／葉 の印をつける（名札がある材質では 名札にも足して、描画プログラムの取り違えを防ぐ）
function tag(m,key){if(!m||m.userData[key])return m;m.userData[key]=true;m.defines={...(m.defines||{}),[key]:''};const own=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?m.customProgramCacheKey:null;if(own)m.customProgramCacheKey=function(){return own.call(this)+key};m.needsUpdate=true;return m}
export const aged=(m,...k)=>{tag(m,'AGED31');for(const q of k)tag(m,q);return m},edged=m=>aged(m,'EDGE31'),photo=m=>aged(m,'PHOTO31'),relief=m=>aged(m,'EDGE31','RELIEF31'),roof=m=>aged(m,'EDGE31','ROOF31'),leaf=m=>tag(m,'LEAF31'),sway=m=>tag(m,'SWAY31'),boat=m=>aged(m,'BOAT31'),cloth=m=>{m.side=2;return tag(m,'CLOTH31')}
// 建物の写真：ぼやけた写真の細部を 起こす（となりの粗い段との差を たす）
// 計算で描く建物の古さ：高い建物は新しい。ほかは番号で 新しい4割・ふつう4割・古い2割（実際の築年数ではなく 推定）
export const AGEOF=`float ageof31(float id,float H){float a=fract(sin(id*91.7+3.1)*4375.5);return H>9.?.05:a<.4?.05:a<.8?.4:1.;}\n`
// ほとんど ぼけて しみのように見える所は、しみを うすめて 外壁の板目・階の目地・たてどいを 入れる
export const PHOTO=`float low31=0.;
vec3 photo31(vec3 c,vec2 uv,vec3 w,vec3 n){vec3 b=texture2D(map,uv,2.2).rgb,a=texture2D(map,uv,5.).rgb,m=texture2D(map,uv,3.2).rgb;
 float soft=1.-smoothstep(.02,.075,length(c-b)+.35*length(b-m));c=clamp(c+(c-b)*.85,b*.35,b*1.9+.03);if(abs(n.y)>.5)return c;
 // しみのように むらの大きい所だけ 整える。なめらかで きれいな壁は そのまま 残す
 vec3 far=texture2D(map,uv,6.5).rgb;float lw=low31*soft,stain=max(smoothstep(.05,.16,length(m-a))*soft,lw);c=mix(c,mix(c,mix(a,far,low31*.7)*1.08+.015,mix(.6,.88,low31)),stain);
 vec2 p=vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-5)),w.y);float px=max(fwidth(p.x)+fwidth(p.y),1e-5);
 c*=1.-soft*.1*(1.-smoothstep(.004,.004+px,min(abs(fract(p.y/.72)-.5)*.72,abs(fract(p.x/.94)-.5)*.94)))*clamp(1.3-px*9.,0.,1.);   // 外壁パネルの 細い継ぎ目
 {float q=fract(p.y/.052),f=clamp(1.3-px*26.,0.,1.)*lw;c*=1.+f*((q-.5)*.17-.26*(1.-smoothstep(0.,.12,q)));}   // 低い建物：下見板・波板の段
 return c;}`
export const SHARP=`#include <map_fragment>
 if(fx31.y>.5&&plain29<.5)diffuseColor.rgb=photo31(diffuseColor.rgb,vMapUv,vW29,vN29);`
// 葉の影：すき間のある影にして、風といっしょに ゆらす（木漏れ日）
export function leafShadow(T){const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});m.defines={...(m.defines||{}),LEAF31:''}
 m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vL31;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;
  #endif
  vL31=(modelMatrix*q).xyz;}`)
  s.fragmentShader='varying vec3 vL31;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(fx31.z>.5){vec2 p=vL31.xz*6.5+vL31.y*3.;if(vn31(p)*.6+vn31(p*2.3+5.)*.4>.53)discard;}')}
 m.customProgramCacheKey=()=>'leafshade31';return m}
