// PMTiles の検証：1本のファイルから 必要な升目だけを 部分読み（HTTP Range）して、区間JSON方式と 回数・転送量をくらべる
// 使い方: node scripts/sobu/pmtiles-trial.mjs <file.pmtiles>
import fs from 'node:fs';import http from 'node:http';import zlib from 'node:zlib';import {PMTiles} from 'pmtiles'
const f=process.argv[2],size=fs.statSync(f).size;let n=0,bytes=0
const srv=http.createServer((q,r)=>{const m=/bytes=(\d+)-(\d+)/.exec(q.headers.range||'');const a=+m[1],b=Math.min(+m[2],size-1);n++;bytes+=b-a+1;r.writeHead(206,{'content-range':`bytes ${a}-${b}/${size}`,'content-length':b-a+1,etag:'"t"'});fs.createReadStream(f,{start:a,end:b}).pipe(r)})
await new Promise(r=>srv.listen(0,r));const p=new PMTiles('http://localhost:'+srv.address().port+'/x.pmtiles'),Z=16,N=2**Z
const tile=(x,z)=>{const lo=x/.235/90500+139.77306,la=(35.69833-z/.235/110950)*Math.PI/180;return [Math.floor((lo+180)/360*N),Math.floor((1-Math.asinh(Math.tan(la))/Math.PI)/2*N)]}
const got=new Set();let T=performance.now()
for(const x of [439,243,0,-174,-430]){const [x0,y0]=tile(x-300,-330),[x1,y1]=tile(x+150,330);let c=0;for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){const k=i+','+j;if(got.has(k))continue;got.add(k);const t=await p.getZxy(Z,i,j);if(t)c++}
 console.log('x='+x,'読んだ升目',c,'累計の要求',n,'累計KB',Math.round(bytes/1024))}
console.log('ms',Math.round(performance.now()-T))
const G=new URL('../../sobu-drive/geo29/',import.meta.url);let j=0,c=0;for(const s of fs.readdirSync(G)){c++;j+=zlib.gzipSync(fs.readFileSync(new URL(s,G))).length}
console.log('区間JSON：要求',c,'KB（gzip）',Math.round(j/1024));srv.close();srv.closeAllConnections?.()
