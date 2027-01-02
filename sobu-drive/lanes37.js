// Kageyu Map の道路を描く（第37版）。データは scripts/sobu/kageyu/convert.py が 区間ごとに作る（形式は docs/sobu-drive/lanes37.md）
// 道路データ：Kageyu Map、© OpenStreetMap contributors（ODbL 1.0）。画面の「出典・再現状況」の表示を消さないこと
const ASPH=0x53595b,WHITE=0xf1f1ea,YEL=0xe3a92f,WALK=0xa9a79f,KERB=0xc8c6bd
// 矢印の形（長さ5m・進む向きが +u、左が +v。単位m）
const S0=.075,ARROW={1:[[[-2.5,-S0],[.6,-S0],[.6,S0],[-2.5,S0]],[[.5,-.35],[2.5,0],[.5,.35]]],
 2:[[[-2.5,-S0],[.75,-S0],[1.1,S0],[-2.5,S0]],[[.75,-S0],[1.25,.4],[1.02,.55],[.5,S0]],[[1.62,.28],[.72,1.05],[.62,.28]]],
 4:[[[-2.5,S0],[.75,S0],[1.1,-S0],[-2.5,-S0]],[[.75,S0],[1.25,-.4],[1.02,-.55],[.5,-S0]],[[1.62,-.28],[.72,-1.05],[.62,-.28]]],
 8:[[[-2.5,-S0],[1,-S0],[1,S0],[-2.5,S0]],[[1,S0],[1,-.75],[1.25,-.75],[1.25,S0]],[[1.2,-.6],[1.2,-.8],[.2,-.8],[.2,-.6]],[[.3,-.35],[-.8,-.7],[.3,-1.05]]]}
ARROW[16]=[[[-2.5,-S0],[.5,-S0],[.5,S0],[-2.5,S0]],[[.4,-S0],[1.5,.42],[1.4,.58],[.3,S0]],[[1.15,.85],[2.3,.95],[1.75,.05]]];ARROW[32]=ARROW[16].map(p=>p.map(([u,v])=>[u,-v]))
export function decode(d){const o=[];let x=0,z=0;for(let i=0;i<d.a.length;i+=2){x+=d.a[i];z+=d.a[i+1];o.push([d.o[0]+x/d.k,d.o[1]+z/d.k])}return o}
export function* lanes37({T,d,M,Mesher,put,band,groundY,wire=null}){
 const m=.235,k=d.k,cells=new Map(),W=a=>decode({a,o:d.o,k}),cell=(x,z)=>{const c=Math.floor(x/60)+','+Math.floor(z/60);let q=cells.get(c);if(!q)cells.set(c,q=new Mesher());return q}
 const fill=(t,y,c)=>{const [V,I]=t,q=cell(d.o[0]+V[0]/k,d.o[1]+V[1]/k),o=q.p.length/3;for(let i=0;i<V.length;i+=2){const x=d.o[0]+V[i]/k,z=d.o[1]+V[i+1]/k;q.v(x,groundY(x,z)+y,z,c)}
  for(let i=0;i<I.length;i+=3){const [a,b,e]=[I[i]*2,I[i+1]*2,I[i+2]*2],up=(V[b]-V[a])*(V[e+1]-V[a+1])-(V[b+1]-V[a+1])*(V[e]-V[a])<0;up?q.i.push(o+a/2,o+b/2,o+e/2):q.i.push(o+a/2,o+e/2,o+b/2)}}
 for(const t of d.walk)fill(t,.03,WALK);yield
 for(const t of d.surf)fill(t,.008,ASPH);yield
 for(const t of d.paint)fill(t,.021,WHITE);yield
 // 縁石：舗装の外がわ（進む向きの左）に 段をつける
 let n=0;for(const a of d.kerb){const P=W(a).map(([x,z])=>[x,groundY(x,z),z]),q=cell(P[0][0],P[0][2]);band(q,P,0,len(P),0,.04,.036,KERB);for(let i=1;i<P.length;i++){const u=P[i-1],v=P[i];q.quad([u[0],u[1]+.004,u[2]],[v[0],v[1]+.004,v[2]],[v[0],v[1]+.036,v[2]],[u[0],u[1]+.036,u[2]],KERB)}if(++n%40===0)yield}
 for(const [w,c,on,off,,a] of d.line){const P=W(a).map(([x,z])=>[x,groundY(x,z),z]),q=cell(P[0][0],P[0][2]),L=len(P),h=Math.max(.018,w/100*m/2),K=c?YEL:WHITE;if(!on)band(q,P,0,L,-h,h,.019,K);else{const A=on/100*m,B=off/100*m;for(let s=0;s<L;s+=A+B)band(q,P,s,Math.min(L,s+A),-h,h,.019,K)}if(++n%250===0)yield}
 // 向き r（1000分の1ラジアン。東から南まわり）。前=(cos,sin) 左=(sin,-cos)
 const at=([x,z,r])=>{const X=d.o[0]+x/k,Z=d.o[1]+z/k,c=Math.cos(r/1000),s=Math.sin(r/1000),y=groundY(X,Z)+.0225;return [(u,v)=>[X+(c*u+s*v)*m,y,Z+(s*u-c*v)*m],cell(X,Z)]}
 const shape=(q,f,P,c=WHITE)=>{const o=q.p.length/3;let A=0;P.forEach(([u,v],i)=>{const w=P[(i+1)%P.length];A+=u*w[1]-w[0]*v;q.v(...f(u,v),c)});for(let i=2;i<P.length;i++)A>0?q.i.push(o,o+i-1,o+i):q.i.push(o,o+i,o+i-1)}
 for(const a of d.arrow){const [f,q]=at(a);for(const b of [1,2,4,8,16,32])if(a[3]&b)for(const P of ARROW[b])shape(q,f,P)}
 for(const s of d.stop){const [f,q]=at(s),a=s[3]/200,b=s[4]/200;shape(q,f,[[-a,-b],[a,-b],[a,b],[-a,b]])}
 yield
 for(const s of d.cross){const [f,q]=at(s),a=s[3]/200,b=s[4]/200,N=Math.max(1,Math.round((2*b+.45)/.9));for(let i=0;i<N;i++){const v=-b+(2*b-.45)*(N>1?i/(N-1):.5);shape(q,f,[[-a,v],[a,v],[a,v+.45],[-a,v+.45]])}}
 for(const s of d.dia){const [f,q]=at(s),a=Math.min(2.5,s[3]/200),b=.75,e=.3;for(const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]])shape(q,f,[[x*a,0],[0,y*b],[0,y*(b-e)],[x*(a-e*a/b),0]])}
 yield
 if(d.tomare.length&&typeof document!=='undefined'){M.tomare??=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 62px sans-serif';[...'止まれ'].forEach((s,i)=>{g.save();g.translate(32,44+i*84);g.scale(1,1.22);g.fillText(s,0,0);g.restore()});const t=new T.CanvasTexture(c);t.anisotropy=4;const a=new T.MeshStandardMaterial({map:t,alphaTest:.45,roughness:.9,color:0xf1f1ea,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});a.userData.noclip28=true;return a})()
  const p=[],uv=[],ix=[];for(const s of d.tomare){const [f]=at(s),a=s[3]/200,b=.85,o=p.length/3;for(const [u,v,x,y] of [[a,b,0,1],[a,-b,1,1],[-a,-b,1,0],[-a,b,0,0]]){p.push(...f(u,v));uv.push(x,y)}ix.push(o,o+2,o+1,o,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();put(new T.Mesh(g,M.tomare),90)}
 for(const q of cells.values()){put(q.mesh(M.flat));yield}
}
function len(P){let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]);return l}
// 二重描きを防ぐ：Kageyu で置きかえる道・帯・横断歩道を 今のデータから外し、範囲の外へ出ている分だけ 足しもどす
export function replace37(d,K){const c=K.cover,sum=Math.round(d.roads.reduce((s,r)=>s+r[8][0]+r[8][2],0)*10)/10;if(!c||c.n!==d.roads.length||Math.abs(c.sum-sum)>1)return null   // 元の地図が作り直されている → 使わない（今の道路のまま）
 const H=new Set(c.roads),F=new Set(c.far),X=new Set(c.cross);return {...d,roads:[...d.roads.filter((_,i)=>!H.has(i)),...c.extra],farRoads:[...d.farRoads.filter((_,i)=>!F.has(i)),...c.farExtra],cross:d.cross.filter((_,i)=>!X.has(i)),signal:d.signal.filter(s=>!inside(K,s[0],s[2])).concat(signals(K)),lanes37:K}}
const inside=(K,x,z)=>x>K.area[0]&&x<K.area[2]&&z>K.area[1]&&z<K.area[3]
// 信号機：信号つき交差点の 停止線の左はしに立てる（位置は推定）
function signals(K){const o=[],k=K.k;for(const s of K.stop){const x=K.o[0]+s[0]/k,z=K.o[1]+s[1]/k;let b=null,bd=9;K.junc.forEach((j,i)=>{const d=Math.hypot(K.o[0]+j[0]/k-x,K.o[1]+j[1]/k-z);if(j[2]&&d<bd){bd=d;b=i}});if(b===null)continue;const a=s[2]/1000,v=(s[4]/200+.55)*.235;o.push([x+Math.cos(a)*.15+Math.sin(a)*v,0,z+Math.sin(a)*.15-Math.cos(a)*v,-a,'K'+K.id+b,s[4]>500?1:0])}return o}
