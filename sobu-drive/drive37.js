// 車線どおりに走る車（第37版）。今の沿線の道路（Overture。車線数は幅からの推定）と Kageyu の車線を 同じ「通り道」として扱う。描画はしない。
// 通り道 path：{P:[[x,y,z],…], L, at(s), stop, node, left, right, next(), prio, turn}。つなぎ線 cx は 交差点の中の曲線
// 世界座標：x=東, z=南。進む向き(dx,dz)の左は (dz,-dx)
export function track(P){
 const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));const L=c.at(-1),n=P.length
 // はし の外は まっすぐ のばす
 return {P,c,L,at(s){let lo=0,hi=n-2;while(lo<hi){const m=(lo+hi+1)>>1;if(c[m]<=s)lo=m;else hi=m-1}const a=P[lo],b=P[lo+1],l=Math.max(1e-6,c[lo+1]-c[lo]),u=(s-c[lo])/l,k=Math.max(0,Math.min(1,u));return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*u,(b[0]-a[0])/l,(b[2]-a[2])/l]}}}
// 同じ場所に重なった点を除く（向きが計算できず、ずらした線が ふくらむ）
const thin=(P,d=.04)=>{const o=[P[0]];for(let i=1;i<P.length-1;i++)if(Math.hypot(P[i][0]-o.at(-1)[0],P[i][2]-o.at(-1)[2])>d)o.push(P[i]);const e=P.at(-1);if(o.length>1&&Math.hypot(e[0]-o.at(-1)[0],e[2]-o.at(-1)[2])<d)o.pop();o.push(e);return o}
// 折れ線を 左へ o ずらす（角は 両がわの向きの平均で）
export function shift(P,o){P=thin(P);const n=P.length,D=[];for(let i=1;i<n;i++){const x=P[i][0]-P[i-1][0],z=P[i][2]-P[i-1][2],l=Math.hypot(x,z)||1;D.push([x/l,z/l])}
 const Q=P.map((p,i)=>{const a=D[Math.max(0,i-1)],b=D[Math.min(n-2,i)];let x=a[0]+b[0],z=a[1]+b[1];const l=Math.hypot(x,z)||1;x/=l;z/=l;const e=o/Math.max(.6,x*b[0]+z*b[1]);return [p[0]+z*e,p[1],p[2]-x*e]})
 const R=[Q[0]];for(let i=1;i<n;i++){const d=D[i-1],r=R.at(-1);if((Q[i][0]-r[0])*d[0]+(Q[i][2]-r[2])*d[1]>.02)R.push(Q[i]);else if(i===n-1&&R.length>1)R[R.length-1]=Q[i]}return R.length>1?R:[Q[0],Q.at(-1)]}
// 折れ線の角を 半径 R くらいの曲線に丸める（車は その場で 向きを変えられない）
export function round(P,R=1.7){P=thin(P);const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],u=Math.hypot(a[0]-b[0],a[2]-b[2]),v=Math.hypot(c[0]-b[0],c[2]-b[2]),t=Math.acos(Math.max(-1,Math.min(1,((b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2]))/(u*v||1))))
  if(t<.06){o.push(b);continue}const d=Math.min(R*Math.tan(Math.min(t,2.6)/2),u*.48,v*.48),f=(q,l)=>b.map((w,j)=>w+(q[j]-w)*d/l),A=f(a,u),C=f(c,v),n=Math.max(2,Math.ceil(t/.16));for(let j=0;j<=n;j++){const k=j/n,m=1-k;o.push(A.map((w,q)=>w*m*m+b[q]*2*m*k+C[q]*k*k))}}o.push(P.at(-1));return o}
// 2つの向きを なめらかにつなぐ曲線（3次ベジェ）
export function bend(a,b,n=10,cap=99){
 // 角の交点までの長さが ちがう時は 長い方を まっすぐ進んでから 曲がる（右折の近道・左折の大回りをしない）
 const c=a[3]*b[4]-a[4]*b[3];if(Math.abs(c)>.34&&cap){const X=b[0]-a[0],Z=b[2]-a[2],u=(X*b[4]-Z*b[3])/c,v=-(a[3]*Z-a[4]*X)/c*-1,w=-v;if(u>0&&w>0){const m=Math.min(u,w,cap),A=[a[0]+a[3]*(u-m),a[1],a[2]+a[4]*(u-m),a[3],a[4]],B=[b[0]-b[3]*(w-m),b[1],b[2]-b[4]*(w-m),b[3],b[4]],o=bend(A,B,n,0);if(u-m>.05)o.unshift(a.slice(0,3));if(w-m>.05)o.push(b.slice(0,3));return o}}
 const d=Math.hypot(b[0]-a[0],b[2]-a[2]),h=d*.39,o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t,k0=u*u*u,k1=3*u*u*t,k2=3*u*t*t,k3=t*t*t;o.push([a[0]*k0+(a[0]+a[3]*h)*k1+(b[0]-b[3]*h)*k2+b[0]*k3,a[1]+(b[1]-a[1])*t,a[2]*k0+(a[2]+a[4]*h)*k1+(b[2]-b[4]*h)*k2+b[2]*k3])}return o}
const turnOf=(ax,az,bx,bz)=>Math.atan2(ax*bz-az*bx,ax*bx+az*bz)   // +＝右へ（z が南向きなので）
const kindOf=t=>t<-.6?2:t>.6?4:1                                    // 1=直進 2=左 4=右

// 車線の数：大通りは 1車線2.8m、それより細い道は 3.15m として 幅から決める（推定）
export const lanesIn=(w,c)=>Math.max(1,Math.floor(w/(c>0&&c<4?.655:.74)))
// ---- 今の道路から 車線を作る。k＝1つの向きの道 {P,L,hw,one,lanes,a,b,c,e}
export const sideOf=(k,i)=>k.one?k.hw-(k.hw+(k.inn||k.hw))*(i+.5)/k.lanes:k.lanes===1?(k.hw<.42?0:Math.min(k.hw*.5,.37)):k.hw*(1-(i+.5)/k.lanes)
export function inferred(adj,sigN){
 const hub=new Map()
 // 道幅が 短い間（長さ8未満）だけ 前後より広い所は、前後の幅で走る（ふくらみに合わせて 波打たない）
 const wid=k=>{if(k.dw)return k.dw;let hw=k.hw;if(k.L<8&&k.c>0){let m=0;for(const at of [0,1]){const q=k.r.at(at?k.L:0),sg=at?1:-1;let b=0;for(const o of adj.get(at?k.b:k.a)||[]){if(!o.car||o.dead||o.e===k.e||o.one!==k.one)continue;const v=o.r.at(0);if((v[3]*q[3]+v[4]*q[4])*sg>.9)b=Math.max(b,o.hw)}m=Math.max(m,b)}if(m>.3&&m<hw)hw=m}
  return k.dw={hw,one:k.one,inn:hw===k.hw?k.inn:0,lanes:hw===k.hw?k.lanes:lanesIn(k.one?2*hw:hw,k.c)}}
 const num=k=>wid(k).lanes,side=(k,i)=>sideOf(wid(k),i)
 // 信号のある1つの大きな交差点の 中にある短い道：ここでは 信号を待たない
 const inner=k=>{const a=sigN.get(k.a),b=sigN.get(k.b);return !!a&&!!b&&a.cl!==undefined&&a.cl===b.cl}
 const live=n=>(adj.get(n)||[]).filter(k=>k.car&&!k.dead)
 // 交差点で どれだけ手前から 曲がり始めるか：交わる道の半分の幅まで
 // 角を 半径4.5mより急に 曲がらないだけの 余裕をとる。車線の位置が横へずれる所は その4倍の長さで 寄せる
 const trim=(n,k,at)=>{if(k.c===0)return Math.min((adj.get(n)||[]).length>2?4:.5,k.L*.25);const es=new Set();let r=0,cnt=0,g=.25;const q=k.r.at(at?k.L:0),sg=at?1:-1;for(const o of adj.get(n)||[]){if(!o.car||es.has(o.e))continue;es.add(o.e);cnt++;if(o.e===k.e)continue;const v=o.r.at(0),dot=(v[3]*q[3]+v[4]*q[4])*sg,t=Math.acos(Math.max(-1,Math.min(1,dot)));if(Math.abs(dot)<.85)r=Math.max(r,o.hw)
   if(t<1)g=Math.max(g,1.7*Math.tan(t/2),2*Math.abs(Math.abs(side(k,0))-Math.abs(side(o,0))));else if(t<2.4)g=Math.max(g,(cnt>2||r?r*.6:0)+1.05)}
  return Math.min(k.L*.45,Math.max(g,cnt>2?Math.max(.45,r+.25):0))}
 const lane=(k,i)=>{k.lp??=[];if(k.lp[i])return k.lp[i];const t0=trim(k.a,k,false),t1=trim(k.b,k,true),Q=[k.r.at(t0).slice(0,3)];for(let j=0;j<k.r.c.length;j++)if(k.r.c[j]>t0+.05&&k.r.c[j]<k.L-t1-.05)Q.push(k.P[j]);Q.push(k.r.at(k.L-t1).slice(0,3))
  const p=track(round(shift(Q,side(k,i))));Object.assign(p,{k,i,t0,node:group(k.b),q:[],cx:new Map(),turn:0,prio:k.c,low:k.c>=5,bare:k.e.bare})
  if(k.c>0&&sig(k))p.stop=Math.min(p.L,k.L-t0-1.75);else p.stop=p.L
  Object.defineProperty(p,'left',{get:()=>i>0?lane(k,i-1):null});Object.defineProperty(p,'right',{get:()=>i<num(k)-1?lane(k,i+1):null});return k.lp[i]=p}
 // 広い通りどうしの交差点は 地図では 短いつなぎ道（車道の端が無い 長さ6.5未満、または 車が収まらない長さ2.6未満）に分かれている。中の道は 通り道にせず、まとめて1つの交差点とみなす
 const mid0=k=>k.c>0&&(k.L<2.6||k.L<6.5&&k.e.bare||k.L<9&&inner(k))&&live(k.b).some(n=>n.e!==k.e)&&live(k.a).some(n=>n.e!==k.e)
 // ガード下などで 短い道が長く続く所を 丸ごと1つの交差点にすると 向こうへ抜けられない。短い道から順にまとめ、さしわたし 約55m をこえる分は ふつうの道にする
 const wideE=new Set()
 const build=()=>{wideE.clear();const M=[],box=new Map(),root=m=>{while(hub.has(m)&&hub.get(m)!==m)m=hub.get(m);return m};hub.set('ok','ok')
  for(const L of adj.values())for(const k of L)if(k.car&&!k.dead&&mid0(k))M.push(k);M.sort((a,b)=>a.L-b.L)
  const bx=(m,q)=>box.get(m)||[q[0],q[2],q[0],q[2]]
  for(const k of M){const a=root(k.a),b=root(k.b);if(a===b){hub.has(b)||hub.set(b,b);continue}const A=bx(a,k.r.at(0)),B=bx(b,k.r.at(k.L)),C=[Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[2],B[2]),Math.max(A[3],B[3])]
   if(Math.hypot(C[2]-C[0],C[3]-C[1])>(k.L<1.5?17:13)){wideE.add(k.e);continue}
   hub.set(a,b);hub.has(b)||hub.set(b,b);box.set(b,C)}
  for(const m of [...hub.keys()])hub.set(m,root(m))}
 const mid=k=>{if(!hub.size)build();return mid0(k)&&!wideE.has(k.e)}
 const group=n=>{if(!hub.size)build();return hub.get(n)??n}
 // この車線から行ける先：左折は左はし、右折は右はしの車線から。Uターンはしない
 const next=p=>{const k=p.k,e=p.at(p.L),all=[],seen=new Set([k.a,k.b])
  const dig=(n,d)=>{for(const o of live(n)){if(o.e===k.e||k.c!==0&&o.c===0&&k.c>=5)continue;if(mid(o)){if(d<9&&!seen.has(o.b)){seen.add(o.b);dig(o.b,d+1)}}else if(!all.includes(o))all.push(o)}};dig(k.b,0)
  const C=[];for(const n of all){const v=n.r.at(Math.min(.3,n.L/2)),q=lane(n,0).at(0),t=turnOf(e[3],e[4],v[3],v[4]),f=(q[0]-e[0])*e[3]+(q[2]-e[2])*e[4];if(Math.abs(t)>2.5||f<-.4)continue
   C.push([n,t,kindOf(t),(n.day?(n.c===0&&k.c>0?150:n.day[0])/300:n.hw)*(Math.abs(t)<.5?4:t>0?.3:1)*(live(n.b).some(o=>o.e!==n.e)||typeof n.b==='string'?1:.05)])}
  const pick=free=>C.filter(([,,d])=>free||num(k)===1||!(d===2&&p.i>0||d===4&&p.i<num(k)-1)).map(([n,,d,w])=>{const j=d===2?0:d===4?num(n)-1:num(k)===1?0:Math.min(num(n)-1,Math.round(p.i*(num(n)-1)/Math.max(1,num(k)-1)));return [link(p,lane(n,j),d),w]})
  const O=pick(false);return O.length?O:pick(true)}
 const link=(p,to,d)=>{let c=p.cx.get(to);if(c&&!c.to.k?.dead)return c;c=track(bend(p.at(p.L),to.at(0),10,d===4?2.4:3.5));Object.assign(c,{to,from:p,easy:d===1?easy(p.k,to.k):0,node:p.node,q:[],turn:d,prio:p.prio,isCx:true,low:p.low});p.cx.set(to,c);return c}
 // この道の終わりで見る信号。交差点の中の 信号の付いていない点に着く道も 同じ交差点の信号を見る
 const sig=k=>{const q=sigN.get(k.b);if(q)return q;const g=group(k.b);if(g===k.b&&!hub.has(g))return null;if(!hub.sig){hub.sig=new Map();for(const [n,q] of sigN)if(hub.has(n))hub.sig.set(hub.get(n),q)}return hub.sig.get(g)||null}
 // 止まって確かめる必要のない所：2＝道のつなぎ目だけ、1＝信号の無い所で 細い道だけが交わる 広い道の直進
 const easy=(k,t)=>{if(!k||!t||sig(k)||k.b!==t.a||group(k.b)!==k.b||k.c===0)return 0;let o=9;const S=new Set();for(const e of adj.get(k.b)||[])if(e.e!==k.e&&e.e!==t.e&&e.c<7&&!S.has(e.e)){S.add(e.e);o=Math.min(o,e.c)}return !S.size?2:k.c<4&&o>=5||k.c<3&&o>=4?1:0}
 return {lane,next,link,mid,num,sig,reset(){hub.clear();hub.sig=null}}}

// ---- Kageyu の車線：データの番号どおりに つなぐ
export function kageyu(d,groundY){
 const k=d.k,pt=a=>{let x=0,z=0;const o=[];for(let i=0;i<a.length;i+=2){x+=a[i];z+=a[i+1];const X=d.o[0]+x/k,Z=d.o[1]+z/k;o.push([X,groundY(X,Z)+.006,Z])}return o}
 const J=d.junc.map(([x,z,s,a],i)=>({id:'K'+d.id+i,x:d.o[0]+x/k,z:d.o[1]+z/k,sig:s,rx:Math.cos(a*Math.PI/180),rz:Math.sin(a*Math.PI/180)})),out=new Map(),into=new Map(),A=[]
 d.lanes.forEach((r,i)=>{const p=track(pt(r[10]));if(!(p.L>.02)){A.push(null);return}
  Object.assign(p,{K:d.id,n:i,q:[],kind:r[0],isCx:r[0]===1,from0:r[1],to0:r[2],arrow:r[0]?0:r[5],turn:r[0]?r[5]:0,speed:r[6],hw:r[7]*.00235/2,flag:r[8],node:r[9]>=0?J[r[9]].id:null,sig:r[9]>=0&&J[r[9]].sig,prio:r[6]>=50?2:r[6]>=40?4:5,low:false,stop:p.L});A.push(p)
  if(!out.has(r[1]))out.set(r[1],[]);out.get(r[1]).push(p);if(!into.has(r[2]))into.set(r[2],[]);into.get(r[2]).push(p)})
 d.lanes.forEach((r,i)=>{const p=A[i];if(!p)return;p.left=A[r[3]]||null;p.right=A[r[4]]||null;p.out=out.get(r[2])||[];p.in=into.get(r[1])||[]})
 for(const p of A)if(p?.isCx){p.from=p.in[0];p.to=p.out[0];p.prio=p.from?.prio??5}
 // 停止線：いちばん近い車線に のせる
 const lanes=A.filter(p=>p&&!p.isCx),H=new Map(),key=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);for(const p of lanes)for(let s=0;s<=p.L;s+=1){const q=p.at(s),K=key(q[0],q[2]);let L=H.get(K);if(!L)H.set(K,L=new Set());L.add(p)}
 for(const s of d.stop){const X=d.o[0]+s[0]/k,Z=d.o[1]+s[1]/k,a=s[2]/1000,w=s[4]*.00235/2,see=new Set();for(const x of [-4,0,4])for(const z of [-4,0,4])for(const p of H.get(key(X+x,Z+z))||[])see.add(p)
  for(const p of see){let b=null,bd=.35;for(let t=0;t<=p.L;t+=.15){const q=p.at(t),dx=q[0]-X,dz=q[2]-Z,u=Math.abs(dx*Math.cos(a)+dz*Math.sin(a)),v=Math.abs(-dx*Math.sin(a)+dz*Math.cos(a));if(u<bd&&v<w+.1&&q[3]*Math.cos(a)+q[4]*Math.sin(a)>.7){bd=u;b=t}}if(b!==null){p.stop=Math.min(p.L,b-.06);p.line=true}}}
 for(const p of lanes)if(p.line)p.node=p.out.find(c=>c.node)?.node||null
 // 先が無い車線（駐車場や 途切れた所）へは なるべく行かない
 for(let n=0;n<4;n++)for(const p of lanes)if(!p.blind&&!(p.flag&18)&&p.out.every(c=>c.blind||c.to?.blind))p.blind=true
 return {lanes,all:A.filter(Boolean),J}}

// ---- 走らせる。opt：light(path)→0青1黄2赤, next(path)→[[つなぎ線または次の車線,重み],…], rnd
export function driver({light,next,rnd,onEnd}){
 const shut=(t,a)=>t.stop<a.K.L+.15&&(light(t)>0||light(t,3.5)>0)   // 出た先の すぐ目の前が 赤（着くころに赤）で、止まる場所がない
 const act=new Map(),hit=new Map()                                // 交差点ごとの「いま中にいる車」、線どうしが ぶつかるか
 const clash=(a,b)=>{if(a===b||a.from&&a.from===b.from||a.K&&a.K===b.K&&a.from0===b.from0||a.to!==b.to&&a.from?.k&&a.from.k===b.from?.k&&a.to?.k===b.to?.k)return false;   // 同じ道から同じ道へ 並んで進む車どうしは ぶつからない
  let m=hit.get(a);if(!m)hit.set(a,m=new Map());let r=m.get(b);if(r!==undefined)return r;r=false
  const cut=p=>{const n=Math.max(2,Math.ceil(p.L/.3)),o=[];for(let i=0;i<=n;i++)o.push(p.at(p.L*i/n));return o},U=cut(a),V=cut(b);for(let j=V.length-1;j>=0&&r===false;j--)for(const u of U)if(Math.hypot(u[0]-V[j][0],u[2]-V[j][2])<.62){r=b.L*Math.min(1,(j+1)/(V.length-1))+.01;break}m.set(b,r);return r}   // ぶつかる時は 相手の線の上で 最後にぶつかる所までの長さ
 // 中にいる相手が もう ぶつかる所を通りすぎたか
 const past=(c,b)=>{const u=b.end!==null?b.cx.L+b.a.od-b.end+b.a.K.L*.5+.1:b.a.p===b.cx?b.a.s:-9;return u-b.a.K.L/2>clash(c,b.cx)}
 // 交差点の中で 止まっている車の 横を、ふれずに通れるか
 const touch=(c,b)=>{const u=Math.cos(b.yaw)*b.K.L*.5,w=-Math.sin(b.yaw)*b.K.L*.5,n=Math.ceil(c.L/.3)+4;for(let i=0;i<=n;i++){const q=c.at(c.L*i/(n-4)-.3);for(const k of [-1,-.5,0,.5,1])if(Math.hypot(q[0]-b.x-u*k,q[2]-b.z-w*k)<.58)return true}return false}
 const weigh=L=>{let t=0;for(const v of L)t+=v[1];let r=rnd()*t;for(const v of L)if((r-=v[1])<=0)return v[0];return L[0]?.[0]||null}
 // 車の位置：前輪と後輪を 通り道の上に置いて、その間の向きを 車の向きにする（すべらない）
 const spot=(a,u)=>{let s=a.s+u,p=a.p,x;if(s>p.L&&a.nx){const c=a.nx;x=s-p.L<=c.L||!c.to?c.at(s-p.L):c.to.at(s-p.L-c.L)}else if(s<0&&a.pv){let q=a.pv[0];s+=q.L;if(s<0&&a.pv[1]){q=a.pv[1];s+=q.L}x=q.at(s)}else x=p.at(s)
  const k=a.lc?1-Math.min(1,Math.max(0,(a.od+u-a.lc.d)/a.lc.len)):0,o=k>0?a.lc.o*k*k*(3-2*k):0;return [x[0]+x[4]*o,x[1],x[2]-x[3]*o]}
 const pose=a=>{const h=a.K.L*.3,f=spot(a,h),b=spot(a,-h);a.x=(f[0]+b[0])/2;a.y=(f[1]+b[1])/2;a.z=(f[2]+b[2])/2;a.yaw=Math.atan2(-(f[2]-b[2]),f[0]-b[0])}
 const choose=a=>{const L=next(a.p).filter(v=>!v[0].dead&&!(v[0].to?.k?.dead));a.nx=weigh(L);a.ask=true;return a.nx}
 // 交差点の予約：入る前に取り、車の後ろが抜けてから返す。短い道が続く所では 2つ持つこともある
 const leave=a=>{for(const e of a.res||[])act.get(e.n)?.delete(e);a.res=[]}
 const hold=(a,c)=>{if(c.node==null)return;const e={n:c.node,a,cx:c,end:null};let s=act.get(c.node);if(!s)act.set(c.node,s=new Set());s.add(e);(a.res??=[]).push(e)}
 const prioOf=c=>(c.prio??5)*10+(c.turn===1?0:c.turn===2?3:6)
 function move(cars,dt){
  for(const a of cars)a.p.q.push(a)
  for(const a of cars){const q=a.p.q;if(q.length>1&&!q.sorted){q.sort((m,n)=>m.s-n.s);q.sorted=true}}
  const AT=new Map(),NONE=[];for(const a of cars)if(!a.p.isCx&&a.p.node!=null){const L=AT.get(a.p.node);L?L.push(a):AT.set(a.p.node,[a])}   // 交差点ごとに 近づいている車
  // 合流：同じ車線へ入る車どうしは 近い方が先。分かれ道：同じ車線から出た車が まだ離れていない間は 前の車とみなす
  const TO=new Map(),FR=new Map(),put=(M,k,v)=>{const L=M.get(k);L?L.push(v):M.set(k,[v])};cars.forEach((a,i)=>{a.no=i;if(a.p.isCx){a.to=a.p.to;a.rest=a.p.L-a.s;if(a.p.from)put(FR,a.p.from,a)}else if(a.nx?.isCx&&a.ok){a.to=a.nx.to;a.rest=a.p.L-a.s+a.nx.L}else a.to=null;if(a.to&&a.rest<9)put(TO,a.to,a)})
  for(const a of cars){const p=a.p,h=a.K.L/2;let room=99;const q=p.q,i=q.indexOf(a)
   for(let j=i+1;j<q.length;j++)if(q[j]!==a){room=q[j].s-a.s-h-q[j].K.L/2-.25;break}
   const left=p.L-a.s
   if(!a.ask&&left<6)choose(a)
   // 先の通り道にいる車
   if(room>left-h&&a.nx){let d=left,c=a.nx;for(let n=0;n<3&&c&&d<9;n++){let m=null;for(const b of c.q)if(b!==a&&(!m||b.s<m.s))m=b;if(m){room=Math.min(room,d+m.s-h-m.K.L/2-.25);break}d+=c.L;c=c.to}}
   if(a.to&&a.rest<9)for(const b of TO.get(a.to))if(b!==a&&b.p!==p&&(b.rest<a.rest||b.rest===a.rest&&b.no<a.no))room=Math.min(room,a.rest-b.rest-h-b.K.L/2-.25)
   {const f=p.isCx?p.from:p,at=p.isCx?a.s:-left;if(f&&at>-6)for(const b of FR.get(f)||NONE)if(b!==a&&b.p!==p&&b.s>at&&b.s-b.K.L/2<1.5)room=Math.min(room,b.s-at-h-b.K.L/2-.2)}
   if(!p.isCx){
    const go=a.nx,g0=p.stop-a.s-h,g=g0>-.25?g0:left-h*.6                   // 止まる所まで
    if(!go&&a.ask&&left<4){room=Math.min(room,Math.max(0,left-h));if(a.v<.08&&(a.w=(a.w||0)+dt)>2){onEnd(a);continue}}   // 行き止まり：止まってから 見えない所へ移る
    // 進むと決めたあと、前の車を待つ間に 赤になったら 取り消して 止まる
    if(a.ok&&go?.isCx&&g0>0&&light(p)>0&&g0>a.v*a.v/6+.02){a.ok=false;if(a.res)a.res=a.res.filter(e=>e.cx!==go||(act.get(e.n)?.delete(e),false))}
    if(go&&!a.ok&&left<7){const c=go.isCx?go:null
     if(!c||c.easy===2&&!(c.to&&shut(c.to,a)))a.ok=true
     else{const red=light(p),sig=red>=0;let wait=red===2&&g0>-.05||red===1&&g>a.v*a.v/6+.02   // 赤で もう停止線を越えている車は 通りぬける
      if(!wait&&g<Math.max(1.2,a.v*a.v/3+.9)){                           // 交差点へ入ってよいか
       const S=act.get(p.node);let fly=0;a.why=0;if(S)for(const b of S)if(b.a!==a){if(b.cx!==c&&clash(c,b.cx)&&!past(c,b)&&!(b.cx.from===undefined?0:b.cx.from!==p&&b.cx.from?.k&&b.cx.from.k===p.k&&b.cx.to?.k===c.to?.k&&(b.end!==null||b.a.p===b.cx&&b.a.s>(b.a.K.L+a.K.L)/2+.4))&&!((a.w||0)>1.5&&b.a.v<.05&&!touch(c,b.a))&&!((a.w||0)>30&&b.a.v<.05)){wait=true;a.why=1;break}if(b.end===null&&(b.cx.to||b.cx.out?.[0])===(c.to||c.out?.[0]))fly+=b.a.K.L+.3}
       const t=c.to||c.out?.[0];if(!wait&&t&&!c.easy){let m=null;for(const b of t.q)if(!m||b.s<m.s)m=b;if(m&&m.s-m.K.L/2-fly<a.K.L+.35&&m.v<.35+(fly?.6:0))wait=true}   // 出口がつまっている
       if(!wait&&!sig&&t&&shut(t,a))wait=true
       // 先にゆずる：対向の直進・左折、広い道の車
       if(!wait&&!c.easy&&(a.w||0)<(c.turn===4?22:9))for(const b of AT.get(p.node)||NONE){if(b===a||b.p.isCx||b.p.node!==p.node||p.node==null||!b.nx?.isCx||b.ok||b.p===p)continue;const d=b.p.L-b.s;if(d>b.v*1.5+1.2||b.v<.25||sig&&light(b.p)===2)continue;if(prioOf(b.nx)<prioOf(c)&&clash(c,b.nx)){wait=true;break}}
       // ずっと待っている車がいたら 先に通す
       if(!wait&&c.turn!==0)for(const b of AT.get(p.node)||NONE)if(b.why===1&&b.w>10&&b.w>(a.w||0)+5&&b.p.node===p.node&&b.p!==p&&b.nx?.isCx&&p.node!=null&&!(sig&&light(b.p)===2)&&clash(c,b.nx)){wait=true;break}
       if(!wait){a.ok=true;a.why=0;hold(a,c)}
      }else if(!wait)wait=g<Math.max(1.5,a.v*a.v/2.4+1)
      if(wait&&!a.ok)room=Math.min(room,Math.max(0,g-.06))
      a.w=wait&&a.v<.1?(a.w||0)+dt:a.ok?0:a.w}}
    // 車線変更：途中で消える車線・専用レーンの入口
    if(!a.lc||a.od>a.lc.d+a.lc.len){if(a.pl!==p){a.pl=p;a.want=0;if(p.flag!==undefined){if(!p.out?.length||p.flag&2)a.want=3;else for(const [s,n] of [[1,p.left],[2,p.right]])if(n&&n.flag&1&&rnd()<.45){a.want=s;break}}}
     if(a.want&&left>2.4&&!a.ok)for(const [s,n] of [[1,p.left],[2,p.right]])if(n&&a.want&s&&!n.isCx){const c=p.at(a.s);let b=-1,bd=1.6;for(let t=.2;t<n.L-1.6;t+=.25){const e=n.at(t),d=Math.hypot(e[0]-c[0],e[2]-c[2]);if(d<bd){bd=d;b=t}}if(b<0)continue
       {const e=n.at(b);if(Math.abs((c[0]-e[0])*e[3]+(c[2]-e[2])*e[4])>.25)continue}   // となりの車線が まだ始まっていない
       if(n.q.some(o=>Math.abs(o.s-b)<(o.K.L+a.K.L)/2+.5)){if(left<5)room=Math.min(room,Math.max(.1,left-2.6));continue}
       const e=n.at(b),o=(c[0]-e[0])*e[4]-(c[2]-e[2])*e[3];a.p=n;a.s=b;a.pv=null;a.nx=null;a.ask=false;a.want=0;a.pl=n;a.lc={o,d:a.od,len:Math.max(2.2,Math.min(4.5,a.v*2.2))};break}}
   }
   // 曲がる所は ゆっくり（曲がり具合から。横向きの力 約2m/s2）
   const cv=p.isCx?p.turn===1&&p.L>1.2?.95:.55:left<2.2&&a.nx&&a.nx.isCx&&a.nx.turn!==1?.65:1
   const top=a.max*(p.speed?Math.min(1,p.speed/50):p.low?.62:1)*cv,want=Math.min(top,Math.sqrt(Math.max(0,room)*2*1.6))
   a.v+=Math.max(-3.4*dt,Math.min(1.1*dt,want-a.v));if(a.v<0)a.v=0}
  for(const a of cars){a.p.q.length=0;a.p.q.sorted=false}
  for(const a of cars){const d=a.v*dt;a.s+=d;a.od+=d
   if(a.res?.length&&a.res.some(e=>e.end!==null&&a.od>e.end))a.res=a.res.filter(e=>e.end===null||a.od<=e.end||(act.get(e.n)?.delete(e),false))
   if(a.p.isCx&&!a.res?.some(e=>e.cx===a.p))hold(a,a.p)
   while(a.s>a.p.L){if(!a.nx||!a.nx.isCx&&!a.nx.at){if(!choose(a)){leave(a);onEnd(a);break}}
    a.s-=a.p.L;if(a.p.isCx)for(const e of a.res||[])if(e.cx===a.p)e.end=a.od-a.s+a.K.L*.5+.1;a.pv=[a.p,a.pv?.[0]];a.p=a.nx;a.ask=false;a.ok=false;a.nx=null;if(a.p.to){a.nx=a.p.to;a.ask=true}else choose(a)}
   pose(a)}
 }
 return {move,pose,leave,choose,clash,act,forget(f){for(const m of [hit])for(const c of m.keys())if(f(c))m.delete(c)}}}
