// 街のつじつまの点検（開発用）：node scripts/sobu/check.mjs [--net old|new] [--out 出力の先頭] [--section kanda-higashi]
// old=これまでの lanes28.json と建物、new=geo29 のデータ。結果は <out>.json と <out>.md（緯度経度・世界座標つき）
// 平面の重なりだけでは異常にしない：高架・高架下・地下・立体交差は高さで見分け、正常な重なりは「正常」として数だけ出す。
// 平面の計算は Turf.js、高さは three.js の形（既存の建物と地面の三角形へ真上からの光線）で調べる。
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import * as turf from '@turf/turf'
import {APP,LINE,U,S,toWorld,toLonLat,loadCity,raster,inCore,inPoly,polyArea,grid,segDist,railways,GROUND} from './geo.mjs'
const T=await import(pathToFileURL(path.join(APP,'three.js')))
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},mode=arg('net','new'),out=arg('out','check-'+mode),only=arg('section')
const decked=new Set();
const range=only?LINE.sections.find(s=>s.id===only).x:[-1e9,1e9],inRange=x=>x>=range[0]&&x<range[1]
const city=await loadCity(),R=raster(city.tris),rail=railways()
const inGround=(x,z,m=0)=>R.height(x,z)!==null&&(!m||[[m,0],[-m,0],[0,m],[0,-m]].every(([a,b])=>R.height(x+a,z+b)!==null))
const found=[],ok={}
const NAME={gap:'道路の意図しない途切れ',joint:'道路同士の接続不良',roadBld:'道路と建物の不自然な重複',railBld:'線路と建物の干渉',bldBld:'建物同士の重複',waterBld:'河川上に浮いている建物',bridge:'橋梁と道路の接続不良',route:'自動車の走行経路の異常',float:'地面から浮いている構造物',bury:'地面に埋まっている構造物'}
const add=(k,x,z,y,note,size=0)=>{if(!inRange(x))return;const [lon,lat]=toLonLat([x,z]);found.push({kind:k,name:NAME[k],x:+x.toFixed(2),y:+(y??0).toFixed(2),z:+z.toFixed(2),lat:+lat.toFixed(6),lon:+lon.toFixed(6),size:+size.toFixed(2),note})}
const fine=(k,why,x=0)=>{if(inRange(x)||!x)ok[k+'：'+why]=(ok[k+'：'+why]||0)+1}
const ll=p=>p.map(v=>toLonLat(v)),ring=p=>{const q=ll(p);q.push(q[0]);return q},m2=f=>turf.area(f)
// ---- データをそろえる
let roads=[],far=[],signal=[],props=[]
if(mode==='old')roads=JSON.parse(fs.readFileSync(path.join(APP,'lanes28.json'))).map(([a,b,hw,p])=>({a,b,c:5,hw,one:0,p}))
else for(const s of LINE.sections){const d=JSON.parse(fs.readFileSync(path.join(APP,'geo29',s.id+'.json')))
 for(const [a,b,c,hw,one,src,gap,par,p] of d.roads)roads.push({a,b,c,hw,one,gap,p})
 for(const [near,h,y,p] of d.far){const q=[];for(let i=0;i<p.length;i+=2)q.push([p[i],p[i+1]]);far.push({id:'PLATEAU',near,h:y+h,y0:y,poly:q,box:[Math.min(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[0])),Math.max(...q.map(v=>v[1]))]})}
 for(const [id] of d.deck)decked.add(id)
 for(const k of ['signal','lamp','pole','vend','tree','bus','post'])for(const i of d[k])props.push([k,...i])}
// 新しいデータで補った路面も 道路面として数える。基準の道（ref）は どちらの点検でも Overture の中心線
const bare=R.road,painted=new Set(),paint=(q,hw)=>{for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],r=Math.ceil(hw/R.cell);for(let x=Math.floor((Math.min(a[0],b[0])-hw)/.1);x<=(Math.max(a[0],b[0])+hw)/.1;x++)for(let z=Math.floor((Math.min(a[1],b[1])-hw)/.1);z<=(Math.max(a[1],b[1])+hw)/.1;z++)if(segDist(x*.1+.05,z*.1+.05,a,b)<=hw){const k=R.at(x*.1+.05,z*.1+.05);if(k>=0)painted.add(k)}}}
const ref=[];for(const s of LINE.sections){const d=JSON.parse(fs.readFileSync(path.join(APP,'geo29',s.id+'.json')));for(const r of d.roads)if(r[2]>0&&r[2]<7){const q=[];for(let i=0;i<r[8].length;i+=3)q.push([r[8][i],r[8][i+2],r[8][i+1]]);ref.push(q)}
 if(mode==='new'){for(const [c,hw,p] of d.patch){const q=[];for(let i=0;i<p.length;i+=3)q.push([p[i],p[i+2]]);paint(q,hw)}for(const [c,hw,p] of d.farRoads){const q=[];for(let i=0;i<p.length;i+=2)q.push([p[i],p[i+1]]);paint(q,hw)}}}
R.road=(x,z)=>bare(x,z)||painted.has(R.at(x,z));{const w=R.water;R.water=(x,z)=>w(x,z)&&!painted.has(R.at(x,z))}
for(const e of roads){e.q=[];for(let i=0;i<e.p.length;i+=3)e.q.push([e.p[i],e.p[i+2],e.p[i+1]])}
const nodes=new Map();for(const e of roads)for(const [n,k] of [[e.a,0],[e.b,-1]]){if(!nodes.has(n))nodes.set(n,{x:e.q.at(k)[0],z:e.q.at(k)[1],y:e.q.at(k)[2],e:[]});nodes.get(n).e.push(e)}
const EG=grid(6);for(const e of roads)for(let i=1;i<e.q.length;i++)EG.add(Math.min(e.q[i-1][0],e.q[i][0]),Math.min(e.q[i-1][1],e.q[i][1]),Math.max(e.q[i-1][0],e.q[i][0]),Math.max(e.q[i-1][1],e.q[i][1]),[e,i])
// ---- 1 途切れ：行き止まりの先にも同じ向きの道路面が2（8.5m）以上つづくのに、道が終わっている
// ---- 2 接続不良：行き止まりのすぐ近く（2以内）を別の道が通るのに、つながっていない
for(const n of nodes.values()){
 if(n.e.length!==1||!inGround(n.x,n.z,4))continue
 const e=n.e[0],end=e.q.at(-1)[0]===n.x&&e.q.at(-1)[1]===n.z,P=end?e.q:[...e.q].reverse(),a=P.at(-2)||P[0],l=Math.hypot(n.x-a[0],n.z-a[1])||1,dx=(n.x-a[0])/l,dz=(n.z-a[1])/l
 let near=null,apart=false
 // 近くの道までの最短の線が ずっと道路面の上なら「つながるべき」。建物や塀で隔てられていれば正常
 for(const [f,i] of EG.near(n.x,n.z,2)){if(f===e||f.c===0||Math.abs(f.q[i][2]-n.y)>.8)continue;const A=f.q[i-1],B=f.q[i],X=B[0]-A[0],Z=B[1]-A[1],t=Math.max(0,Math.min(1,((n.x-A[0])*X+(n.z-A[1])*Z)/(X*X+Z*Z||1))),p=[A[0]+X*t,A[1]+Z*t],D=Math.hypot(p[0]-n.x,p[1]-n.z);if(D>2)continue
  let on=true;for(let k=0;k<=12;k++)if(!R.road(n.x+(p[0]-n.x)*k/12,n.z+(p[1]-n.z)*k/12)){on=false;break}if(on)near=f;else apart=true}
 if(!near&&apart)fine('joint','建物や塀で隔てられた行き止まり',n.x)
 if(near){add('joint',n.x,n.z,n.y,'端から8.5m以内を通る道につながっていない');continue}
 let go=0;while(go<12&&R.road(n.x+dx*go,n.z+dz*go))go+=.1
 if(go>2+e.hw)add('gap',n.x,n.z,n.y,'道路面はこの先 '+Math.round(go/U)+'m つづく',go/U);else fine('gap','本当の行き止まり',n.x)
}
// 道路面があるのに 道（走れる経路）が1本も通っていない場所：面の升目で 3（13m）以内に道が無い
{let bare=0;const seen=new Set();for(let x=GROUND.x0+3;x<GROUND.x1-3;x+=3)for(let z=GROUND.z0+3;z<GROUND.z1-3;z+=3){if(!R.road(x,z)||!R.road(x+.4,z)||!R.road(x-.4,z)||!R.road(x,z+.4)||!R.road(x,z-.4))continue;let hit=false;for(const [e,i] of EG.near(x,z,3))if(segDist(x,z,e.q[i-1],e.q[i])<3){hit=true;break}if(hit){continue}
 const k=Math.round(x/12)+','+Math.round(z/12);bare++;if(!seen.has(k)){seen.add(k);add('gap',x,z,R.height(x,z),'道路面はあるが、走れる道のデータが無い')}}}
// 実在の道（Overture の中心線）の上で 道路面が 2（8.5m）以上 欠けている所
for(const q of ref){let run=null;for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,bad=inGround(x,z)&&!R.road(x,z)&&!R.road(x+.3,z)&&!R.road(x-.3,z)&&!R.road(x,z+.3)&&!R.road(x,z-.3)
  if(bad){run??=[x,z,0];run[2]+=.25}else{if(run&&run[2]>=2)add('gap',run[0],run[1],R.height(run[0],run[1]),'実在の道の路面が約'+Math.round(run[2]/U)+'m 欠けている',run[2]/U);run=null}}}
 if(run&&run[2]>=2)add('gap',run[0],run[1],R.height(run[0],run[1]),'実在の道の路面が約'+Math.round(run[2]/U)+'m 欠けている',run[2]/U)}
// ---- 3 道路と建物：車道の中心線が建物の外形の中を通る。高架下・建物の下の通路は正常
const B=[...city.buildings.map(b=>({...b,y0:0})),...far],BG=grid(8);for(const b of B)BG.add(...b.box,b)
const meshOf=b=>{if(b.mesh!==undefined)return b.mesh;if(!b.parts?.length)return b.mesh=null;let n=0;for(const p of b.parts)n+=p.length/5;const a=new Float32Array(n*3);let o=0;for(const p of b.parts)for(let i=0;i<p.length;i+=5){a[o++]=p[i];a[o++]=p[i+1];a[o++]=p[i+2]}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));return b.mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))}
const ray=new T.Raycaster(),UP=new T.Vector3(0,1,0)
// (x,z) の真上に、高さ lo〜hi のあいだで 建物の面があるか（three.js の形で調べる）
const hitY=(b,x,z,from)=>{const m=meshOf(b);if(!m)return b.y0>from||b.h<from?[]:[from];ray.set(new T.Vector3(x,from,z),UP);return ray.intersectObject(m,false).map(h=>h.point.y)}
for(const e of roads){let run=null
 for(let i=1;i<e.q.length;i++){const a=e.q[i-1],b=e.q[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5))
  for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*(k+.5)/n,z=a[1]+(b[1]-a[1])*(k+.5)/n,y=a[2]+(b[2]-a[2])*(k+.5)/n;let bad=null
   for(const q of BG.near(x,z))if(q.h>y+.3&&x>q.box[0]&&x<q.box[2]&&z>q.box[1]&&z<q.box[3]&&inPoly(x,z,q.poly)){
    if(rail.near(x,z).d<2.2&&q.h<8){fine('roadBld','線路の高架とその下の道',x);continue}
    const up=hitY(q,x,z,y+.02),low=Math.min(...up,99)
    if(!up.length){fine('roadBld','外形だけ重なり、実際の形は無い（中庭・広場）',x);continue}
    if(low-y>1){fine('roadBld','建物の下をくぐる通路（頭上 '+'4m以上）',x);continue}
    bad=q}
   if(bad){if(run?.b===bad)run.n++;else{if(run&&run.n>1)add('roadBld',run.x,run.z,run.y,'建物 '+run.b.id+' の中を約'+Math.round(run.n*.5/U)+'m 通る',run.n*.5/U);run={b:bad,x,z,y,n:1}}}else if(run){if(run.n>1)add('roadBld',run.x,run.z,run.y,'建物 '+run.b.id+' の中を約'+Math.round(run.n*.5/U)+'m 通る',run.n*.5/U);run=null}}}
 if(run&&run.n>1)add('roadBld',run.x,run.z,run.y,'建物 '+run.b.id+' の中を約'+Math.round(run.n*.5/U)+'m 通る',run.n*.5/U)
}
// ---- 4 線路と建物：電車の通る空間（線路の左右 0.95、レール上 0.1〜1.1）に建物の面があるか
{const seen=new Map();for(let s=-520;s<520;s+=.8)for(const t of [-1.25,-.6,0,.6,1.25]){const [x,z]=S.track(s,t),y=S.altitude(s);for(const b of BG.near(x,z))if(x>b.box[0]&&x<b.box[2]&&z>b.box[1]&&z<b.box[3]&&inPoly(x,z,b.poly)){
 const hit=hitY(b,x,z,y+.1).some(h=>h<y+1.1)||!meshOf(b)&&b.h>y+.1;if(hit){const q=seen.get(b)||{x,z,y,n:0};q.n++;seen.set(b,q)}else fine('railBld',b.h<y+.1?'高架下の建物・店舗':'駅舎・大屋根など電車の上をおおう形',x)}}
 for(const [b,q] of seen)add('railBld',q.x,q.z,q.y,'建物 '+b.id+' の面が電車の通る空間に入る',q.n)}
// ---- 4b 高架のへりと建物：土台の はしが 建物の中に 入っているか（ホームと駅舎の所は 駅の建物が かかるので 除く）
{const seen=new Map();for(let s=-117;s<333;s+=.4){if(s>-33&&s<33||s>207&&s<277)continue;const w=S.deckHalf(s),y=S.altitude(s);for(const t of [-w+.03,w-.03]){const [x,z]=S.track(s,t);for(const b of BG.near(x,z))if(b.h>y-.3&&x>b.box[0]&&x<b.box[2]&&z>b.box[1]&&z<b.box[3]&&inPoly(x,z,b.poly)){const q=seen.get(b)||{x,z,y,n:0};q.n++;seen.set(b,q)}}}
 for(const [b,q] of seen)add('railBld',q.x,q.z,q.y,'高架のへりが 建物 '+b.id+' に約'+(q.n*.4/U).toFixed(1)+'m 食い込む',q.n)}
// ---- 5 建物同士：Turf の intersect で重なりの面積を出す。15%以上・8m²以上、しかも高さの範囲も重なるものだけ
{const list=B.filter(b=>inRange((b.box[0]+b.box[2])/2)&&inGround((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2)),done=new Set()
 const poly=b=>b.tf??=(()=>{try{return turf.polygon([ring(b.poly)])}catch{return null}})()
 for(const b of list)for(const c of BG.near((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2,(b.box[2]-b.box[0]+b.box[3]-b.box[1])/3)){
  if(c===b||c.box[0]>=b.box[2]||c.box[2]<=b.box[0]||c.box[1]>=b.box[3]||c.box[3]<=b.box[1])continue
  const k=b.box.join()<c.box.join()?b.box.join()+c.box.join():c.box.join()+b.box.join();if(done.has(k))continue;done.add(k)
  const w=Math.min(b.box[2],c.box[2])-Math.max(b.box[0],c.box[0]),h=Math.min(b.box[3],c.box[3])-Math.max(b.box[1],c.box[1]);if(w*h<.3)continue
  const P=poly(b),Q=poly(c);if(!P||!Q)continue;let I=null;try{I=turf.intersect(turf.featureCollection([P,Q]))}catch{continue}
  if(!I)continue;const A=m2(I),r=A/Math.min(m2(P),m2(Q));if(A<8||r<.15)continue
  const top=Math.min(b.h,c.h);if(top<.5){fine('bldBld','低い台・広場の上の建物',b.box[0]);continue}
  if(Math.max(b.y0,c.y0)>=top){fine('bldBld','上下に重なるだけ',b.box[0]);continue}
  if(b.key&&b.key===c.key&&r>.9||b.near===undefined&&c.near===undefined&&b.parts.length&&c.parts.length&&Math.abs(b.h-c.h)>.6){fine('bldBld','1つの建物の低層部と高層部',b.box[0]);continue}
  add('bldBld',(Math.max(b.box[0],c.box[0])+Math.min(b.box[2],c.box[2]))/2,(Math.max(b.box[1],c.box[1])+Math.min(b.box[3],c.box[3]))/2,top,'建物 '+b.id+' と '+c.id+' が '+Math.round(A)+'m²（小さい方の'+Math.round(r*100)+'%）重なる',A)}}
// ---- 6 水面の上の建物／9 浮き／10 埋まり：外形の中を調べ、地面・水面と 建物のいちばん下の面をくらべる
for(const b of B){const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2;if(!inRange(cx)||!inGround(cx,cz,2)||b.h<.3)continue
 let wet=0,n=0,g=[];const sx=(b.box[2]-b.box[0])/7,sz=(b.box[3]-b.box[1])/7
 for(let i=.5;i<7;i++)for(let j=.5;j<7;j++){const x=b.box[0]+sx*i,z=b.box[1]+sz*j;if(!inPoly(x,z,b.poly))continue;n++;if(R.water(x,z))wet++;const h=R.height(x,z);if(h!==null)g.push(h)}
 if(!n)continue
 const onRail=rail.near(cx,cz).d<3
 if(wet/n>.5)(onRail||b.h<1.2||decked.has(b.id))?fine('waterBld',decked.has(b.id)?'台と杭を補った川の上の建物':'川をわたる橋・桟橋',cx):add('waterBld',cx,cz,b.h,'建物 '+b.id+' の'+Math.round(wet/n*100)+'%が水面の上',wet/n*100)
 if(!g.length)continue
 let lo=b.y0;if(b.parts?.length){lo=1e9;for(const p of b.parts)for(let i=1;i<p.length;i+=5)lo=Math.min(lo,p[i])}
 g.sort((p,q)=>p-q);const gLo=g[0],gHi=g.at(-1)
 if(lo>gHi+.35)onRail||b.h-lo<1.5?fine('float','高架・橋・屋根だけの構造物',cx):add('float',cx,cz,lo,'建物 '+b.id+' の底が地面より '+((lo-gHi)/U).toFixed(1)+'m 高い',(lo-gHi)/U)
 else if(b.h<gLo-.05)add('bury',cx,cz,b.h,'建物 '+b.id+' の屋根が地面より '+((gLo-b.h)/U).toFixed(1)+'m 低い',(gLo-b.h)/U)
 else if(b.h<g[g.length>>1]+.25&&g[g.length>>1]>.6)add('bury',cx,cz,b.h,'建物 '+b.id+' がほとんど地面に埋まる')
}
for(const [k,x,y,z] of props){const h=R.height(x,z);if(h===null)continue;if(y>h+.12)add('float',x,z,y,k+' が地面より '+((y-h)/U).toFixed(1)+'m 高い');else if(y<h-.12)add('bury',x,z,y,k+' が地面より '+((h-y)/U).toFixed(1)+'m 低い')}
// ---- 7 橋：道が水面の上を通るのに 路面が無い。首都高の高架の下は正常
for(const e of roads){let gap=null;for(let i=1;i<e.q.length;i++){const a=e.q[i-1],b=e.q[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.4));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;if(!inGround(x,z)||!R.water(x,z))continue;if(e.c===0){if(!gap)fine('bridge','川の上の首都高（高架）',x);gap??=[x,z,0];continue}if(e.gap){if(!gap)fine('bridge','橋げたを補う印あり',x);gap??=[x,z,0];continue}gap??=[x,z,0];gap[2]+=.4}}
 if(gap&&gap[2]>1)add('bridge',gap[0],gap[1],e.q[0][2],'水面の上 約'+Math.round(gap[2]/U)+'m に路面が無い',gap[2]/U)}
// 水面をはさんで道路面が途切れる所（橋そのものが無い）：川の両岸の道路の端を、道のデータに関係なくさがす
for(const n of nodes.values()){if(n.e.length!==1||!inGround(n.x,n.z,4))continue;const e=n.e[0],end=e.q.at(-1)[0]===n.x&&e.q.at(-1)[1]===n.z,P=end?e.q:[...e.q].reverse(),a=P.at(-2)||P[0],l=Math.hypot(n.x-a[0],n.z-a[1])||1,dx=(n.x-a[0])/l,dz=(n.z-a[1])/l
 let w=0,far=false;for(let t=0;t<14;t+=.2){if(R.water(n.x+dx*t,n.z+dz*t))w+=.2;else if(w>2&&R.road(n.x+dx*t,n.z+dz*t)){far=true;break}}if(far&&e.hw>.5)add('bridge',n.x,n.z,n.y,'広い道が川の手前で終わる（橋が無い）',w/U)}
// ---- 8 走行経路：急な折れ（1点で75度以上）、段差、車道からのはみ出し、他とつながらない小さなかたまり
for(const e of roads){if(e.hw<.3)continue
 for(let i=1;i<e.q.length-1;i++){const [a,b,c]=[e.q[i-1],e.q[i],e.q[i+1]],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],L=Math.hypot(...u)*Math.hypot(...v);if(L>1e-4&&inGround(b[0],b[1])&&(u[0]*v[0]+u[1]*v[1])/L<-.17&&e.c<6)add('route',b[0],b[1],b[2],'1点で100度以上折れる（引き返し）')}
 for(let i=1;i<e.q.length;i++){const a=e.q[i-1],b=e.q[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d>.05&&Math.abs(b[2]-a[2])/d>.18&&Math.abs(b[2]-a[2])>.25&&e.c<7&&inGround(b[0],b[1]))add('route',b[0],b[1],b[2],'急な段差（勾配 '+Math.round(Math.abs(b[2]-a[2])/d*100)+'%）',Math.abs(b[2]-a[2])/U)}
 if(e.c>0&&e.c<7&&!e.gap){let off=0,n=0,at=null;for(const p of e.q)if(inGround(p[0],p[1],2)){n++;if(!R.road(p[0],p[1])&&!R.road(p[0]+.25,p[1])&&!R.road(p[0]-.25,p[1])&&!R.road(p[0],p[1]+.25)&&!R.road(p[0],p[1]-.25)&&!e.gap){off++;at??=p}}if(off>1&&off/n>.3)add('route',at[0],at[1],at[2],'車の道が道路面から外れる（'+off+'/'+n+'点）')}}
{const seen=new Set();for(const [k,n] of nodes){if(seen.has(k))continue;const st=[k],grp=[];seen.add(k);while(st.length){const q=st.pop();grp.push(q);for(const e of nodes.get(q).e)for(const m of [e.a,e.b])if(!seen.has(m)){seen.add(m);st.push(m)}}
 const edge=grp.some(q=>!inGround(nodes.get(q).x,nodes.get(q).z,5));if(grp.length<12&&!edge)add('route',n.x,n.z,n.y,'ほかとつながらない '+grp.length+'点だけの道のかたまり')}}
// ---- まとめ
const sum={};for(const k in NAME)sum[NAME[k]]=found.filter(f=>f.kind===k).length
const rep={net:mode,section:only||'全区間',total:found.length,sum,normal:ok,items:found};fs.writeFileSync(out+'.json',JSON.stringify(rep,null,1))
fs.writeFileSync(out+'.md','# 街のつじつまの点検（'+mode+'・'+rep.section+'）\n\n| 種類 | 件数 |\n|---|---|\n'+Object.entries(sum).map(v=>'| '+v.join(' | ')+' |').join('\n')+'\n\n正常と判断した重なり\n\n'+Object.entries(ok).map(v=>'- '+v.join('：')+'件').join('\n')+'\n\n| 種類 | 緯度 | 経度 | x | y | z | 内容 |\n|---|---|---|---|---|---|---|\n'+found.map(f=>`| ${f.name} | ${f.lat} | ${f.lon} | ${f.x} | ${f.y} | ${f.z} | ${f.note} |`).join('\n')+'\n')
console.log(JSON.stringify({net:mode,section:rep.section,total:rep.total,...sum,normal:ok},null,1))
