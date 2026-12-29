// Exercise the UI/worker contract without a GPU or browser. The time, SM and
// timeline must come from a reply to the request, even after a stale reply.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const root=new URL('../../docs/virtual-b300/',import.meta.url)
const dom=new Map(),workers=[]
const elem=id=>{
 if(!dom.has(id))dom.set(id,{id,options:[],textContent:'',value:'0',hidden:false,add(x){this.options.push(x)},setAttribute(k,v){this[k]=v}})
 return dom.get(id)
}
globalThis.fetch=async k=>new Response(readFileSync(new URL(k,root)))
globalThis.document={getElementById:elem}
globalThis.window={}
globalThis.Option=class{constructor(label,i){Object.assign(this,{label,i})}}
globalThis.Worker=class{
 constructor(url,o){
   assert.equal(url.href,new URL('flow-worker.mjs',root).href)
   assert.equal(o.type,'module')
   workers.push(this)
 }
 postMessage(msg){assert.equal(this.sent,undefined);this.sent=msg}
 terminate(){this.closed=true}
}
await import(new URL('flow-ui.mjs',root))
await new Promise(resolve=>setImmediate(resolve))
assert.equal(elem('refProgram').options.length,7)
assert.equal(workers.length,1)
assert.equal(workers[0].sent,0)
function choose(i){elem('refProgram').value=String(i);elem('refProgram').onchange();assert.equal(workers.at(-1).sent,i)}
choose(2);choose(0)
assert(workers.slice(0,2).every(x=>x.closed))
workers[1].onmessage({data:{i:2,error:'obsolete response'}})
assert.equal(elem('refRun').disabled,true)
assert.equal(elem('refAlert').hidden,true)
const w=workers.at(-1)
globalThis.self={postMessage:data=>w.onmessage({data})}
await import(new URL('flow-worker.mjs',root))
await self.onmessage({data:w.sent})
assert(w.closed)
assert.equal(elem('refStatus').textContent,'Matches Lean')
assert.equal(elem('refChart').hidden,false)
assert.equal(elem('refSm').value,'2')
assert.match(elem('refPlot').innerHTML,/Slot 12/)
elem('refSm').value='147';elem('refSm').oninput()
assert.match(elem('refCaption').textContent,/SM 147 /)
elem('refFirst').onclick()
assert.match(elem('refCaption').textContent,/SM 2 /)
elem('refRun').onclick()
assert.equal(workers.length,4)
assert.equal(workers.at(-1).sent,0)
workers.at(-1).onmessage({data:{i:1,info:{}}})
assert.equal(elem('refStatus').textContent,'Replay unavailable')
assert.equal(elem('refRun').textContent,'Retry')
assert.equal(elem('refRun').disabled,false)
console.log('UI → worker → timeline, cancellation, stale reply, SM reset, retry checks passed')
