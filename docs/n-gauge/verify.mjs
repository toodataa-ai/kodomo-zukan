import {readFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=resolve(process.argv[2]||fileURLToPath(new URL('../../n-gauge/',import.meta.url)))
const expected=JSON.parse(readFileSync(new URL('./manifest.json',import.meta.url),'utf8'))
for(const [name,hash] of Object.entries(expected)){
 const actual=createHash('sha256').update(readFileSync(join(root,name))).digest('hex')
 if(hash!==actual) throw new Error('内容が異なります '+name)
 console.log('OK',name)
}
const extra=readdirSync(root).filter(x=>!(x in expected))
if(extra.length) console.warn('追加ファイルあり',extra)
console.log('公開版と'+Object.keys(expected).length+'ファイル一致')
