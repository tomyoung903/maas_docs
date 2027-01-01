import {matchPair} from './pair_clock.mjs'
const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('en-US'),ns=n=>(n*125/254).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const signed=n=>n===0?'0':(n>0?'+':'−')+num(Math.abs(n))
const must=(q,m)=>{if(!q)throw Error(m)}
const stats=items=>items.map(([n,v])=>'<span><b>'+num(n)+'</b> '+v+'</span>').join('')
const names={at_argmax:'PyTorch argmax',at_embedding:'PyTorch embedding',at_layernorm:'PyTorch LayerNorm',fi_merge:'FlashInfer merge states',fi_rms:'FlashInfer RMSNorm',v_cache:'vLLM cache write',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE'}
const explain=(text,cls='')=>{$('status').className=cls;$('status').textContent=text}
function toy(n){
  const cost=n*127,reply=Math.ceil(cost/14985),bFirst=reply>1
  $('n117').setAttribute('aria-pressed',n===117)
  $('n118').setAttribute('aria-pressed',n===118)
  $('bill').textContent='Uncached · '+num(cost)+' units '+(bFirst?'>':'<')+' 14,985 · '+reply+' tick'+(reply===1?'':'s')
  function panel(title,swap){
    const a=swap?2:1,b=swap?1:2,stop=Math.max(a+2,b+3)
    function row(label,first,slot,exit){
      const cells=[0,1,2,3,4].map(t=>{
        const [c,text]=t===0?['read',first]:t===slot?['pipe','Pipe']:t===exit?['exit','Exit']:t<exit?['gap','Wait']:['out','']
        return '<i class="'+c+'">'+text+'</i>'
      })
      return '<span class="name">'+label+'</span>'+cells.join('')
    }
    return '<div class="mini"><div class="headline"><b>'+title+'</b><strong class="'+(stop===4?'teal':'blue')+'">'+stop+' ticks</strong></div><div class="tracks"><span>t</span>'+[0,1,2,3,4].map(t=>'<span>'+t+'</span>').join('')+row('A','Read',a,a+1)+row('B','ALU',b,b+2)+'</div></div>'
  }
  $('drawing').innerHTML=panel('Oldest first',false)+panel('Transferred order',bFirst)
  $('why').textContent=bFirst?'One extra unit spills into tick 2 in the uncached run. A now waits and B gets the pipe at tick 1. After we restore the cache, A could start at tick 1, but keeping B first lets both warps finish at tick 4.':'All 117 uncached reads fit in one tick. Both proposals pick A at tick 1. B takes the pipe at tick 2 and finishes at tick 5. Add one more SM to change the order.'
}
$('n117').onclick=()=>toy(117)
$('n118').onclick=()=>toy(118)
toy(118)
const anchors=Array.from(document.querySelectorAll('.rail > a[href^="#"]'))
function scroll(){
  const a=anchors.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=100).at(-1)||anchors[0]
  for(const v of anchors)if(v===a)v.setAttribute('aria-current','location');else v.removeAttribute('aria-current')
}
addEventListener('scroll',scroll,{passive:true})
scroll()
function bar(label,values,labels,colors=['teal','gray','orange']){
  const total=values.reduce((a,b)=>a+b,0)
  return '<div class="metric"><b>'+label+'</b><div class="bar" aria-hidden="true">'+values.map((v,i)=>'<span style="width:'+100*v/total+'%" class="'+colors[i]+'"></span>').join('')+'</div><div class="values">'+values.map((v,i)=>'<span class="'+colors[i]+'">'+num(v)+' '+labels[i]+'</span>').join('')+'</div></div>'
}
let rows,byId,frames,worker=null
function dashboard(data){
  const g=data.all
  const cmp=['faster','tied','slower']
  $('bars').innerHTML=bar('One tag below threshold',g.ticks.short,cmp)+bar('No cache',g.ticks.stream,cmp)
  const f=g.errors.fast
  const x=f.guaranteedCloser,y=f.guaranteedFurther,n=g.ticks.fast[0]
  const labels=['closer','unsettled','farther']
  $('distance').innerHTML=bar('Against the device median',[f.order[0],n-f.order[0]-f.order[2],f.order[2]],labels)+bar('Throughout the recorded range',[x,n-x-y,y],labels)
  function line(title,o,all=false){
    const [save,id]=o.largestSave
    const [closer,,farther]=o.errors.fast.order
    const first=all?'All operators':'<button data-jump="'+id+'">'+names[title]+'</button>'
    return '<tr><td>'+first+'</td><td>'+num(o.cases)+'</td><td>'+o.ticks.fast[0]+'</td><td>'+num(save)+'</td><td class="teal">'+closer+'</td><td class="orange">'+farther+'</td></tr>'
  }
  $('byOp').innerHTML=Object.entries(data.operators).map(([k,v])=>line(k,v)).join('')+line('',g,true)
  $('byOp').onclick=e=>{
    const id=Number(e.target.dataset.jump)
    if(!id)return
    const r=byId.get(id)
    jump(id,r.short<r.stream?'short':'stream',true)
    $('replay').scrollIntoView()
  }
}
const desc={C0a:'1 queue · low',C1a:'1 queue · high',R0a:'240 queues · low',R1a:'240 queues · high',C0c:'Uncached proposal'}
function margin(lean,cpp){
  const keys=Object.keys(desc),targets=['C0','C1','R0','R1']
  const grid={}
  let checked=0,count=0
  for(const src of keys){
    if(src!=='C0c')$('against').add(new Option(desc[src],src))
    for(const dst of targets){
      const id=src+dst
      const v=lean.results[id],w=cpp.histories[src]
      must(v.length===w.length+1,'Wave count')
      let total=0
      for(let i=0;i<w.length;i++){
        const [wave,k,n,,ticks,elapsed]=v[i].split(' ')
        total+=w[i][dst]
        must(wave==='wave'&&+k===i&&+n===w[i].size&&+ticks===w[i][dst]&&+elapsed===total,'Wave mismatch')
        count+=Number(n)
        checked++
      }
      must(v.at(-1)===['total',src,dst,total].join(' '),'Totals')
      grid[id]=total
    }
  }
  must(lean.grants===count&&Object.keys(grid).length===lean.simulations,'Run count')
  $('runCheck').textContent='All '+lean.simulations+' compiled Lean results agree with the independent replay, including '+checked+' wave lengths. The Lean run processed '+num(count)+' grants.'
  function update(){
    const route=$('routes').value,ref=$('against').value
    const candidates=[]
    for(const src of keys.slice(0,4))for(const a of ['C','R'])for(const b of ['C','R']){
      if(ref!=='all'&&src!==ref)continue
      if(route!=='any'&&(a!==b||(route!=='same'&&route!==a)))continue
      const alt='C0c'+a+'1',old=src+b+'0'
      candidates.push({src,alt,old,gap:grid[old]-grid[alt]})
    }
    const {src,alt,old,gap}=candidates.sort((x,y)=>x.gap-y.gap)[0]
    const badge='<div><b class="teal">'+num(gap)+' ticks</b>Smallest saving</div>'
    $('guarantee').innerHTML=badge+'<p>In the closest comparison, the reference order from <strong>'+desc[src]+'</strong> finishes at <strong class="purple">'+num(grid[old])+'</strong> ticks. The alternative finishes at <strong class="teal">'+num(grid[alt])+'</strong>. The highlighted cells give this exact difference.</p>'
    $('endpoint').innerHTML=keys.map(k=>'<tr><th scope="row">'+desc[k]+'</th>'+targets.map(v=>{
      const id=k+v,cls=id===alt?'hitA':id===old?'hitB':''
      return '<td class="'+cls+'">'+num(grid[id])+'</td>'
    }).join('')+'</tr>').join('')
  }
  $('routes').onchange=update
  $('against').onchange=update
  update()
}
function selected(){return byId.get(Number($('pick').value))}
const choice=()=>$('policy').value
function stop(){
  if(worker)worker.terminate()
  worker=null
  $('run').disabled=!selected()
  $('meter').hidden=true
  $('cancel').hidden=true
}
function card(h,t,detail,color){
  return '<div>'+h+'<b class="'+color+'">'+num(t)+'</b><small>'+detail+'</small></div>'
}
function url(id,policy){
  return '?case='+id+'&order='+policy+'#replay'
}
function show(){
  stop()
  const r=selected(),k=choice()
  $('trace').hidden=true
  $('permalink').hidden=!r
  for(const b of document.querySelectorAll('[data-case]'))b.setAttribute('aria-pressed',Boolean(r&&r.id===+b.dataset.case&&k===b.dataset.proposal))
  if(!r){
    $('shape').textContent='No matching programs.'
    $('prediction').replaceChildren()
    explain('Clear a filter or choose an example.')
    return
  }
  const cap=k==='short'?r.required-1:0
  const diff=r[k]-r.native,save=-diff
  $('shape').innerHTML=stats([[r.issues,'grants'],[r.ctas,'blocks'],[r.waves,r.waves===1?'wave':'waves'],[r.miss,'misses with either full-cache order'],[cap,'proposal tags']])
  const color=diff===0?'gray':diff>0?'orange':'teal'
  const info=diff===0?'Same duration':num(Math.abs(save))+' tick'+(Math.abs(save)===1?'':'s')+(save>0?' faster':' slower')
  const delta=Math.abs(r[k]*125-r.y*254)-Math.abs(r.native*125-r.y*254)
  const direction=!delta?'has the same error':delta<0?'is closer to the median':'is farther from the median'
  $('prediction').innerHTML='<div class="metrics">'+card('Original · ticks',r.native,ns(r.native)+' ns','blue')+card('New order · ticks',r[k],ns(r[k])+' ns',color)+card('Change · ticks',signed(diff),info,color)+'</div><p>The recorded B300 median was <strong>'+num(r.y)+' ns</strong> across '+r.n+' samples ('+num(r.lo)+'–'+num(r.hi)+' ns). The alternative '+direction+'.</p>'
  $('permalink').href=url(r.id,k)
  explain('Showing the saved results. Run the simulation to inspect the individual instructions.')
}
function list(id){
  const q=$('find').value.trim().toLowerCase(),op=$('op').value,test=$('kind').value,k=choice()
  const group=rows.filter(r=>{
    if(op&&op!==r.op)return false
    if(test!=='all'&&(r[k]<r.native?'fast':r[k]>r.native?'slow':'equal')!==test)return false
    return !q||[String(r.id),'#'+r.id,String(r.t),String(r.d),r.op,names[r.op].toLowerCase()].some(s=>s.includes(q))
  })
  if(q)group.sort((a,b)=>Number(b.id===Number(q))-Number(a.id===Number(q)))
  const box=$('pick')
  box.replaceChildren(...group.map(r=>new Option('#'+r.id+' · '+names[r.op]+' · '+num(r.t)+' × '+num(r.d),r.id)))
  box.disabled=!group.length
  if(group.some(r=>r.id===id))box.value=id
  show()
}
function jump(id,policy,filter=false){
  $('op').value=filter?byId.get(id).op:''
  $('find').value=''
  $('kind').value='all'
  $('policy').value=policy
  list(id)
}
function render(z,r,k){
  matchPair(z,r,k)
  const f=z.first,c=z.checks
  const at=f?'The orders first differ at grant '+num(f.ix+1)+' in wave '+num(f.wi+1):'Both runs chose the same order'
  $('pivot').textContent=at
  const where=f?num(z.changed)+' positions have different warps. ':'Here are the opening grants. '
  $('explain').textContent=where+'The proposal took '+num(z.source.ticks)+' ticks and missed '+num(z.source.miss)+' times. Restoring the cache moved '+num(c.shifted)+' issues and '+num(c.earlierEnd)+' completions earlier than in the proposal. No issue or completion moved later.'
  const who=(s,w)=>'SM '+s+' · W'+w
  const time=(a,b)=>num(a)+' → '+num(b)
  $('events').innerHTML=z.sample.map(e=>'<tr class="'+(e.ix===f?.ix?'focus':'')+'"><td>'+num(e.ix+1)+'</td><td>'+who(e.oldSM,e.oldLane)+'</td><td>'+time(e.old,e.oldEnd)+'</td><td>'+who(e.sm,e.lane)+'</td><td>'+time(e.t,e.done)+'</td><td>'+time(e.early,e.end)+'</td></tr>').join('')
  $('waveTable').innerHTML=z.waves.map(w=>'<tr><td>'+(w.wi+1)+'</td><td>'+num(w.count)+'</td><td>'+num(w.native)+'</td><td>'+num(w.source)+'</td><td>'+num(w.replay)+'</td><td>'+signed(w.native-w.replay)+'</td></tr>').join('')
  $('trace').hidden=false
  explain('Verified in this browser. All three durations and both full-cache miss counts match the saved results.','pass')
}
function run(){
  const r=selected(),k=choice()
  if(!r||worker)return
  $('trace').hidden=true
  $('run').disabled=true
  $('cancel').hidden=false
  $('meter').hidden=false
  $('meter').removeAttribute('value')
  explain('Checking input hashes and reconstructing sector addresses…')
  function fail(e){
    stop()
    explain('Replay failed. '+(e.message||'Check module worker and gzip support in this browser.'),'fail')
  }
  try{
    const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
    worker=w
    w.onmessage=e=>{
      if(w!==worker)return
      const {progress,error,info}=e.data
      if(error){fail(Error(error));return}
      if(progress!==undefined){
        $('meter').value=progress
        explain('Issuing instructions and replaying the proposal · '+Math.floor(100*progress)+'%')
        return
      }
      try{render(info,r,k);stop()}catch(e){fail(e)}
    }
    w.onerror=e=>{if(w===worker)fail(e)}
    w.postMessage({frame:frames[r.id],cut:r.required,choice:k})
  }catch(e){fail(e)}
}
async function json(path){
  const x=await fetch(path)
  must(x.ok,path+' · HTTP '+x.status)
  return x.json()
}
async function init(){
  const [programs,inputs,scores,endpoints,checks]=await Promise.all(['orders','inputs','summary','endpoints','replays'].map(v=>json(v+'.json')))
  rows=programs
  byId=new Map(rows.map(r=>[r.id,r]))
  frames=inputs.frames
  must(byId.size===1520&&rows.every(r=>frames[r.id]?.id===r.id&&names[r.op]),'Input inventory')
  dashboard(scores)
  margin(endpoints,checks)
  for(const [op,title] of Object.entries(names))$('op').add(new Option(title,op))
  $('op').onchange=$('kind').onchange=$('policy').onchange=()=>list(selected()?.id)
  $('find').oninput=()=>list()
  $('pick').onchange=show
  $('run').onclick=run
  $('cancel').onclick=()=>{stop();explain('Stopped. Saved results are still shown.')}
  for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>jump(+b.dataset.case,b.dataset.proposal)
  for(const key of ['op','kind','find','policy'])$(key).disabled=false
  const query=new URLSearchParams(location.search),id=+query.get('case')
  jump(byId.has(id)?id:373,query.get('order')==='short'?'short':'stream')
  if(selected()?.id===373)run()
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  scroll()
}
init().catch(e=>explain('Could not load the replay. '+e.message,'fail'))
