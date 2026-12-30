import {run} from './routing.mjs'
const el=k=>document.getElementById('rt'+k)
const put=(k,s)=>{el(k).textContent=s}
const fmt=n=>n.toLocaleString('en-US')
const s=n=>fmt(n)+' ns'
const ticks=n=>fmt(n)+(n===1?' tick':' ticks')
const make=(tag,cls,txt='')=>{const b=document.createElement(tag);b.className=cls;b.textContent=txt;return b}
const guide={
  oldest:'Choose the eligible warp that last issued an instruction the longest time ago. Eligible warps that have yet to start go first.',
  prefer:'Break ties in favor of a warp whose extra resource is free. The test groups memory operations, some arithmetic and some conversions. It never delays an eligible grant.',
  advance:'Among eligible warps, choose the one that has issued the most instructions. Use the original age rule for ties.',
  both:'First prefer a free resource, then the warp furthest along. The machine still issues at the earliest possible tick.',
  lead:'In the largest group of identical SMs, hold port 0 for warp 0 through the first request. Use the most advanced eligible warp everywhere else. A port may sit idle.'
}
function plot(result,base) {
  const region=el('Starts')
  region.replaceChildren()
  const max=Math.max(...base.waves.concat(result.waves).map(w=>w.first))
  for(const [i,w] of result.waves.entries()){
    const row=make('div','rt-wave')
    const b=w.bound.first.total
    const bar=make('div','rt-track')
    const low=make('i','rt-low'),more=make('i','rt-extra')
    low.style.width=(100*b/max)+'%'
    more.style.width=(100*(w.first-b)/max)+'%'
    bar.append(low,more)
    row.append(make('span','', 'Wave '+(i+1)),bar,make('b','',fmt(w.first)))
    row.title='Earliest '+ticks(b)+' · Extra '+ticks(w.first-b)
    region.append(row)
  }
  const extra=result.ticks-result.limit
  const tail=result.extraEnd?' Finishing after the last byte adds '+ticks(result.extraEnd)+'.':''
  const wire=result.extraWire?' Gaps in traffic add another '+ticks(result.extraWire)+' after rounding.':''
  const why=result.extraWire||result.extraEnd?ticks(result.extraStart)+' come before the first request.':'All of the delay comes before the first request in each wave.'
  put('Sum',extra ? ticks(extra)+' above the minimum. '+why+wire+tail
    :'This order reaches the minimum. Every wave starts its transfer as early as possible and keeps the link busy until it finishes.')
}
function display(code,measure) {
  const id=el('Case').value, rule=el('Rule').value
  const p=code.programs.find(x=>String(x.id)===id)
  const ref=run(code.chip,p,'oldest')
  const r=rule==='oldest'?ref:run(code.chip,p,rule)
  const gpu=measure[id]
  put('Info',fmt(r.events)+' decisions')
  put('Guide',guide[rule])
  put('Time',s(r.ns)); put('Cost',ticks(r.ticks))
  put('Min',s(r.minNs));put('Floor',ticks(r.limit))
  put('Gpu',s(gpu.median));put('Count',gpu.trials+' trials')
  put('Fast',id==='27'?'Reach the minimum by breaking ties':'Run a proved optimum')
  plot(r,ref)
  const a=Math.abs(r.ns-gpu.median),b=Math.abs(ref.ns-gpu.median)
  const diff=a===b?'':a>b?' This order is '+s(a-b)+' farther from the B300 than the original order.':' This order comes '+s(b-a)+' closer to the B300.'
  put('Note','The prediction is '+s(a)+(gpu.median>r.ns?' early.':' late.')+diff+
    (r.maxNs<gpu.median?' Even the conservative ceiling of '+s(r.maxNs)+' for every non-idling order falls short.':''))
  const region=el('Trace');region.replaceChildren()
  r.waves.forEach((w,i)=>{
    const {first:f,wire,bytes}=w.bound
    const terms=[fmt(f.gaps)+' from instruction gaps']
    if(f.unit)terms.push(fmt(f.unit)+' for a busy unit')
    if(f.waits)terms.push(fmt(f.waits)+' for a dependency')
    const div=make('div','rt-math')
    div.append(make('b','','Wave '+(i+1)+' · '+fmt(bytes)+' bytes'),
      make('span','',terms.join(' + ')),
      make('span','',fmt(f.total)+' before transfer + '+fmt(wire)+' on the link = '+ticks(w.bound.ticks)+' minimum'),
      make('span','',fmt(w.first)+' before transfer + '+fmt(w.tail-w.first)+' on the link + '+fmt(w.extraEnd)+' to finish = '+ticks(w.ticks)))
    region.append(div)
  })
  put('Tests',fmt(r.events)+' decisions cover '+fmt(r.issues)+' warp instructions. The link serves 7,672,320,000 / 2,032,000 bytes per tick. One tick lasts 125 / 254 ns.')
}
async function load(path) {
  const res=await fetch(new URL(path,import.meta.url))
  if(!res.ok)throw Error('Cannot read '+path)
  return res.json()
}
async function start(){
  const [code,gpu]=await Promise.all(['five-code.json','five-gpu.json'].map(load))
  for(const p of code.programs){
    const g=gpu[p.id],v=make('option','',g.name+' · '+fmt(g.rows)+' × '+(p.id===59?'(4,096 + 1,024)':p.id===33?'8,192 → 4,096':fmt(g.cols)))
    v.value=String(p.id);el('Case').append(v)
  }
  el('Case').value='27'
  const draw=()=>display(code,gpu)
  for(const k of ['Case','Rule'])el(k).addEventListener('change',draw)
  el('Fast').addEventListener('click',()=>{el('Rule').value=el('Case').value==='27'?'both':'lead';draw()})
  el('Reset').addEventListener('click',()=>{el('Rule').value='oldest';draw()})
  draw();el('Body').hidden=false
}
start().catch(e=>{put('Info','Could not replay the schedule. Reload or use the offline package.');console.error(e)})
