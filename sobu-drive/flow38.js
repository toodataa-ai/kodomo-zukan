// 実際の交通量と人口に合わせた 車と人の出し入れ（第38版）。描画はしない。
// 見ている所の まわり（中心からの |x|+|z| が R 以内）だけに置く。新しく入った所は 道の上の台数（人数）で うめ、
// そのあとは 範囲のはしを 内がわへ横切る道から「1時間の台数」の速さで 入れる。だから 通る台数が 調査の値に そろう
// 線 line：{at(s)→[x,y,z,dx,dz], L, den=長さ1あたりの数, rate=1秒に入る数, v=進む速さ, head=ここから始まる(前の道が無い), put(s)→置けたら true, dead}
export function field({rnd,step=12,every=.2}){
 let C=[],t=0,last=-9,was=null
 const lot=n=>Math.floor(n)+(rnd()<n%1?1:0)
 const api={cells:()=>C.length,
  add(l){const n=Math.max(1,Math.ceil(l.L/step));for(let i=0;i<n;i++){const s0=l.L*i/n,s1=l.L*(i+1)/n,a=l.at(s0),b=l.at(s1),m=l.at((s0+s1)/2);C.push({l,s0,s1,a:[a[0],a[2]],b:[b[0],b[2]],m:[m[0],m[2]],on:-1,due:0,i})}},
  clean(){C=C.filter(c=>!c.l.dead?.())},
  reset(){for(const c of C){c.on=-1;c.due=0}was=null},
  // R=置く範囲、see=見える範囲。見える所には あとから わいて出ない（初めて うめる時だけ）
  run(dt,x,z,R,see){t+=dt;if(t-last<every)return;const d=Math.min(1,t-last);last=t;const In=R-5,D=p=>Math.abs(p[0]-x)+Math.abs(p[1]-z),mv=was?[(x-was[0])/d,(z-was[1])/d]:[0,0],jump=was&&Math.abs(x-was[0])+Math.abs(z-was[1])>R;was=[x,z]
   if(jump)for(const c of C)c.on=-1
   for(const c of C){const dm=D(c.m);if(dm>R){if(c.on>=0&&dm>R+4){c.on=-1;c.due=0}continue}const l=c.l
    if(c.on<0){c.on=t;for(let n=lot(l.den*(c.s1-c.s0));n>0;n--)for(let k=0;k<4;k++)if(l.put(c.s0+rnd()*(c.s1-c.s0)))break;continue}
    if(t-c.on<6)continue
    const da=D(c.a),db=D(c.b);let s=-1,r=l.rate
    if(da>=In&&db<In){s=c.s0+(c.s1-c.s0)*(da-In)/(da-db);const g=Math.sign(c.a[0]-x)*-mv[0]+Math.sign(c.a[1]-z)*-mv[1];r*=Math.max(0,1-Math.max(0,g)/l.v)}   // 範囲が 遠ざかる時は 追いつけない
    else if(l.head&&c.i===0&&da>see)s=.1
    if(s<0)continue
    c.due=Math.min(4,c.due+(rnd()<r*d%1?1:0)+Math.floor(r*d));if(c.due>0&&l.put(s))c.due--}}}
 return api}
// 調査の対象外の道（地図を足した直後・試験場など、flow38.json に無い所）の 1時間の台数と速さ。道の種類からの推定
export const GUESS={hour:[3000,1900,1250,900,260,36,6],big:[10,13,12,11,7,5,3],speed:[32,16,16,16,14,12,8]}
export const U=.235*1000          // 1km の長さ
// 道の1つの向きの [1時間の台数, 大型車の割合, 調査の速さkm/h]
export function carsOn(kind,c,one,night){const n=Math.min(c,6),[h,w,b,v]=kind||[GUESS.hour[n],GUESS.hour[n]*.45,GUESS.big[n],GUESS.speed[n]];return [(night?w:h)*(one&&c>=5?1:.5),b/100,v]}
