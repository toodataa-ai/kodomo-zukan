// 区間べつの街データを作る：node scripts/sobu/build.mjs <作業フォルダ>
// 入力：fetch.py が作った Overture Maps と PLATEAU LOD1、既存ジオラマの道路面・建物
// 出力：sobu-drive/geo29/<区間>.json と index.json
// 幅の出どころ src：0=OSMの幅の値, 1=国土地理院の道路面を測った, 2=歩道の線の位置から, 3=道の種類からの推定
import fs from 'node:fs'
import path from 'node:path'
import {APP,LINE,U,toWorld,loadCity,raster,inCore,inPoly,polyArea,grid,segDist,railways,S} from './geo.mjs'
const WORK=process.argv[2],OUT=process.env.SOBU_OUT||path.join(APP,'geo29');fs.mkdirSync(OUT,{recursive:true})
const ov=k=>JSON.parse(fs.readFileSync(path.join(WORK,'ov',k+'.geojson'))).features
const r2=v=>Math.round(v*100)/100,med=a=>{a=[...a].sort((p,q)=>p-q);return a[a.length>>1]}
const city=await loadCity(),R=raster(city.tris),rail=railways()
const GROUND_Y=(x,z)=>S.ground(x,z)
// 既存の地面データがある所（四角い範囲の中にも無い所がある）
let plain=false   // 地面データの無い試験場（line.json の near を指定した時）で、交差点の信号・横断歩道を作る間だけ 平らな地面とみなす
const inGround=(x,z)=>plain||R.height(x,z)!==null
// 車を走らせる範囲。これより外は遠景の道だけ
const NEAR=z=>LINE.near?z>LINE.near[0]&&z<LINE.near[1]:z>-235&&z<205
const BG=grid(8);for(const b of city.buildings)BG.add(...b.box,b)
const inBuilding=(x,z,low=.6)=>{for(const b of BG.near(x,z))if(b.h>low&&x>=b.box[0]&&x<=b.box[2]&&z>=b.box[1]&&z<=b.box[3]&&inPoly(x,z,b.poly))return b;return null}
const sectionOf=x=>(LINE.sections.find(s=>x>=s.x[0]&&x<s.x[1])||(x<0?LINE.sections.at(-1):LINE.sections[0])).id
const segs=ov('segment')
// ---- 道路のつながり
const CLASS={motorway:0,trunk:1,primary:2,secondary:3,tertiary:4,residential:5,unclassified:5,living_street:5,service:6,pedestrian:7}
const HALF=[1.05,1.9,1.9,1.55,1.15,.6,.45,.5]        // 種類ごとの車道の半分の幅（推定用）
const ruleAt=(rules,t,key='value')=>{let v;for(const r of rules||[]){const [a,b]=r.between||[0,1];if(t>=a&&t<=b)v=r[key]}return v}
const nodes=new Map();const nid=(id,p)=>{if(!nodes.has(id))nodes.set(id,{i:nodes.size,x:p[0],z:p[1],e:[]});return nodes.get(id)}
let edges=[]
const resample=(p,step=1.2)=>{const o=[p[0]];for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]),n=Math.max(1,Math.ceil(l/step));for(let k=1;k<=n;k++)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n])}return o}
const len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l}
for(const s of segs){
 const P=s.properties;if(P.subtype!=='road'||!(P.class in CLASS)||P.subclass==='parking_aisle'||P.subclass==='driveway')continue
 const pts=s.geometry.coordinates.map(toWorld),cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
 const L=cum.at(-1);if(L<.05)continue
 const at=t=>{const d=t*L;let i=0;while(i<pts.length-2&&cum[i+1]<d)i++;const u=Math.min(1,(d-cum[i])/Math.max(1e-9,cum[i+1]-cum[i]));return [pts[i][0]+(pts[i+1][0]-pts[i][0])*u,pts[i][1]+(pts[i+1][1]-pts[i][1])*u]}
 let way=0;for(const a of P.access_restrictions||[])if(a.access_type==='denied'&&!a.when?.mode&&!a.when?.vehicle&&!a.when?.using&&!a.when?.during){if(a.when?.heading==='backward')way=1;if(a.when?.heading==='forward')way=-1}
 const cs=(P.connectors||[]).slice().sort((a,b)=>a.at-b.at)
 for(let i=1;i<cs.length;i++){
  const a=cs[i-1],b=cs[i],mid=(a.at+b.at)/2,level=ruleAt(P.level_rules,mid)??0
  const flags=(P.road_flags||[]).filter(f=>{const [u,v]=f.between||[0,1];return mid>=u&&mid<=v}).flatMap(f=>f.values)
  if(level<0||flags.includes('is_tunnel')||flags.includes('is_under_construction')||flags.includes('is_abandoned'))continue
  let p=[at(a.at)];for(let k=0;k<pts.length;k++)if(cum[k]/L>a.at+1e-9&&cum[k]/L<b.at-1e-9)p.push(pts[k]);p.push(at(b.at))
  const A=nid(a.connector_id,p[0]),Z=nid(b.connector_id,p.at(-1));if(A===Z)continue
  edges.push({a:way<0?Z:A,b:way<0?A:Z,p:way<0?p.reverse():p,one:way?1:0,c:CLASS[P.class],level,bridge:flags.includes('is_bridge'),link:P.subclass==='link',name:P.names?.primary||'',w:ruleAt(P.width_rules,mid)})
 }
}
const relink=()=>{for(const n of nodes.values())n.e=[];for(const e of edges){e.a.e.push(e);e.b.e.push(e)}}
relink()
const count={読みこんだ道:edges.length}
// 道の面が足もとに無い道（建物の中の通路など）は使わない。首都高（level>=1 の motorway）は高架として別に扱う
const coverage=e=>{const q=resample(e.p,.5);let on=0,n=0;for(const [x,z] of q)if(inGround(x,z)){n++;if(R.road(x,z))on++}return n?on/n:1}
edges=edges.filter(e=>{if(e.c===0)return true;e.cov=coverage(e);if(e.cov<.55&&!e.bridge)return false
 const q=resample(e.p,.5);return q.filter(([x,z])=>{const b=inBuilding(x,z);return b&&rail.near((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2).d>3.5}).length/q.length<.35})
// 同じ性質の道が1本につながるだけの点はまとめる
const same=(e,f)=>e.c===f.c&&e.one===f.one&&e.level===f.level&&e.name===f.name&&e.w===f.w&&e.bridge===f.bridge&&e.link===f.link
relink()
const SEC=new Set()
for(const n of nodes.values()){
 if(n.e.length!==2)continue;let [e,f]=n.e;if(e===f||!same(e,f))continue
 if(len(e.p)+len(f.p)>45)continue
 if(e.one){if(e.a===n)[e,f]=[f,e];if(e.b!==n||f.a!==n)continue}
 else{if(e.b!==n){e.p.reverse();[e.a,e.b]=[e.b,e.a]}if(f.a!==n){f.p.reverse();[f.a,f.b]=[f.b,f.a]}}
 if(e.a===f.b||e.b!==n||f.a!==n)continue
 e.p=[...e.p,...f.p.slice(1)];e.b=f.b;f.dead=true;f.b.e[f.b.e.indexOf(f)]=e;n.e=[]
}
edges=edges.filter(e=>!e.dead);relink()
// 行き止まりのすぐ先（道路面でつながっている所）に別の道があれば つなぐ
const onRoad=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.15);for(let i=0;i<=n;i++)if(!R.road(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
count.つなぎ直した端=0
for(const n of [...nodes.values()]){
 if(n.e.length!==1||n.e[0].c===0||!inGround(n.x,n.z))continue
 const e=n.e[0];let best=null
 for(const f of edges){if(f===e||f.c===0||f.dead)continue
  for(let i=1;i<f.p.length;i++){const a=f.p[i-1],b=f.p[i];if(Math.min(a[0],b[0])>n.x+2.2||Math.max(a[0],b[0])<n.x-2.2||Math.min(a[1],b[1])>n.z+2.2||Math.max(a[1],b[1])<n.z-2.2)continue
   const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((n.x-a[0])*dx+(n.z-a[1])*dz)/(dx*dx+dz*dz||1))),q=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(q[0]-n.x,q[1]-n.z);if(d<2.2&&(!best||d<best.d))best={f,i,q,d}}}
 if(!best||!onRoad([n.x,n.z],best.q))continue
 const {f,i,q}=best,d0=Math.hypot(q[0]-f.a.x,q[1]-f.a.z),d1=Math.hypot(q[0]-f.b.x,q[1]-f.b.z);let m
 if(d0<.3)m=f.a;else if(d1<.3)m=f.b
 else{m=nid('j'+nodes.size,q);const g={...f,a:m,p:[q,...f.p.slice(i)]};f.b.e[f.b.e.indexOf(f)]=g;f.p=[...f.p.slice(0,i),q];f.b=m;edges.push(g);m.e=[f,g]}
 // 行きすぎて戻る形（折り返し）になるなら はみ出した点を消す
 {const P=e.b===n?e.p:e.p.reverse();while(P.length>1){const u=P.at(-2),v=P.at(-1);if((v[0]-u[0])*(m.x-v[0])+(v[1]-u[1])*(m.z-v[1])<0)P.pop();else break}if(e.b!==n)e.p.reverse()}
 if(e.b===n){e.p.push([m.x,m.z]);e.b=m}else{e.p.unshift([m.x,m.z]);e.a=m}
 m.e.push(e);n.e=[];count.つなぎ直した端++
}
// ほかとつながらない小さなかたまり（12点未満で範囲の端にも届かない）は走れないので外す
{const seen=new Set();for(const n of nodes.values()){if(seen.has(n)||!n.e.length)continue;const g=[n];seen.add(n);for(let i=0;i<g.length;i++)for(const e of g[i].e)for(const m of [e.a,e.b])if(!seen.has(m)){seen.add(m);g.push(m)}
 if(g.length<12&&g.every(m=>inGround(m.x,m.z)))for(const m of g)for(const e of m.e)e.dead=true}
 const k=edges.length;edges=edges.filter(e=>!e.dead);count.外した孤立路地=k-edges.length;relink()}
// ---- 幅
let EG;const edgeGrid=()=>{EG=grid(8);for(const e of edges)for(let i=1;i<e.p.length;i++)EG.add(Math.min(e.p[i-1][0],e.p[i][0]),Math.min(e.p[i-1][1],e.p[i][1]),Math.max(e.p[i-1][0],e.p[i][0]),Math.max(e.p[i-1][1],e.p[i][1]),[e,i])};edgeGrid()
const walks=segs.filter(s=>s.properties.subclass==='sidewalk').map(s=>s.geometry.coordinates.map(toWorld)),WG=grid(8)
for(const w of walks)for(let i=1;i<w.length;i++)WG.add(Math.min(w[i-1][0],w[i][0]),Math.min(w[i-1][1],w[i][1]),Math.max(w[i-1][0],w[i][0]),Math.max(w[i-1][1],w[i][1]),[w[i-1],w[i]])
// 秋葉原の中心部（車道だけの面がある所）：地図の中心線を 本物の車道の まん中へ 寄せる。交わる点は つながる道みんなの ずれに いちばん合う所へ動かす
{const near=(p,e)=>{let par=9;for(const [f,k] of EG.near(...p,5))if(f!==e&&f.one&&f.c===e.c){const a=f.p[k-1],b=f.p[k],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.abs((b[0]-a[0])*e.q[0]+(b[1]-a[1])*e.q[1])/L<.35)par=Math.min(par,segDist(...p,a,b)/2)}return par}
 const dir=(p,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]}   // 右がわ
 const C=[];let n=0,far=0
 for(const e of edges){if(!(e.c>0&&e.c<7)||!inCore(...e.p[e.p.length>>1]))continue
  const q=resample(e.p,.5),S=[],V=[];let l=0;for(let i=0;i<q.length;i++){if(i)l+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);S.push(l)}
  const m0=e.a.e.filter(f=>f.c>0&&f.c<7).length>2?1.8:0,m1=e.b.e.filter(f=>f.c>0&&f.c<7).length>2?1.8:0
  const mouth=m0&&m1&&l<7                                      // 大きい交差点の中の 短いつなぎ道は 測らない（広場のように 広く見える）
  if(!mouth)for(let i=0;i<q.length;i++){if(S[i]<m0||S[i]>l-m1||!R.road(...q[i]))continue;const d=e.q=dir(q,i),t=[0,0];for(const k of [0,1]){let u=0;while(u<4.5&&R.road(q[i][0]+d[0]*(k?-u:u),q[i][1]+d[1]*(k?-u:u)))u+=.05;t[k]=u}
   if(e.one)t[0]=Math.min(t[0],near(q[i],e));V.push([S[i],(t[0]-t[1])/2,t[0]+t[1]])}
  if(V.length>1){const w=med(V.map(v=>v[2])),g=V.filter(v=>v[2]<w*1.25+.2&&v[2]>w*.6);e.sh=g.length>1&&w<8.5?g.map((v,i)=>[v[0],med(g.slice(Math.max(0,i-5),i+6).map(u=>u[1]))]).map((v,i,G)=>{const L=G.slice(Math.max(0,i-5),i+6);return [v[0],L.reduce((t,u)=>t+u[1],0)/L.length]}):null}
  C.push([e,q,S,l])}
 const at=(e,s)=>{const g=e.sh;if(!g)return null;if(s<=g[0][0])return g[0][1];for(let i=1;i<g.length;i++)if(s<=g[i][0])return g[i-1][1]+(g[i][1]-g[i-1][1])*(s-g[i-1][0])/(g[i][0]-g[i-1][0]||1);return g.at(-1)[1]}
 const M=new Map();for(const [e,q,,l] of C)for(const [n,i,s] of [[e.a,0,0],[e.b,q.length-1,l]]){const v=at(e,s);if(v===null)continue;const d=dir(q,i),w=e.c<5?1:.25,o=M.get(n)||[0.06,0,0.06,0,0];o[0]+=w*d[0]*d[0];o[1]+=w*d[0]*d[1];o[2]+=w*d[1]*d[1];o[3]+=w*v*d[0];o[4]+=w*v*d[1];M.set(n,o)}
 const D=new Map();for(const [n,[a,b,c,x,z]] of M){const k=a*c-b*b;let X=(x*c-z*b)/k,Z=(a*z-b*x)/k;const l=Math.hypot(X,Z),f=l>1.4?1.4/l:1;if(Math.abs(n.x)<119&&Math.abs(n.z)<119)D.set(n,[X*f,Z*f])}
 for(const [e,q,S,l] of C){const A=D.get(e.a)||[0,0],B=D.get(e.b)||[0,0],T=Math.min(1.6,l/2);e.p=q.map((p,i)=>{const d=dir(q,i),v=at(e,S[i]),u=l?S[i]/l:0;let x=A[0]*(1-u)+B[0]*u,z=A[1]*(1-u)+B[1]*u;if(v!==null){const c=Math.max(-1.4,Math.min(1.4,v)),f=Math.min(1,Math.min(S[i],l-S[i])/T);const [a,b]=S[i]<l/2?A:B;x=a+(d[0]*c-a)*f;z=b+(d[1]*c-b)*f}n++;far=Math.max(far,Math.hypot(x,z));return [p[0]+x,p[1]+z]});delete e.sh;delete e.q}
 for(const [n,[x,z]] of D){n.x+=x;n.z+=z}
 // 1本の道の点を 元の細かさに もどす
 const slim=(p,t)=>{if(p.length<3)return p;let k=0,d=t;const a=p[0],b=p.at(-1);for(let i=1;i<p.length-1;i++){const v=segDist(...p[i],a,b);if(v>d){d=v;k=i}}return k?[...slim(p.slice(0,k+1),t).slice(0,-1),...slim(p.slice(k),t)]:[a,b]};for(const [e] of C)e.p=slim(e.p,.03)
 // 寄せた点に つながる ほかの道（高速の出入口・歩行者の道・範囲の外へ出る道）の はしも ついて行く
 const done=new Set(C.map(v=>v[0]));for(const e of edges){if(done.has(e))continue;const A=D.get(e.a),B=D.get(e.b);if(!A&&!B)continue;const q=resample(e.p,.5),l=len(q);let s=0;e.p=slim(q.map((p,i)=>{if(i)s+=Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]);const u=Math.max(0,1-s/3),v=Math.max(0,1-(l-s)/3);return [p[0]+(A?A[0]*u:0)+(B?B[0]*v:0),p[1]+(A?A[1]*u:0)+(B?B[1]*v:0)]}),.03)}
 // 寄せた時に できる 小さな折り返しを なくす（両はしの点は 動かさない）
 const fold=p=>{for(let k=0;k<200;k++){let hit=0;for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],l=Math.hypot(...u),m=Math.hypot(...v);if(Math.min(l,m)<1.2&&(u[0]*v[0]+u[1]*v[1])<.35*l*m){p.splice(i,1);hit=1;break}}if(!hit)break}return p}
 for(const e of edges)if(inCore(...e.p[0])||inCore(...e.p.at(-1)))fold(e.p)
 edgeGrid();count.中心線を寄せた=C.length;count.いちばん大きいずれ=+far.toFixed(2)}
const srcN=[0,0,0,0]
for(const e of edges){
 const q=resample(e.p,.8),W=[],SW=[],PAR=[];
 for(let i=1;i<q.length;i++){const m=[(q[i][0]+q[i-1][0])/2,(q[i][1]+q[i-1][1])/2],l=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])||1,nx=-(q[i][1]-q[i-1][1])/l,nz=(q[i][0]-q[i-1][0])/l
  if(q.length>6&&(i<3||i>q.length-3))continue
  // 並んで走る反対向きの車道までの半分
  let par=9;if(e.one)for(const [f,k] of EG.near(...m,5))if(f!==e&&f.one&&f.c===e.c){const a=f.p[k-1],b=f.p[k],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.abs((b[0]-a[0])*nx+(b[1]-a[1])*nz)/L<.35)par=Math.min(par,segDist(...m,a,b)/2)}
  PAR.push(par)
  if(inGround(...m,3)&&R.road(...m)){const s=[0,0];for(const k of [0,1]){let t=0;while(t<7&&R.road(m[0]+nx*(k?-t:t),m[1]+nz*(k?-t:t)))t+=.1;s[k]=Math.min(t,7)}W.push(par<9?[s[1],par]:[Math.min(s[0],s[1])+Math.min(.4,Math.abs(s[0]-s[1])/2),9])}
  let d=9;for(const [a,b] of WG.near(...m,4)){const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.abs((b[0]-a[0])*nx+(b[1]-a[1])*nz)/L<.3)d=Math.min(d,segDist(...m,a,b))}if(d<5)SW.push(d)
 }
 const full=W.length?med(W.map(v=>v[0])):0,par=PAR.length?med(PAR):9,core=inCore(...q[q.length>>1])
 e.full=full
 if(e.c===0){e.hw=e.link?.7:1.05;e.src=3}
 else if(e.w>1.5){e.hw=e.w*U/2;e.src=0;if(full)e.hw=Math.min(e.hw,full)}
 else if(full&&SW.length>W.length/2&&med(SW)<full+.3&&med(SW)>full*.45){e.hw=med(SW)-.35;e.src=2}
 else if(full){e.hw=core?full:full<1?full*.94:full<1.5?full-.3:full-.62;e.src=1}
 else{e.hw=HALF[e.c];e.src=3}
 if(par<9)e.hw=Math.min(e.hw,Math.max(.5,par-.12));e.par=par<9?par:0
 e.hw=Math.max(.22,Math.min(3.4,e.hw));srcN[e.src]++
}
// ---- 高さ。地上の道は道路面の高さ。首都高は高架（けたの高さは推定。上下の関係は Overture の level と線路の高さに合わせる）
const DECK=[[/1号上野線|上野/,2.95],[/6号|向島/,4.75],[/5号|池袋/,5.2]],deckOf=e=>DECK.find(([k])=>k.test(e.name))?.[1]??3.4
relink()
const hN=new Map()
for(const e of edges)if(e.c===0)for(const n of [e.a,e.b]){if(n.e.some(f=>f.c>0))hN.set(n,.03);else if(!e.link)hN.set(n,deckOf(e))}
// ランプは地上の点から 9% より急に上らない
{const dist=new Map();for(const [n,h] of hN)if(h<.1)dist.set(n,0)
 for(let k=0;k<60;k++)for(const e of edges)if(e.c===0)for(const [n,m] of [[e.a,e.b],[e.b,e.a]])if(dist.has(m)){const d=dist.get(m)+len(e.p);if(d<(dist.get(n)??1e9))dist.set(n,d)}
 for(const [n,d] of dist)if(n.e.every(e=>e.link||e.c>0)||d<20)hN.set(n,Math.min(hN.get(n)??4.75,.03+.09*d))}
for(let k=0;k<30;k++)for(const e of edges)if(e.c===0)for(const [n,m] of [[e.a,e.b],[e.b,e.a]])if(!hN.has(n)&&hN.has(m)){const o=n.e.filter(f=>f!==e&&f.c===0).flatMap(f=>[f.a,f.b]).filter(v=>hN.has(v)&&v!==n);hN.set(n,o.length?(hN.get(m)+hN.get(o[0]))/2:hN.get(m))}
// 線路の上をこえる首都高：けたの下が 架線・鉄橋（高さ約4.6）に当たらない高さにする。2段に重なる所は 上の段をさらに上げる。
// 高さが要る点から 9% の坂で もとの高さへ もどす（つながる道へも伝える）。線路の下をくぐる1号上野線は そのまま
{const over=[];for(const e of edges)if(e.c===0&&!/1号上野線|上野/.test(e.name)){let s=0;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=1;j<rail.L.length;j++){const p=rail.L[j-1],q=rail.L[j],D=(b[0]-a[0])*(q[1]-p[1])-(b[1]-a[1])*(q[0]-p[0]);if(Math.abs(D)<1e-9)continue;const t=((p[0]-a[0])*(q[1]-p[1])-(p[1]-a[1])*(q[0]-p[0]))/D,u=((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))/D;if(t>=0&&t<1&&u>=0&&u<1)over.push({e,s:s+l*t,x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,base:((hN.get(e.a)??3.4)+(hN.get(e.b)??3.4))/2})}s+=l}}
 over.sort((a,b)=>a.base-b.base);over.forEach((o,i)=>{o.y=o.x>300?5.6:5.2;for(const q of over.slice(0,i))if(o.base-q.base>1&&Math.hypot(q.x-o.x,q.z-o.z)<9)o.y=Math.max(o.y,q.y+1.7)})
 console.log('線路をこえる首都高',over.map(o=>[o.e.name,o.x.toFixed(0),o.z.toFixed(0),o.base.toFixed(1)+'→'+o.y].join(' ')))
 for(const o of over){(o.e.up??=[]).push([o.s,o.y]);const L=len(o.e.p);for(const [n,d] of [[o.e.a,o.s],[o.e.b,L-o.s]])hN.set(n,Math.max(hN.get(n)??3.4,o.y-.09*d))}
 const fixed=n=>n.e.some(f=>f.c>0);for(let k=0;k<80;k++)for(const e of edges)if(e.c===0)for(const [n,m] of [[e.a,e.b],[e.b,e.a]])if(!fixed(n)){const v=(hN.get(m)??3.4)-.09*len(e.p);if(v>(hN.get(n)??3.4))hN.set(n,v)}}
for(const e of edges){
 e.p=resample(e.p,e.c===0?3:2)
 if(e.c===0){const L=len(e.p);let s=0;const a=hN.get(e.a)??3.4,b=hN.get(e.b)??3.4;e.y=e.p.map((v,i)=>{if(i)s+=Math.hypot(v[0]-e.p[i-1][0],v[1]-e.p[i-1][1]);let y=a+(b-a)*s/L;for(const [c,Y] of e.up||[])y=Math.max(y,Y-.09*Math.max(0,Math.abs(s-c)-5));return y});continue}
 e.gap=e.cov<.55?1:0;e.y=e.p.map(([x,z])=>{let h=null;if(R.road(x,z))h=R.height(x,z);else for(const [a,b] of [[.3,0],[-.3,0],[0,.3],[0,-.3]])if(h===null&&R.road(x+a,z+b))h=R.height(x+a,z+b)
  if(h===null&&inGround(x,z)&&R.water(x,z)){e.gap++;return null}return h??R.height(x,z)??GROUND_Y(x,z)+.02})
 // 川の上で道の面が抜けている所は、両岸の高さをつなぐ（橋げたを補う）
 for(let i=0;i<e.y.length;i++)if(e.y[i]===null){let a=i-1,b=i;while(b<e.y.length&&e.y[b]===null)b++;const A=a>=0?e.y[a]:e.y[b]??.05,B=b<e.y.length?e.y[b]:A;e.y[i]=A+(B-A)*((i-a)/(b-a))}
 // 1か所だけ とびはねた高さ（上にかぶさる別の面）をならす
 for(let i=1;i<e.y.length-1;i++){const m=(e.y[i-1]+e.y[i+1])/2;if(Math.abs(e.y[i]-m)>.35)e.y[i]=m}
}
// 25%より急な所は 車は通さない（既存の地形の がけを横切る道。人だけ）
count.急すぎて車を通さない道=0;for(const e of edges)if(e.c>0&&e.c<7)for(let i=1;i<e.p.length;i++){const d=Math.hypot(e.p[i][0]-e.p[i-1][0],e.p[i][1]-e.p[i-1][1]);if(d>.3&&Math.abs(e.y[i]-e.y[i-1])/d>.25&&Math.abs(e.y[i]-e.y[i-1])>.2){e.c=7;e.steep=1;count.急すぎて車を通さない道++;break}}
// 同じ点に集まる道は高さをそろえる
for(const n of nodes.values()){const on=n.e.filter(e=>e.c>0);if(!on.length)continue;const ys=on.map(e=>e.a===n?e.y[0]:e.y.at(-1)),y=med(ys);n.y=y;for(const e of on)e.y[e.a===n?0:e.y.length-1]=y}
for(const [n,h] of hN)n.y??=h
const road0=R.road;if(LINE.near){plain=true;R.road=()=>true}
// ---- 横断歩道（Overture の crosswalk の線）と信号
const near=(x,z,r,f)=>{let d=r,q=null;for(const [e,i] of EG.near(x,z,r)){if(e.dead||f&&!f(e))continue;const v=segDist(x,z,e.p0?.[i-1]??e.p[i-1],e.p0?.[i]??e.p[i]);if(v<d){d=v;q=e}}return q&&{e:q,d}}
// 道を細かくし直したので さがす表も作り直す
const EG2=grid(8);for(const e of edges)for(let i=1;i<e.p.length;i++)EG2.add(Math.min(e.p[i-1][0],e.p[i][0]),Math.min(e.p[i-1][1],e.p[i][1]),Math.max(e.p[i-1][0],e.p[i][0]),Math.max(e.p[i-1][1],e.p[i][1]),[e,i])
const nearest=(x,z,r,f=e=>e.c>0)=>{let d=r,q=null,k=0;for(const [e,i] of EG2.near(x,z,r)){if(!f(e))continue;const v=segDist(x,z,e.p[i-1],e.p[i]);if(v<d){d=v;q=e;k=i}}return q&&{e:q,d,i:k}}
const cross=[],stop=[]
for(const s of segs){if(s.properties.subclass!=='crosswalk')continue
 const c=s.geometry.coordinates.map(toWorld),a=c[0],b=c.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 if(L<.7||L>11||!inGround(...m))continue
 // 線のうち 車道の中にある部分だけを しま模様にする
 let on=[];for(let t=0;t<=1;t+=.1/L){const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;let inside=false;for(const [e,i] of EG2.near(x,z,3))if(e.c>0&&segDist(x,z,e.p[i-1],e.p[i])<e.hw-.06){inside=true;break}if(inside&&R.road(x,z))on.push(t)}
 if(on.length<5)continue
 const t0=on[0],t1=on.at(-1),A=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],Z=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1]
 cross.push([...A,...Z,R.height(...A)??0,R.height(...Z)??0])
}
count.横断歩道=cross.length
const infra=ov('infrastructure'),pick=k=>infra.filter(f=>f.geometry.type==='Point'&&f.properties.class===k).map(f=>[...toWorld(f.geometry.coordinates),f.properties.source_tags||{}]).filter(([x,z])=>inGround(x,z,1))
const sig=[...pick('traffic_signals'),...pick('crossing').filter(c=>JSON.stringify(c[2]).includes('traffic_signals'))]
for(const n of nodes.values())if(n.e.filter(e=>e.c>0).length>=3&&inGround(n.x,n.z)&&sig.some(([x,z])=>Math.hypot(x-n.x,z-n.z)<5))n.signal=1
// ---- 街の備品。車道の中なら 外へ出し、建物の中なら 使わない
const streetItems=JSON.parse(fs.readFileSync(path.join(APP,'core39-street.json')))
const used=grid(2);for(const [x,z] of [...streetItems[2],...streetItems[3]])used.add(x,z,x,z,[x,z])
const clear=(x,z,r)=>{for(const [a,b] of used.near(x,z,r))if(Math.hypot(a-x,b-z)<r)return false;return true}
const items={signal:[],lamp:[],pole:[],vend:[],tree:[],bus:[],post:[]},moved={外へ出した:0,使わない:0}
function place(kind,x,z,gap,extra=[]){
 const chuo=-35.95-.096*(z+34.62);if(kind==='tree'&&Math.abs(x-chuo)<5&&z>-56&&z<12)return      // 中央通りは 手作りの並木がある
 let q=nearest(x,z,5)
 for(let k=0;k<3&&q&&q.d<q.e.hw+gap;k++){const a=q.e.p[q.i-1],b=q.e.p[q.i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,s=((x-a[0])*nx+(z-a[1])*nz)>=0?1:-1,m=q.e.hw+gap-q.d+.01;x+=nx*s*m;z+=nz*s*m;if(!k)moved.外へ出した++;q=nearest(x,z,5)}
 if(q&&q.d<q.e.hw+gap*.5||inBuilding(x,z,.1)||!clear(x,z,kind==='vend'?.16:.3)||rail.near(x,z).d<(kind==='tree'?2:1.3)||R.water(x,z)){moved.使わない++;return}
 const y=R.height(x,z);if(y===null)return
 let ry=0;if(q){const a=q.e.p[q.i-1],b=q.e.p[q.i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,s=((x-a[0])*-dz+(z-a[1])*dx)>=0?-1:1;ry=Math.atan2(-dz/l*s,dx/l*s)}  // 道の方を向く（+z が道）
 used.add(x,z,x,z,[x,z]);items[kind].push([r2(x),r2(y),r2(z),r2(ry),...extra])
}
const LG=pick('street_lamp'),PG=pick('power_pole')
for(const n of nodes.values())if(n.signal)for(const e of n.e.filter(e=>e.c>0)){ // 交差点に入る手前の左側に信号機
 const end=e.b===n;if(!end&&e.one)continue
 const P=end?e.p:[...e.p].reverse(),k=P.length-1;let d=0,i=k;const back=Math.max(...n.e.map(f=>f.c>0?f.hw:0))+.35;while(i>0&&d<back){d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);i--}
 const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(d-back)/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;if(d<back)continue
 const x=a[0]+dx*l*u+dz*(e.hw+.16),z=a[1]+dz*l*u-dx*(e.hw+.16);if(inBuilding(x,z,.1)||rail.near(x,z).d<1.2||!clear(x,z,.4))continue
 used.add(x,z,x,z,[x,z]);items.signal.push([r2(x),r2(R.height(x,z)??0),r2(z),r2(Math.atan2(-dz,dx)),n.i,e.hw>1?1:0])}
for(const [x,z] of PG)place('pole',x,z,.1)
for(const [x,z] of LG)place('lamp',x,z,.12)
for(const [x,z] of pick('bus_stop'))place('bus',x,z,.15)
for(const [x,z] of pick('post_box'))place('post',x,z,.15)
for(const [x,z,t] of pick('vending_machine'))if(!/ticket|parking/.test(JSON.stringify(t)))place('vend',x,z,.15)
const land=ov('land')
for(const f of land)if(f.geometry.type==='Point'&&f.properties.class==='tree'){const p=toWorld(f.geometry.coordinates);if(inGround(...p,1))place('tree',...p,.15,[0])}
// 公園・緑地。木の位置データが少ない公園は 推定で少し足す（最後の値 1=推定）
const parks=[];let seed=29;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
for(const f of ov('land_use')){if(!/^(park|grass|garden|flowerbed|cemetery|playground)$/.test(f.properties.class||''))continue
 for(const poly of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[]){
  const p=poly[0].map(toWorld).slice(0,-1),A=Math.abs(polyArea(p)),cx=p.reduce((s,v)=>s+v[0],0)/p.length,cz=p.reduce((s,v)=>s+v[1],0)/p.length
  if(A<1||p.length<3)continue
  const inside=inGround(cx,cz),flat=!inside||p.every(([x,z])=>(R.height(x,z)??0)<.25);if(!flat)continue
  parks.push({c:f.properties.class,p,cx,cz})
  if(!inside||!/park|garden/.test(f.properties.class))continue
  const have=items.tree.filter(([x,,z])=>inPoly(x,z,p)).length,want=Math.min(40,Math.floor(A/4.5)),xs=p.map(v=>v[0]),zs=p.map(v=>v[1])
  for(let i=have,t=0;i<want&&t<want*5;t++){const x=Math.min(...xs)+rnd()*(Math.max(...xs)-Math.min(...xs)),z=Math.min(...zs)+rnd()*(Math.max(...zs)-Math.min(...zs)),n=items.tree.length
   if(inPoly(x,z,p)&&clear(x,z,1)){place('tree',x,z,.3,[1]);if(items.tree.length>n)i++}}
 }}
// 電線：となりの電柱（10以内）へ最大2本。線路や建物の上は通さない
const wires=[],deg=new Map(),pg=grid(10);items.pole.forEach((p,i)=>pg.add(p[0],p[2],p[0],p[2],i))
items.pole.forEach((p,i)=>{const c=[...pg.near(p[0],p[2],10)].filter(j=>j>i).map(j=>[Math.hypot(items.pole[j][0]-p[0],items.pole[j][2]-p[2]),j]).filter(v=>v[0]>2&&v[0]<10).sort((a,b)=>a[0]-b[0])
 for(const [,j] of c){if((deg.get(i)||0)>=2)break;if((deg.get(j)||0)>=2)continue;const q=items.pole[j];let ok=true
  for(let t=.08;t<.93&&ok;t+=.08){const x=p[0]+(q[0]-p[0])*t,z=p[2]+(q[2]-p[2])*t;if(inBuilding(x,z,1.7)||rail.near(x,z).d<1.9)ok=false}
  if(ok){wires.push([i,j]);deg.set(i,(deg.get(i)||0)+1);deg.set(j,(deg.get(j)||0)+1)}}})
plain=false;R.road=road0
// ---- 遠くの建物（PLATEAU LOD1）。今ある建物・線路・道路と重なるものは使わない
const far=[],FG=grid(8);let over=0,inside=0
for(const [h,c] of JSON.parse(fs.readFileSync(path.join(WORK,'far.json'))).sort((a,b)=>b[0]-a[0])){
 const p=[];for(let i=0;i<c.length;i+=2)p.push(toWorld([c[i],c[i+1]]))
 const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),cx=(x0+x1)/2,cz=(z0+z1)/2
 const pts=[...p,...p.map((v,i)=>[(v[0]+p[(i+1)%p.length][0])/2,(v[1]+p[(i+1)%p.length][1])/2]),[cx,cz]]
 let hit=false;for(const b of BG.near(cx,cz,Math.max(x1-x0,z1-z0)/2+.5)){if(b.box[0]>x1||b.box[2]<x0||b.box[1]>z1||b.box[3]<z0)continue
  if(pts.some(([x,z])=>inPoly(x*.96+cx*.04,z*.96+cz*.04,b.poly))||b.poly.some(([x,z])=>inPoly(x,z,p))){hit=true;break}}
 if(hit){over++;continue}
 const g=NEAR(cz)
 if(g&&(rail.near(cx,cz,14).d<2.2+Math.hypot(x1-x0,z1-z0)/2||pts.some(([x,z])=>R.road(x,z)||R.water(x,z))||inCore(cx,cz)))continue
 if(g)inside++
 if(!g&&h<4)continue
 // 小さい建物は 向きつきの四角1つ、大きい・高い建物は 外形のまま
 const q=Math.abs(polyArea(p))<9&&!g?[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]:p
 if(polyArea(q)<0)q.reverse()
 const Q=q.length>12?q.filter((_,i)=>i%Math.ceil(q.length/12)===0):q
 // 道の中心線がまん中を通る建物は使わない（首都高は けたより高い建物だけ）
 let cut=false;for(const [e,i] of EG2.near(cx,cz,Math.max(x1-x0,z1-z0)/2)){const a=e.p[i-1],b=e.p[i];const st=Math.min(.34,.3/(Math.hypot(b[0]-a[0],b[1]-a[1])||1));for(let t=st/2;t<1;t+=st)if(inPoly(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Q)&&(e.c>0||h*U>e.y[i]-.5)){cut=true;break}if(cut)break}
 if(cut){count.道と重なり使わない=(count.道と重なり使わない||0)+1;continue}
 let dup=false;for(const q of FG.near(cx,cz))if(inPoly(cx,cz,q.p)||inPoly(q.x,q.z,p)||pts.filter(([x,z])=>inPoly(x*.9+cx*.1,z*.9+cz*.1,q.p)).length>1){dup=true;break}
 if(dup){count.隣の区との二重=(count.隣の区との二重||0)+1;continue}
 // 土台の高さ：高台（御茶ノ水の北）では地面の高さ。斜面では低い方に合わせて、すき間を作らない
 const hs=pts.map(([x,z])=>g?R.height(x,z)??GROUND_Y(x,z):GROUND_Y(x,z)),lo=Math.min(...hs),hi=Math.max(...hs);if(hi-lo>1.6)continue
 far.push({x:cx,z:cz,h:h*U+(hi-lo),y:lo,p:Q,near:g});FG.add(x0,z0,x1,z1,far.at(-1))
}
count.遠景の建物=far.length;count.近くの足りない建物=inside
// 遠くの水面と道
const waters=[];for(const f of ov('water')){if(!/Polygon/.test(f.geometry.type)||/pool|fountain/.test(f.properties.class||''))continue
 for(const poly of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates){const p=poly[0].map(toWorld).slice(0,-1);if(p.length>2)waters.push(clip(p))}}
function clip(p){const b=LINE.bbox,[x0,z1]=toWorld([b[0],b[1]]),[x1,z0]=toWorld([b[2],b[3]]);for(const [k,v,s] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){const o=[];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],A=(a[k]-v)*s,C=(c[k]-v)*s;if(A>=0)o.push(a);if((A>=0)!==(C>=0)){const t=A/(A-C);o.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t])}}p=o;if(!p.length)break}return p}
// 川の上に建つ既存の建物（柳橋の船宿など）の下に 台と杭を置く（推定）
const decks=[];for(const b of LINE.near?[]:city.buildings){if(b.h<1.2||rail.near((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2).d<3)continue;let w=0,n=0;const dx=(b.box[2]-b.box[0])/7,dz=(b.box[3]-b.box[1])/7
 for(let i=.5;i<7;i++)for(let j=.5;j<7;j++){const x=b.box[0]+dx*i,z=b.box[1]+dz*j;if(inPoly(x,z,b.poly)){n++;if(R.water(x,z))w++}}if(n&&w/n>.5)decks.push(b)}
count.川の上の台=decks.length
// ---- 書き出し
const sec=Object.fromEntries(LINE.sections.map(s=>[s.id,{v:1,id:s.id,nodes:[],roads:[],cross:[],...Object.fromEntries(Object.keys(items).map(k=>[k,[]])),wires:[],parks:[],far:[],water:[],farRoads:[],patch:[],deck:[]}]))
const flat=(p,y)=>p.flatMap((v,i)=>y?[r2(v[0]),Math.round(y[i]*1000)/1000,r2(v[1])]:[r2(v[0]),r2(v[1])])
const usedN=new Set(),kept=[];let bridges=0
for(const e of edges){
 const m=e.p[e.p.length>>1],ins=e.p.some(([,z])=>NEAR(z)),T=sec[sectionOf(m[0])]
 // 地面データの無い所は 道の面を自分で描く：[種類,半分の幅,[x,z,…]]
 if(e.c>0&&e.c<7)for(let i=0;i<e.p.length;i++)if(!inGround(...e.p[i])){let j=i;while(j+1<e.p.length&&!inGround(...e.p[j+1]))j++;const q=e.p.slice(Math.max(0,i-1),j+2);if(q.length>1)T.farRoads.push([e.c,r2(Math.min(e.hw,HALF[e.c]*1.2)),flat(q.filter((_,k)=>ins||k%2===0||k===q.length-1))]);i=j}
 // 地面はあるのに 道の面が欠けている所（秋葉原の中心部と周りの地図のつなぎ目、面の無い橋）も 路面を補う：[種類,半分の幅,[x,y,z,…]]
 if(e.c>0&&e.c<7&&!e.link0){const bad=i=>{const [x,z]=e.p[i];return inGround(x,z)&&![[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].some(([a,b])=>R.road(x+a,z+b))}
  for(let i=0;i<e.p.length;i++)if(bad(i)){let j=i;while(j+1<e.p.length&&bad(j+1))j++;const a=Math.max(0,i-1),q=e.p.slice(a,j+2);if(q.length>1){T.patch.push([e.c,r2(Math.max(e.full||0,e.hw)),flat(q,e.y.slice(a,j+2).map(v=>v+.012))]);count.補った路面=(count.補った路面||0)+1}i=j}}
 if(!ins&&e.c>0)continue
 if(e.gap)bridges++
 // [端a,端b,種類,車道の半分の幅,片方通行,幅の出どころ,橋の面が要る,反対車線までの半分,[x,y,z,…],歩道もふくむ道の半分の幅]
 T.roads.push([e.a.i,e.b.i,e.c,r2(e.hw),e.one,e.src,e.gap?1:0,r2(e.par||0),flat(e.p,e.y),r2(e.full||0)]);usedN.add(e.a).add(e.b);kept.push(e)
}
count.橋げたを補った道=bridges
for(const n of nodes.values())if(n.signal&&usedN.has(n))sec[sectionOf(n.x)].nodes.push([n.i,r2(n.x),r2(n.z)])
for(const c of cross)sec[sectionOf(c[0])].cross.push(c.map(r2))
for(const [k,l] of Object.entries(items))if(k!=='pole')for(const i of l)sec[sectionOf(i[0])][k].push(i)
{const ix=new Map();items.pole.forEach((p,i)=>{const S=sec[sectionOf(p[0])];ix.set(i,[S,S.pole.length]);S.pole.push(p)})
 for(const [i,j] of wires){const a=items.pole[i],b=items.pole[j];ix.get(i)[0].wires.push([a[0],a[1],a[2],b[0],b[1],b[2]])}}
for(const p of parks)sec[sectionOf(p.cx)].parks.push([inGround(p.cx,p.cz)?0:1,flat(p.p)])
for(const b of far)sec[sectionOf(b.x)].far.push([b.near?1:0,r2(b.h),r2(b.y),flat(b.p)])
for(const b of decks)sec[sectionOf(b.box[0])].deck.push([b.id,flat(b.poly)])
for(const p of waters)if(p.length>2)sec[sectionOf(p.reduce((s,v)=>s+v[0],0)/p.length)].water.push(flat(p))
const bare=[];{const [x0,z1]=toWorld([LINE.bbox[0],LINE.bbox[1]]),[x1,z0]=toWorld([LINE.bbox[2],LINE.bbox[3]])
 for(let z=Math.floor(z0/4)*4;z<z1;z+=4){let run=null;for(let x=Math.floor(x0/4)*4;x<=x1+4;x+=4){let full=x<=x1;if(full){full=false;for(let a=.25;a<4&&!full;a+=.5)for(let b=.25;b<4;b+=.5)if(!inGround(x+a,z+b)){full=true;break}}
  if(full&&!(x>-157&&x<-137&&z>-47&&z<-25))run??=x;   // 丸ノ内線が地上に出る所には 板を敷かない
 else if(run!==null){bare.push(z,run,x);run=null}}}}
const index={v:1,bare,made:new Date().toISOString().slice(0,10),sections:[]}
for(const s of LINE.sections){const t=JSON.stringify(sec[s.id]);fs.writeFileSync(path.join(OUT,s.id+'.json'),t);index.sections.push({id:s.id,name:s.name,x:s.x,bytes:t.length})}
fs.writeFileSync(path.join(OUT,'index.json'),JSON.stringify(index))
count.使った道=kept.length;count.幅の出どころ={OSMの値:srcN[0],道路面を測定:srcN[1],歩道の線から:srcN[2],種類から推定:srcN[3]};count.信号の交差点=[...nodes.values()].filter(n=>n.signal&&usedN.has(n)).length
for(const k in items)count[k]=items[k].length;count.電線=wires.length;count.推定の木=items.tree.filter(t=>t[4]).length
console.log(JSON.stringify({...count,...moved,合計KB:Math.round(index.sections.reduce((s,v)=>s+v.bytes,0)/1024)},null,1))
