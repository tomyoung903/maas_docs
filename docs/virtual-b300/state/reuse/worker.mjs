// Deliberately no measurement or precomputed forecast inputs.
import {bind} from './bridge.mjs'
import {interpret,pressure} from './layer.mjs'
import {ok} from './decode.mjs'
const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('')
async function read(url,h){
  const r=await fetch(new URL(url,import.meta.url))
  ok(r.ok,url+' HTTP '+r.status)
  const a=await r.arrayBuffer()
  ok(await digest(a)===h,'Inconsistent deployment. Refresh the page.')
  return a
}
const engine=read('replay.wasm','5c475143a6c8712e7df7dd057b214ba3c0053c858294130015170d5788d504cb')
const code=read('warp.json','36d8d116980abc2009a26f1284937b32f45f13288c1a7343b2f5716d895c094d')
const source=Promise.all([engine,code]).then(async([a,b])=>{
  const mod=await WebAssembly.compile(a)
  ok(!WebAssembly.Module.imports(mod).length)
  return [await WebAssembly.instantiate(mod),JSON.parse(new TextDecoder().decode(b))]
})
let state
self.onmessage=async({data})=>{
  try{
    const {t,mode,union}=data,tags=pressure(mode,union)
    const [instance,p]=await source
    const begin=performance.now()
    let completed=0
    const fresh=!state||state.t!==t||state.mode!==mode
    const total=fresh?3+Number(tags>0):Number(tags>0)
    const phase=label=>self.postMessage({phase:label,completed:completed++,total})
    if(fresh){
      state=undefined
      const z=interpret(t,p),runner=bind(instance,z)
      runner.reset(mode)
      phase('First launch from empty tags')
      const cold=runner.prime()
      ok(cold.miss===256*t+512)
      phase('Second launch with retained tags')
      const again=runner.prime()
      if(again.cap>=again.span)ok(!again.miss)
      phase('Reference launch with no sweep')
      const baseline=runner.simulate(0)
      state={runner,cold,again,baseline,t,mode}
    }
    const {runner,baseline,cold,again}=state
    if(tags)phase('Replay after the sweep')
    const current=tags?runner.simulate(tags):baseline
    ok(current.miss<=cold.miss&&current.writes===258*t&&current.bytes===90176*t)
    self.postMessage({done:true,t,mode,union,tags,cold,again,baseline,current,fresh,total,
      seconds:(performance.now()-begin)/1000})
  }catch(e){
    state=undefined
    self.postMessage({error:e.message})
  }
}
