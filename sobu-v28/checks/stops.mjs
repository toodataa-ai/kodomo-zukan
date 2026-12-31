import * as S from '../dist/sobu.js'
import assert from 'node:assert/strict'
for(let p of [-2,17]){
 for(let [i,x]of [S.sui,S.west,0,S.east,S.ryo].entries()){
 let t=S.start(p,i);assert.equal(S.service(t,p).s,x);assert.equal(S.door(t,p,i),1);assert.equal(S.door(t+5,p,i),0)
 }
 let prev
 for(let j=0;j<13400;j++){
 let q=S.service(S.start(p,p===-2?0:4)+j/100,p)
 if(prev!=null)assert((q.s-prev)*q.dir>=-1e-9&&Math.abs(q.s-prev)<.12)
 prev=q.s
 }
}
let n=0,panels=[],group=()=>({userData:{},position:{set(){}},rotation:{set(){}}})
let cells=S.district({B(...a){assert(a.slice(0,6).every(Number.isFinite));assert(a.slice(3,6).every(x=>x>0));n++},group,label:group,tree(){},walk(){},panels,signs:[]})
for(let i=-70;i<75;i+=.1)cells.move(i);console.log('OK',cells.size,n,panels.length)
