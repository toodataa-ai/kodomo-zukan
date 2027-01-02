// 延伸する区間の線路の表を作る：node scripts/sobu/rail.mjs <作業フォルダ>
// 入力：Overture Maps の線路（1本ずつの線）と、今ある線路の表（sobu.js）
// 出力：sobu-drive/line29.js（画面用）と scripts/sobu/rail29.json（town.py・点検用）
// 考え方：町を作る前に、線路の位置・高さ・種類（高架／地上／トンネル口）をここで決め、建物や道路は これをよける
import fs from 'node:fs'
import path from 'node:path'
import {HERE,APP,toWorld,LINE,S as S0,loadCity,raster} from './geo.mjs'
const S={track:S0.base}   // 延伸する前の（国土地理院の中心線の）表
const WORK=process.argv[2],E=LINE.extend
const segs=JSON.parse(fs.readFileSync(path.join(WORK,'ov/segment.geojson'))).features.filter(f=>f.properties.subtype==='rail'&&f.properties.class!=='subway').map(f=>({n:f.properties.names?.primary||'',p:f.geometry.coordinates.map(toWorld)}))
// x の位置を横切る線の z（z0〜z1 の中だけ）
const cross=(x,name)=>{const o=[];for(const s of segs)if(name===null?!s.n:s.n===name)for(let i=1;i<s.p.length;i++){const a=s.p[i-1],b=s.p[i];if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0]){const z=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);if(z>20&&z<75&&!o.some(v=>Math.abs(v-z)<.05))o.push(z)}}return o.sort((a,b)=>a-b)}
const pair=(name,x0,x1)=>{const o=[];for(let x=x0;x<=x1;x+=2){const q=cross(x+.013,name);if(q.length>=2)o.push([x,(q[0]+q.at(-1))/2,(q.at(-1)-q[0])/2])}return o}
const smooth=(p,n,k=3)=>{for(let r=0;r<n;r++)p=p.map((v,i)=>i<k||i>=p.length-k?v:[v[0],p.slice(i-k,i+k+1).reduce((s,q)=>s+q[1],0)/(2*k+1),v[2]]);return p}
const at=(p,x)=>{let i=1;while(i<p.length-1&&p[i][0]<x)i++;const a=p[i-1],b=p[i],f=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*f}
// ---- 各駅停車：今の表の s0 から先を 地図の中心線へ なめらかに寄せる
const L=smooth(pair('総武緩行線',490,E.x1),4),s0=E.from,blend=(v,l,h)=>{const t=Math.max(0,Math.min(1,(v-l)/(h-l)));return t*t*(3-2*t)}
let pts=[];{const q=S.track(s0,0);pts.push([q[0],q[1]])
 const old=[];for(let s=s0-8;s<534;s+=.5)old.push(S.track(s,0));
 for(let x=q[0]+2;x<=E.x1;x+=2){const k=blend(x,q[0],q[0]+60),o=x<old.at(-1)[0]?at(old,x):(a=>a[1]+(x-a[0])*Math.tan(-a[2]))(old.at(-1));pts.push([x,o*(1-k)+at(L,x)*k])}}
pts=smooth(pts.map(p=>[...p,0]),3,2)
// 曲がりを なめらかにしてから 等間隔（1単位）に刻む
const resample=(p,step)=>{const c=[0];for(let i=1;i<p.length;i++)c.push(c.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),o=[];let i=0
 for(let s=0;s<=c.at(-1);s+=step){while(i<p.length-2&&c[i+1]<s)i++;const t=(s-c[i])/(c[i+1]-c[i]),g=k=>k<0?[2*p[0][0]-p[1][0],2*p[0][1]-p[1][1]]:k>=p.length?[2*p.at(-1)[0]-p.at(-2)[0],2*p.at(-1)[1]-p.at(-2)[1]]:p[k];o.push([0,1].map(a=>cr(g(i-1)[a],g(i)[a],g(i+1)[a],g(i+2)[a],t)))}return o}
const r3=v=>Math.round(v*1000)/1000
const local=resample(pts,1),sOfX=x=>{let i=1;while(i<local.length-1&&local[i][0]<x)i++;return s0+i-1+(x-local[i-1][0])/(local[i][0]-local[i-1][0])}
// ---- 快速：各駅停車と 1.2 ずつの間隔がとれるよう、近すぎる所は 北へ寄せる（実際の間隔 約3.8m を 模型の線路の間隔 約5.1m に合わせるため）
const gap=(x,z)=>{const s=sOfX(x),i=Math.max(1,Math.min(local.length-1,Math.round(s-s0))),a=local[i-1],b=local[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return (a[1]-z)*(b[0]-a[0])/l}
let R=pair('総武本線',E.rapidFrom,E.x1).map(([x,z,h])=>{const g=gap(x,z),near=x<E.station-45||x>E.station+62;return [x,g<2.45&&near?z-(2.45-g):z,h]});R=smooth(R,5)
const rapid=resample(R,1)
// 側線（錦糸町の貨物・留置線）。名前の無い線を 1本ずつ
const side=segs.filter(s=>!s.n&&Math.max(...s.p.map(p=>p[0]))>E.station-70&&Math.min(...s.p.map(p=>p[1]))<50&&Math.max(...s.p.map(p=>p[1]))<56&&Math.min(...s.p.map(p=>p[0]))<E.x1&&Math.max(...s.p.map(p=>p[0]))-Math.min(...s.p.map(p=>p[0]))>9).map(s=>{const p=s.p.filter(q=>q[0]<=E.x1+30);return p[0][0]>p.at(-1)[0]?p.reverse():p}).filter(p=>p.length>1)
// 2本の駅の線路の広がり（点検に使う）
for(const [n,name] of [['各駅','総武緩行線'],['快速','総武本線']])console.log(n,'線路の間隔の半分',[820,840,855,870,885,900,915,930].map(x=>x+':'+(pair(name,x,x)[0]?.[2].toFixed(2))).join(' '))
// ---- 下を横切る道路・水面（柱を立てない所）。線路の中心の真下が 1（約4m）以上 道路か水面なら「橋」にする。地面のデータ（town.py）ができてから もう一度動かすと入る
const R0=raster((await loadCity()).tris),spans=(L,skip)=>{const o=[];let run=null;for(let i=0;i<(L.length-1)*4;i++){const a=L[i>>2],b=L[(i>>2)+1],f=(i&3)/4,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f,l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=R0.water(x,z)?'川':[-.8,0,.8].filter(t=>R0.road(x-(b[1]-a[1])/l*t,z+(b[0]-a[0])/l*t)).length>1?'道':null
  if(k){run??=[i/4,i/4,k];run[1]=i/4;if(k==='川')run[2]=k}else if(run){if(run[1]-run[0]>=1)o.push(run);run=null}}
 const m=[];for(const r of o)if(m.length&&r[0]-m.at(-1)[1]<1.6){m.at(-1)[1]=r[1];if(r[2]==='川')m.at(-1)[2]='川'}else m.push([...r]);return m.map(([a,b,k])=>[r3(a-.35),r3(b+.35),k])}
// となりの線路の中心までの距離（高架のへりを どこまで出すか）
const dist=(p,L)=>{let d=99;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],X=b[0]-a[0],Z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*X+(p[1]-a[1])*Z)/(X*X+Z*Z)));d=Math.min(d,Math.hypot(p[0]-a[0]-X*t,p[1]-a[1]-Z*t))}return d}
const gapL=local.map(p=>dist(p,rapid)),old=[];for(let s=430;s<534;s++)old.push(S.track(s,0));const gapR=rapid.map(p=>Math.min(dist(p,local),p[0]<520?dist(p,old):99))
const spanL=spans(local).map(([a,b,k])=>[r3(a+s0),r3(b+s0),k]),spanR=spans(rapid)
console.log('下を横切る所（各駅）',spanL.map(v=>v.join('〜').replace(/〜(.)$/,' $1')).join('、'));console.log('となりとの最短',Math.min(...gapL).toFixed(2))
const station=r3(sOfX(E.station)),end=s0+local.length-1
fs.writeFileSync(path.join(APP,'line29.js'),`// 延伸区間の線路の表（scripts/sobu/rail.mjs が作る。手で直さない）
// 位置は Overture Maps（OpenStreetMap、ODbL 1.0）の線路。1=約4.26m。高さは推定
export const from=${s0},kin=${station},end=${end}
export const local=${JSON.stringify(local.flat().map(r3))}
export const rapid=${JSON.stringify(rapid.flat().map(r3))}
export const gapL=${JSON.stringify(gapL.map(v=>Math.round(v*100)/100))},gapR=${JSON.stringify(gapR.map(v=>Math.round(v*100)/100))}
// 下を 道や川が 横切る所：[はじめ,おわり,種類]。local は s、rapid は はじからの長さ
export const spanL=${JSON.stringify(spanL)},spanR=${JSON.stringify(spanR)}
export const side=${JSON.stringify(side.map(p=>p.flat().map(v=>Math.round(v*100)/100)))}
`)
fs.writeFileSync(path.join(HERE,'rail29.json'),JSON.stringify({local:local.map(p=>p.map(r3)),rapid:rapid.map(p=>p.map(r3)),station}))
// 駅間の長さと 曲がりの点検
const ang=local.slice(1).map((p,i)=>Math.atan2(p[1]-local[i][1],p[0]-local[i][0]));let worst=0;for(let i=4;i<ang.length;i++)worst=Math.max(worst,Math.abs(ang[i]-ang[i-4])/4)
console.log('錦糸町 s',station,'両国から',((station-439.2)/.235).toFixed(0)+'m','終わり',end,'いちばん急なカーブの半径',(1/worst/.235).toFixed(0)+'m','側線',side.length)
