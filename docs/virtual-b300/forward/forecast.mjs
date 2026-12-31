import {laws,index,requireValid} from './build/choices.mjs'
export const fmt=n=>n.toLocaleString('en-US')
export const signed=n=>n<0?'−'+fmt(-n):n===0?'0':'+'+fmt(n)
export const name=x=>(x.kind==='bf16'?'BF16':'FP16')+' · '+x.name
export const labels={D:'Primary',W:'Immediate starts',DS:'One HBM queue',S:'One queue, immediate',DC:'All reads miss',DF:'All reads hit'}
export async function frozen(){
  const r=await fetch(new URL('summary/forecasts.json',import.meta.url))
  requireValid(r.ok,'Could not read the prediction file.')
  const b=await r.arrayBuffer(),hash=new Uint8Array(await crypto.subtle.digest('SHA-256',b))
  requireValid([...hash].map(x=>x.toString(16).padStart(2,'0')).join('')==='b9dc0258a695e65a8363ced200b61bea1610690f8cbae04b76f8ffa1cdeed0f7','The prediction file changed. Refresh this page.')
  return index(JSON.parse(new TextDecoder().decode(b)))
}
export function checkResult(book,query,actual){
  const x=book.get(query.key)
  if(!x){
    requireValid(!query.item,'A registered prediction is missing.')
    return 'Exploratory size · 2,032 MHz'
  }
  requireValid(x.program===query.item.program&&x.tiles===query.t&&x.op===query.op&&
    x.issues===actual.issues&&actual.ns===x.ns[query.rule],'Simulation does not match the frozen prediction.')
  return 'Matched frozen prediction · '+fmt(actual.ns)+' ns'
}
const $=id=>document.getElementById(id)
function chart(rows,k){
  const top=rows.map(x=>Math.max(x.ns.D,x.ns[k])),minimum=Math.min(...rows.map(x=>Math.min(x.ns.D,x.ns[k])))
  const lo=Math.floor(Math.log2(minimum)),hi=Math.ceil(Math.log2(Math.max(...top)))
  const pct=t=>100*(Math.log2(t)-lo)/(hi-lo)
  let ticks=[]
  for(let u=lo;u<=hi;u+=Math.max(1,Math.ceil((hi-lo)/4)))ticks.push(2**u)
  if(Math.log2(ticks.at(-1))<hi-1)ticks.push(2**hi)
  const axis=ticks.map(x=>`<span style="left:${pct(x)}%">${fmt(x)}</span>`).join('')
  const grid=ticks.map(x=>`<i class="guide" style="left:${pct(x)}%"></i>`).join('')
  const pair=rows.map(r=>{
    let a=r.ns.D,b=r.ns[k],u=pct(a),v=pct(b)
    return `<div class="pRow ${['lastHit','firstMiss'].includes(r.size)?'borderline':''}">
      <button data-replay="${r.key}" data-model="D" title="Simulate D with ${fmt(r.tiles)} block${r.tiles===1?'':'s'}" aria-label="Run D with ${r.tiles} block${r.tiles===1?'':'s'}">${fmt(r.tiles)}</button>
      <div class="pTrack" aria-hidden="true">${grid}<i class="stroke" style="left:${Math.min(u,v)}%;width:${Math.abs(u-v)}%"></i><i class="baseline" style="left:${u}%"></i><i class="other" style="left:${v}%"></i></div>
      <span class="blue">${fmt(a)}</span><span class="teal">${fmt(b)}</span><span>${signed(b-a)}</span></div>`
  }).join('')
  $('pairedChart').innerHTML=`<div class="pRow pHead"><span>Blocks</span><div class="pScale">${axis}</div><span class="blue">D</span><span class="teal">${k}</span><span>Δ ns</span></div>`+pair
}
export function browse(book,first,launch){
  const ops=new Map()
  for(const r of book.values()){
    if(!ops.has(r.op))ops.set(r.op,[])
    ops.get(r.op).push(r)
  }
  for(const [key,rows]of ops){
    rows.sort((a,b)=>a.tiles-b.tiles)
    requireValid(rows.length===14&&rows[12].size==='lastHit'&&rows[13].size==='firstMiss','Unexpected grid sizes.')
    $('fop').add(new Option(name(rows[0]),key))
  }
  for(const l of laws.slice(1))$('other').add(new Option(l+' · '+labels[l],l))
  for(const id of ['fop','other','jumpBig','jumpDown'])$(id).disabled=false
  function paint(){
    const op=$('fop').value,k=$('other').value
    const rows=ops.get(op)
    const a=rows[12],b=rows[13],change=b.ns.D-a.ns.D
    const alone=b.ns.DF-a.ns.DF,flip=b.ns.DC-b.ns.DF
    requireValid(alone+flip===change,'Inconsistent timing change.')
    $('programBelow').textContent=`${name(a)} · ${a.arity} input ${a.arity>1?'arrays':'array'} · ${a.regs} registers per thread · ${a.cap} blocks per SM`
    $('otherName').textContent=k+' · '+labels[k]
    chart(rows,k)
    $('fixedRows').innerHTML=rows.map(r=>`<tr class="${r.tiles>=a.tiles?'borderline':''}"><th>${fmt(r.tiles)}</th>`+
      laws.map(l=>`<td><button data-model="${l}" data-replay="${r.key}" class="${l==='D'?'blue':l===k?'teal':''}" aria-label="Simulate ${l} at ${r.tiles} block${r.tiles===1?'':'s'}, ${r.ns[l]} ns">${fmt(r.ns[l])}</button></td>`).join('')+'</tr>').join('')
    $('atEdge').innerHTML=`<strong>${fmt(a.tiles)} → ${fmt(b.tiles)} blocks</strong> · <b class="blue">${signed(change)} ns</b> under D. One extra block with hits contributes ${signed(alone)} ns. Switching to misses at ${fmt(b.tiles)} blocks contributes ${signed(flip)} ns.`
  }
  function choose(op,k){
    $('fop').value=op
    if(k)$('other').value=k
    paint()
  }
  $('fop').onchange=$('other').onchange=paint
  $('jumpBig').onclick=()=>choose('f16-addcmul','DF')
  $('jumpDown').onclick=()=>choose('bf16-gelu_tanh_backward','DF')
  $('frozen').addEventListener('click',e=>{
    const b=e.target.closest('button[data-replay]')
    if(b)launch(book.get(b.dataset.replay),b.dataset.model)
  })
  choose(first,'W')
  return op=>{if($('fop').value!==op)choose(op)}
}
