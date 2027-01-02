// 総武線 運転（/sobu-drive/）：運転ロジック、第28版の素材、入口と戻り先
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('fs'),path=require('path'),crypto=require('crypto')
const root=path.join(__dirname,'..'),dir=path.join(root,'sobu-drive')
const url=f=>require('url').pathToFileURL(path.join(dir,f)).href
const read=f=>fs.readFileSync(path.join(root,f),'utf8')

// ボット運転：B3で止まる位置を計算してブレーキ
function bot(D,st,{brake=2.8,maxT=4000}={}){
 let t=0
 while(st.phase!=='done'&&t<maxT){
  const r=D.rem(st)
  if(st.phase==='ready')st.notch=10
  else if(st.phase==='run')st.notch=r<D.stopDist(st.v,brake)+2?(st.v>0?3:9):st.v<70?10:6
  if(st.phase==='over')D.back(st)
  D.step(st,.05);t+=.05
 }
 return t
}

test('自動運転：錦糸町から水道橋まで5駅に順に止まり、終点で終わる',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,true),seen=[]
 let t=0,last=-1
 while(st.phase!=='done'&&t<2000){D.step(st,1/30);t+=1/30;if(st.at!==last){seen.push(D.STOPS[st.at].name);last=st.at}assert(st.d>=-1e-9&&st.d<=D.STOPD[D.END]+30)}
 assert.equal(st.phase,'done')
 assert.deepEqual(seen,['錦糸町','両国','浅草橋','秋葉原','御茶ノ水','水道橋'])
 assert.deepEqual(st.results.map(r=>r.name),['両国','浅草橋','秋葉原','御茶ノ水','水道橋'])
 assert.equal(st.stars,0)
 // 終点からは動かない（自動ワープしない）
 const d=st.d;for(let i=0;i<200;i++)D.step(st,.05);assert.equal(st.d,d)
})

test('手動運転：5到着を採点し、発駅では星を足さない',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,false)
 assert.equal(st.results.length,0)
 bot(D,st)
 assert.equal(st.phase,'done')
 assert.equal(st.results.length,5)
 assert(st.stars>=5&&st.stars<=25,st.stars)
 assert.equal(st.stars,st.results.reduce((a,r)=>a+r.stars,0))
})

test('ブレーキをかけないとATSで止まり、もどって停車できる（駅を飛ばせない）',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,false);st.notch=11
 let t=0
 while(st.phase!=='over'&&t<600){D.step(st,.05);t+=.05}
 assert.equal(st.phase,'over')
 assert(st.over>0&&st.over<=30,st.over)
 // over のあいだは力行しても進まない
 const d=st.d;for(let i=0;i<40;i++)D.step(st,.05);assert.equal(st.d,d)
 D.back(st)
 while(st.phase!=='door'&&t<900){D.step(st,.05);t+=.05}
 assert.equal(st.at,1)
 assert.equal(st.results[0].retry,true)
 assert(Math.abs(st.d-D.STOPD[1])<1e-6)
})

test('ドアが開いているあいだは力行しても動かない',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,false);st.phase='door';st.notch=11
 for(let i=0;i<60;i++)D.step(st,.05)
 assert.equal(st.d,0);assert.equal(st.v,0)
})

test('大きな時間の飛びは0.1秒に切る・一時停止中は進まない',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,false);st.notch=11;D.step(st,.05);st.v=60;st.phase='run'
 const d=st.d;D.step(st,30);assert(st.d-d<2,st.d-d)
 st.paused=true;const e=st.d;D.step(st,.05);assert.equal(st.d,e)
})

test('保存と復元：一時停止から始まり、壊れた値は安全な位置に直す',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(1,false);bot(D,st,{maxT:60})
 const o=JSON.parse(JSON.stringify(D.save(st))),b=D.load(o)
 assert.equal(b.paused,true);assert.equal(b.lv,1);assert(Math.abs(b.d-st.d)<1e-6||b.phase!=='run')
 for(const bad of [null,'x',{d:1e9,at:9,phase:'x'},{d:-5,at:-3},{results:[{name:1}],d:NaN}]){
  const c=D.load(bad)
  assert(c.d>=0&&c.d<=D.STOPD[D.END]+60,JSON.stringify(bad));assert(c.at>=0&&c.at<=D.END);assert.equal(c.paused,true)
 }
 assert.equal(D.load({at:4,phase:'run'}).phase,'done')   // 駅の数が無い＝両国始発のころの保存。4=水道橋
})

test('第28版の素材は名前・中身そのまま（index.html・sobu.js・survey/relief19.js だけ手直し）',()=>{
 const list=read('docs/sobu-drive/v28-SHA256SUMS').trim().split('\n')
 const changed=new Set(['dist/index.html','dist/sobu.js','dist/survey/relief19.js'])
 let n=0
 for(const line of list){
  const [sum,p]=line.split('  ')
  const f=path.join(dir,p.replace(/^dist\//,''))
  assert(fs.existsSync(f),p)
  if(changed.has(p))continue
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),sum,p);n++
 }
 assert.equal(n,list.length-3)
 assert(fs.existsSync(path.join(dir,'THIRD_PARTY.md')))
})

test('時刻表（見学用）は第28版のまま',async()=>{
 const S=await import(url('sobu.js'))
 for(const p of [-2,17])for(const [i,x] of [S.sui,S.west,0,S.east,S.ryo,S.kin].entries()){
  const t=S.start(p,i);assert.equal(S.service(t,p).s,x);assert.equal(S.door(t,p,i),1)
 }
})

test('入口と戻り先・出典の表示',()=>{
 const h=read('sobu-drive/index.html')
 assert.match(h,/import \* as DR from '\.\/drive\.js/)
 assert.match(h,/出典・再現状況/);assert.match(h,/Three\.js|three\.js/)
 assert.match(h,/href="\.\.\/"/);assert.match(h,/href="\.\.\/n-gauge\/"/)
 assert.match(h,/kodomo-sobu-drive-v1/)
 assert.match(read('index.html'),/href="sobu-drive\/"/)
 assert.match(read('n-gauge/index.html'),/href="\.\.\/sobu-drive\/"/)
 // 図鑑の他ページと保存キーを分ける
 for(const f of ['n-gauge/index.html','n-gauge/town.js'])assert(!read(f).includes('kodomo-sobu-drive'))
})

test('区間ごとの制限速度：予告、こえたら星が1つへる、+10でATS',async()=>{
 const D=await import(url('drive.js'))
 const R=D.STOPD[1]   // 両国
 assert.equal(D.limitAt(0),85);assert.equal(D.limitAt(R),60);assert.equal(D.limitAt(R+1000),85);assert.equal(D.limitAt(R+2400),65)
 const n=D.nextLimit(R+2000);assert.deepEqual([n.v,Math.round(n.dist)],[65,250])
 assert.equal(D.nextLimit(R+1000),null)
 // 60の区間を 75で走ると ATS がブレーキ
 const st=D.fresh(0,false,1);st.phase='run';st.d=R+100;st.v=75;st.notch=11
 for(let i=0;i<20;i++)D.step(st,.05)
 assert(st.atsv,'ATS'); assert(st.spd>=.9)
 // 自動運転は制限を守る
 const a=D.fresh(0,true);let vmax=0;for(let t=0;t<4000&&a.phase!=='done';t+=.05){D.step(a,.05);if(a.phase==='run')vmax=Math.max(vmax,a.v-D.limitAt(a.d))}
 assert.equal(a.phase,'done');assert(vmax<=1,'auto overspeed '+vmax)
})

test('1駅区間モードと 5段階の星（位置のずれ＋時間のずれ）',async()=>{
 const D=await import(url('drive.js'))
 const st=D.fresh(0,false,2,3);assert.equal(st.d,D.STOPD[2]);assert.equal(D.nextIndex(st),3)
 bot(D,st);assert.equal(st.phase,'done');assert.equal(st.at,3);assert.equal(st.results.length,1)
 assert(st.results[0].stars>=1&&st.results[0].stars<=5)
 assert.equal(typeof st.results[0].late,'number')
 assert.equal(D.posPts(0,0),2);assert.equal(D.timePts(2),2);assert.equal(D.timePts(-8),1);assert.equal(D.timePts(30),0)
 // 区間と時間を 保存して もどせる
 const s2=D.fresh(0,false,1,2);s2.phase='run';s2.d=D.STOPD[1]+100;s2.secT=12
 const l=D.load(JSON.parse(JSON.stringify(D.save(s2))));assert.deepEqual([l.from,l.end,Math.round(l.secT)],[1,2,12])
})

// 編集のまちがいで ページの中身が 2重に つながっていないか（同じ関数が 2回あると 画面が まっ白になる）
test('index.html は 1つ分だけ（</html> と 聖地化の関数が 1回ずつ）',()=>{
 const s=read('sobu-drive/index.html')
 assert.equal(s.split('</html>').length-1,1)
 for(const f of ['function slopeForest(','function yakatabune(','function streetSurfaces('])assert.equal(s.split(f).length-1,1,f)
})

test('沿線の街 geo29：区間がつながり、道路・信号の形式が正しい',()=>{
 const G='sobu-drive/geo29/',ix=JSON.parse(read(G+'index.json')),S=[...ix.sections].sort((a,b)=>a.x[0]-b.x[0])
 assert.equal(S.length,9);for(let i=1;i<S.length;i++)assert.equal(S[i].x[0],S[i-1].x[1],S[i].id)
 const nodes=new Set(),used=[]
 for(const s of S){const t=read(G+s.id+'.json'),d=JSON.parse(t);assert.equal(d.id,s.id);assert(t.length<1.5e6,s.id+' が大きすぎる')
  assert(d.roads.length>300&&d.far.length>1000)
  for(const r of d.roads){assert.equal(r.length,10);assert(r[2]>=0&&r[2]<=7&&r[3]>0&&r[3]<4);assert(r[8].length>=6&&r[8].length%3===0&&r[8].every(Number.isFinite))}
  for(const n of d.nodes)nodes.add(n[0]);for(const g of d.signal)used.push(g[4])
  for(const f of d.far)assert(f[1]>0&&f[1]<80&&f[3].length>=6)}
 for(const u of used)assert(nodes.has(u),'信号の交差点 '+u)
})

test('沿線の街 streets29：出典の表示と、画面の部品の読みこみ',()=>{
 const h=read('sobu-drive/index.html'),m=read('sobu-drive/streets29.js')
 for(const w of ['OpenStreetMap contributors','Overture Maps Foundation','ODbL 1.0','推定をふくむもの'])assert(h.includes(w),w)
 assert.match(read('sobu-drive/geo29/README.md'),/ODbL/)
 assert.match(h,/from '\.\/streets29\.js/);assert.match(m,/export async function createStreets/)
 assert(!/https?:\/\//.test(m),'外部の通信をしない')
})

test('首都高の けたは 線路・鉄橋に当たらない（上をこえる所は 1.9以上、下をくぐる所は 1.2以上あける）',async()=>{
 const S=await import(url('sobu.js')),L=[];for(let s=-530;s<=S.END-1;s+=.5){const [x,z]=S.track(s,0);L.push([x,z,S.altitude(s)])}
 let n=0;for(const f of ['kinshicho-east','kinshicho','midori','ryogoku','asakusabashi','kanda-higashi','akihabara','ochanomizu','suidobashi'])for(const r of JSON.parse(read('sobu-drive/geo29/'+f+'.json')).roads){if(r[2])continue
  const p=r[8];for(let i=0;i<p.length;i+=3)for(const q of L)if(Math.hypot(p[i]-q[0],p[i+2]-q[1])<r[3]+1.3){n++;const d=p[i+1]-q[2];assert(d>1.9||d< -1.2,f+' '+[p[i],p[i+1],p[i+2]].map(v=>v.toFixed(1))+' 差 '+d.toFixed(2))}}
 assert(n>0)
})

test('聖橋・お茶の水橋の下は 川が通る（土手で ふさがない）',async()=>{
 const S=await import(url('sobu.js')),zlib=require('node:zlib'),b=zlib.gunzipSync(fs.readFileSync(path.join(dir,'sobu/ground.bin')))
 const t=S.openRiver(S.refineGround(new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))))
 for(let i=0;i<t.length;i+=10){if(t[i]===0x528897)continue;const x=(t[i+1]+t[i+4]+t[i+7])/3,y=(t[i+2]+t[i+5]+t[i+8])/3,z=(t[i+3]+t[i+6]+t[i+9])/3
  if(x>-224&&x< -131&&y<3.5&&S.riverDist(x,z)< -.3)assert.fail('川の中に地面 '+[x,y,z].map(v=>v.toFixed(1)))}
})

test('運転中に 駅の屋根を 透かさない・名所（ドームの屋根など）を 消さない',()=>{
 const h=read('sobu-drive/index.html')
 assert.match(h,/see28\(ROOFM28\)/);assert(!/opacity=on\?\.16/.test(h));assert.match(h,/width>8&&!m\.userData\.noclip28/)
})

test('高架の幅：ホームの無い所は 複線ぶんに細く、ホームの所は広いまま、変わり目は なめらか',async()=>{
 const S=await import(url('sobu.js'))
 for(const s of [-80,42,60,100,150,200,300])assert(S.deckHalf(s)<1.5&&S.deckHalf(s)>1.3,'s'+s)
 assert.equal(S.deckHalf(0),2.6);assert.equal(S.deckHalf(242.9),2.29)
 for(let s=-117;s<333;s+=.5)assert(Math.abs(S.deckHalf(s+.5)-S.deckHalf(s))<.08)
 // ヨドバシの 線路ぎわの角（x 39.61〜41.65、z 1.48〜1.72）
 for(const [x,z] of [[39.61,1.48],[41.65,1.72]]){let d=9,w;for(let s=30;s<50;s+=.1){const q=S.track(s,0),e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;w=S.deckHalf(s)}}assert(d>w+.05,'角まで '+d.toFixed(2)+' 幅 '+w.toFixed(2))}
})

test('両国始発だったころの保存データは、同じ場所・同じ駅に引っ越す',async()=>{
 const D=await import(url('drive.js')),R=D.STOPD[1]
 const a=D.load({d:1000,at:1,from:0,end:4,phase:'run',results:[{name:'浅草橋',stars:3}]});assert.equal(D.STOPS[a.at].name,'浅草橋');assert(Math.abs(a.d-R-1000)<1e-6);assert.deepEqual([a.from,a.end],[1,5])
 const b=D.load(JSON.parse(JSON.stringify(D.save(a))));assert(Math.abs(b.d-a.d)<1e-6);assert.equal(b.at,a.at)
})

test('両国〜錦糸町の線路：今までの線路はそのまま、なめらかにつながり、建物が入らない',async()=>{
 const S=await import(url('sobu.js')),L=await import(url('line29.js'))
 for(let s=-530;s<508;s+=7)for(const t of [0,-2,2]){const a=S.track(s,t),b=S.base(s,t);assert(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9,'s'+s)}
 for(let s=500;s<S.END-3;s+=.5){const a=S.track(s,0),b=S.track(s+.5,0),c=S.track(s+1,0),l=Math.hypot(b[0]-a[0],b[1]-a[1]);assert(l>.47&&l<.53,'きざみ '+s+' '+l);assert(Math.abs(c[2]-b[2])<.012,'曲がり '+s)}
 assert(Math.min(...L.gapL)>2.3,'快速線とぶつかる')
 const D=await import(url('drive.js'));assert.equal(D.STOPS[0].s,S.kin);assert.equal(D.STOPS.length,S.LAST+1)
 const z=require('node:zlib').gunzipSync(fs.readFileSync(path.join(dir,'town29/kinshicho-bldg.bin'))),hn=z.readUInt32LE(0),H=JSON.parse(z.subarray(8,8+hn).toString());assert(H.b.length>1000)
 const pts=[];for(let s=512;s<955;s+=.5)pts.push([S.track(s,0),Math.min(S.deckHalf(s),L.gapL[Math.round(s-L.from)]/2+.01)])
 for(const [h,q] of H.b)for(let i=0;i<q.length;i+=2)for(const [p,w] of pts)assert(Math.hypot(p[0]-q[i],p[1]-q[i+1])>w-.05,'線路の中に建物 '+q[i]+','+q[i+1])
})

test('光と水（look31）：差しこむ先の文字が three.js に全部あり、切りかえの名前もそろう', async () => {
  const P=require('node:path'),U=require('node:url'),F=require('node:fs'),A=P.join(__dirname,'../sobu-drive')
  const T=await import(U.pathToFileURL(P.join(A,'three.js')));globalThis.location??={search:''}
  const L=await import(U.pathToFileURL(P.join(A,'look31.js'))),warn=console.warn,w=[];console.warn=(...a)=>w.push(a.join(' '));L.install(T);console.warn=warn
  assert.deepEqual(w,[]);assert.deepEqual(L.NAMES,Object.keys(L.FX))
  for(const k of ['LEAF31','BOAT31','CLOTH31'])assert.ok(T.ShaderChunk.project_vertex.includes(k),k)
  const m=L.aged(new T.MeshStandardMaterial());assert.ok('AGED31' in m.defines&&'STANDARD' in m.defines)
  // 川の表：大きさと、神田川（船のある所）・隅田川が 水、秋葉原駅が 陸であること
  const a=require('node:zlib').gunzipSync(F.readFileSync(P.join(A,'water31.bin')));assert.equal(a.length,1790*440*4)
  const at=(x,z)=>a[((z+235)*1790+x+660)*4];assert.ok(at(290,77)>0&&at(400,4)>200&&at(0,0)===0)
})

test('しみの壁の表（walls31）：面の向きが正しい長さで、色・高さが範囲内、けた数が足りる', async () => {
  const d=JSON.parse(read('sobu-drive/walls31.json'));let n=0,fine=0
  for(const src of ['city','kinshicho'])for(const id in d[src])for(const [x,z,dist,col,top] of d[src][id]){n++
    assert.ok(Math.abs(Math.hypot(x,z)-1)<2e-4,src+id+' 向き');assert.ok(Number.isFinite(dist));assert.ok(col>=0&&col<=32767);assert.ok(top!==0&&Math.abs(top)<=9900);if(Math.abs(x*100-Math.round(x*100))>1e-6)fine++}
  assert.ok(n>5000);assert.ok(fine/n>.5,'向きを丸めすぎると 遠い壁に一致しなくなる')
})

test('大きい交差点（junction33）：ほかの道の車道の中だけを 見つける', async () => {
  const {carriage,spans,plain}=await import(url('junction33.js'))
  const A={c:3,hw:1,P:[[-10,0,0],[10,0,0]]},B={c:3,hw:1,P:[[0,0,-10],[0,0,10]]},C={c:3,hw:1,par:2.4,P:[[-10,0,30],[10,0,30]]},I=carriage([A,B,C])
  assert.equal(I(0,.5,A),true);assert.equal(I(5,.5,A),false);assert.equal(I(5,.5,B),true)
  assert.equal(I(0,.5,A,[1,0]),true);assert.equal(I(5,.5,B,[1,0]),false)   // ならんで走る道は 見ない
  assert.equal(I(5,32,null)!==I(5,28,null),true)                       // 反対車線は 片がわだけ
  const e=(a,b,x,l)=>({a,b,c:3,hw:1,P:[[x,0,0],[x+l,0,0]]}),R=[e(1,2,0,5),e(1,3,0,20),e(1,4,0,20),e(2,5,0,20),e(2,6,0,20),e(3,7,0,8),e(3,4,0,30)],[set,ends]=plain(R)
  assert.deepEqual([...set].map(v=>R.indexOf(v)),[0,5]);assert.deepEqual(ends,[[8,0,0]])
  assert.deepEqual(spans(0,10,s=>s<4||s>4.9,1).length,2);assert.equal(spans(0,1,()=>false).length,0)
})

test('さんぽ：運転できる駅は すべて 歩ける範囲に入り、駅へ直接とべる', async () => {
  const html=read('sobu-drive/index.html'),{STOPS}=await import(url('drive.js')),stops=JSON.parse(html.match(/const stops27=(\[\[.*?\]\])\n/)[1].replace(/'/g,'"'))
  const east=Math.max(512,...stops.map(p=>p[1]+86))
  assert.ok(html.includes('const EAST20=Math.max(512,...stops27.map(p=>p[1]+86))'));assert.equal(html.includes('Math.min(512,n)'),false)
  for(const s of STOPS){const q=stops.find(p=>p[0]===s.name);assert.ok(q,s.name);assert.ok(q[1]>-493&&q[1]<east,s.name)}
  assert.ok(html.includes("g.label='駅へ 行く'"))
})

test('大横川親水公園（park34）：面と置く物がそろい、車道や線路をふさがない', () => {
  const d=JSON.parse(read('sobu-drive/geo29/midori.json')),p=d.park34;assert.ok(p,'build.mjs のあとに park.py を動かす')
  for(const k of ['water','court','spray','lawn','cobble','brick','grass'])assert.ok(p.layers.find(l=>l.k===k)?.i.length>0,k)
  for(const l of p.layers)assert.ok(Math.max(...l.i)<l.v.length/2&&l.i.length%3===0,l.k)
  assert.equal(p.court.length,2);assert.equal(p.pergola.length,2);assert.ok(p.rocks.length>800&&p.stairs.length>30)
  const trees=d.tree.filter(t=>t[3]===34);assert.ok(trees.length>300)
  for(const r of d.roads)if(r[2]>0&&r[2]<7)for(let i=0;i<r[8].length;i+=3)for(const t of trees)assert.ok(Math.hypot(r[8][i]-t[0],r[8][i+2]-t[2])>r[3]*.9)
  assert.equal(d.parks.some(q=>q[1].length>300&&Math.min(...q[1].filter((_,i)=>i%2===0))>725&&Math.min(...q[1].filter((_,i)=>i%2===0))<735),false)
})

test('左上の名前は総武線。なくした「山手線を一周」の部品が残っていない', () => {
  const h=read('sobu-drive/index.html');assert.match(h,/<strong>総武線<\/strong><small>水道橋〜錦糸町<\/small>/)
  assert.doesNotMatch(h,/openloop|showLoop|body\.ring|id="ring"|ring\.hidden|山手線を一周 ↗/)
  assert.match(h,/<option value="1">② 山手線・上野方面/)
})

test('さんぽの「メニューを かくす」：もどすボタンだけは 必ず残る', () => {
  const h=read('sobu-drive/index.html');assert.match(h,/body\.zen36>:not\(canvas\):not\(#zen36\)\{display:none!important\}/)
  assert.match(h,/<button id="zen36"/);assert.match(h,/walking20\(\)&&!flat/)
})

const mul=s=>{let n=s;return ()=>(n=Math.imul(n^n>>>15,n|1),n^=n+Math.imul(n^n>>>7,n|61),((n^n>>>14)>>>0)/4294967296)}
test('車線どおりの走行：十字路で 左側を通り、ぶつからず、左折は左はし・右折は右はしの車線から',async()=>{
 const {driver,inferred,track,sideOf}=await import(url('drive37.js')),adj=new Map(),sig=new Map(),all=[]
 const road=(a,b,P,hw)=>{const e={};for(const w of [1,-1]){const Q=w>0?P:[...P].reverse(),r=track(Q),k={id:a+'-'+b+w,P:Q,r,L:r.L,hw,c:4,one:0,car:true,e,a:w>0?a:b,b:w>0?b:a,lanes:Math.max(1,Math.floor(hw/.74))};all.push(k);if(!adj.has(k.a))adj.set(k.a,[]);adj.get(k.a).push(k)}}
 // 同じ点が2つ続いても 線がふくらまない
 road(1,0,[[-30,0,0],[-15,0,0],[-15,0,0],[0,0,0]],1.68);road(0,2,[[0,0,0],[30,0,0]],1.68);road(3,0,[[0,0,-30],[0,0,0]],1.68);road(0,4,[[0,0,0],[0,0,30]],1.68)
 const inf=inferred(adj,sig),cars=[],K={L:1.08},rnd=mul(5)
 const W=inf.lane(all.find(k=>k.a===1&&k.b===0),0);for(const p of W.P)assert(Math.abs(p[2]+sideOf(all[0],0))<.02,'ずれ '+p)
 for(const k of all)for(let i=0;i<k.lanes;i++){const p=inf.lane(k,i);for(const [c] of inf.next(p)){if(c.turn===2)assert.equal(i,0);if(c.turn===4)assert.equal(i,k.lanes-1)}
  if(k.b===0)for(const s of [4,10])cars.push({K,p,s,od:0,v:0,max:1.9,x:null,yaw:0})}
 const ends=all.filter(k=>k.a!==0),d=driver({light:()=>-1,next:inf.next,rnd,onEnd:a=>{for(let t=0;t<40;t++){const k=ends[Math.floor(rnd()*ends.length)],p=inf.lane(k,Math.floor(rnd()*k.lanes));if(cars.some(c=>c.p===p&&c.s<4))continue;Object.assign(a,{p,s:.8,v:0,nx:null,pv:null,ask:false,ok:false,lc:null,pl:null,want:0,w:0});a.passed=(a.passed||0)+1;return}a.s=a.p.L}})
 let bad=0,wrong=0,n=0;for(let i=0;i<6000;i++){d.move(cars,.05);if(i%10)continue;for(let m=0;m<cars.length;m++){const a=cars[m];n++
   if(!a.p.isCx&&a.s>.7&&a.s<a.p.L-.7){const k=a.p.k,q=k.r.at(0),off=(a.x-q[0])*q[4]-(a.z-q[2])*q[3];if(off<.1)wrong++}
   for(let j=m+1;j<cars.length;j++){const b=cars[j],dx=b.x-a.x,dz=b.z-a.z,f=(a,dx,dz)=>Math.abs(dx*Math.cos(a.yaw)-dz*Math.sin(a.yaw))<.9&&Math.abs(dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw))<.3;if(f(a,dx,dz)&&f(b,-dx,-dz))bad++}}}
 assert.equal(wrong,0,'反対側 '+wrong);assert(bad/n<.002,'重なり '+bad+'/'+n);assert(cars.every(c=>c.passed>=1),'動けない車がある')
})

test('車線データ（Kageyu）：出典・形式・二重に描かない・合わない時は 今の道路のまま',async()=>{
 const {replace37,decode}=await import(url('lanes37.js')),{kageyu}=await import(url('drive37.js')),h=read('sobu-drive/lane-test.html'),b=JSON.parse(read('sobu-drive/kageyu/base/tokyo.json'))
 for(const w of ['OpenStreetMap contributors','Kageyu','ODbL 1.0','国土地理院','PLATEAU','JARTIC'])for(const f of ['sobu-drive/lane-test.html','sobu-drive/kageyu/README.md'])assert(read(f).includes(w),f+' '+w)
 assert(!JSON.parse(read('sobu-drive/geo29/index.json')).kageyu,'沿線は まだ収録の対象外')
 for(const f of ['lanes37.js','drive37.js'])assert(!/https?:\/\//.test(read('sobu-drive/'+f)),'外部の通信をしない')
 for(const f of ['tokyo','tokyo-half']){const k=JSON.parse(read('sobu-drive/kageyu/'+f+'.json')),d=replace37(b,k);assert(d);assert.equal(d.roads.length,b.roads.length-k.cover.roads.length+k.cover.extra.length)
  const [x0,z0,x1,z1]=k.area,inb=(x,z,m)=>x>x0+m&&x<x1-m&&z>z0+m&&z<z1-m;for(const r of k.cover.extra)for(let i=0;i<r[8].length;i+=3)assert(!inb(r[8][i],r[8][i+2],1),'範囲の中に 二重の道')
  assert.equal(replace37({...b,roads:b.roads.slice(1)},k),null)
  const n=kageyu(k,()=>0);for(const p of n.lanes)for(const c of p.out)assert(Math.hypot(c.P[0][0]-p.P.at(-1)[0],c.P[0][2]-p.P.at(-1)[2])<.3)
  assert(n.lanes.filter(p=>p.line).length>50);assert(decode({a:k.line[0][5],o:k.o,k:k.k}).flat().every(Number.isFinite))}
})

test('車と人の量（第38版）：今の地図と合っていて、大通りは国の調査の台数を使う', () => {
  const F = JSON.parse(fs.readFileSync(path.join(root, 'sobu-drive/flow38.json'), 'utf8'));
  const idx = JSON.parse(fs.readFileSync(path.join(root, 'sobu-drive/geo29/index.json'), 'utf8'));
  for (const { id } of idx.sections) {
    const d = JSON.parse(fs.readFileSync(path.join(root, `sobu-drive/geo29/${id}.json`), 'utf8')), f = F.sections[id];
    assert.ok(f, `${id} の交通量が無い → scripts/sobu/flow.py`);
    assert.equal(f.n, d.roads.length, `${id} 地図を作り直したら scripts/sobu/flow.py も動かす`);
    assert.ok(Math.abs(f.sum - d.roads.reduce((a, r) => a + r[8][0] + r[8][2], 0)) < 1, `${id} 地図を作り直したら scripts/sobu/flow.py も動かす`);
    assert.equal(f.walk.length, f.n);
    d.roads.forEach((r, i) => assert.ok(r[2] === 7 ? f.car[i] === -1 : F.kinds[f.car[i]], `${id} ${i}`));
  }
  const showa = F.kinds.find(k => k[4].includes('11030'));
  assert.deepEqual(showa.slice(0, 2), [2632, 1606]);   // 昭和通り（岩本町）昼の1時間・21時台
});

test('町を作る手順に 車線・走り方・交通量と人口が入っていて、一括点検が確かめる', () => {
  const plan = fs.readFileSync(path.join(root, 'docs/sobu-drive/new-town-plan.md'), 'utf8'), all = fs.readFileSync(path.join(root, 'scripts/sobu/all.sh'), 'utf8');
  for (const w of ['車線データ', '車の走り方', '車と人の量', 'flow.py', '流用しない']) assert.ok(plan.includes(w), w);
  for (const w of ['motion.mjs', 'traffic.mjs', 'flow.mjs', 'kageyu/fetch.py', 'judge.py']) assert.ok(all.includes(w), w);
});

test('秋葉原の中心部の道路（第39版）：国のデータの面を使い、道の線が 車道の上にあり、小さな折り返しが無い', () => {
  const fs = require('fs'), path = require('path'), zlib = require('zlib'), D = path.join(__dirname, '../sobu-drive');
  const html = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
  assert.match(html, /core39\.bin/); assert.doesNotMatch(html, /roads15\.bin/);
  const b = zlib.gunzipSync(fs.readFileSync(path.join(D, 'core39.bin'))), d = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.equal(d.length % 10, 0);
  const car = []; for (let i = 0; i < d.length; i += 10) if (d[i] === 0x444b51) car.push(d.subarray(i + 1, i + 10));
  assert.ok(car.length > 3000);
  const on = (x, z) => car.some(q => { const f = (a, b) => (q[b] - q[a]) * (z - q[a + 2]) - (q[b + 2] - q[a + 2]) * (x - q[a]), u = f(0, 3), v = f(3, 6), w = f(6, 0); return u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0; });
  const g = JSON.parse(fs.readFileSync(path.join(D, 'geo29/akihabara.json'))); let n = 0, ok = 0, fold = 0;
  for (const r of g.roads) { const P = r[8], k = Math.floor(P.length / 6) * 3; if (r[2] < 1 || r[2] > 4 || Math.abs(P[k]) > 115 || Math.abs(P[k + 2]) > 115) continue; n++; if (on(P[k], P[k + 2])) ok++;
    for (let i = 3; i < P.length - 3; i += 3) if ((P[i] - P[i - 3]) * (P[i + 3] - P[i]) + (P[i + 2] - P[i - 1]) * (P[i + 5] - P[i + 2]) < -1e-3) fold++; }
  assert.ok(n > 50 && ok / n > .97, `${ok}/${n}`); assert.equal(fold, 0);
  assert.ok(g.cross.length > 100 && g.signal.length > 150);
});
