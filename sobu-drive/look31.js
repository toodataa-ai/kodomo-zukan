// 光・水・空気・経年変化（第31版）。外部の部品は使わず、すべて自作のシェーダー。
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
vec3 bump31(vec3 N,float h){vec3 P=-vViewPosition,sx=dFdx(P),sy=dFdy(P),a=cross(sy,N),b=cross(N,sx);float det=dot(sx,a);vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(det)*N-g*.85+N*1e-9);}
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
 bool road=up&&w.y<1.2&&grey>.5&&l<.17,mark=up&&l>.55&&w.y<1.2;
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
{vec3 w31=cameraPosition-vViewPosition*mat3(viewMatrix),n31=normalize(normal)*mat3(viewMatrix);
#ifdef AGED31
if(fx31.y>0.)age31(diffuseColor.rgb,roughnessFactor,metalnessFactor,normal,w31,n31,length(vViewPosition));
#else
leafy31(diffuseColor.rgb,normal,w31,n31,normalize(vViewPosition)*mat3(viewMatrix),length(vViewPosition));
#endif
}
#endif
`+C.lights_physical_fragment
 C.color_fragment+=`
#ifdef RELIEF31
bool win31=vColor.r>3.;if(win31)diffuseColor.rgb=diffuse*vec3(vColor.r-4.,vColor.gb);   // 立体の窓ガラス（夜に光る）
#endif
`
 C.emissivemap_fragment+=`
#ifdef RELIEF31
if(win31&&nt31.x>.5)totalEmissiveRadiance+=mix(vec3(1.,.74,.42),vec3(.92,.95,.86),step(.018,vColor.b))*.5;
#endif
#ifdef BOAT31
if(nt31.x>.5){vec3 c=vColor;totalEmissiveRadiance+=c*(step(.68,c.r)*step(c.b,c.r*.5)*step(c.r*.7,c.g)*1.5+step(.5,c.r)*step(c.g,c.r*.12)*1.1);}   // 客室の窓と ちょうちん
#endif
`
 put('lights_fragment_begin','getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
  #ifdef STANDARD
  {vec3 w31=cameraPosition-vViewPosition*mat3(viewMatrix);vec2 p31=(w31.xz+w31.y*vec2(.72,-.52))*.014+vec2(fx31.x*.0045,fx31.x*.0017);directLight.color*=1.+fx31.z*(.06-.3*smoothstep(.44,.7,vn31(p31)*.68+vn31(p31*2.7)*.32));}
  #endif`)
 put('project_vertex','mvPosition = modelViewMatrix * mvPosition;',`
  #if defined(LEAF31)||defined(SWAY31)
  {float a=dot(mvPosition.xz,vec2(.9,1.3)),g=.45+.55*vn31(mvPosition.xz*.09+fx31.x*.13);mvPosition.xz+=fx31.w*g*(.6+position.y)*(vec2(sin(fx31.x*1.5+a),cos(fx31.x*1.2+a*1.7))*.018+vec2(sin(fx31.x*4.7+a*5.+position.y*7.),cos(fx31.x*5.3+a*4.))*.006);}
  #endif
  #ifdef BOAT31
  {float a=dot(mvPosition.xz,vec2(.31,.17));mvPosition.y+=fx31.w*.013*(sin(fx31.x*.83+a)+.6*sin(fx31.x*1.37+a*2.3));}
  #endif
  #ifdef CLOTH31
  {float a=dot(mvPosition.xz,vec2(1.1,2.3)),u=.5-position.x;mvPosition.z+=fx31.w*u*.055*(sin(fx31.x*4.1-u*5.+a*3.)+.5*sin(fx31.x*6.7-u*8.+a*5.));mvPosition.y+=fx31.w*.013*sin(fx31.x*.83+a*.3);}
  #endif
  #if defined(AGED31)&&defined(EDGE31)
   #ifdef USE_INSTANCING
   vE31=(.5-abs(position))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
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
 return c;}
// 夜：写真に写っている 暗い所（窓ガラス）を 部屋ごとに 光らせる。遠くの粗い写真(1)では 計算した窓の位置で 光らせる
vec3 glow31(vec2 uv,vec3 w,vec3 n,float id){
 if(abs(n.y)>.5||w.y<.35)return vec3(0.);float lb=log2(float(textureSize(map,0).x)/2048.);if(lb<-2.)return vec3(0.);
 vec3 K=vec3(.3,.59,.11);float l=dot(texture2D(map,uv,1.).rgb,K),s=dot(texture2D(map,uv,max(0.,2.5+lb)).rgb,K),a=dot(texture2D(map,uv,5.6+lb).rgb,K);
 float g=smoothstep(.16,.42,1.-min(l,s*1.15)/max(a,.02))*smoothstep(.015,.05,a);
 vec2 p0=vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-5)),w.y);
 vec2 ax=dFdx(p0),ay=dFdy(p0),ux=dFdx(uv),uy=dFdy(uv);float D=ax.x*ay.y-ax.y*ay.x;if(g<.02||abs(D)<1e-12)return vec3(0.);
 // 窓の輪かく：近くに 急な明暗の さかいめが ある所だけ 光らせる（しみは なだらかなので 光らない）
 vec2 U=(ux*ay.y-uy*ax.y)/D,V=(uy*ax.x-ux*ay.x)/D;float e=0.;
 for(int k=0;k<2;k++){vec2 d=(k==0?U:V)*.11;float mn=9.,mx=0.,st=0.,o=0.;for(int i=-3;i<=3;i++){float q=dot(textureLod(map,uv+d*float(i),max(0.,1.+lb)).rgb,K);if(i>-3)st=max(st,abs(q-o));o=q;mn=min(mn,q);mx=max(mx,q);}if(mx-mn>.05)e=max(e,st/(mx-mn));}
 g*=smoothstep(.4,.5,e);
 vec2 p=p0/vec2(.84,.74);vec2 c=floor(p);float q=h29(c*1.7+id),o=h29(c+id*.37);
 return mix(vec3(1.,.74,.42),vec3(.92,.95,.86),step(.72,o))*g*step(.6,q)*(.3+.35*o);}`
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
// ---- 水
export function createWater(T,{sun,night}){
 const box=new T.Vector4(-660,-235,1790,440),data=new Uint8Array(4),tex=new T.DataTexture(data,1,1);tex.needsUpdate=true
 const U={river31:{value:tex},riverBox31:{value:box},horizon31:{value:new T.Color()},zenith31:{value:new T.Color()},sunDir31:{value:new T.Vector3()},sunCol31:{value:new T.Color()},night31:{value:0},airOn31:{value:FX.air?1:0},on31:{value:FX.water?1:0}}
 const m=new T.MeshStandardMaterial({color:0x528897,roughness:.2,metalness:0,side:T.DoubleSide})
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U)
  s.fragmentShader=s.fragmentShader.replace('void main() {',`uniform float on31;${SKY}${WAVE}
  vec3 refl31;
  void main() {`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   vec3 w31=cameraPosition-vViewPosition*mat3(viewMatrix),v31=normalize(vViewPosition)*mat3(viewMatrix);refl31=vec3(0.);
   if(on31>.5){vec4 m31=river(w31.xz);float px=length(vViewPosition)*.0019/max(.12,abs(v31.y));vec2 s=wave31(w31.xz,fx31.x,m31,px);
    vec3 n=normalize(vec3(-s.x,1.,-s.y));normal=normalize((viewMatrix*vec4(n,0.)).xyz);
    // 岸ぎわは 砂ぼこりの まじった明るい色、中央は 深い緑がかった色
    float deep=smoothstep(.15,2.6,m31.x*8.),mud=vn31(w31.xz*.22+fx31.x*.01);
    diffuseColor.rgb=mix(vec3(.118,.122,.083),vec3(.030,.062,.056),deep)*(.82+.4*mud);
    roughnessFactor=mix(.16,.34,clamp(px*9.,0.,1.));
    vec3 h=normalize(vec3(-s.x*.75,1.,-s.y*.75));float f=.035+.9*pow(1.-max(dot(v31,h),0.),4.2);vec3 r=reflect(-v31,h);r.y=abs(r.y);
    refl31=sky31(r,fx31.x,0)*f;}`)
   .replace('#include <lights_fragment_maps>','if(on31<.5){\n#include <lights_fragment_maps>\n}')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=refl31;')
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(on31>.5)gl_FragColor.a=.5;')}
 m.customProgramCacheKey=()=>'water31'
 const ready=fetch(new URL('./water31.bin?v=1',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b).then(b=>{const a=new Uint8Array(b),t=new T.DataTexture(a,1790,440,T.RGBAFormat)
  // 船のまわりに 波紋の強さを 書きこむ
  for(const [x,z,ux,uz,hl,hw] of globalThis.__BOATPOS||[])for(let j=Math.floor(z-5+235);j<=z+5+235;j++)for(let i=Math.floor(x-5+660);i<=x+5+660;i++){if(i<0||j<0||i>=1790||j>=440)continue;const dx=i+.5-660-x,dz=j+.5-235-z,u=Math.max(0,Math.abs(dx*ux+dz*uz)-hl),v=Math.max(0,Math.abs(-dx*uz+dz*ux)-hw),d=Math.hypot(u,v),o=(j*1790+i)*4+3;a[o]=Math.max(a[o],Math.round(255*Math.max(0,1-d/3)))}
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;U.river31.value=t;tex.dispose()}).catch(e=>console.warn('川の表',e))
 return {material:m,U,ready}
}
// ---- 仕上げ：空・映り込み・かすみ・接地の暗さ →（にじみ）→ ぼかし・ふち・色
export function createLook(T,renderer,{sun,water,quality}){
 const E=n=>renderer.extensions.has(n),H=E('EXT_color_buffer_float')||E('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType,mk=(o={})=>new T.WebGLRenderTarget(1,1,{type:H,depthBuffer:false,...o}),rt=new T.WebGLRenderTarget(1,1,{type:H,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0}),ra=mk(),b0=mk(),b1=mk()
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;screen.add(quad)
 const vs='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',S=v=>({value:v}),size=new T.Vector2()
 const DEPTH='uniform sampler2D depthTex;float viewZ(vec2 p){return 135.0/(900.0-texture2D(depthTex,p).r*899.85);}\n'
 const u={...water.U,rgbTex:S(rt.texture),depthTex:S(rt.depthTexture),pixel:S(new T.Vector2()),invP:S(new T.Matrix4()),camW:S(new T.Matrix4()),vp:S(new T.Matrix4()),cam:S(new T.Vector3()),time:S(0),proj:S(1),waterOn:S(1),finish:S(1),steps:S(22),taps:S(8)}
 const A=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:vs,fragmentShader:`
 varying vec2 st;uniform sampler2D rgbTex;uniform vec2 pixel;uniform mat4 invP,camW,vp;uniform vec3 cam;uniform float time,proj,waterOn,finish;uniform int steps,taps;
 ${DEPTH}${NOISE}${SKY}${WAVE}
 void main(){
  float raw=texture2D(depthTex,st).r;vec4 src=texture2D(rgbTex,st);vec3 col=src.rgb;
  vec4 e=invP*vec4(st*2.-1.,raw*2.-1.,1.);vec3 ev=e.xyz/e.w,w=(camW*vec4(ev,1.)).xyz;
  if(raw>.99999){vec3 d=normalize(w-cam);gl_FragColor=vec4(sky31(d,time,1),1.);return;}
  float d=-ev.z;
  if(waterOn>.5&&src.a>.4&&src.a<.6&&steps>0){
   // 川：水面で はね返った線を 画面の奥行きの中で たどり、ぶつかった建物・鉄橋・電車の色を映す
   vec3 v=normalize(cam-w);float px=d*.0019/max(.12,abs(v.y));vec2 s=wave31(w.xz,time,river(w.xz),px);vec3 n=normalize(vec3(-s.x*.75,1.,-s.y*.75));
   float f=.035+.9*pow(1.-max(dot(v,n),0.),4.2);vec3 nr=normalize(vec3(-s.x*.42,1.,-s.y*.42)),r=reflect(-v,nr);r.y=max(abs(r.y),.02);
   float t=.12,j=hs31(gl_FragCoord.xy),prev=0.;vec3 hit=vec3(0.);float ok=0.;t*=1.+.25*j;
   for(int i=0;i<28;i++){if(i>=steps)break;vec3 p=w+r*t;vec4 c=vp*vec4(p,1.);if(c.w<.1)break;vec2 q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;
    float z=viewZ(q),g=c.w-z;
    if(g>.03&&g<.5+t*.34){float a=prev,b=t;for(int k=0;k<4;k++){float h=(a+b)*.5;vec4 c2=vp*vec4(w+r*h,1.);vec2 q2=c2.xy/c2.w*.5+.5;if(c2.w-viewZ(q2)>.02)b=h;else a=h;}
     vec4 c3=vp*vec4(w+r*b,1.);vec2 q3=c3.xy/c3.w*.5+.5;vec4 h4=texture2D(rgbTex,q3);vec2 ed=smoothstep(vec2(0.),vec2(.09),q3)*(1.-smoothstep(vec2(.91),vec2(1.),q3));
     if(h4.a>.6&&texture2D(depthTex,q3).r<.99999){hit=h4.rgb;ok=ed.x*ed.y;}break;}
    prev=t;t=t*1.27+.1;}
   vec3 rs=reflect(-v,n);rs.y=abs(rs.y);col+=ok*f*(min(hit,vec3(3.))-sky31(rs,time,0))*(1.-smoothstep(120.,260.,d));
  }else if(finish>.5){
   // 接地部分・すき間の 自然な暗さ：実際の大きさ 約2m の範囲で まわりより へこんでいる所
   float R=clamp(.5*proj/d,2.,46.),ph=hs31(gl_FragCoord.xy)*6.283,o=0.;
   for(int i=0;i<10;i++){if(i>=taps)break;float a=ph+float(i)*2.4,rr=R*sqrt((float(i)+.6)/float(taps));vec2 q=vec2(cos(a),sin(a))*rr*pixel;float x=d-viewZ(st+q),y=d-viewZ(st-q);
    float b=x+y;o+=smoothstep(.012,.13,b)*(1.-smoothstep(.45,1.3,b));}
   col*=1.-.42*o/float(taps)*(1.-smoothstep(55.,130.,d));
  }
  // 空気：遠くほど 色あざやかさと 明暗の差が へり、低い所ほど かすむ
  if(airOn31>.5){float k=1.-exp(-max(0.,d-25.)*.0021*exp(-max(0.,w.y)*.022));float l=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(l),k*.3);col=mix(col,mix(horizon31,zenith31,.25)*1.02,k*.34);}
  gl_FragColor=vec4(col,src.a);
 }`})
 const ub={src:S(null),pixel:S(new T.Vector2()),dir:S(new T.Vector2()),cut:S(1)}
 const B=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:ub,vertexShader:vs,fragmentShader:`varying vec2 st;uniform sampler2D src;uniform vec2 pixel,dir;uniform float cut;
 vec3 g(vec2 p){vec3 c=min(texture2D(src,p).rgb,vec3(6.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-cut)/max(l,.001);}return c;}
 void main(){vec3 c=g(st)*.2;float w=.2;for(int i=1;i<5;i++){float k=exp(-float(i*i)*.13)*.2;vec2 o=dir*pixel*(float(i)*1.4);c+=(g(st+o)+g(st-o))*k;w+=k*2.;}gl_FragColor=vec4(c/w,1.);}`})
 const uf={rgbTex:S(ra.texture),depthTex:S(rt.depthTexture),bloomTex:S(b1.texture),pixel:u.pixel,focus:S(15),opening:S(1),finish:u.finish,bloom:S(0),night31:water.U.night31,aa:S(1)}
 const F=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:uf,vertexShader:vs,fragmentShader:`
 varying vec2 st;uniform sampler2D rgbTex,bloomTex;uniform vec2 pixel;uniform float focus,opening,finish,bloom,night31,aa;
 ${DEPTH}${NOISE}
 vec3 tx(vec2 p){return texture2D(rgbTex,p).rgb;}
 float lu(vec3 c){return sqrt(dot(min(c,vec3(1.)),vec3(.3,.59,.11)));}
 void main(){
  float d=viewZ(st),radius=opening*min(5.,max(0.,abs(focus/d-1.)-.15)*8.);vec3 col=tx(st);
  if(radius>.01||finish<.5){ // 模型レンズ（前からある ぼかし）
   col*=2.;float oc=0.;for(int j=0;j<12;j++){float a=float(j)*2.39996;vec2 q=vec2(cos(a),sin(a))*pixel;float f=float(j+1)/12.;
    if(finish<.5){vec2 o=q*(2.+f*6.);float bump=(2.*d-viewZ(st+o)-viewZ(st-o))/max(.1,d);oc+=smoothstep(.002,.026,bump)*(1.-smoothstep(.08,.24,bump));}
    col+=tx(st+q*radius*sqrt(f));}
   oc*=1.-smoothstep(45.,120.,d);col*=(1.-oc*.032)/14.;
  }else if(aa>.5){ // ふちの ぎざぎざを 明るさの差から見つけて ならす
   float m=lu(col),n=lu(tx(st+vec2(0.,pixel.y))),s=lu(tx(st-vec2(0.,pixel.y))),e=lu(tx(st+vec2(pixel.x,0.))),w=lu(tx(st-vec2(pixel.x,0.)));float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w)));
   if(hi-lo>max(.035,hi*.1)){vec2 g=vec2(n-s,w-e);float L=length(g);if(L>.001){g=g/max(abs(g.x),abs(g.y))*pixel;vec3 a=.5*(tx(st+g*.33)+tx(st-g*.33)),b=.25*(tx(st+g*.9)+tx(st-g*.9))+.5*a;float l=lu(b);col=(l<lo||l>hi)?a:b;}}
  }
  if(finish>.5){
   col+=texture2D(bloomTex,st).rgb*bloom;
   // 明るすぎる所だけ なだらかに おさえる（白飛びを防ぐ）。影は 少し青く、日なたは 少し暖かく
   vec3 o=max(col-.78,vec3(0.));col=min(col,vec3(.78))+.22*(1.-exp(-o/.3));
   float l=dot(col,vec3(.3,.59,.11));col=mix(col,col*col*(3.-2.*col),.16);col*=mix(vec3(.975,1.,1.045),vec3(1.05,1.01,.945),smoothstep(.02,.45,l));col=mix(vec3(l),col,1.07);
   col*=1.-.26*dot(st-.5,st-.5);col+=(hs31(gl_FragCoord.xy)-.5)/400.;
  }else col*=vec3(1.05,1.01,.94)*(1.-.34*dot(st-.5,st-.5));
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <colorspace_fragment>
 }`})
 const pass=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(screen,ortho)}
 const look={quality,FX,stat:{},setQuality(q){look.quality=q},set(n,v){FX[n]=!!v;sync()}}
 function sync(){shared.y=FX.aging?1:0;shared.z=FX.light?1:0;shared.w=FX.air?1:0;water.U.on31.value=u.waterOn.value=FX.water?1:0;water.U.airOn31.value=FX.air?1:0;u.finish.value=FX.finish?1:0}
 sync()
 look.time=(t,night,bg)=>{shared.x=t%4096;dark.x=night?1:0;u.time.value=shared.x;const W=water.U;W.horizon31.value.copy(bg);W.night31.value=night?1:0
  if(night)W.zenith31.value.setRGB(.0022,.0048,.014);else W.zenith31.value.setRGB(.105,.29,.62);W.sunDir31.value.copy(sun.position).sub(sun.target.position).normalize();W.sunCol31.value.setRGB(1,.9,.7).multiplyScalar(night?.02:1)}
 look.render=(scene,cam)=>{
  const q=look.quality;renderer.getDrawingBufferSize(size)
  if(rt.width!==size.x||rt.height!==size.y){rt.setSize(size.x,size.y);ra.setSize(size.x,size.y);const w=Math.max(1,size.x>>2),h=Math.max(1,size.y>>2);b0.setSize(w,h);b1.setSize(w,h);u.pixel.value.set(1/size.x,1/size.y)}
  renderer.setRenderTarget(rt);renderer.render(scene,cam)
  u.invP.value.copy(cam.projectionMatrixInverse);u.camW.value.copy(cam.matrixWorld);u.vp.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.cam.value.setFromMatrixPosition(cam.matrixWorld);u.proj.value=size.y*.5*cam.projectionMatrix.elements[5]
  u.steps.value=q===2?28:q===1?20:0;u.taps.value=q===2?10:q===1?6:4;uf.aa.value=q>0?1:0
  pass(A,ra);const n=water.U.night31.value>.5,bl=FX.finish&&q>0
  if(bl){ub.pixel.value.set(4/size.x,4/size.y);ub.src.value=ra.texture;ub.cut.value=n?.5:1.02;ub.dir.value.set(1,0);pass(B,b0);ub.src.value=b0.texture;ub.cut.value=0;ub.dir.value.set(0,1);pass(B,b1)}
  uf.bloom.value=bl?(n?.5:.22):0;uf.focus.value=cam.userData.focus;uf.opening.value=cam.userData.lens?1:0
  pass(F,null)}
 look.water=water;return look
}
