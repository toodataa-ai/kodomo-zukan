// 総武線 運転ゲーム：錦糸町 → 水道橋。画面やThree.jsに依存しない運転ロジック。
// 位置 d は いちばん東の駅からの進行距離（m、模型の近似）。線形上の位置は s = 東の駅のs - U*d。
// 駅を足すときは STOPS の先頭（東）か おわり（西）に足し、SCHED と LIMITS を直す。東に足したら FIRST も ふやす
export const U=.235
export const STOPS=[
 {name:'錦糸町',code:'JB22',s:882.722,idx:5},
 {name:'両国',code:'JB21',s:439.2,idx:4},
 {name:'浅草橋',code:'JB20',s:242.89,idx:3},
 {name:'秋葉原',code:'JB19',s:0,idx:2},
 {name:'御茶ノ水',code:'JB18',s:-173.68,idx:1},
 {name:'水道橋',code:'JB17',s:-429.52,idx:0}
]
export const STOPD=STOPS.map(p=>(STOPS[0].s-p.s)/U),END=STOPS.length-1
// 前の版（両国が先頭）の保存データを読むときに ずらす駅の数
const FIRST=1,RYO=STOPD[1]
// マスコン（上から 非常・B5〜B1・切・P1〜P5）。値は km/h毎秒。並びは Nゲージと同じ
export const NOTCH=[['非常',-5.2,'eb'],['B5',-4.2,'b'],['B4',-3.5,'b'],['B3',-2.8,'b'],['B2',-2.1,'b'],['B1',-1.4,'b'],['切',-.15,'n'],['P1',1.1,'p'],['P2',1.7,'p'],['P3',2.3,'p'],['P4',2.8,'p'],['P5',3.3,'p']]
export const OFF=6,EB=0
// 制限速度。こえても走れるが、こえたまま走ると その駅の星が1つへる。+10km/h で ATS がブレーキ
export const MAXV=85,TOPV=120,ATS_OVER=10
// 区間ごとの制限速度（ゲーム用の値。錦糸町〜両国の まっすぐな高架、両国を出てすぐの隅田川のカーブ、御茶ノ水のカーブ、神田川ぞい）
// [ここから(m), km/h]
export const LIMITS=[[0,85],[RYO,60],[RYO+380,85],[RYO+2250,65],[RYO+2720,75]]
export function limitAt(d){let v=LIMITS[0][1];for(const [a,l] of LIMITS)if(d>=a)v=l;return v}
// この先 range m のあいだで 制限が かわる所（なければ null）
export function nextLimit(d,range=600){for(const [a,l] of LIMITS)if(a>d&&a-d<=range&&l!==limitAt(d))return {d:a,dist:a-d,v:l};return null}
// 停車のゆるさ（m）。星3つは幅の25%以内、星2つは60%以内
export const LV=[['かんたん',10],['ふつう',5],['ほんかく',2]]
const DOOR_OPEN=1.2,DOOR_HOLD=5,ATS_MARGIN=25
const kmh2ms=v=>v/3.6
// 速さ v(km/h) から減速度 a(km/h毎秒) で止まるまでのきょり（m）
export const stopDist=(v,a)=>v<=0?0:kmh2ms(v)*v/(2*a)

// 駅と駅のあいだの 定時（出発してから 停車するまでの 秒数。ゲーム用の値）。SCHED[i] は i-1 → i
export const SCHED=[0,125,80,85,75,90]
// 星は 1〜5。止まる位置のずれ（0〜2点）と 時間のずれ（0〜2点）を 1つに足す
export function posPts(err,lv){const t=LV[lv][1];return err<=t*.25?2:err<=t*.6?1:0}
export function timePts(dt){dt=Math.abs(dt);return dt<=3?2:dt<=10?1:0}
export function fresh(lv=0,auto=false,from=0,to=END){
 from=Math.max(0,Math.min(END-1,from|0));to=Math.max(from+1,Math.min(END,to|0))
 return {d:STOPD[from],v:0,notch:OFF,auto,lv,at:from,from,end:to,secT:0,phase:'ready',door:0,doorT:0,results:[],stars:0,ats:false,over:0,retry:0,spd:0,atsv:false,paused:false,msg:'',msgT:0,elapsed:0}
}
// 次に止まる駅（ドア・位置合わせ中と終点では いまの駅）
export function nextIndex(st){return st.phase==='door'||st.phase==='align'||st.phase==='done'?st.at:Math.min(st.end??END,st.at+1)}
export function rem(st){return STOPD[nextIndex(st)]-st.d}
export const sOf=st=>STOPS[0].s-U*st.d

function say(st,t,sec=3){st.msg=t;st.msgT=sec}

// 停車の判定。うまく止まれたら 位置合わせ→ドア
function arrive(st,tgt){
 const r=STOPD[tgt]-st.d,err=Math.abs(r),tol=LV[st.lv][1]
 if(err<=tol){
  const late=Math.round(st.secT-SCHED[tgt])
  let k=st.auto?0:st.retry?1:1+posPts(err,st.lv)+timePts(late)
  if(k>1&&st.spd>=1.5)k--
  const m=Math.round(err*10)/10,tx=Math.abs(late)<=3?'定時':late>0?late+'秒 おくれ':(-late)+'秒 はやい'
  st.results.push({name:STOPS[tgt].name,err:m,stars:k,auto:st.auto,retry:st.retry>0,spd:st.spd>=1.5,late})
  st.stars+=k
  say(st,st.auto?'🚉 '+STOPS[tgt].name+' に とうちゃく':st.retry?'もどって 停車できたね ★':(k===5?'🎉 かんぺき！ ':'')+'★'.repeat(k)+' '+k+'てん（5てん中）　ずれ '+m+'m・'+tx,5)
  st.at=tgt;st.retry=0;st.over=0;st.spd=0;st.atsv=false
  st.phase=err>.3?'align':'door';st.doorT=0
  return
 }
 if(r>0){say(st,'ちょっと てまえ（あと '+Math.round(r)+'m）。もうすこし すすもう',3);return}
 st.over=-r;st.phase='over'
 say(st,'いきすぎ（'+Math.round(-r)+'m）。「↩ もどる」で とまる いちへ',6)
}

// 1フレーム進める。grade(d) は進行方向の上り勾配（上りが正、無次元）
export function step(st,dt,grade=()=>0){
 if(st.paused||st.phase==='done')return
 dt=Math.max(0,Math.min(.1,dt))
 if(st.msgT>0)st.msgT-=dt
 st.elapsed+=dt
 if(st.phase!=='ready'&&st.phase!=='door')st.secT=(st.secT||0)+dt
 const tgt=nextIndex(st)
 if(st.phase==='align'||st.phase==='back'){
  const r=STOPD[st.at+(st.phase==='back'?1:0)]-st.d
  const sp=Math.min(st.phase==='back'?15:6,2+Math.abs(r)*.9)
  st.v=sp*Math.sign(r)
  let dd=kmh2ms(st.v)*dt
  if(Math.abs(dd)>=Math.abs(r)){st.d+=r;st.v=0
   if(st.phase==='back'){st.retry=1;st.phase='run';arrive(st,st.at+1)}
   else st.phase='door',st.doorT=0
  }else st.d+=dd
  return
 }
 if(st.phase==='door'){
  st.v=0;st.doorT+=dt
  const T=st.doorT
  st.door=T<DOOR_OPEN?T/DOOR_OPEN:T<DOOR_OPEN+DOOR_HOLD?1:Math.max(0,1-(T-DOOR_OPEN-DOOR_HOLD)/DOOR_OPEN)
  if(!st.auto&&st.notch>OFF&&st.door>0&&st.msgT<=0)say(st,'ドアが しまるまで まってね',1.5)
  if(T>=DOOR_OPEN*2+DOOR_HOLD){st.door=0
   if(st.at===(st.end??END)){st.phase='done';say(st,'🏁 '+STOPS[st.at].name+'に とうちゃく！',8)}
   else{st.phase='ready';say(st,st.auto?'しゅっぱつ します':'ドアが しまりました。マスコンを 下へ（力行）で しゅっぱつ',4)}
  }
  return
 }
 if(st.phase==='over'){st.v=0;return}
 // 走る：ready / run
 const g=grade(st.d)
 let a
 if(st.auto){
  const r=STOPD[tgt]-st.d
  let vt=Math.min(75,limitAt(st.d)-3,Math.sqrt(Math.max(0,r-.15)*2*kmh2ms(2.6))*3.6)
  const nx=nextLimit(st.d,900);if(nx&&nx.v<limitAt(st.d))vt=Math.min(vt,Math.sqrt(kmh2ms(nx.v-3)**2+2*kmh2ms(2.2)*Math.max(0,nx.dist-20))*3.6)
  if(r<40)vt=Math.min(vt,Math.max(4,r*.9))
  a=st.v<vt-.5?2.8:st.v>vt+.3?-Math.min(4.2,1+(st.v-vt)*1.5):0
  if(r<.2&&st.v<5){st.d=STOPD[tgt];st.v=0;st.phase='run';arrive(st,tgt);return}
 }else{
  a=NOTCH[st.notch][1]
  // ATS：非常ブレーキでも 止まる位置を こえそうなら 自動で非常ブレーキ
  const r=STOPD[tgt]-st.d
  if(!st.ats&&st.v>0&&(r<-ATS_MARGIN||st.v>8&&stopDist(st.v,5.2)>r+ATS_MARGIN)){st.ats=true;say(st,'⚠ ATS 非常ブレーキ！ 駅の手前では はやめに ブレーキ',5)}
  if(st.ats)a=NOTCH[EB][1]
  // 速度超過：ATS が B5 で 制限速度まで おとす
  const L=limitAt(st.d)
  if(st.v>L+ATS_OVER&&!st.atsv){st.atsv=true;say(st,'⚠ ATS ブレーキ！ せいげん そくど '+L+'km/h を こえすぎ',4)}
  if(st.atsv){if(st.v<=L-2)st.atsv=false;else a=Math.min(a,NOTCH[1][1])}
 }
 // モーターの力は 速いほど 弱くなる（最高 約120km/h）
 if(a>0)a*=Math.max(0,Math.min(1,(TOPV-st.v)/(TOPV-60)))
 // 勾配：上りで遅く、下りで速く（9.8m/s² × 勾配 → km/h毎秒）
 let ga=-35.3*g
 let nv=st.v+(a+(st.v>0||a>0?ga:0))*dt
 if(a<0&&nv<0)nv=0
 nv=Math.max(0,Math.min(TOPV,nv))
 if(!st.auto&&nv>limitAt(st.d)+.5)st.spd+=dt
 const moved=(kmh2ms(st.v)+kmh2ms(nv))/2*dt
 const was=st.v
 st.v=nv;st.d+=moved
 if(st.phase==='ready'&&st.v>0){st.phase='run';st.secT=0;st.ats=false;if(!st.auto)say(st,'しゅっぱつ進行！ つぎは '+STOPS[tgt].name,3)}
 if(st.phase==='run'&&was>0&&st.v===0){st.ats=false
  const r=STOPD[tgt]-st.d
  if(Math.abs(r)<80||r<0)arrive(st,tgt)
 }
}
// オーバーランから戻る（後退は止まる位置までだけ）
export function back(st){if(st.phase==='over'){st.phase='back';say(st,'↩ ゆっくり もどります',3)}}

export function save(st){
 const o={n:STOPS.length,d:st.d,v:st.phase==='run'?st.v:0,lv:st.lv,auto:st.auto,at:st.at,phase:st.phase,results:st.results,stars:st.stars,retry:st.retry,elapsed:st.elapsed,notch:st.notch,from:st.from,end:st.end,secT:st.secT}
 if(o.phase==='door'||o.phase==='align'){o.phase=o.at===st.end?'done':'ready';o.d=STOPD[o.at]}
 if(o.phase==='back')o.phase='over'
 return o
}
export function load(o){
 if(!o||typeof o!=='object'){const st=fresh();st.paused=true;return st}
 // 駅の数が書いてない保存データ＝両国が先頭だったころのもの。駅の番号と位置を ずらす
 if(o.n===undefined){const m=v=>typeof v==='number'&&isFinite(v)?v+FIRST:v;o={...o,from:typeof o.from==='number'?m(o.from):FIRST,end:typeof o.end==='number'?m(o.end):END,at:typeof o.at==='number'?m(o.at):FIRST,d:typeof o.d==='number'&&isFinite(o.d)?o.d+STOPD[FIRST]:o.d}}
 const st=fresh(0,false,typeof o.from==='number'?o.from:0,typeof o.end==='number'?o.end:END)
 const num=(x,a,b,def)=>typeof x==='number'&&isFinite(x)?Math.max(a,Math.min(b,x)):def
 st.d=num(o.d,0,STOPD[END]+60,0);st.secT=num(o.secT,0,1e4,0);st.v=num(o.v,0,TOPV,0);st.lv=num(o.lv,0,2,0)|0;st.at=num(o.at,0,END,0)|0
 st.auto=!!o.auto;st.retry=o.retry?1:0;st.elapsed=num(o.elapsed,0,1e5,0)
 st.phase=['ready','run','over','done'].includes(o.phase)?o.phase:'ready'
 st.at=Math.max(st.from,Math.min(st.end,st.at))
 if(st.at>=st.end)st.phase='done'
 st.results=Array.isArray(o.results)?o.results.slice(0,END).filter(r=>r&&typeof r.name==='string').map(r=>({name:r.name,err:num(r.err,0,999,0),stars:num(r.stars,0,5,0)|0,auto:!!r.auto,retry:!!r.retry,spd:!!r.spd,late:num(r.late,-999,999,0)|0})):[]
 st.stars=st.results.reduce((a,r)=>a+r.stars,0)
 // 位置と駅の食いちがいを直す（前の駅より後ろ・次の駅をとびこえない）
 if(st.phase==='ready'||st.phase==='done')st.d=STOPD[st.at]
 st.d=Math.max(STOPD[st.at],Math.min(STOPD[Math.min(st.end,st.at+1)]+60,st.d))
 if(st.phase==='over'){st.over=STOPD[st.at+1]-st.d<0?st.d-STOPD[st.at+1]:0;if(!st.over)st.phase='run'}
 if(st.phase==='run'&&st.at>=st.end)st.phase='done'
 st.notch=st.v>0?OFF:OFF
 st.paused=true
 return st
}
