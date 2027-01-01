import {basic,inspect,classify,matching,timings} from './bounds.mjs'
const el=id=>document.getElementById(id)
const put=(id,str)=>{el(id).innerHTML=str}
const say=(id,str)=>{el(id).textContent=str}
const value=id=>el(id).value
const change=(id,fn,event='change')=>el(id).addEventListener(event,fn)
const formats={}
function fmt(n,max=3,min=0){
 const k=max*10+min
 return (formats[k]??=new Intl.NumberFormat('en-US',{maximumFractionDigits:max,minimumFractionDigits:min})).format(n)
}
const us=x=>fmt(x/1000,3,3)
const sign=x=>(x>0?'+':'')+us(x)
const sizes=n=>fmt(n/1048576,3)
const names={v_combine:'vLLM MoE sum',fi_swiglu:'FlashInfer SwiGLU',at_add:'ATen add',at_mul:'ATen multiply',at_gelu:'ATen GELU',at_tanhgelu:'ATen GELU (tanh)',at_silu:'ATen SiLU',at_sdpa:'ATen scaled dot-product attention',at_layernorm:'ATen layer normalization'}
function label(key){
 return names[key]||key.replace(/^v_/,'vLLM ').replace(/^at_/,'ATen ').replace(/^fi_/,'FlashInfer ').replaceAll('_',' ')
}
function choice(id,values,sel,name=t=>t){
 const node=el(id)
 node.replaceChildren(...values.map(v=>new Option(name(v),String(v))))
 if(values.some(t=>String(t)===String(sel)))node.value=String(sel)
}
const titles=['First','Second','Third'],palette=['#76b8ff','#c4a8f8','#57d6bb'],colors=['#7ba9e7','#9ad5cd','#e4a45b']
function table(head,rows){
 return '<table><thead><tr>'+head.map(q=>'<th scope="col">'+q+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((q,i)=>!i?'<th scope="row">'+q+'</th>':'<td>'+q+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
const wrap=t=>'<div class="scroll">'+t+'</div>'
function summary(id,pieces){
 put(id,pieces.map(([headline,sub],i)=>'<div'+(!i?' class="primaryresult"':'')+'><b>'+headline+'</b>'+sub+'</div>').join(''))
}
let data,other,ticks,asm,ops,selected,reading,forecast,census,job
const maxKey=key=>data[key].sweep
function setOp(op,n){
 el('op').value=op
 const opts=ops[op]
 choice('rowsCount',opts,opts.includes(n)?n:opts[0],x=>fmt(x))
 setRow()
}
function setRow(){
 selected=value('op')+'-'+value('rowsCount')
 const top=maxKey(selected),extra=Object.keys(other[selected]).map(Number).sort((a,b)=>b-a)
 choice('sweep',[top,...extra],top,n=>n+' MiB'+(n===top?' · largest':''))
 refresh()
}
function projection(){
 if(!ticks[selected])return null
 const which=2*el('layout').selectedIndex+el('service').selectedIndex
 return ticks[selected][which]
}
function refresh(){
 const r=data[selected],sweep=+value('sweep')
 const trials=sweep===r.sweep?r.trials:other[selected][sweep]
 reading={...basic(trials),trials}
 const a=label(r.kernel)+' · '+fmt(r.rows)+' rows · '+fmt(sweep)+' MiB sweep'
 say('description',a+' · '+r.grid.map(x=>fmt(x)).join(' × ')+' blocks · '+fmt(r.threads.reduce((s,x)=>s*x,1))+' threads per block · '+fmt(r.regs)+' registers per thread · '+sizes(r.read)+' MiB read and '+sizes(r.write)+' MiB written (logical)')
 say('simtitle',a)
 say('rawlabel','Show '+trials.length+' timing triples in ns')
 put('rawtable',wrap(table(['Trial','First','Second','Third','Drop 1 → 2','Drop 2 → 3'],trials.map(([a,b,c],i)=>[i+1,...[a,b,c,a-b,b-c].map(x=>fmt(x))]))))
 rerun()
 bound()
 pairs()
 document.querySelectorAll('button[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===selected&&sweep===r.sweep)))
 highlight()
}
function rerun(){
 cancel()
 put('trace','')
 const t=projection()
 forecast=t?timings(t,reading):null
 const a=reading.delta
 const diffs=['First → second','Second → third','First → third']
 const rows=diffs.map((d,i)=>[d,us(a[i]),us(reading.ranges[i===1?1:0][1]-reading.ranges[i===0?1:2][1]),forecast?us(forecast.delta[i]):'—'])
 put('readings',wrap(table(['Drop · µs','Paired median','Difference of medians','Simulated'],rows)))
 graph()
 for(const id of ['layout','service','play'])el(id).disabled=!t
 if(!t){
  say('live','This input has measured times only. Choose any example above to run the seven-operator model.')
  put('forecast','')
  return
 }
 const spec=asm.geometry[selected],prog=asm.programs[spec.path]
 say('live',fmt(prog.warps)+' warps per block · '+fmt(prog.path.length)+' instructions per warp · '+fmt(spec.tiles)+' blocks. Saved cycles are shown below.')
 const f=forecast
 const sim=table(['Launch','Saved cycles','Simulated µs','Median µs','Error µs','Absolute % error'],titles.map((s,i)=>[s,fmt(t[i]),us(f.ns[i]),us(reading.ranges[i][1]),sign(f.errors[i]),fmt(100*Math.abs(f.errors[i])/reading.ranges[i][1],2)+'%']))
 put('forecast',wrap(sim)+'<p class="caption">Mean absolute percentage error over all three positions <b>'+fmt(f.mape,2,2)+'%</b>. The engine assumes the target is absent after any of these sweeps. The sweep size changes the observations only.</p>')
}
function mark(x,y,col){
 return '<path d="M'+x+' '+(y-6)+'l6 6 -6 6 -6 -6Z" fill="'+col+'" stroke="#0d1117" stroke-width="1.5"/>'
}
function frame(id,caption,legend,high,draw,printer){
 const W=824,L=68,R=670,H=203,scale=x=>L+x*(R-L)/high
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+caption+'">'
 for(let i=0;i<=5;i++){
  const x=scale(high*i/5)
  s+='<path d="M'+x+' 11V162" stroke="#2a3441" stroke-dasharray="3 4"/><text x="'+x+'" y="187" text-anchor="middle">'+printer(high*i/5)+'</text>'
 }
 for(let i=0;i<3;i++){
  const y=34+i*51
  s+='<text class="v" x="0" y="'+(y+5)+'">'+titles[i]+'</text><path d="M'+L+' '+y+'H'+R+'" stroke="#30363d"/>'
  const [marks,descr]=draw(i,y,scale)
  s+=marks+'<text class="v" x="820" text-anchor="end" y="'+(y+5)+'">'+descr+'</text>'
 }
 put(id,'<div class="legend">'+legend+'</div><div class="plot">'+s+'</svg></div>')
}
function graph(){
 const {columns,ranges}=reading
 const peak=Math.max(...ranges.map(a=>a[2]),...(forecast?.ns||[]))
 const legend='<span>● Individual trial &nbsp; │ Median'+(forecast?' &nbsp; <span class="gold">◆ Simulator</span>':'')+'</span><span>Median · µs</span>'
 frame('timegraph','Trial times in microseconds for each of three launches',legend,1.06*peak,(i,y,x)=>{
   const a=columns[i],mid=x(ranges[i][1]),color=palette[i]
   let s='<path d="M'+mid+' '+(y-18)+'v36" stroke="'+color+'" stroke-width="2"/>'
   for(const [j,v]of a.entries()){
    const dy=(j-(a.length-1)/2)*2.45
    s+='<circle cx="'+x(v)+'" cy="'+(y+dy)+'" r="3.6" fill="'+color+'" stroke="#0d1117" stroke-width=".7"><title>Trial '+(j+1)+' · '+fmt(v)+' ns</title></circle>'
   }
   if(forecast)s+=mark(x(forecast.ns[i]),y,'#ffb86c')
   return [s,us(ranges[i][1])]
 },q=>fmt(q/1000,2))
}
function band(){
 return {slow:el('slow').valueAsNumber,fast:el('fast').valueAsNumber,ns:el('margin').valueAsNumber,mode:value('interval')}
}
function valid(){
 try{inspect(reading.ranges,band());return true}
 catch(e){say('alert',e.message+' Enter whole MHz and ns, with low clock ≤ high clock.');return false}
}
function bound(){
 if(!valid()){
  for(const id of ['verdict','costs','logic'])put(id,'')
  return
 }
 say('alert','')
 const stats=inspect(reading.ranges,band())
 const {count,intervals,path,two,one,lower,flat}=stats
 summary('verdict',[[count+(count>1?' states':' state'),'Minimum to describe these calls'],[path,'One possible state sequence'],[fmt(two)+' ns','Minimum ± margin for at most two states']])
 frame('costs','Admissible ranges of cycle counts for the selected input','<span>Allowed cycle counts · fractional cycles</span><span>Minimum – maximum</span>',Math.max(...intervals.map(v=>v[1]))*1.025,(i,y,x)=>{
   const [a,b]=intervals[i],l=x(a),r=x(b)
   const d=fmt(a/1000)+' – '+fmt(b/1000)
   const short=fmt(a/1000,1)+' – '+fmt(b/1000,1)
   const s='<rect x="'+l+'" y="'+(y-7)+'" width="'+Math.max(1,r-l)+'" height="14" rx="2" fill="'+palette[i]+'"><title>'+d+' cycles</title></rect>'
   return [s,short]
 },q=>fmt(q/1000,0))
 const desc=count===1?'A common cost works for all three positions.':count===2?'The third position can share a cost with the '+(stats.same23?'second':'first')+' position. No single cost works for all three.':'The third interval is disjoint from both earlier intervals. This rules out every deterministic two-state path.'
 const integral=lower?' With integer cycles, the second call must cost at least <b>'+fmt(lower)+'</b> more cycles than the third.':''
 put('logic','<p><b>'+label(data[selected].kernel)+' · '+fmt(data[selected].rows)+' rows · '+value('sweep')+' MiB</b>. '+desc+integral+'</p><p class="caption">The first possible overlap of calls 2 and 3 needs a margin of ±'+fmt(flat)+' ns. One cost for all three becomes possible at ±'+fmt(one)+' ns. The calculation uses unrounded endpoints and permits zero common overhead.</p>')
}
function survey(){
 bound()
 if(!valid()){
  census=null
  for(const id of ['census','distribution','found','alltable'])put(id,'')
  return
 }
 census=classify(data,band())
 const {tally}=census
 summary('census',[3,2,1].map(i=>[fmt(tally[i]),(i===1?'input'+(tally[i]===1?' needs':'s need')+' one state':'input'+(tally[i]===1?' needs':'s need')+' '+i+' states')]))
 put('distribution',[3,2,1].map(i=>'<i style="background:'+colors[i-1]+';width:'+100*tally[i]/census.data.length+'%" title="'+tally[i]+' inputs · '+i+' state'+(i===1?'':'s')+'"></i>').join(''))
 show()
}
function show(){
 if(!census)return
 const query=value('filter').toLowerCase().trim().replaceAll(',','').split(/\s+/)
 const count=+value('minstates')
 const result=census.data.filter(({key,r})=>{
  const v=data[key],s=(key+' '+label(v.kernel)+' '+v.rows).toLowerCase()
  return (!count||count===r.count)&&query.every(q=>s.includes(q))
 })
 say('found',result.length+' of '+census.data.length+' inputs · select an operator to inspect the measured times')
 if(!result.length){
  put('alltable','<p class="muted">No matching inputs. Try another name or state count.</p>')
  return
 }
 const heads=['Operator','Rows','States','Two-state margin','First µs','Second µs','Third µs']
 const lines=result.map(({key,r})=>{
  const v=data[key]
  return '<tr data-key="'+key+'"><th scope="row"><button type="button" class="link" data-choose="'+key+'" aria-label="'+label(v.kernel)+', '+v.rows+' rows">'+label(v.kernel)+'</button></th><td>'+fmt(v.rows)+'</td><td style="color:'+colors[r.count-1]+'">'+r.count+'</td><td>±'+fmt(r.two)+' ns</td>'+v.ranges.map(q=>'<td>'+us(q[1])+'</td>').join('')+'</tr>'
 })
 put('alltable','<table><thead><tr>'+heads.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+lines.join('')+'</tbody></table>')
 el('alltable').scrollTop=0
 highlight()
}
function highlight(){
 el('alltable').querySelector('tr.chosen')?.classList.remove('chosen')
 el('alltable').querySelector('tr[data-key="'+selected+'"]')?.classList.add('chosen')
}
function pairs(){
 const p=+value('extra'),n=reading.trials.length
 const {matched,required}=matching(reading.columns,32,p)
 say('matched',fmt(matched)+' of '+n+' trials can be matched')
 const v=data[selected]
 put('matchingdetails','<b>'+label(v.kernel)+' · '+fmt(v.rows)+' rows · '+value('sweep')+' MiB.</b> With the best pairing, '+(matched===n?'all intervals can be matched.':(n-matched)+' second-launch interval'+(n-matched===1?' remains':'s remain')+' unmatched.')+' The minimum extra allowance for a full match is '+fmt(required,4)+'%.')
}
function cancel(){
 if(job){job.terminate();job=null}
 say('play','Simulate in browser')
}
function simulate(){
 if(job){cancel();say('live','Stopped the replay. Saved predictions remain visible.');return}
 const t=projection()
 if(!t)return
 const spec=asm.geometry[selected],input={...asm.programs[spec.path],tiles:spec.tiles}
 const fail=msg=>{cancel();say('live','Replay failed. '+msg)}
 put('trace','')
 try{
  const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  job=w
  say('play','Cancel')
  say('live','Replaying launch 1 of 3 locally…')
  w.onerror=e=>{if(w===job)fail(e.message||'Check WebAssembly and worker support.')}
  w.onmessage=e=>{
    if(w!==job)return
    const {out,error,call}=e.data
    if(error)return fail(error)
    if(call){say('live',call<3?'Replaying launch '+(call+1)+' of 3 locally…':'Checking the results…');return}
    if(!out||out.length!==3||!out.every((z,i)=>z.clock.ticks===t[i]&&z.clock.issues===input.tiles*input.warps*input.path.length))return fail('The replay differs from the stored schedule.')
    cancel()
    say('live','All three cycle counts match the archived simulation.')
    const head=['Launch','Warp issues','Cycles','Full hits','Half hits','Misses','HBM charge · MiB']
    put('trace',wrap(table(head,out.map(({clock,loads,charged},i)=>[titles[i],fmt(clock.issues),fmt(clock.ticks),fmt(loads[0]),fmt(loads[1]+loads[2]),fmt(loads[3]),sizes(charged*256)])))+'<p class="caption">Hit counts refer to 512-byte load packets. The HBM charge includes stores. These are simulated quantities.</p>')
  }
  w.postMessage({input,layout:value('layout'),service:value('service')})
 }catch(e){fail(e.message)}
}
function choose(key,move){
 if(!Object.hasOwn(data,key))return
 setOp(data[key].kernel,data[key].rows)
 if(move){
  el('op').focus({preventScroll:true})
  el('example').scrollIntoView({block:'start'})
 }
}
const links=Array.from(document.querySelectorAll('nav.rail a[href^="#"]'))
function markRail(){
 let active=links[0]
 for(const a of links)if(el(a.hash.slice(1)).getBoundingClientRect().top<140)active=a
 for(const a of links)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
async function loadFile(p){
 const r=await fetch(new URL('./'+p+'.json',import.meta.url))
 if(!r.ok)throw Error('Could not read '+p+'.json')
 return r.json()
}
async function start(){
 ;[data,other,ticks,asm]=await Promise.all(['primary','other','ticks','programs'].map(loadFile))
 if(Object.keys(data).length!==791||Object.keys(ticks).length!==126)throw Error('Missing trial archives')
 ops={}
 for(const [k,r]of Object.entries(data)){
  if(!/^[a-z0-9_]+$/.test(r.kernel)||!Number.isSafeInteger(r.rows)||k!==r.kernel+'-'+r.rows)throw Error('Invalid kernel identifier')
  Object.assign(r,basic(r.trials))
  ;(ops[r.kernel]??=[]).push(r.rows)
 }
 for(const a of Object.values(ops))a.sort((a,b)=>a-b)
 choice('op',Object.keys(ops).sort(),null,op=>label(op)+(ticks[op+'-2256']?' · replay':''))
 change('op',()=>setOp(value('op'),+value('rowsCount')))
 change('rowsCount',setRow)
 change('sweep',refresh)
 change('layout',rerun)
 change('service',rerun)
 change('play',simulate,'click')
 change('interval',survey)
 change('extra',pairs)
 change('minstates',show)
 change('filter',show,'input')
 for(const id of ['slow','fast','margin'])change(id,survey,'input')
 document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.band){
    const vals=b.dataset.band.split(',')
    for(const [i,id]of ['slow','fast','margin'].entries())el(id).value=vals[i]
    survey()
  }
  if(b.dataset.case)choose(b.dataset.case,!b.closest('#simulator, #example'))
  if(b.dataset.choose)choose(b.dataset.choose,true)
 })
 choose('v_combine-2256',false)
 survey()
 window.addEventListener('scroll',markRail,{passive:true})
 markRail()
 say('status','')
}
start().catch(e=>{el('status').classList.add('error');say('status','The interactive view could not load. '+e.message+'. See the offline kits below.')})
