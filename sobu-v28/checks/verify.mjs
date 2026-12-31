import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fittings} from '../dist/survey/relief19.js'
const get=name=>readFileSync(new URL('../'+name,import.meta.url))
const list=get('SHA256SUMS').toString().trim().split('\n')
for(const line of list){
 const [sum,path]=line.split('  ')
 assert.equal(createHash('sha256').update(get(path)).digest('hex'),sum,path)
}
const [tiles,db,details]=JSON.parse(gunzipSync(get('dist/sobu/layout.bin')))
const raw=gunzipSync(get('dist/sobu/city.bin'))
let n=0,count=0
for(const [key,rows,sizes] of tiles){
 for(const row of rows)n+=row[1]
 for(const [offset,length] of sizes){
  assert.ok(length>0)
  const end=offset+length-1
  assert.ok(get('dist/sobu/'+Math.floor(end/2000000)+'.bin').length>end%2000000,key)
 }
}
assert.equal(n*20,raw.length)
assert.equal(db.length,3591)
for(const row of details)fittings(...row,(...values)=>{assert.ok(values.every(Number.isFinite));count++})
console.log({files:list.length,vertices:n,parts:count})
