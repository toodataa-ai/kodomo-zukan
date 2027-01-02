// 屋形船（第31版）。船体は 曲面、客室は 柱・障子・さん・のれん、屋根には 手すりと 室外機など。色と細部は 柳橋の船を 参考にした推定
// u=船の前後（へさきが＋）、y=高さ、v=左右。長さ 約3.9（16.6m）、はば 約0.9（3.9m）
export function boatGeometry(T,kind=0){
 const P=[],C=[],col=new T.Color()
 const V=(p,c)=>{P.push(...p);C.push(c.r,c.g,c.b)}
 const tri=(a,b,c,k)=>{col.setHex(k);V(a,col);V(b,col);V(c,col)}
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)}
 const box=(x,y,z,w,h,d,k,ry=0,rx=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed();if(rx||rz)g.rotateX(rx).rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z);col.setHex(k);const a=g.attributes.position;for(let i=0;i<a.count;i++)V([a.getX(i),a.getY(i),a.getZ(i)],col);g.dispose()}
 const geo=(g,k,x,y,z)=>{if(g.index)g=g.toNonIndexed();g.translate(x,y,z);col.setHex(k);const a=g.attributes.position;for(let i=0;i<a.count;i++)V([a.getX(i),a.getY(i),a.getZ(i)],col);g.dispose()}
 const S=[
  {hull:0xe9e5d8,band:0xa32a26,roof:0x372f2b,wood:0x5d3d27,noren:0x27406b,flag:0xb83a2c},
  {hull:0x33414c,band:0xd8cfb8,roof:0x42474a,wood:0x6a4a30,noren:0x7a2530,flag:0x2b5aa0},
  {hull:0xddd6c4,band:0x2f4b66,roof:0x4a3b30,wood:0x4d3222,noren:0x3c5a3e,flag:0xcf9127}][kind%3]
 // ---- 船体：断面を つないだ 曲面
 const beam=u=>u<-1.2?.4+.06*Math.sin((u+1.95)/.75*1.57):u<.95?.46:.46*Math.sqrt(Math.max(0,1-((u-.95)/1.02)**2.3))+.012,deck=u=>.16+.02*Math.max(0,-u-1)+.15*Math.max(0,(u-.7)/1.25)**2
 const sec=u=>{const b=beam(u),d=deck(u);return [[u-.05*Math.max(0,u-1.2),-.07,b*.62],[u,.0,b*.86],[u,.06,b*.97],[u,d-.045,b],[u,d-.028,b+.016],[u,d+.004,b+.016],[u,d+.006,b-.012]]}
 const U=[];for(let i=0;i<=30;i++)U.push(-1.95+3.9*i/30)
 const tone=[S.hull,S.hull,S.hull,S.band,S.wood,S.wood]
 for(let i=0;i<30;i++){const a=sec(U[i]),b=sec(U[i+1]);for(let j=0;j<6;j++)for(const s of [-1,1]){const m=q=>[q[0],q[1],q[2]*s];s>0?quad(m(a[j]),m(b[j]),m(b[j+1]),m(a[j+1]),tone[j]):quad(m(a[j]),m(a[j+1]),m(b[j+1]),m(b[j]),tone[j])}
  const d=(u,s)=>[u,deck(u)-.012,(beam(u)-.01)*s];quad(d(U[i],-1),d(U[i],1),d(U[i+1],1),d(U[i+1],-1),i%2?0x85684a:0x7b6044)}
 {const a=sec(-1.95);for(let j=0;j<5;j++){const m=(q,s)=>[q[0],q[1],q[2]*s];quad(m(a[j],-1),m(a[j],1),m(a[j+1],1),m(a[j+1],-1),j<3?S.hull:S.band)}}
 // ---- 客室：腰板・柱・障子・さん
 const u0=-1.55,u1=1.2,w=.375,y0=.15,N=14,du=(u1-u0)/N
 for(const s of [-1,1]){
  box((u0+u1)/2,y0+.055,w*s,u1-u0,.11,.02,S.wood)
  for(let i=0;i<=N*2;i++)box(u0+du*i/2,y0+.055,(w+.013)*s,.012,.108,.01,0x3d281a)        // 腰板の おさえ縁
  box((u0+u1)/2,y0+.118,(w+.016)*s,u1-u0+.03,.018,.034,0x3a271b)                            // 窓台
  box((u0+u1)/2,.475,(w+.008)*s,u1-u0+.03,.03,.03,0x3a271b)                                 // かもい
  box((u0+u1)/2,.365,(w-.022)*s,u1-u0,.2,.006,0xf0d9a6)                                     // 障子紙（へこんだ所）
  for(let i=0;i<=N;i++)box(u0+du*i,.33,w*s,.022,.34,.034,S.wood)
  for(let i=0;i<N;i++){for(const k of [.33,.66])box(u0+du*(i+k),.365,(w-.014)*s,.006,.2,.008,0x54402c);for(const y of [.325,.395])box(u0+du*(i+.5),y,(w-.014)*s,du,.006,.008,0x54402c)}
  if(1)for(let i=0;i<5;i++){const t=new T.TorusGeometry(.043,.019,6,10);geo(t,0x1f2123,-1.45+.62*i,.055,(beam(-1.45+.62*i)+.017)*s);box(-1.45+.62*i,.13,(beam(-1.45+.62*i)+.016)*s,.007,.09,.007,0xb9ab8c)}  // 防げん材（古タイヤ）と つり綱
 }
 for(const [u,s] of [[u1,1],[u0,-1]]){box(u,.3,0,.022,.32,w*2,S.wood);for(let i=-3;i<=3;i++)box(u+.014*s,.3,i*.12,.01,.32,.014,0x3a271b);box(u+.012*s,.3,0,.012,.28,.22,0x2a211b);box(u+.02*s,.365,.21,.008,.12,.12,0xf0d9a6);box(u+.02*s,.365,-.21,.008,.12,.12,0xf0d9a6)
  for(let i=0;i<4;i++)box(u+.032*s,.385-.004*(i%2),(i-1.5)*.056,.006,.11,.051,S.noren,0,0,.05*s*(i%2?1:-.4))                                                    // のれん
  box(u+.034*s,.447,0,.008,.012,.26,0x8a7350)}
 // ---- 屋根：ゆるい むくり・かわらぼう・軒・ちょうちん
 const ry=z=>.545-.055*(z/.47)**2,rw=.47,r0=u0-.16,r1=u1+.2
 for(let j=0;j<8;j++){const a=-rw+rw*2*j/8,b=-rw+rw*2*(j+1)/8;quad([r0,ry(a),a],[r0,ry(b),b],[r1,ry(b),b],[r1,ry(a),a],S.roof);quad([r0,ry(a)-.028,a],[r1,ry(a)-.028,a],[r1,ry(b)-.028,b],[r0,ry(b)-.028,b],0x6d5238)
  for(const [x,s] of [[r0,-1],[r1,1]])s>0?quad([x,ry(a)-.03,a],[x,ry(a),a],[x,ry(b),b],[x,ry(b)-.03,b],0x4a3423):quad([x,ry(a)-.03,a],[x,ry(b)-.03,b],[x,ry(b),b],[x,ry(a),a],0x4a3423)}
 for(let i=0;i<=22;i++){const u=r0+(r1-r0)*i/22;for(let j=0;j<4;j++){const a=-rw+rw*2*(j+.5)/4;box(u,ry(a)+.005,a,.012,.012,rw*.52,new T.Color(S.roof).multiplyScalar(.7).getHex(),0,Math.atan(.11*a/.2209))}}
 for(const s of [-1,1]){box((r0+r1)/2,.478,rw*s,r1-r0,.034,.016,0x4a3423);for(let i=0;i<26;i++)box(r0+(r1-r0)*(i+.5)/26,.468,(rw-.045)*s,.012,.016,.1,0x5a4029)
  for(let i=0;i<17;i++){const u=r0+.1+(r1-r0-.2)*i/16,g=new T.SphereGeometry(.032,8,6);g.scale(1,1.25,1);geo(g,0xd8322b,u,.415,(rw-.004)*s);for(const y of [.455,.375])geo(new T.CylinderGeometry(.015,.015,.009,6),0x1d1a18,u,y,(rw-.004)*s)}
  box((r0+r1)/2,.462,(rw-.004)*s,r1-r0-.1,.005,.005,0x23201d)}
 // ---- 屋根の上：手すり・室外機・箱・うきわ・アンテナ
 const a0=-1.35,a1=.75;for(const s of [-1,1]){for(const y of [.64,.7])box((a0+a1)/2,y,.3*s,a1-a0,.008,.008,0xa9adab);for(let i=0;i<=8;i++)box(a0+(a1-a0)*i/8,.615,.3*s,.009,.17,.009,0xa9adab)}
 for(const u of [a0,a1])for(const y of [.64,.7])box(u,y,0,.008,.008,.6,0xa9adab)
 for(const [u,v] of [[-1.02,.1],[-.82,.1],[.42,-.12]]){box(u,.59,v,.15,.11,.085,0xc9cbc4);geo(new T.CylinderGeometry(.038,.038,.006,12).rotateX(Math.PI/2),0x55595a,u-.02,.592,v+.044);box(u,.653,v,.156,.008,.09,0xb4b6af);box(u,.535,v,.16,.016,.1,0x6b6d6a)}
 box(-.3,.572,-.13,.34,.07,.16,0x6b5a45);box(-.3,.61,-.13,.36,.008,.18,0x8f979a);box(.02,.566,.14,.2,.05,.13,0x49606d)
 for(const [u,s] of [[-.55,1],[.2,-1]])geo(new T.TorusGeometry(.045,.014,6,14),0xd9692b,u,.66,.308*s)
 box(.85,.72,0,.012,.36,.012,0x8c9090);box(.85,.83,0,.01,.01,.14,0x8c9090);geo(new T.SphereGeometry(.014,6,5),0xf2efe2,.85,.905,0)
 // ---- へさき・とも：くい・つな・はしご・かじ
 for(const v of [-.16,.16]){geo(new T.CylinderGeometry(.016,.019,.075,8),0x54585a,1.42,.225,v);box(1.42,.255,v,.06,.012,.016,0x54585a)}
 for(let i=0;i<3;i++)geo(new T.TorusGeometry(.055-.012*i,.008,5,14).rotateX(Math.PI/2),0xb9a880,1.6,.245+.011*i,.02)
 box(1.9,.33,0,.05,.13,.05,0x4a3423,0,0,-.35);box(1.3,.18,0,.1,.035,.24,0x85684a)
 box(-1.74,.235,0,.22,.1,.3,0x8d9391);box(-1.74,.29,0,.24,.012,.32,0x6f7574);box(-1.965,.06,0,.03,.2,.05,0x50463a);geo(new T.CylinderGeometry(.013,.013,.2,6),0x2f3133,-1.66,.38,.1)
 for(const s of [-1,1])for(let i=0;i<4;i++)box(-1.9+.1*i,.26,(beam(-1.9+.1*i)-.03)*s,.008,.15,.008,0xa9adab)
 // のぼりの さお
 for(const u of [1.33,-1.72])box(u,.5,.33,.012,.7,.012,0xd9d3c0)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere();g.userData={flag:S.flag};return g
}
// 桟橋：板・くい・はしご（船と岸の あいだ）
export function pier(put,f){ // f(u,y,v,w,h,d,色)
 for(let i=0;i<26;i++)f(-1.7+i*.136,.085+.004*(i%3),0,.122,.022,.2,[0x6f6252,0x7c6e5b,0x655a4c,0x857663][(i*7)%4])
 for(const v of [-.085,.085])f(0,.06,v,3.5,.03,.022,0x4c4238)
 for(let i=0;i<4;i++){f(-1.5+i,.12,.11,.055,.42,.055,0x4e443a);f(-1.5+i,.335,.11,.062,.02,.062,0x8d8f8b)}
}
