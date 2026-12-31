import * as S from '../dist/sobu.js'
import assert from 'node:assert/strict'
let cars=new Set,group=()=>{let g={userData:{},position:{set(x,y,z){g.p=[x,y,z];cars.add(g)}},rotation:{set(){}}};return g}
let cells=S.district({B(){},group,label:group,tree(){},walk(){},panels:[],signs:[]})
let metro=new Set,prior=new Map,stops=new Set,bridge=new Set
for(let i=-2700;i<=2700;i++){
 cells.move(i/50)
 for(let g of cars){
  if(!g.visible){prior.delete(g);continue}
  let [x,y,z]=g.p
  if(y>.6||x< -224)continue
  metro.add(g)
  let last=prior.get(g)
  let dt=last?Math.hypot(...last.map((v,j)=>v-g.p[j])):null
  if(dt!==null)assert(dt<.095)
  if(dt===0 && z< -45)stops.add(g)
  if(Math.abs(x+143)<1.5&&Math.abs(z+32)<1.8)bridge.add(g)
  prior.set(g,g.p)
 }
}
console.log('subway cars, stops, crossing',metro.size,stops.size,bridge.size)
assert.equal(bridge.size,12);assert.equal(stops.size,12)
