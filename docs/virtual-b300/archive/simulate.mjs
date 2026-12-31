// node simulate.mjs 0 | --all | --list | --dump 0 | --from custom.txt
// Optional --javascript forces the reference path. --detail retains per-stage counts.
import {readFileSync as read} from 'node:fs'
import {inflateSync as inflate} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {simulator} from './simulator.mjs'
import {sources} from './sources.mjs'
const file=name=>read(new URL(name,import.meta.url))
const parse=name=>JSON.parse(file(name+'.json'))
const argv=process.argv.slice(2)
const detail=argv.includes('--detail')
const [cmd,arg]=argv.filter(k=>!['--javascript','--detail'].includes(k))
const print=value=>{
  if(!detail)delete value.stages
  console.log(JSON.stringify(value))
}
const sha=b=>createHash('sha256').update(b).digest('hex')
const expand=b=>inflate(Buffer.from(b,'base64'))
const extract=(b,h)=>{
  const body=expand(b)
  assert.equal(sha(body),h)
  return body.toString('ascii')
}
async function main(){
  const engine=()=>simulator(argv.includes('--javascript')?null:file('pipeline.wasm'),expand)
  if(cmd==='--from')return print(await engine()(read(arg,'utf8')))
  const index=parse('index')
  if(cmd==='--list'){for(const [id,op,t,d]of index)console.log([id,op,t,d].join('\t'));return}
  const all=cmd==='--all',dump=cmd==='--dump',part=cmd==='--shard'
  const n=Number(dump?arg:cmd)
  let selected=all?index:index.filter(([i])=>i===n)
  if(part){
    const [j,k]=String(arg).split('/').map(Number)
    assert(Number.isInteger(j)&&Number.isInteger(k)&&j>=0&&j<k&&k<=6052)
    selected=index.filter(([id])=>id%k===j)
  }
  if(!selected.length)throw Error('Choose an ID from node simulate.mjs --list.')
  const load=sources(parse,extract,sha),done=new Map()
  const run=dump?null:engine()
  let i=0
  for(const row of selected){
    const [id,,,,h]=row
    if(!done.has(h)){
      const source=await load(row)
      if(dump){process.stdout.write(source);return}
      done.set(h,await run(source))
    }
    print({id,hash:h,...done.get(h)})
    if((all||part)&&++i%100===0)console.error(i,'of',selected.length)
  }
  if(all||part){
    assert.equal(done.size,new Set(selected.map(r=>r[4])).size)
    console.error('Complete',i,'rows',done.size,'unique inputs')
  }
}
await main()
