// 交差点の中：ほかの道の車道の中に 歩道・白線・中央分離帯・柱を 置かないための 判定（第33版）
// 広い通りは 上り・下りが 別々の線なので、交差点の中に 短いつなぎ道ができ、そこにも 歩道や白線が付いて 島のように浮いていた。
// roads: {c:種類, hw:車道の半分, par:反対車線の手前のはしまで（マイナス側。間は中央分離帯）, P:[[x,y,z],…]}
export function carriage(roads,cell=6){
 const grid=new Map(),use=roads.filter(e=>e.c>0&&e.c<7&&e.hw>=.5)
 for(const e of use)for(let i=1;i<e.P.length;i++){const a=e.P[i-1],b=e.P[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<1e-4)continue
  const s={e,x:a[0],z:a[2],dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l,l,y0:a[1],y1:b[1]},m=Math.max(e.hw,e.par||0)
  for(let X=Math.floor((Math.min(a[0],b[0])-m)/cell);X<=Math.floor((Math.max(a[0],b[0])+m)/cell);X++)for(let Z=Math.floor((Math.min(a[2],b[2])-m)/cell);Z<=Math.floor((Math.max(a[2],b[2])+m)/cell);Z++){const k=X+','+Z;let q=grid.get(k);if(!q)grid.set(k,q=[]);q.push(s)}}
 // (x,z) が me 以外の車道の中か。dir=[dx,dz] をわたすと、ななめ・直角に交わる道だけを見る（ならんで走る道の線は 消さない）
 return (x,z,me,dir=null,pad=0,y=null)=>{const q=grid.get(Math.floor(x/cell)+','+Math.floor(z/cell));if(q)for(const s of q){if(s.e===me)continue;if(dir&&Math.abs(dir[0]*s.dx+dir[1]*s.dz)>.82)continue
  const X=x-s.x,Z=z-s.z,u=X*s.dx+Z*s.dz;if(u<-.05||u>s.l+.05)continue;if(y!=null&&Math.abs(s.y0+(s.y1-s.y0)*u/s.l-y)>.8)continue
  const o=X*s.dz-Z*s.dx;if(o<s.e.hw-pad&&o>-(s.e.par||s.e.hw)+pad)return true}return false}}
// s0〜s1 のうち ok(s) が つづく所だけを [始め,終わり] の列で返す。min より短い切れはしは 捨てる
export function spans(s0,s1,ok,min=.6,step=.15){const out=[],n=Math.max(1,Math.ceil((s1-s0)/step));let a=null;for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;if(ok(s)){if(a===null)a=s}else if(a!==null){const e=s-(s1-s0)/n;if(e-a>=min)out.push([a,e]);a=null}}if(a!==null&&s1-a>=min)out.push([a,s1]);return out}
// 標示も歩道も付けない道：大きい交差点の中の 短いつなぎ道（6.5未満で 両はしが三つ又以上）と、広場や敷地へ入る 短い行き止まり（14未満）
// roads には 節の番号 a・b も要る。返り値は [つなぎ道の集まり, 行き止まりの先の点]
export function plain(roads){const arm=new Map(),out=new Set(),ends=[],use=roads.filter(e=>e.c>0&&e.c<7)
 for(const e of use)for(const n of [e.a,e.b]){const q=arm.get(n)||{n:0,hw:0};q.n++;q.hw=Math.max(q.hw,e.hw);arm.set(n,q)}
 for(const e of use){const A=arm.get(e.a),B=arm.get(e.b);let L=0;for(let i=1;i<e.P.length;i++)L+=Math.hypot(e.P[i][0]-e.P[i-1][0],e.P[i][2]-e.P[i-1][2])
  if(L<6.5&&A.n>=3&&B.n>=3&&Math.max(A.hw,B.hw)>=1)out.add(e);else if(L<14&&e.hw>=.66&&(A.n===1||B.n===1)){out.add(e);ends.push(A.n===1?e.P[0]:e.P.at(-1))}}
 return [out,ends]}
