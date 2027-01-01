import {digest} from './frames.mjs'
const $=id=>document.getElementById(id)
const int=n=>n.toLocaleString('en-US')
const fixed=(n,d=2)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const pct=(n,d)=>fixed(100*n,d)+'%'
const signed=(v,d=3)=>(v>0?'+':v<0?'−':'')+fixed(Math.abs(v),d)
const diff=x=>x===0?'0':(x<0?'−':'+')+int(Math.abs(x))
const must=(bool,kind)=>{if(!bool)throw Error(kind)}
const names={at_argmax:'PyTorch argmax',at_cat:'PyTorch concat',at_embedding:'PyTorch embedding',at_layernorm:'PyTorch LayerNorm',at_softmax:'PyTorch softmax',at_sum:'PyTorch sum',fi_merge:'FlashInfer merge states',fi_rms:'FlashInfer RMSNorm',fi_softmax:'FlashInfer softmax',fi_swiglu:'FlashInfer SwiGLU',v_cache:'vLLM cache write',v_combine:'vLLM MoE sum',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE',v_swiglu:'vLLM SwiGLU',v_swiglublock8:'vLLM SwiGLU + block FP8'}
const codes=['C0','R0','C1','R1']
const colors={C0:'gray',R0:'blue',C1:'purple',R1:'teal'}
const labels={C0:'1 queue · service only',R0:'240 queues · service only',C1:'1 queue · read delays',R1:'240 queues · read delays'}
const info=r=>names[r.op]+' · '+int(r.t)+' × '+int(r.d)
const title=r=>'#'+r.id+' · '+info(r)
const data=async file=>{const r=await fetch(file+'.json');must(r.ok,file+' HTTP '+r.status);return r.json()}
const rail=[...document.querySelectorAll('.rail > a[href^="#"]')]
function marker(){
  const current=rail.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=100).at(-1)||rail[0]
  for(const el of rail)if(el===current)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')
}
addEventListener('scroll',marker,{passive:true})
marker()
let summary,rows,inputs,observations,byId,marks
function compare(){
  const op=$('operator').value,m=$('metric').value,w=$('call').value
  const z=op==='all'?summary.all:summary.ops[op]
  const v=c=>z.stats[c+w],value=c=>m==='within'?v(c).within/z.n:v(c)[m]
  const max=Math.max(...codes.map(value),.001)
  const desc=m==='within'?'Higher is better.':'Lower is better.'
  $('domain').textContent=int(z.n)+' programs · '+int(z.trials)+' samples · '+desc+' Bars scale to the largest value shown.'
  $('chart').innerHTML=codes.map(c=>'<div class="row"><span><b class="'+colors[c]+'">'+c+'</b> · '+labels[c]+'</span><span class="runway"><i class="'+colors[c]+'" style="width:'+Math.max(0,value(c)/max*100)+'%"></i></span><strong>'+pct(value(c))+'</strong></div>').join('')
  $('counts').innerHTML=codes.map(c=>'<tr><td class="'+colors[c]+'">'+c+'</td>'+['within','below','inside','above','early'].map(k=>'<td>'+int(v(c)[k])+'</td>').join('')+'</tr>').join('')
}
function pair(){
  const c=$('change').value,j=$('pairCall').value,key=c.slice(0,2)+j+c.slice(2)+j
  const a=summary.all.comp[key]
  function cell(label,v){
    return '<div>'+label+'<b class="'+(v>0?'teal':v<0?'orange':'gray')+'">'+signed(100*v,4)+' pp</b></div>'
  }
  $('gain').innerHTML=cell('Smallest gain',a.min)+cell('At the medians',a.gain)+cell('Largest gain',a.max)
  const xs=Object.entries(summary.ops).sort((p,q)=>q[1].comp[key].gain-p[1].comp[key].gain)
  const better=xs.filter(e=>e[1].comp[key].min>0).length,worse=xs.filter(e=>e[1].comp[key].max<0).length
  $('decision').textContent='Gains are percentage points of error saved. Across the full ranges, '+int(a.firmCloser)+' programs get closer and '+int(a.firmFarther)+' get farther away. By operator, '+better+' improve, '+worse+' regress and '+(xs.length-better-worse)+' have no strict result.'
  const gain=v=>Math.abs(v)>0&&Math.abs(v)<.000005?signed(v*100,6):signed(v*100)
  function line([op,group]){
    const a=group.comp[key]
    const color=a.min>0?'teal':a.max<0?'orange':'gray',result=a.min>0?'Closer':a.max<0?'Farther':a.max===0&&a.min===0?'Same':'Unsettled'
    const label=op==='all'?'All programs':'<button data-group="'+op+'">'+names[op]+'</button>'
    return '<tr><td>'+label+'</td><td>'+int(group.n)+'</td><td>'+gain(a.min)+'</td><td>'+gain(a.gain)+'</td><td>'+gain(a.max)+'</td><td class="'+color+'">'+result+'</td></tr>'
  }
  $('pairs').innerHTML=line(['all',summary.all])+xs.map(line).join('')
}
function budget(){
  const rate=$('rate'),pad=$('pad'),both=$('bill').value==='both'
  const b=Math.round(Number(rate.value)*1000000),extra=Number(pad.value)
  if(!rate.value||!pad.value||!rate.validity.valid||!pad.validity.valid||b<1000000||!Number.isSafeInteger(extra)){
    $('account').textContent='Enter a rate from 1 to 32 TB/s and 0 to 100,000 extra whole nanoseconds.'
    $('conflict').replaceChildren()
    return
  }
  const need=r=>r.compulsory+(both?r.writes:0)
  const capacity=r=>Math.floor((r.hi+extra)*b/32000)
  const deficit=r=>Math.max(0,need(r)-capacity(r))
  const list=rows.filter(r=>deficit(r)>0).sort((r,s)=>deficit(s)-deficit(r)||r.id-s.id)
  const r=byId.get(+$('witness').value)
  const n=need(r),u=deficit(r),pay=n-u
  const lead=u?'<strong class="orange">'+int(u*32)+' bytes</strong> fall outside the transfer budget.':'All charges fit within this capacity limit.'
  const traffic=int(r.compulsory)+' distinct input sectors'+(both?' + '+int(r.writes)+' store requests':'')
  const explanation='<p>'+traffic+'. Allow '+int(r.hi)+' + '+int(extra)+' ns at '+int(b/1000)+' bytes/ns. At most <b>'+int(capacity(r))+'</b> full sectors can cross. '+lead+'</p>'
  const stripe='<div class="measured" aria-hidden="true"><i class="teal" style="width:'+pay/n*100+'%"></i><i class="orange" style="width:'+u/n*100+'%"></i></div>'
  const legend='<div class="budgetLabels"><span class="teal">'+int(pay)+' sectors fit</span><span class="orange">'+int(u)+' outside ('+pct(u/n)+')</span></div>'
  const result='<p>Across the archive, <b>'+int(list.length)+' of '+int(rows.length)+'</b> programs exceed this limit. <button class="word" data-go="'+r.id+'">Run #'+r.id+' ↓</button></p>'
  $('account').innerHTML='<h3>'+title(r)+'</h3>'+explanation+stripe+legend+result
  $('conflict').innerHTML=list.length?list.slice(0,6).map(a=>'<tr class="'+(a.id===r.id?'focus':'')+'"><td>'+info(a)+'</td><td>'+int(a.hi)+' ns</td><td>'+fixed(need(a)*32/1e6)+' MB</td><td class="orange">'+fixed(deficit(a)*32/1e6,3)+' MB</td><td><button data-focus="'+a.id+'">#'+a.id+'</button></td></tr>').join(''):'<tr><td colspan="5">No program exceeds the selected capacity.</td></tr>'
}
function preset(id,b,p,policy){
  $('rate').value=b
  $('pad').value=p
  $('witness').value=id
  $('bill').value=policy
  budget()
}
const pick=()=>$('pick').value===''?undefined:byId.get(+$('pick').value)
const say=(s,cls='')=>{$('status').className=cls;$('status').textContent=s}
let worker=null
function stop(){
  if(worker)worker.terminate()
  worker=null
  $('run').disabled=!pick()
  $('progress').hidden=true
  $('cancel').hidden=true
}
function show(){
  const r=pick(),m=$('mode').value
  stop()
  $('observed').hidden=true
  $('samples').hidden=!r
  $('direct').hidden=!r
  for(const el of document.querySelectorAll('[data-pick]'))el.setAttribute('aria-pressed',r?.id===Number(el.dataset.pick))
  if(!r){
    $('shape').textContent='No matches.'
    $('program').replaceChildren()
    say('Clear the search or select another example.')
    return
  }
  const detail=[[r.issues,'instructions'],[r.ctas,'blocks'],[r.waves,r.waves===1?'wave':'waves'],[r.n,'samples'],[r.y,'ns median']]
  $('shape').innerHTML=detail.map(([n,l])=>'<span><b>'+int(n)+'</b> '+l+'</span>').join('')+'<span>'+int(r.lo)+'–'+int(r.hi)+' ns range</span>'
  $('sample').textContent=observations[r.id].samples.map(a=>int(a)).join(' · ')+' ns'
  $('program').innerHTML=codes.map(c=>{
    const a=r[c+'a'],b=r[c+'b']
    return '<tr class="'+(c===m?'focus':'')+'"><td><button data-code="'+c+'">'+c+'</button></td><td>'+int(a)+' ns</td><td>'+int(b)+' ns</td><td>'+pct(Math.abs(a/r.y-1))+'</td><td>'+pct(Math.abs(b/r.y-1))+'</td></tr>'
  }).join('')
  $('direct').href='?case='+r.id+'&mode='+m+'#replay'
  say('Showing the saved forecasts. Run both calls to verify the selected row.')
}
function filter(id){
  const op=$('searchOp').value,q=$('find').value.trim().replaceAll(',','').replace(/^#/,'')
  const g=rows.filter(r=>(op==='all'||op===r.op)&&[r.id,r.t,r.d].some(n=>String(n).includes(q)))
  if(q)g.sort((a,b)=>Number(b.id===Number(q))-Number(a.id===Number(q)))
  $('pick').replaceChildren(...g.map(r=>new Option(title(r),r.id)))
  $('pick').disabled=!g.length
  if(g.some(r=>r.id===id))$('pick').value=id
  show()
}
function sample(id,mode='R1'){
  $('searchOp').value='all'
  $('find').value=''
  $('mode').value=mode
  filter(id)
}
function ordered(o){
  return Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]))
}
async function receive(v,r,m,w){
  const pair=[v.a.stats,v.b.stats]
  const h=await digest(new TextEncoder().encode(JSON.stringify(pair.map(ordered))))
  must(h===marks[r.id][m],'Saved summary mismatch')
  const [a,b]=pair
  must(a.ns===r[m+'a']&&b.ns===r[m+'b']&&a.remaining===b.entry,'Timing or state mismatch')
  for(const x of [v.a,v.b]){
    must(x.waves.length===r.waves&&x.waves.reduce((s,z)=>s+z[0],0)===r.issues,'Wave count mismatch')
    must(x.waves.reduce((s,z)=>s+z[2],0)===x.stats.ticks,'Clock mismatch')
  }
  if(w!==worker)return
  const fields={ticks:'Total ticks',ns:'Duration in ns',entry:'Tags at entry',remaining:'Tags at return',miss:'Misses',ready:'Hits on ready data',pending:'Hits on pending fills',writes:'Store sectors',evictions:'Evicted tags',invalidated:'Sectors invalidated by stores',sectors:'Sectors sent to queues',peak:'Requests in busiest queue',hitFloor:'Hits delayed by the minimum',missFloor:'Misses delayed by the minimum',serviceFloor:'Sum of last service ticks',tail:'Ticks after last issue slots'}
  $('ledger').innerHTML=Object.entries(fields).map(([k,n])=>'<tr><th scope="row">'+n+'</th><td>'+int(a[k])+'</td><td>'+int(b[k])+'</td><td>'+diff(b[k]-a[k])+'</td></tr>').join('')
  $('waves').innerHTML=v.a.waves.map(([n,t,d],i)=>{
    const [z,j,k]=v.b.waves[i]
    must(n===z,'Warp count mismatch')
    return '<tr><td>'+(i+1)+'</td><td>'+int(n)+'</td><td>'+int(t)+'</td><td>'+int(d)+'</td><td>'+int(j)+'</td><td>'+int(k)+'</td></tr>'
  }).join('')
  $('observed').hidden=false
  say('Verified '+m+' in this browser. Both summaries match C++ after '+int(r.issues*2)+' instruction grants.','ok')
  stop()
}
function run(){
  const r=pick(),m=$('mode').value
  if(!r||worker)return
  $('observed').hidden=true
  $('run').disabled=true
  $('cancel').hidden=false
  $('progress').hidden=false
  $('progress').removeAttribute('value')
  say('Decoding instructions and checking sector hashes…')
  function fail(e){
    say('Could not verify this case. '+(e.message||'Use a browser with gzip and module workers.'),'fail')
    stop()
  }
  try{
    const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
    worker=w
    w.onmessage=e=>{
      if(w!==worker)return
      const {result,error,call,progress}=e.data
      if(error)fail(Error(error))
      else if(result)receive(result,r,m,w).catch(e=>{if(worker===w)fail(e)})
      else{
        $('progress').value=progress
        say((call==='a'?'First call':'Repeat call')+' · '+Math.floor(progress*100)+'% of both runs')
      }
    }
    w.onerror=e=>{if(worker===w)fail(e)}
    w.postMessage({mode:m,frame:inputs.frames[r.id]})
  }catch(e){fail(e)}
}
async function init(){
  ;[summary,rows,inputs,observations,marks]=await Promise.all(['summary','transport','inputs','device','fingerprints'].map(data))
  byId=new Map(rows.map(r=>[r.id,r]))
  must(byId.size===2153&&rows.every(r=>inputs.frames[r.id].id===r.id&&observations[r.id].samples.length===r.n&&marks[r.id].R1&&names[r.op]),'Missing record')
  for(const k of Object.keys(names)){
    for(const id of ['operator','searchOp'])$(id).add(new Option(names[k],k))
  }
  for(const k of ['operator','call','metric'])$(k).onchange=compare
  for(const k of ['change','pairCall'])$(k).onchange=pair
  $('pairs').onclick=e=>{
    const group=e.target.dataset.group
    if(!group)return
    $('operator').value=group
    $('call').value=$('pairCall').value
    $('metric').value='mape'
    compare()
    $('compare').scrollIntoView()
  }
  $('witness').replaceChildren(...rows.map(r=>new Option(title(r),r.id)))
  for(const k of ['rate','pad'])$(k).oninput=budget
  for(const k of ['bill','witness'])$(k).onchange=budget
  $('loose').onclick=()=>preset(2106,8,32,'read')
  $('nominal').onclick=()=>preset(1127,7.67232,0,'both')
  $('moe').onclick=()=>preset(1127,8,32,'both')
  $('conflict').onclick=e=>{
    if(e.target.dataset.focus===undefined)return
    $('witness').value=e.target.dataset.focus
    budget()
  }
  $('account').onclick=e=>{
    if(e.target.dataset.go===undefined)return
    sample(+e.target.dataset.go)
    $('replay').scrollIntoView()
  }
  for(const k of ['pick','mode','find','searchOp'])$(k).disabled=false
  $('pick').onchange=$('mode').onchange=show
  $('find').oninput=()=>filter()
  $('searchOp').onchange=()=>filter(pick()?.id)
  for(const el of document.querySelectorAll('[data-pick]'))el.onclick=()=>sample(+el.dataset.pick,el.dataset.pick==='2278'?'R0':'R1')
  $('program').onclick=e=>{
    const code=e.target.dataset.code
    if(codes.includes(code)){$('mode').value=code;show()}
  }
  $('cancel').onclick=()=>{stop();say('Stopped. The table shows saved forecasts.')}
  $('run').onclick=run
  compare()
  pair()
  preset(2106,8,32,'read')
  const params=new URLSearchParams(location.search)
  const key=params.get('case'),mode=params.get('mode')
  sample(key!==null&&byId.has(+key)?+key:31,codes.includes(mode)?mode:'R1')
  if(pick()?.id===31)run()
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  marker()
}
init().catch(e=>say('Could not initialize. '+e.message,'fail'))
