// 延伸区間を作る道具（第30版）。線路の表（line29.js）から 線路・高架・橋・坂・駅を作る。
// 駅を足すときは STATIONS に1行、道や川をまたぐ所・となりの線路との間は 表（scripts/sobu/rail.mjs が作る）から自動で決まる。
// 座標：s=線路に沿った長さ、t=線路の中心から横（+ が南）、y=レールの上からの高さ。1=約4.26m
const cement=0xb8b5aa,iron=0x56656b,stone=0x92999a,cream=0xf1eee0,dark=0x273642,green=0x288541,yellow=0xffcc1b,light=0xfff8d0,steel=0x7f97a0
export const contact=1.175
// 駅の表。half=線路の中心からホームの中心をはさむ線路までの広がり（track 側で広げてある）
//   holes=階段の穴（ホームの中心から）、no/dest=[北がわ, 南がわ] の番線と行先。番線と行先は JR東日本の案内で確認した
export const STATIONS=[
 {line:'local',name:'錦糸町',at:0,W:1.835,L:50,roofY:1.7,color:0xffcc1b,no:[2,1],dest:['西船橋・千葉','秋葉原・新宿'],holes:[[-15,-11],[-7,-3],[2,6],[9,13]]},
 {line:'rapid',name:'錦糸町',at:3,W:2.42,L:72,roofY:1.7,color:0x0a6bb5,no:[4,3],dest:['船橋・千葉','東京・横浜'],holes:[[-18,-14],[-10,-6],[-1,3],[6,10]]}
]
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),ease=(v,l,h)=>{const t=clamp((v-l)/(h-l),0,1);return t*t*(3-2*t)}
// 1刻みの点列 → なめらかな線。widen は |t|≤.61（線路）だけに効く
function curve(P,widen=()=>1){const n=P.length/2,at=(i,k)=>P[clamp(i,0,n-1)*2+k],h=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
 const pos=s=>{s=clamp(s,0,n-1.001);const i=Math.floor(s),t=s-i;return [0,1].map(k=>h(at(i-1,k),at(i,k),at(i+1,k),at(i+2,k),t))}
 return (s,t=0)=>{const [x,z]=pos(s),p=pos(Math.max(0,s-.25)),q=pos(Math.min(n-1.01,s+.25)),a=-Math.atan2(q[1]-p[1],q[0]-p[0]);if(Math.abs(t)<=.61)t*=widen(s);return [x+t*Math.sin(a),z+t*Math.cos(a),a]}}
export function build({B,box,sleeper,cell,sign,walk,group,track,altitude,grade,deckHalf,L}){
 const cellAt=x=>cell(x+8.7)                  // 近くの各駅停車の線の s で まとめて 表示・非表示にする
 const arr=(A,i)=>A[clamp(Math.round(i),0,A.length-1)]
 const uk=(()=>{const X=track(L.kin,0)[0];let u=0;while(L.rapid[u*2]<X)u++;return u})()   // 快速の線で 駅の中心
 const ramp=[6,76]                             // 快速線が地下から出て 高架に上がるまで（推定：こう配 約3.3%）
 const lines={
  local:{track,altitude,mid:L.kin,from:512,to:L.end-1,spans:L.spanL,gap:s=>arr(L.gapL,s-L.from),side:-1,half:s=>Math.max(deckHalf(s),1.44+.46*(1-ease(s,512,526))),detail:L.kin+110},
  rapid:{track:curve(L.rapid,s=>1+1.867*(ease(s,uk-66,uk-34)-ease(s,uk+40,uk+72))),altitude:s=>{const t=clamp((s-ramp[0])/(ramp[1]-ramp[0]),0,1);return .06+(altitude(600)-.06)*(t*.8+.2*t*t*(3-2*t))},mid:uk,from:ramp[0],to:L.rapid.length/2-1.5,spans:L.spanR,gap:s=>arr(L.gapR,s),side:1,
   half:s=>1.44+(2.72-1.44)*clamp(1-Math.max(uk-36-s,s-uk-42)/14,0,1),detail:uk+110}}
 const kit=line=>{
  const {track,altitude}=line,slope=s=>Math.atan((altitude(s+.1)-altitude(s-.1))*5)
  const b=(s,t,y,w,h,d,c,angle=0,r=0)=>{const [x,z,a]=track(s,t);B(x,altitude(s)+y,z,w,h,d,c,a+angle,0,r,box,cellAt(x))}
  const beam=(l,r,t,Y,D,H,c,step=1.42)=>{const n=Math.ceil((r-l)/step),T=typeof t==='function'?t:()=>t,W=typeof D==='function'?D:()=>D
   for(let j=0;j<n;j++){const p=l+(r-l)*j/n,q=l+(r-l)*(j+1)/n,[x,z]=track(p,T(p)),[X,Z]=track(q,T(q)),u=altitude(p)+Y,v=altitude(q)+Y
    B((x+X)/2,(u+v)/2,(z+Z)/2,Math.hypot(X-x,Z-z,v-u)+.009,H,Math.min(W(p),W(q)),c,-Math.atan2(Z-z,X-x),0,Math.atan2(v-u,Math.hypot(X-x,Z-z)),box,cellAt((x+X)/2))}}
  const bed=(l,r,t)=>{
   beam(l,r,t,-.065,.815,.065,0x5e5850);let pc=0
   for(let s=l;s<r;s+=.15){const [x,z,a]=track(s,t);B(x,altitude(s)-.036,z,.056,.042,.48,[0xb8b4aa,0xaeaaa0,0xc0bcb2][pc++%7%3],a,0,slope(s),sleeper||box,cellAt(x))}
   for(const k of [-1,1]){const n=Math.ceil((r-l)/1.16);for(let j=0;j<n;j++){const p=l+(r-l)*j/n,q=l+(r-l)*(j+1)/n,A=track(p,t),Z=track(q,t),o=k*.133,x=A[0]+Math.sin(A[2])*o,z=A[1]+Math.cos(A[2])*o,X=Z[0]+Math.sin(Z[2])*o,V=Z[1]+Math.cos(Z[2])*o
    for(const [h,d,H,c] of [[.012,.016,.011,0xb2bbbc],[-.018,.036,.03,0x614d40]])B((x+X)/2,(altitude(p)+altitude(q))/2+h,(z+V)/2,Math.hypot(X-x,V-z,altitude(q)-altitude(p))+.011,H,d,c,-Math.atan2(V-z,X-x),0,slope((p+q)/2),box,cellAt(x))}}
   beam(l,r,t,contact,.012,.012,iron);beam(l,r,t,1.365,.009,.009,iron)
   for(let s=l;s<r;s+=2.01)b(s,t,1.27,.01,.19,.01,iron)}
  return {line,b,beam,bed,slope,
   sign:(s,t,y,w,h,title,color,k)=>{const [x,z,a]=track(s,t),m=sign.at(x,altitude(s)+y,z,w,h,title,color,a+(k<0?Math.PI:0));m.userData.survey=true}}}
 // ---- 高架：へりは「決まった幅」と「となりの線路との中間」の せまい方。まん中でつながる所には 手すりを立てない
 function viaduct(k){const {line,b,beam}=k,join=s=>line.gap(s)<2.9||line.gap(s)<5.9&&Math.abs(s-line.mid)<62
  const edge=(s,d)=>d!==line.side?line.half(s):join(s)?line.gap(s)/2:line.half(s)   // side＝となりの線路がある側
  const low=s=>line.altitude(s)<1.05,inSpan=(s,m=0)=>line.spans.some(([a,e])=>s>a-m&&s<e+m)
  const mid=s=>(edge(s,1)-edge(s,-1))/2,full=s=>edge(s,1)+edge(s,-1)
  beam(line.from,line.to,mid,-.325,full,.449,cement)
  beam(line.from,Math.min(line.to,line.detail),mid,-.105,s=>full(s)-.42,.035,0x6b655b)   // 床の砂利
  for(const d of [-1,1])for(let s=line.from;s<line.to;s+=1.03){const e=Math.min(s+1.03,line.to);if(d===line.side&&join(s))continue
   const w=d*edge(s,d),v=d*edge(e,d),f=o=>q=>q<s+.5?w-d*o:v-d*o
   beam(s,e,f(.077),.055,.121,.31,stone,2);beam(s,e,f(.05),-.391,.127,.225,iron,2)
   if(s<line.detail){beam(s,e,f(.078),.314,.039,.047,iron,2);b(s,w-d*.08,.195,.04,.34,.039,iron)}}
  // 柱。道や川の上には立てない。坂の低い所は 土の壁
  for(let s=line.from+1;s<line.to;s+=4.1){if(low(s)||inSpan(s,.25))continue
   const a=edge(s,-1),c=edge(s,1),h=line.altitude(s)-.49;b(s,(c-a)/2,-.618,.49,.258,(a+c)*.955,stone)
   for(const d of [-1,1]){if(d===line.side&&join(s)&&line.side>0)continue
    const t=d*(edge(s,d)-(d===line.side&&join(s)?.0:.58));b(s,t,-h/2-.5,.493,h,.495,cement);b(s,t,-.81,.67,.331,.764,cement);b(s,t,-line.altitude(s)+.12,.738,.224,.77,stone)}}
  for(const [a,e,kind] of line.spans){if(a<line.from||e>line.to||low(a))continue
   // 橋：両わきに 鋼のけた、はしに 橋台
   for(const d of [-1,1]){if(d===line.side&&join((a+e)/2))continue;const t=s=>d*(edge(s,d)+.03);beam(a,e,t,-.28,.1,.86,steel);for(const y of [-.7,.15])beam(a,e,t,y,.2,.05,0x95abb3);for(let s=a+.5;s<e;s+=1)b(s,d*(edge(s,d)+.07),-.28,.045,.8,.1,steel)}
   for(const s of [a,e]){const h=line.altitude(s)-.5;b(s,mid(s),-.5-h/2,.5,h,full(s)*.96,0x9c988c);b(s,mid(s),-.6,.66,.2,full(s),cement)}}
  {let e=line.from;while(low(e)&&e<line.to)e+=.5;if(e>line.from)for(const d of [-1,1])beam(line.from,e,s=>d*(edge(s,d)-.06),-.5,.16,.95,0x9c988c)
   if(e>line.from)beam(line.from,e,mid,-.55,s=>full(s)-.1,.75,0x8d897f)}
  // 架線の柱
  for(let s=line.from+2;s<line.to;s+=8){if(Math.abs(s-line.mid)<34)continue;const a=edge(s,-1)-.151,c=edge(s,1)-.151
   for(const d of [-1,1]){if(d===line.side&&join(s))continue;b(s,d*(edge(s,d)-.151),.87,.084,1.81,.071,iron)}
   b(s,(c-a)/2,1.747,.09,.1,a+c+.3,iron);for(const t of [-.6,.6])b(s,t,1.56,.019,.36,.019,iron)}}
 // ---- 島式ホーム：形は すべて 駅の表から
 function island(k,P){const {line,b,beam}=k,c=line.mid+P.at,l=c-P.L/2,r=c+P.L/2,w=P.W
  const spans=[];{let a=-P.L/2;for(const [p,q] of P.holes){spans.push([a,p]);a=q}spans.push([a,P.L/2])}
  for(const d of [-1,1]){const t=d*(w/2-.146)
   beam(l,r,t,.144,.292,.322,cement);beam(l,r,t,.313,.259,.02,cream);beam(l,r,t-d*.143,.336,.094,.018,yellow)
   for(let s=l;s<r;s+=.35)b(s,t,.328,.011,.014,.258,0x969287)
   beam(l,r,d*(w/2-.135),P.roofY,.057,.091,P.color);beam(l,r,d*(w/2-.38),P.roofY-.094,.058,.026,light)}
  for(const [a,e] of spans)beam(c+a,c+e,0,.155,w-.576,.309,0xc1bdb0)
  beam(l,r,0,P.roofY,w-.141,.077,0xb6bdba);for(let s=l+.32;s<r;s+=.72)b(s,0,P.roofY+.049,.039,.036,w-.129,0x92999b)
  const n=Math.floor(P.L/2/2.112);for(let j=-n;j<=n;j++){const u=j*2.112,s=c+u;b(s,0,P.roofY-.067,.089,.083,w-.21,iron)
   if(P.holes.some(([a,e])=>u>a-.44&&u<e+.44))continue
   b(s,0,(P.roofY+.26)/2,.097,P.roofY-.28,.103,cream);b(s,0,.518,.151,.38,.159,iron);b(s,0,1.06,.123,.177,.128,P.color===yellow?green:P.color)
   if(j%3===0)for(const d of [-1,1]){k.sign(s,d*.084,1.246,1.337,.317,P.name,'#167c48',d);b(s,d*.058,1.246,1.365,.336,.034,cream)}
   if(j%4===1){for(let i=-2;i<=2;i++){b(s+.176*i,.155,.464,.164,.055,.16,0x397b8d);b(s+.176*i,.073,.552,.164,.172,.031,0x37748a)}for(const d of [-1,1])b(s+d*.312,.155,.39,.05,.142,.133,dark)}}
  const H=-.25-line.altitude(c),N=22
  for(const [a,e] of P.holes){const m=c+(a+e)/2
   for(let j=0;j<N;j++){const s=c+a+(j+.5)*(e-a)/N,Y=.32+(H-.32)*j/N;b(s,0,Y,(e-a)/N+.012,.114,.68,stone);b(s-.054,0,Y+.061,.024,.013,.68,cream)}
   for(const d of [-1,1]){b(m,d*.34,.32+(H-.32)/2+.238,Math.hypot(e-a,H-.32),.043,.032,0xb1babb,0,Math.atan2(H-.32,e-a));for(let j=0;j<=8;j++)b(c+a+(e-a)*j/8,d*.34,.32+(H-.32)*j/8+.119,.023,.255,.029,iron)}
   k.sign(m,0,1.311,1.27,.226,'北口・南口','#d99417',1)}
  for(const d of [-1,1]){const i=d<0?0:1;for(const v of [-.29,-.02,.15,.35]){const s=c+v*P.L,t=d*(w/2-.31);b(s,t,1.39,1.552,.243,.066,dark);for(const q of [-1,1])k.sign(s,t+q*.04,1.39,1.49,.214,P.no[i]+' '+P.dest[i],P.color===yellow?'#dcc226':'#0a6bb5',q)}
   for(let j=0;j<6;j++){const p=s=>{const [x0,z0]=line.track(s,0),[x1,z1]=line.track(s,1);const t=d*(w/2-.44);return [x0+(x1-x0)*t,z0+(z1-z0)*t]},A=p(c-21+j*7),Z=p(c-14+j*7);walk(A[0],A[1],Z[0],Z[1],line.altitude(c)+.335,2,.056)}}
 }
 // ---- 高架の下の改札（北口・南口。中の配置は推定）
 function concourse(k,c,w,north,south){const {b}=k,y=k.line.altitude(c),D=south-north,m=(north+south)/2
  b(c,m,.072-y,w,.097,D,0xb5ac9c);b(c,m,-.72,w,.12,D-.2,0x525d60)
  for(const [d,t,name] of [[-1,north,'北口'],[1,south,'南口']]){
   b(c,t,-.72,w+.6,.46,.16,cream);b(c,t+d*.35,-1.0,w+.6,.05,.8,iron);k.sign(c,t+d*.1,-.72,w*.72,.33,'JR  錦糸町駅　'+name,'#12703f',d)
   for(let j=-4;j<=4;j++)b(c+j*w/9,t+d*.5,-1.04,.45,.02,.06,light)
   const g=t-d*1.1;for(let j=0;j<7;j++){const s=c+(j-3)*.3;b(s,g,.235-y,.083,.242,.458,0x536469);b(s,g,.365-y,.09,.025,.471,0x89b836);b(s,g+d*.174,.38-y,.06,.014,.07,0x3288bf)}
   for(let j=0;j<4;j++){const s=c-2-j*.3;b(s,g,.37-y,.265,.49,.234,0x536062);b(s,g+d*.119,.45-y,.181,.132,.021,0x74c9ca)}
   for(const q of [-1,1]){b(c+q*(w/2+.1),t,-.95-(y-1)/2+.1,.5,y-.9,.4,cream)
    const A=k.line.track(c-3,t+d*.8),Z=k.line.track(c+3,t+d*.8);walk(A[0],A[1],Z[0],Z[1],.06,4,.11)}}}
 const K={local:kit(lines.local),rapid:kit(lines.rapid)}
 for(const k of Object.values(K)){for(const t of [-.6,.6])k.bed(k.line.from,Math.min(k.line.detail,k.line.to),t);viaduct(k)}
 for(const P of STATIONS)island(K[P.line],P)
 concourse(K.local,L.kin-9,7,-L.gapL[Math.round(L.kin-9-L.from)]-2.9,2.6)
 {// 快速線が地下から出る口
  const {b}=K.rapid,s=ramp[0];b(s-.1,0,.62,.5,.34,3.1,0x9c988c);for(const d of [-1,1])b(s-.1,d*1.3,.2,.5,1,.36,0x9c988c);b(s-.05,0,.2,.06,.9,2.3,0x0b0e10);b(s-4,0,.3,7.6,.5,3,0xa9a598)}
 // ---- 側線（貨物・電車の留置線）：高さは となりの線路と同じ（推定）
 const seen=[];for(const P of L.side){const T=curve(resample(P)),len=resample(P).length/2-1.01,y=altitude(700),line={track:T,altitude:()=>y,from:0,to:len},k=kit(line)
  let run=null;const clear=s=>{const [x,z]=T(s),d=(A,f)=>{let m=99;for(let i=0;i<A.length;i+=2)m=Math.min(m,Math.hypot(A[i]-x,A[i+1]-z));return m};return x<track(L.end-3,0)[0]&&d(L.rapid)>1.9&&d(L.local)>1.9&&!seen.some(q=>Math.hypot(q[0]-x,q[1]-z)<.7)}
  const put=(a,e)=>{if(e-a<3)return;k.beam(a,e,0,-.1,.5,.02,0x6b655b);k.beam(a,e,0,-.325,1.5,.43,cement);for(const d of [-1,1])k.beam(a,e,d*.133,0,.02,.03,0x9a8f86);for(let s=a;s<e;s+=.5)k.b(s,0,-.05,.07,.04,.48,0x8c877c)
   for(let s=a+1;s<e;s+=6){const [x,z]=T(s);if(!L.water)k.b(s,0,-y/2-.27,.45,y-.5,.45,cement)}}
  const mine=[];for(let s=0;s<=len;s+=.5){if(clear(s)){run??=s;mine.push(T(s))}else if(run!==null){put(run,s);run=null}}if(run!==null)put(run,len);seen.push(...mine)}
 function resample(P){const o=[];let d=0;for(let i=0;i<P.length-2;i+=2){const l=Math.hypot(P[i+2]-P[i],P[i+3]-P[i+1]);while(d<l){o.push(P[i]+(P[i+2]-P[i])*d/l,P[i+1]+(P[i+3]-P[i+1])*d/l);d+=1}d-=l}return o}
 return K
}
