// node simulate.mjs 0 | --all | --list | --dump 0 | --from custom.txt
// No benchmark clocks, measurements, operator-specific rates or correction tables.
import {readFileSync as read} from 'node:fs'
import {inflateSync as inflate} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {predict} from './execute.mjs'
const parse=name=>JSON.parse(read(new URL(name+'.json',import.meta.url)))
const [cmd,arg]=process.argv.slice(2)
const print=value=>console.log(JSON.stringify(value))
function main(){
  if(cmd==='--from')return print(predict(read(arg,'utf8')))
  const index=parse('index')
  if(cmd==='--list'){for(const [id,op,t,d]of index)console.log([id,op,t,d].join('\t'));return}
  const all=cmd==='--all',dump=cmd==='--dump'
  const n=Number(dump?arg:cmd)
  const selected=all?index:index.filter(([i])=>i===n)
  if(!selected.length)throw Error('Choose an ID from node simulate.mjs --list. Attention, MLA and radix use separate executors.')
  const table=parse('programs'),done=new Map(),waves=new Map()
  let i=0
  for(const [id,,,,h]of selected){
    if(!done.has(h)){
      const body=inflate(Buffer.from(table[h],'base64'))
      assert.equal(createHash('sha256').update(body).digest('hex'),h)
      const source=body.toString('ascii')
      if(dump){process.stdout.write(source);return}
      done.set(h,predict(source,waves))
    }
    print({id,hash:h,...done.get(h)})
    if(all&&++i%200===0)console.error(i,'of',index.length)
  }
  if(all){assert.equal(done.size,Object.keys(table).length);console.error('Complete',i,'rows',done.size,'unique inputs')}
}
main()
