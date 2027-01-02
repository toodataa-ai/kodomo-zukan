// 川の表を作る：node scripts/sobu/water.mjs → sobu-drive/water31.bin（gzip、1点4バイト）
// 1点＝1世界単位（約4.3m）ごとに [岸からの距離(0〜8を0〜255), 流れの向きx, 流れの向きz, 0（船のまわりの波紋は画面側で書きこむ）]
// 流れの向きは 岸にそった向き。下流の決め方：神田川は東、隅田川は南
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import {APP,LINE,loadCity,raster} from './geo.mjs'
const X0=-660,Z0=-235,W=1790,H=440,K=4,w=W*K,h=H*K,c=1/K,mask=new Uint8Array(w*h)
const city=await loadCity(),R=raster(city.tris)
function poly(p){ // 走査線で ぬる
 const n=p.length/2;let lo=1e9,hi=-1e9;for(let i=0;i<n;i++){lo=Math.min(lo,p[i*2+1]);hi=Math.max(hi,p[i*2+1])}
 for(let j=Math.max(0,Math.floor((lo-Z0)*K));j<=Math.min(h-1,Math.ceil((hi-Z0)*K));j++){const z=Z0+(j+.5)*c,X=[];for(let i=0,k=n-1;i<n;k=i++){const a=p[i*2+1],b=p[k*2+1];if((a>z)!==(b>z))X.push(p[i*2]+(z-a)/(b-a)*(p[k*2]-p[i*2]))}X.sort((a,b)=>a-b)
  for(let q=0;q+1<X.length;q+=2)for(let i=Math.max(0,Math.ceil((X[q]-X0)*K-.5));i<=Math.min(w-1,(X[q+1]-X0)*K-.5);i++)mask[j*w+i]=1}}
for(const s of LINE.sections)for(const p of JSON.parse(fs.readFileSync(path.join(APP,'geo29',s.id+'.json'))).water)poly(p)
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=X0+(i+.5)*c,z=Z0+(j+.5)*c;if(R.water(x,z))mask[j*w+i]=1}
// 岸からの距離（正確なユークリッド距離）
const D=new Float32Array(w*h);for(let i=0;i<w;i++){let d=1e4;for(let j=0;j<h;j++){d=mask[j*w+i]?d+1:0;D[j*w+i]=d}d=1e4;for(let j=h-1;j>=0;j--){d=mask[j*w+i]?d+1:0;D[j*w+i]=Math.min(D[j*w+i],d)}}
{const v=new Int32Array(w),zz=new Float64Array(w+1),f=new Float64Array(w);for(let j=0;j<h;j++){const o=j*w;for(let i=0;i<w;i++)f[i]=Math.min(D[o+i],400)**2;let k=0;v[0]=0;zz[0]=-1e9;zz[1]=1e9
 for(let q=1;q<w;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*(q-r))}while(s<=zz[k]&&--k>-1);k++;v[k]=q;zz[k]=s;zz[k+1]=1e9}
 k=0;for(let q=0;q<w;q++){while(zz[k+1]<q)k++;D[o+q]=Math.sqrt((q-v[k])**2+f[v[k]])*c}}}
// 1点に まとめ、岸に直角な向き（距離の坂）を 広めにならして 流れの向きを出す
const dd=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){let s=0;for(let a=0;a<K;a++)for(let b=0;b<K;b++)s+=D[(j*K+a)*w+i*K+b];dd[j*W+i]=s/K/K}
const T=[new Float32Array(W*H),new Float32Array(W*H),new Float32Array(W*H)];for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const o=j*W+i;if(!dd[o])continue;const a=dd[o+1]-dd[o-1],b=dd[o+W]-dd[o-W];T[0][o]=a*a;T[1][o]=a*b;T[2][o]=b*b}
const blur=(A,r)=>{const t=new Float32Array(A.length);for(const [n,m,s,q] of [[H,W,1,W],[W,H,W,1]]){for(let j=0;j<n;j++){let a=0;const o=j*q;for(let i=-r;i<m;i++){if(i+r<m)a+=A[o+(i+r)*s];if(i-r-1>=0)a-=A[o+(i-r-1)*s];if(i>=0)t[o+i*s]=a}}A.set(t)}}
for(const A of T){blur(A,7);blur(A,5)}
const out=Buffer.alloc(W*H*4);let n=0;for(let o=0;o<W*H;o++){const x=X0+(o%W),th=.5*Math.atan2(2*T[1][o],T[0][o]-T[2][o]);let fx=-Math.sin(th),fz=Math.cos(th);if(x<318?fx<0:fz<0){fx=-fx;fz=-fz}
 out[o*4]=Math.round(Math.min(1,dd[o]/8)*255);if(dd[o]>0)n++;out[o*4+1]=Math.round(fx*127+128);out[o*4+2]=Math.round(fz*127+128)}
const z=zlib.gzipSync(out,{level:9});fs.writeFileSync(path.join(APP,'water31.bin'),z);console.log('水面の点',n,'大きさ',(z.length/1024).toFixed(0)+'KB')
