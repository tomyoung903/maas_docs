import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const site=new URL('../../docs/virtual-b300/',import.meta.url)
const bytes=s=>read(new URL(s,site))
const allowed=['chip-full.txt','chip-nine.txt','chip-exchange.txt','chip-split.txt','matrix-code.json','cooperative.wasm','radix-isa.json','radix-words.json','ring-code.json','cluster-code.json']
const requested=[]
globalThis.fetch=async key=>{
  const k=new URL(key,site).pathname.split('/').at(-1)
  assert(allowed.includes(k),'Worker unexpectedly requested '+k)
  requested.push(k)
  return new Response(bytes(k))
}
let packet
globalThis.self={postMessage:p=>packet=p}
await import(new URL('chip-worker.mjs',site))
const all=[]
for(const mode of ['stream','local']){
  packet=null
  await self.onmessage({data:['full',mode]})
  assert.equal(packet.key,'full.'+mode)
  assert(!packet.error,packet.error)
  assert.equal(packet.results.length,82)
  all.push(packet.results)
}
assert.deepEqual([...new Set(requested)].sort(),allowed.toSorted())
const json=f=>JSON.parse(bytes(f))
const rows=[...json('chip-full.json'),json('radix-normal.json'),...json('ring-observations.json'),...json('cluster-observations.json'),...json('chip-nine.json'),...json('chip-exchange.json'),...json('chip-split.json'),...json('matrix-observations.json')]
assert.equal(rows.length,82)
assert.equal(rows.reduce((n,x)=>n+x.samples.length,0),1982)
assert.equal(new Set(rows.map(x=>x.case)).size,82)
const ui=bytes('chip-ui.mjs').toString()
const coverage=json('coverage.json')
assert.deepEqual(coverage.filter(x=>x.scored).map(x=>x.case),rows.map(x=>x.case).toSorted((a,b)=>a-b))
for(const x of rows){
  assert(ui.includes(x.op+':\''))
  assert([21,31].includes(x.samples.length))
}
for(const [mode,programs]of all.entries())for(const targets of [false,true]){
  const a=programs.map((p,i)=>{
    const x=rows[i]
    const ns=x.samples.toSorted((a,b)=>a-b)[(x.samples.length-1)/2]
    assert(p.ns>0 && p.issues>0 && p.grid>0 && p.w>0)
    if(x.traffic)assert.equal(p.request_bytes,x.traffic.sectors*32)
    return {op:x.op,primary:x.primary,error:p.ns/ns-1}
  }).filter(x=>!targets||x.primary)
  const metrics=[a.length,new Set(a.map(x=>x.op)).size,a.filter(x=>x.error<0).length,
    a.filter(x=>Math.abs(x.error)<=0.10).length,(a.reduce((s,x)=>s+Math.abs(x.error),0)*100/a.length).toFixed(2)]
  const expected=mode===0?(targets?[53,30,50,3,'55.80']:[82,44,76,5,'54.41']):
     (targets?[53,30,53,1,'57.92']:[82,44,82,1,'58.11'])
  assert.deepEqual(metrics,expected)
  console.log(mode?'local':'stream',targets?'original':'all',...metrics)
}
console.log('Only machine input files seen by worker',requested.join(', '))
// Exercise the actual UI with the worker bytes isolated from the observations.
const node=(id='')=>({
  id,dataset:{},style:{},rows:[],options:[],hidden:false,value:'',
  add(s){this.options.push(s)},setAttribute(k,v){this[k]=v},
  querySelectorAll(){return []},replaceChildren(){this.options=[]}
})
const dom=new Map()
const get=id=>{
  if(!dom.has(id))dom.set(id,node(id))
  return dom.get(id)
}
const control=id=>get('chip'+id)
const exchangeButtons=Array.from({length:6},(_,i)=>({...node(),['aria-pressed']:String(!i),getAttribute(k){return this[k]}}))
get('exchangeCases').querySelectorAll=()=>exchangeButtons
const graphButtons=Array.from({length:4},(_,i)=>({...node(),['aria-pressed']:String(!i),getAttribute(k){return this[k]}}))
get('splitCases').querySelectorAll=()=>graphButtons
const models=[node(),node()],offsets=[node(),node()]
get('ticketModes').querySelectorAll=()=>models
get('ticketShift').querySelectorAll=()=>offsets
const page=bytes('index.html').toString()
const buttons=[...page.matchAll(/data-choice="([^"]+)"/g)].map(m=>({...node(),dataset:{choice:m[1]}}))
globalThis.Option=class{constructor(label,i){Object.assign(this,{label,i})}}
globalThis.window={}
globalThis.document={getElementById:get,querySelectorAll:s=>s==='[data-choice]'?buttons:[]}
let client=null
globalThis.Worker=class{
  constructor(url,opts){
    assert(url.href.includes('chip-worker.mjs'))
    assert.equal(opts.type,'module')
    client=this
  }
  postMessage(request){this.requests=request}
}
globalThis.fetch=async key=>new Response(bytes(key))
for(const [k,v]of Object.entries({Lanes:'full',Mode:'stream',Subset:'all'}))control(k).value=v
await import(new URL('chip-ui.mjs',site))
assert.deepEqual(client.requests,['full','stream'])
await client.onmessage({data:{key:'full.stream',results:all[0]}})
assert.deepEqual(control('Fail').hidden,true,String(control('Fail').textContent))
assert.equal(control('Error').textContent,'54.41%')
assert.equal(control('Case').options.length,82)
assert(!control('Body').innerHTML.includes('undefined'))
assert.equal(new Set(control('Case').options.map(x=>x.label)).size,82)
for(const b of buttons){
  assert(!b.hidden,b.dataset.choice)
  const [op,t,d]=b.dataset.choice.split(':')
  assert.equal(rows.filter(x=>x.op===op&&x.t===+t&&(!d||x.d===+d)).length,1,b.dataset.choice)
  b.onclick()
  assert.equal(b['aria-pressed'],'true')
}
assert.equal(control('Status').textContent,'82 inputs · 86 launches · 44 operators')
assert.equal(get('splitSample').options.length,22)
for(const [k,p]of rows.slice(-10,-6).entries()){
  graphButtons[k].onclick()
  assert.equal(graphButtons[k]['aria-pressed'],'true')
  assert.equal(get('splitTime').textContent,['4,914 ns','6,343 ns','8,813 ns','33,536 ns'][k])
  for(const j of [...p.trials.keys(),-1]){
    get('splitSample').value=String(j)
    get('splitSample').onchange()
    for(let r=0;r<4;r++){
      const value=j<0?p.trials.map(q=>q[r]).toSorted((a,b)=>a-b)[10]:p.trials[j][r]
      assert.equal(get('splitObs'+r).textContent,value.toLocaleString('en-US'))
      assert(!get('splitDiff'+r).textContent.includes('NaN'))
    }
    assert(get('splitNote').textContent.includes(['47.15%','36.38%','33.32%','8.54%'][k]))
    for(const series of ['Bar','Ref'])assert([0,1,2].reduce((n,r)=>n+parseFloat(get('split'+series+r).style.width),0)<=100.0000001)
  }
}
assert.equal(get('splitTime').textContent,'33,536 ns')
buttons.find(b=>b.dataset.choice==='at_sdpa:528').onclick()
assert.equal(control('Prediction').textContent,'33,536 ns')
assert.equal(control('Observed').textContent,'30,528 ns')
assert(control('Condition').textContent.includes('Two kernels'))
assert.equal(get('ticketCount').textContent,'1')
assert.equal(get('ticketWinners').textContent,'10, 11, 12, 13, 14, 15')
offsets[1].onclick()
assert.equal(get('ticketCount').textContent,'54,264')
get('ticketLast').onclick()
assert.equal(get('ticketWinners').textContent,'25, 26, 27, 28, 29, 30')
get('ticketPrev').onclick()
assert.equal(get('ticketIndex').value,'54263')
get('ticketNext').onclick()
assert.equal(get('ticketIndex').value,'54264')
models[1].onclick()
assert.deepEqual(client.requests,['tickets','local'])
await client.onmessage({data:{key:'tickets.local',results:all[1]}})
assert.equal(get('ticketCount').textContent,'185,250,786')
get('ticketLast').onclick()
assert.equal(get('ticketWinners').textContent,'68, 69, 70, 71, 72, 73')
get('ticketIndex').onchange({target:{value:'1'}})
assert.equal(get('ticketWinners').textContent,'0, 1, 2, 3, 4, 5')
buttons.find(b=>b.dataset.choice==='v_blockmm:2432').onclick()
assert.equal(control('Prediction').textContent,'12,548 ns')
assert.equal(control('Observed').textContent,'11,744 ns')
assert(control('Condition').textContent.includes('80 tiles'))
assert.equal(control('Error').textContent,'54.41%')
const soft=buttons.find(x=>x.dataset.choice==='fi_softmax:64:7168')
soft.onclick()
assert.equal(control('Prediction').textContent,'824 ns')
assert.equal(control('Observed').textContent,'2,240 ns')
assert.equal(get('exchangeEarly1').textContent,'1,856 / 2,048')
const before=get('exchangeTime1').textContent
for(const i of [1,2,3,4,5,0]){
  exchangeButtons[i].onclick()
  assert.equal(exchangeButtons[i]['aria-pressed'],'true')
  if(i===1){
    assert.equal(get('exchangeEarly1').textContent,'1,883 / 2,048')
    assert.equal(get('exchangeTime1').textContent,before)
  }
  if(i===5)assert.equal(get('exchangeTime1').textContent,'2,838 ns · 5,765 ticks')
  assert.equal(control('Error').textContent,'54.41%')
  assert.equal(control('Prediction').textContent,'824 ns')
  assert.equal(get('exchangeActual1').textContent,'2,240 ns')
}
const router=buttons.find(x=>x.dataset.choice==='v_sigroute:1024')
router.onclick()
assert.equal(control('Prediction').textContent,'916 ns')
assert.equal(control('Observed').textContent,'2,368 ns')
control('Subset').value='primary'
control('Subset').onchange()
assert(router.hidden)
assert.equal(control('Case').options.length,53)
assert.equal(control('Error').textContent,'55.80%')
control('Mode').value='local'
control('Mode').onchange()
await client.onmessage({data:{key:'full.stream',results:all[0]}})
assert(control('Result').hidden)
await client.onmessage({data:{key:'full.local',results:all[1]}})
assert.equal(control('Error').textContent,'57.92%')
assert.equal(get('splitTime').textContent,'28,071 ns')
assert.equal(get('exchangeTime1').textContent,'617 ns · 1,253 ticks')
assert(!control('Result').hidden)
console.log('Verified all shortcuts, row labels, mode changes, subset and stale response handling')
