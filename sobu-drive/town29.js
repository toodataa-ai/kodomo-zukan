// 新しい町の 地面と 線路ぎわの写真つき建物（第30版）。データは town29/（scripts/sobu/town.py が作る）
// 近づいたら読みこみ、離れたら解放する。写真の無い面・読みこみ前の建物は 窓を計算で描く（streets29.js の WALL29）
import {WALL29} from './streets29.js?v=10'
import {aged,photo,PHOTO,AGEOF} from './look31.js?v=2'
const HIDE34={n:1181,id:[774,775]}
export const TOWNS=[{id:'kinshicho',x:[512.5,960]}],V='?v=1'
export function createTowns({T,root,see,small,night,smear={},groundColor=c=>c}){
 const url=f=>new URL('./town29/'+f+V,import.meta.url),world=new T.Group();world.userData.sobuTown=true;root.add(world)
 const un=async f=>{const r=await fetch(url(f));if(!r.ok)throw Error(f+' '+r.status);const b=await r.arrayBuffer();return new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b}
 const S=TOWNS.map(t=>({...t,state:0,out:null,tex:[]}))
 function ground(d){const pos=[],col=[],idx=[],C=new T.Color()
  for(const l of d.layers){const o=pos.length/3;C.setHex(groundColor(l.color));for(let i=0;i<l.v.length;i+=2){pos.push(d.x0+l.v[i]/d.scale,l.y,d.z0+l.v[i+1]/d.scale);col.push(C.r,C.g,C.b)}
   for(let i=0;i<l.i.length;i+=3){const a=l.i[i]+o,b=l.i[i+1]+o,c=l.i[i+2]+o,up=(pos[b*3]-pos[a*3])*(pos[c*3+2]-pos[a*3+2])-(pos[b*3+2]-pos[a*3+2])*(pos[c*3]-pos[a*3])<0;up?idx.push(a,b,c):idx.push(a,c,b)}}
  const g=new T.BufferGeometry(),n=new Float32Array(pos.length);for(let i=1;i<n.length;i+=3)n[i]=1
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(idx)
  const m=new T.Mesh(g,aged(new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));m.receiveShadow=true;return m}
 // 材質は 写真1枚に1つ。span=(高さ, 建物の番号, 写真があるか)
 function material(){const u={has:{value:0}},m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86,map:blank})
  m.onBeforeCompile=s=>{s.uniforms.has30=u.has;s.uniforms.night30=night
   s.vertexShader='attribute vec3 span;attribute vec2 mend;flat varying vec2 vM31;varying vec3 vW30;flat varying vec3 vS30,vN30;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW30=position;vS30=span;vN30=normal;vM31=mend*vec2(.01,1.);')
   s.fragmentShader='flat varying vec2 vM31;uniform float has30,night30;varying vec3 vW30;flat varying vec3 vS30,vN30;vec3 lit30;\n'+WALL29+s.fragmentShader.replace('void main() {',AGEOF+PHOTO+'\nvoid main() {').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit30;').replace('#include <map_fragment>',`lit30=vec3(0.);{bool ph=vS30.z>.5&&has30>.5;wear31=ph?0.:ageof31(vS30.y,vS30.x);low31=1.-smoothstep(3.,3.6,vS30.x);tile31=ph||vS30.x>9.?0.:step(.5,h29(vec2(vS30.y,9.)));}
   if(vS30.z>.5&&has30>.5){vec4 q=texture2D(map,vMapUv);if(night30>.5)lit30=glow31(vMapUv,vW30,vN30,vS30.y);if(fx31.y>.5)q.rgb=photo31(q.rgb,vMapUv,vW30,vN30);float l=dot(q.rgb,vec3(.3,.59,.11));
    if(abs(vN30.y)>.9)q.rgb=mix(q.rgb,vec3(.5,.5,.48)*(.8+.5*l),.45);
    diffuseColor.rgb*=min(q.rgb*1.25+.015,vec3(1.));
    float md=abs(vN30.y)<.5?mend31(vM31.x,vW30.y):0.;if(md>0.){eye31=cameraPosition-vW30;float i=vS30.y;vec3 k=floor(vec3(h29(vec2(i,1.)),h29(vec2(i,2.)),h29(vec2(i,3.)))*255.),l=vec3(0.),c=min(pack31(vM31.y)*1.25+.015,vec3(1.));c=wall29(vW30,vN30,vec2(0.,vS30.x),k,c,night30,l);diffuseColor.rgb=mix(diffuseColor.rgb,c,md);lit30=mix(lit30,l,md);}
   }else{eye31=cameraPosition-vW30;float i=vS30.y;vec3 k=floor(vec3(h29(vec2(i,1.)),h29(vec2(i,2.)),h29(vec2(i,3.)))*255.);vec3 c=mix(vec3(.30,.27,.24),vec3(.68,.66,.62),k.x/255.)*mix(vec3(1.,.9,.8),vec3(.93,1.,1.05),k.y/255.);
    diffuseColor.rgb=abs(vN30.y)>.5?c*.9:wall29(vW30,vN30,vec2(0.,vS30.x),k,c,night30,lit30);}`)}
  see?.(m);m.customProgramCacheKey=()=>'town30';photo(m);m.userData.has=u.has;return m}
 const blank=new T.DataTexture(new Uint8Array([160,158,150,255]),1,1);blank.needsUpdate=true
 function buildings(buf,smear={}){const dv=new DataView(buf),hn=dv.getUint32(0,true),pn=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hn))),P=new Int16Array(buf,8+hn,pn>>1),Q=new Uint16Array(buf,8+hn+pn)
  const mats=Array.from({length:Math.max(1,H.pages)},material),bins=new Map();let o=0
  // 藤棚（大横川親水公園）は park34.js が 骨組みで描くので、平たい箱の方は 出さない
  H.b.forEach(([h,poly,runs],i)=>{const hide=H.b.length===HIDE34.n&&HIDE34.id.includes(i);if(hide){for(const r of runs)o+=r[1]*3;return}const cx=Math.floor((poly[0])/45);for(const [page,n] of runs){const p=page===255?0:page,key=p+','+cx;if(!bins.has(key))bins.set(key,{p,list:[],n:0});const b=bins.get(key);b.list.push([o,n*3,h,i,page===255?0:1]);b.n+=n*3;o+=n*3}})
  const out=[];for(const {p,list,n} of bins.values()){const pos=new Float32Array(n*3),uv=new Float32Array(n*2),sp=new Float32Array(n*3),md=new Int16Array(n*2);let k=0
   for(const [a,c,h,i,has] of list)for(let j=a;j<a+c;j++,k++){pos[k*3]=H.x0+P[j*3]/H.scale;pos[k*3+1]=P[j*3+1]/H.scale-.02;pos[k*3+2]=H.z0+P[j*3+2]/H.scale;uv[k*2]=Q[j*2]/65535;uv[k*2+1]=Q[j*2+1]/65535;sp[k*3]=h;sp[k*3+1]=i%997;sp[k*3+2]=has}
   // 写真が ぼやけて しみに見える壁：写真をやめて、その壁の元の色に 計算した窓を描く
   k=0;for(const [a,c,h,i,has] of list){const L=has&&smear[i];for(let j=0;j<c;j+=3,k+=3){if(!L)continue;for(const [x,z,d,col,top] of L){let ok=true;for(let v=k;v<k+3;v++)if(Math.abs(pos[v*3]*x+pos[v*3+2]*z-d)>.16)ok=false;if(!ok)continue;for(let v=k;v<k+3;v++){md[v*2]=top;md[v*2+1]=col}break}}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('span',new T.BufferAttribute(sp,3));g.setAttribute('mend',new T.BufferAttribute(md,2));g.computeVertexNormals();g.computeBoundingSphere()
   const m=new T.Mesh(g,mats[p]);m.castShadow=m.receiveShadow=true;m.userData.survey=true;out.push(m)}
  return {mats,out,pages:H.pages}}
 async function load(s){s.state=1;try{
  const [g,b]=await Promise.all([fetch(url(s.id+'-ground.json')).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),un(s.id+'-bldg.bin')])
  const G=new T.Group();G.add(ground(g));const q=buildings(b,smear[s.id]);for(const m of q.out)G.add(m);s.out=G;s.mats=q.mats;world.add(G);s.state=2
  for(let i=0;i<q.pages;i++){const im=new Image();im.src=url(s.id+'-'+i+(small?'s':'')+'.webp').href;await im.decode();if(s.out!==G)return
   const t=new T.Texture(im);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;q.mats[i].map=t;q.mats[i].userData.has.value=1;s.tex.push(t)}
  s.state=3}catch(e){console.warn('町',s.id,e);if(s.out){s.state=3;return}s.state=-1;s.retry=performance.now()+15000}}
 function drop(s){world.remove(s.out);s.out.traverse(o=>o.geometry?.dispose());for(const m of s.mats)m.dispose();for(const t of s.tex)t.dispose();s.tex=[];s.out=null;s.state=0}
 return {world,S,move(x,far=260){for(const s of S){const d=Math.max(0,s.x[0]-x,x-s.x[1]);if(d<far&&(s.state===0||s.state===-1&&performance.now()>s.retry))load(s);else if(d>far+160&&s.state===3&&s.out)drop(s)}},
  ready:(x,far=260)=>S.every(s=>Math.max(0,s.x[0]-x,x-s.x[1])>far||s.state===3)}
}
