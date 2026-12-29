import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {orders,schedule,reconstruct} from '../../docs/virtual-b300/multicast.mjs'
const base=new URL('../../docs/virtual-b300/',import.meta.url)
const html=read(new URL('index.html',base),'utf8')
const bytes=read(new URL('thin-ports.json',base))
const evidence=JSON.parse(bytes)
const [stream,cold]=reconstruct(evidence)
assert.equal(cold,'AAAABBBB')
assert.equal(stream,'ABABABAB')
assert.deepEqual([schedule(stream).duration,schedule(cold).duration],[192,320])
const seq=orders(),hist=new Map()
assert.equal(seq.length,70)
assert.equal(new Set(seq).size,70)
for(const x of seq){
  assert.equal(x.split('A').length,5)
  const r=schedule(x)
  assert.equal(r.duration+64*r.early,448)
  assert.equal(2*r.duration,384+r.idle)
  assert.equal(r.packets.length,8)
  for(let i=0;i<2;i++){
    const events=[...r.packets.filter(p=>p.ports.includes(i)),...r.waits.filter(w=>w.port===i)]
    let last=0
    for(const e of events.sort((a,b)=>a.start-b.start)){
      assert.equal(e.start,last)
      last=e.end
    }
    assert.equal(last,r.duration)
  }
  hist.set(r.duration,1+(hist.get(r.duration)||0))
}
assert.deepEqual([192,256,320].map(t=>hist.get(t)),[36,24,10])
assert.throws(()=>schedule('AAAAAAAB'))
const bad=structuredClone(evidence)
bad.cold.core[1].bytes++
assert.throws(()=>reconstruct(bad))
class Element{
  children=[]
  style={setProperty:(k,v)=>this.style[k]=v}
  classList={toggle:(k,v)=>this[k]=v}
  append(e){this.children.push(e)}
  replaceChildren(){this.children=[]}
  querySelectorAll(){return this.children}
  addEventListener(k,v){this[k]=v}
  setAttribute(k,v){this[k]=v}
}
const els=new Map()
for(const [,id]of html.matchAll(/id="(mc\w+)"/g))els.set(id,new Element())
const el=k=>els.get('mc'+k)
el('Presets').children=[new Element(),new Element(),new Element()]
el('Panel').hidden=true
globalThis.document={getElementById:k=>els.get(k),createElement:()=>new Element()}
globalThis.fetch=async url=>{
  assert.equal(url.href,new URL('thin-ports.json',base).href)
  return new Response(bytes)
}
await import(new URL('multicast-ui.mjs',base))
await new Promise(r=>setImmediate(r))
assert.equal(el('Panel').hidden,false)
assert.equal(el('Status').textContent,'Reuse trace')
assert.equal(el('Time').textContent,'320 ticks')
for(const [j,x] of seq.entries()){
  const r=schedule(x)
  el('Rank').value=String(j)
  el('Rank').input()
  assert.equal(el('Time').textContent,r.duration+' ticks')
  assert.equal(el('Seq').children.length,8)
  assert.equal(el('Buckets').children.filter(b=>b.active).length,1)
  assert.equal(el('Seq').children.map(e=>e.textContent[0]).join(''),x)
  for(const k of ['Left','Right']){
    const row=el(k)
    const width=row.children.reduce((a,e)=>a+parseFloat(e.style.width),0)
    assert.equal(width,r.duration/3.2)
  }
}
for(const key of ['Presets','Buckets'])for(const [i,b]of el(key).children.entries()){
  b.click()
  assert.equal(el('Time').textContent,[192,256,320][i]+' ticks')
}
console.log('Checked both traces, illegal inputs, all 70 interleavings and six controls')
