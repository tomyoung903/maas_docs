import {capacity,units,check} from './step.mjs'
import {assess,inputs} from './diagnostic.mjs'
const $=id=>document.getElementById(id)
const fmt=(v,p=0)=>v.toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})
const ns=t=>Math.ceil(125*t/254)
const us=v=>fmt(v/1000,3)+' µs'
const sign=x=>(x>0?'+':'')+fmt(x)
const route=x=>({fit:'L2 hits',miss:'HBM reads',unknown:'Unresolved'})[x]
const label=s=>(book.names[s].precision==='f16'?'FP16':'BF16')+' · '+s.replace(/^(bf16|f16)-/,'')
const panel=s=>book.names[s].family==='new'?'Held out':'Earlier'
const option=(k,v)=>'<option value="'+k+'">'+v+'</option>'
const tr=(a,c='')=>'<tr class="'+c+'"><th scope="row">'+a[0]+'</th>'+a.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>'
const table=(cols,body)=>'<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
const metric=(title,s,info,c='')=>'<div>'+title+'<b class="'+c+'">'+s+'</b><span>'+info+'</span></div>'
const get=async name=>{
  const r=await fetch('./'+name+'.json')
  if(!r.ok)throw Error(name+' could not be loaded')
  return r.json()
}
let book,ticks,events,changes,engine,illustration='',savedAll
let ref,simulation
function query(s,n){
  const meta=book.names[s],q={...book.programs[meta.path],tiles:n}
  return {s,n,meta,q,stored:ticks[meta.path][n],times:events[s]?.[n],how:capacity(q)}
}
function verify(){
  check(Object.keys(book.programs).length===104&&Object.keys(book.names).length===116,'program table')
  check(Object.keys(book.cases).length===1516&&changes.length===85,'schedule table')
  check(Object.keys(events).length===35,'measurement table')
  const seen=new Set()
  const count={old:0,new:0},expanded=[]
  for(const [s,z]of Object.entries(book.names)){
    check(/^[A-Za-z0-9_-]+$/.test(s)&&['old','new'].includes(z.family),'variant')
    const program=book.programs[z.path]
    check(program.arity===z.order.length&&program.path.length-2===z.store,'pointer order')
    const grids=Object.keys(ticks[z.path]).map(Number)
    check(grids.length===(z.family==='old'?16:14),'grid count')
    count[z.family]+=grids.length
    for(const n of grids){
      const {stored:v,how:h,times}=query(s,n)
      const entry=book.cases[v.key]
      check(entry.path===z.path&&entry.n===n,'case key')
      check(v.d===(h.baseline==='fit'?v.hit:v.miss),'D')
      check(v.chosen===(h.analytic==='fit'?v.hit:v.miss),'copies')
      check((z.family==='old')===!!times,'timing coverage')
      if(times)for(const b of ['A','B'])check(times[b][0]<=times[b][1]&&times[b][1]<=times[b][2],'timing range')
      seen.add(v.key)
      if(v.d!==v.chosen)expanded.push(s+'-'+n)
    }
  }
  check(count.old===560&&count.new===1134&&seen.size===1516,'population')
  check(changes.map(([k,n])=>k+'-'+n).sort().join()===expanded.sort().join(),'changes')
  savedAll=changes.map(([s,n])=>{const t=query(s,n).stored;return {s,n,original:ns(t.d),modified:ns(t.chosen),gap:ns(t.chosen)-ns(t.d)}})
  check(savedAll.filter(r=>r.gap<0).length===1,'ordering exception')
}
function cancel(){
  if(engine)for(const w of engine)w.terminate()
  engine=null
  $('play').textContent='Run both schedules'
}
function setCase(s,n,scroll=false){
  cancel()
  $('op').value=s
  const z=book.names[s]
  const ns=Object.keys(ticks[z.path]).map(Number).sort((a,b)=>a-b)
  $('known').innerHTML=option('','Custom')+ns.map(k=>option(k,fmt(k))).join('')
  $('n').value=ns.includes(n)?n:(n??ns[0])
  change()
  if(scroll){$('run').scrollIntoView({block:'start'});$('play').focus({preventScroll:true})}
}
function change(){
  cancel()
  simulation=null;ref=null
  for(const k of ['live','simresult','hardware','path'])$(k).replaceChildren()
  const s=$('op').value,n=Number($('n').value)
  $('trace').hidden=true
  $('play').disabled=!Number.isInteger(n)||n<1||n>32768
  if($('play').disabled){
    $('known').value=''
    $('live').textContent='Choose a whole number of blocks from 1 to 32,768.'
    return
  }
  ref=query(s,n)
  $('known').value=ref.stored?String(n):''
  render()
}
function proof(result){
  if(!result)return ''
  const [a,b]=result.ranks
  const verdict=a.route==='fit'?'Every required home tag is present from launch two.':
     a.route==='miss'?'The cold order overflows both sides and repeats.':
     a.steady<=a.cap?'The hot order fits on its own. The cold-to-hot transition fails.':
       'Neither uniform outcome is certified. The simulator withholds the copies time.'
  const note=a.original===a.route?'':'The earlier capacity test was inconclusive. '
  const breakAt=a.side.map(x=>x.first).filter(Boolean).sort((l,r)=>l.event-r.event)[0]
  const showBreak=breakAt&&a.route==='unknown'
  const small='The two sides each hold <b>'+fmt(a.cap)+'</b> pairs of 128-byte tags. The first transition needs <b>'+fmt(a.transition)+'</b> pairs. Repeating the hot order needs <b>'+fmt(a.steady)+'</b>.'
  const witness=showBreak?'<p>The all-hit assumption first fails at memory transaction '+fmt(breakAt.event+1)+'. A home pair on side '+breakAt.half+' has rank '+fmt(breakAt.rank)+'. Later transactions in this forced order are hypothetical.</p>':''
  const metrics=table(['SM split','All miss below','All hit from','Result'],[a,b].map((x,i)=>tr([i?'First 74 / last 74':'Even / odd',fmt(x.coldBelow),fmt(x.threshold),route(x.route)])).join(''))
  return '<div class="rankcard"><h3>Can the first launch warm the second?</h3><p>'+note+verdict+'</p><p>'+small+'</p>'+witness+
   '<details><summary>Show both capacity thresholds</summary>'+metrics+
   '<p class="caption">Units are pairs of tags per side. Equality counts as fitting. In the gap between the thresholds the model makes no timing claim. The even and odd SM split is the main hypothesis. <a href="#warming">How the check works</a></p></details></div>'
}
function render(){
  const {q,n,s,meta,stored,times,how}=ref
  const result=simulation
  const cap=result?result.where:how
  const base=cap.baseline
  const rule=result?result.ranks[0].route:stored&&how.analytic==='unknown'?'miss':cap.analytic
  const data=result?result.values.map(w=>w.clock):null
  const getTick=r=>r==='unknown'?null:data?data[r==='fit'?0:1].ticks:stored?stored[r==='fit'?'hit':'miss']:null
  const d=getTick(base),c=getTick(rule)
  const gap=c!==null&&d!==null?ns(c)-ns(d):null
  const comment=gap===null?(result?'Unresolved':'Awaiting replay'):gap===0?'Same forecast':gap>0?'Longer with copies':'Shorter with copies'
  const timing=(name,kind,value,cls)=>metric(name,value===null?'—':us(ns(value)),route(kind)+(value===null?'':' · '+fmt(value)+' ticks'),cls)
  const body='<div class="compare">'+timing('Original D',base,d,'blue')+timing('With copies',rule,c,'teal')+
    metric('Change',gap===null?'—':sign(gap)+' ns',comment,gap!==null&&gap!==0?'orange':'')+'</div>'
  const numbers=(n*(1+q.arity))
  const why=cap.analytic==='fit'?'Even the largest possible footprint fits on either side.':
    cap.analytic==='miss'?'Both sides overflow even at their minimum assigned load.':
    result?(rule==='miss'?'The simulated placement makes both sides overflow.':rule==='fit'?'The order of accesses allows the home tags to survive.':'The order leaves a partially resident case open.'):
    stored?'The saved cold placement makes both sides overflow. Replay to inspect the split.':'Run both schedules to check the actual order of accesses in the model.'
  const a=cap.alternate,b=cap.consecutive
  const factor=cap.analytic==='fit'?cap.union:cap.floorSize
  const detail=cap.analytic==='fit'?'Maximum with copies':cap.analytic==='miss'?'Minimum with copies':'Lower bound with copies'
  const chart=[['Home tags',numbers,'blue'],[detail,factor,'teal']]
  if(result)chart.push(['Even SMs · cold',a.sizes[0],'teal'],['Odd SMs · cold',a.sizes[1],'teal'])
  const top=Math.max(units,...chart.map(x=>x[1]))*1.06
  const graph=chart.map(([title,x,clr])=>'<div class="capacity"><span>'+title+'</span><div class="meter"><i class="'+clr+'" style="width:'+100*x/top+'%"></i><em style="left:'+100*units/top+'%"></em></div><b>'+fmt(x)+' KiB</b></div>').join('')
  $('simresult').innerHTML=body+'<div class="graphbox">'+graph+'<div class="caption">Per partition · the vertical line marks '+fmt(units)+' KiB</div></div><p class="explain">'+why+'</p>'
  let note=result?('Computed locally in '+fmt(result.elapsed/1000,2)+' s · '+result.backend+' · '+(result.ordered?'strict event order':'batched local steps')+(stored?' · matched both saved tick counts':' · custom grid')):
    stored?'Saved simulation · replay to check it against the instruction path.':'Custom grid · use Run both schedules to compute fresh times.'
  $('live').textContent=note
  let observation='<p class="caption">'+panel(s)+' variant · '+fmt(n*1024)+' elements · '+q.arity+' input'+(q.arity>1?'s':'')+' · '+fmt(numbers/512,3)+' MiB in total · '+fmt(4*n*q.path.length)+' grants per schedule</p>'
  if(times){
    observation+=table(['B300','Shortest','Median','Longest','D error','Copies error'],['A','B'].map(b=>{
      const [l,m,h]=times[b]
      return tr(['Board '+b,us(l),us(m),us(h),us(Math.abs(ns(d)-m)),us(Math.abs(ns(c)-m))])
    }).join(''))
  }else observation+='<p class="caption">'+(stored?'This held-out grid has no hardware result here.':'No hardware reading for this grid.')+'</p>'
  $('hardware').innerHTML=observation+proof(result)
  $('trace').hidden=false
  let text='<p>'+q.path.length+' instructions per warp · '+q.cap+' resident blocks per SM at most · four warps per block. Loads appear in compiled order.</p>'
  text+=table(['Access','Instruction index','Pointer slot','Control field'],[...meta.pcs,meta.store].map((pc,i)=>tr([i===q.arity?'Store':'Load '+(i+1),pc,i===q.arity?'Output':meta.order[i],'0x'+q.path[pc][3].toString(16)])).join(''))
  if(result){
    text+='<p>Forcing every load to hit or miss gives the two service schedules. The cold schedule assigns '+a.counts.map(v=>fmt(v)).join(' and ')+' blocks to even and odd SMs. Grouping the first 74 SMs together instead assigns '+b.counts.map(v=>fmt(v)).join(' and ')+' blocks and yields “'+route(result.ranks[1].route)+'”.</p>'
    text+=table(['Read source','Ticks','Read packets','Peak sectors / SM','Last grant'],data.map((r,i)=>tr([i?'HBM':'L2',fmt(r.ticks),fmt(r.reads),r.peak,fmt(r.lastGrant)])).join(''))
    text+='<p>Block 0, warp 0. Times are model ticks from launch. Completion is the resource or dependency release recorded for this instruction.</p>'
    const names=['FP','Integer','Uniform','Convert','SFU','Exchange','Control','Other','Memory']
    text+=table(['Index','Operation','L2 issue','L2 end','HBM issue','HBM end'],q.path.map(([u,k],i)=>{
      const r=result.values.map(z=>z.trace[i])
      const name=['','Read','Write','Exit'][k]||names[u]
      return tr([i,name,r[0][1],r[0][2],r[1][1],r[1][2]],k===1||k===2?'memory':'')
    }).join(''))
  }else text+='<p>Replay to see the per-instruction times in block 0, warp 0.</p>'
  $('path').innerHTML=text
}
function start(){
  if(engine){cancel();render();$('live').textContent='Local replay stopped.';return}
  if(!ref)return
  const {q,stored}=ref,ordered=$('ordered').checked,reference=$('portable').checked
  const error=s=>{cancel();$('live').textContent='Replay failed. '+s}
  const pair=[],values=[null,null],begin=performance.now()
  engine=pair
  try{
    $('play').textContent='Stop replay'
    $('live').textContent='Simulating L2 hits and HBM reads…'
    for(const i of [0,1]){
      const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
      pair.push(worker)
      worker.onerror=ev=>{if(engine===pair)error(ev.message||'Check the module files.')}
      const mask=i?(1<<q.arity)-1:0
      worker.onmessage=({data:v})=>{
        if(engine!==pair)return
        if(v.error){error(v.error);return}
        try{
          if(v.ranks){
            const where=capacity(q,values[1])
            for(const [j,t]of v.ranks.entries()){
              const prior=where[j?'consecutive':'alternate']
              check(t.original===prior.route&&t.cold.join()===prior.counts.join(),'rank check')
              if(stored)check(t.route===t.original,'frozen classification changed')
            }
            simulation={values,where,ordered,ranks:v.ranks,elapsed:performance.now()-begin,
              backend:[...new Set(values.map(x=>x.engine))].join(' + ')}
            cancel();render()
            return
          }
          check(v.mask===mask&&v.trace.length===q.path.length,'incomplete schedule')
          values[i]=v
          if(!values[1-i]){
            $('live').textContent=(i?'HBM':'L2')+' replay complete · simulating the second schedule…'
            return
          }
          const where=capacity(q,values[1])
          if(stored){
            const [hit,miss]=values.map(u=>u.clock.ticks)
            check(hit===stored.hit&&miss===stored.miss,'saved schedule mismatch')
            for(const k of ['alternate','consecutive']){
              const s=where[k].route
              check(s!=='unknown'&&(s==='fit'?hit:miss)===stored.chosen,'placement mismatch')
            }
          }
          $('live').textContent='Checking the order of cache accesses…'
          const logs=values.map(x=>x.packets)
          worker.postMessage({q,logs},logs.map(x=>x.buffer))
        }catch(e){error(e.message)}
      }
      worker.postMessage({q,mask,ordered,reference})
    }
  }catch(e){error(e.message)}
}
function testing(){
  const hint=$('decision')
  try{
    const v={}
    for(const n of inputs){
      const el=$('v'+n)
      if(el.validity.badInput)throw Error('Check the timing numbers.')
      v[n]=el.value
    }
    const r=assess($('slow').value,$('fast').value,$('error').value,v)
    for(const e of document.querySelectorAll('[data-clock]'))e.setAttribute('aria-pressed',String(e.dataset.clock===r.slow+','+r.fast))
    const z=r.chosen
    for(const n of inputs){
      const el=$('v'+n)
      el.disabled=!z.n.includes(n)
      el.parentElement.classList.toggle('unused',el.disabled)
    }
    const status=z.separated?'Separated':'Overlap possible'
    const desc=r.ambiguousAtZero?'Even exact readings can overlap.':z.separated?'A common transcript is impossible.':'The error allowance reaches the cutoff.'
    const last=z.positive?(BigInt(z.exactRadius[0])*1000n-1n)/BigInt(z.exactRadius[1]):0n
    const threshold=z.positive?fmt(z.threshold,3)+' ns':'None'
    $('plan').innerHTML='<div class="compare">'+metric('Test '+(r.useFar?'B':'A')+' · FP16 addcmul',z.n.map(n=>fmt(n)).join(' / '),'Blocks per launch','blue')+
      metric('Exclusive error cutoff',threshold,z.positive?'Rounded for display':'No separating level','teal')+
      metric('Worst case',status,desc,z.separated?'green':'orange')+'</div>'+
      '<p class="caption">Clock ratio '+fmt(r.fast/r.slow,5)+' · '+(z.positive?'At 0.001 ns resolution, the largest safe error is '+fmt(Number(last)/1000,3)+' ns per reading.':'The same transcript can fit both models for the entire panel.')+'</p>'
    const series=[['Original D',z.d,'blue'],['With copies',z.copies,'teal']]
    const vals=series.flatMap(u=>u[1].bounds)
    if(z.complete)vals.push(z.contrast)
    const mn=Math.min(...vals,0),mx=Math.max(...vals,0),edge=0.048*(mx-mn)||1
    const pct=x=>100*(x-mn+edge)/(mx-mn+2*edge)
    const groups=series.map(([name,g,clr])=>{
      const [a,b]=g.bounds
      return '<div class="band"><div>'+name+'</div><div class="meter">'+
        '<i class="'+clr+'" style="left:'+pct(a)+'%;width:'+(pct(b)-pct(a))+'%"></i>'+
        '<em style="left:'+pct(0)+'%"></em>'+
        (z.complete?'<em class="observed" style="left:'+pct(z.contrast)+'%"></em>':'')+
        '</div><b>'+fmt(a,2)+' to '+fmt(b,2)+' ns</b></div>'
    }).join('')
    const formula=r.useFar?'(−8,001 T₁ + 16,191 T₈₁₉₁ − 8,190 T₁₆₁₉₂) / 16,191':'(T₈₁₉₁ − 8,002 T₁₆₁₉₂ + 8,001 T₁₆₁₉₃) / 8,002'
    $('bands').innerHTML='<div class="graphbox"><div class="formula">'+formula+'</div>'+groups+
      '<p class="caption">Allowed difference in ns · white line at zero'+(z.complete?' · orange line at '+fmt(z.contrast,3)+' ns':'')+'</p></div>'
    const remaining=z.n.filter(n=>!v[n]).length
    const suffix=z.complete?(z.d.accepts?(z.copies.accepts?'Both rules fit.':'Only the original D model fits.'):(z.copies.accepts?'Only the copies model fits.':'Neither rule fits.')):''
    const intro=illustration?'Simulated example · '+illustration+' · ':''
    hint.textContent=intro+(z.complete?'Weighted difference '+fmt(z.contrast,3)+' ns. '+suffix:
      'Enter '+remaining+' more '+(remaining===1?'timing':'timings')+' or choose an example. The grey field is outside this test.')
    hint.className=z.complete?(z.d.accepts===z.copies.accepts?'warning':'note'):'caption'
  }catch(e){
    $('plan').replaceChildren();$('bands').replaceChildren()
    for(const n of inputs){const el=$('v'+n);el.disabled=false;el.parentElement.classList.remove('unused')}
    hint.className='warning'
    hint.textContent=e.message
  }
}
function example(which){
  const s='f16-addcmul'
  for(const n of inputs){
    const t=query(s,n).stored
    $('v'+n).value=which==='reset'?'':which==='neither'?(n===16192?30000:ns(t.d)):ns(t[which])
  }
  illustration={reset:'',neither:'outlier',d:'original D',chosen:'copies'}[which]
  testing()
}
function changed(){
  const k=$('group').value,find=$('find').value.trim().toLowerCase()
  const choices=savedAll.filter(({s})=>(k==='all'||book.names[s].family===k)&&(s+' '+label(s)).toLowerCase().includes(find))
  const order=$('sort').value
  choices.sort((a,b)=>(order==='name'?0:order==='fast'?a.gap-b.gap:Math.abs(b.gap)-Math.abs(a.gap))||a.s.localeCompare(b.s))
  $('rows').innerHTML=choices.length?table(['Open simulation','Panel','Blocks','D · µs','Copies · µs','Δ ns'],choices.map(z=>tr([
    '<button class="link" data-go="'+z.s+','+z.n+'">'+label(z.s)+'</button>',panel(z.s),fmt(z.n),fmt(z.original/1000,3),
    fmt(z.modified/1000,3),'<b class="'+(z.gap<0?'teal':'orange')+'">'+sign(z.gap)+'</b>'])).join('')):'<p>No matches. Try a different operator or panel.</p>'
  $('count').textContent=fmt(choices.length)+' of 85 changes · '+choices.filter(z=>z.gap<0).length+' faster · select an operator to open it in the simulator.'
}
function listen(){
  $('op').innerHTML=['new','old'].map(f=>'<optgroup label="'+(f==='old'?'Earlier BF16':'Held-out variants')+'">'+
    Object.keys(book.names).filter(s=>book.names[s].family===f).sort().map(s=>option(s,label(s))).join('')+'</optgroup>').join('')
  $('op').onchange=()=>{
    const s=$('op').value
    const n=Number($('n').value),grid=ticks[book.names[s].path]
    const target=savedAll.find(x=>x.s===s)?.n
    setCase(s,grid[n]?n:target??Number(Object.keys(grid).at(-1)))
  }
  $('known').onchange=()=>{
    if(!$('known').value){$('n').value='';change();$('n').focus();return}
    $('n').value=$('known').value;change()
  }
  $('n').oninput=change
  $('n').onkeydown=e=>{if(e.key==='Enter'&&!$('play').disabled)start()}
  $('ordered').onchange=change
  $('portable').onchange=change
  $('play').onclick=start
  for(const el of document.querySelectorAll('[data-clock]'))el.onclick=()=>{
    const [a,b]=el.dataset.clock.split(',')
    $('slow').value=a;$('fast').value=b;testing()
  }
  for(const k of ['slow','fast','error'])$(k).oninput=testing
  for(const n of inputs)$('v'+n).oninput=()=>{illustration='';testing()}
  $('demoD').onclick=()=>example('d')
  $('demoC').onclick=()=>example('chosen')
  $('reject').onclick=()=>example('neither')
  $('reset').onclick=()=>example('reset')
  for(const k of ['sort','group','find'])$(k).oninput=changed
  document.addEventListener('click',event=>{
    const e=event.target.closest('[data-go]')
    if(!e)return
    const [s,n]=e.dataset.go.split(',')
    setCase(s,Number(n),!e.closest('#run'))
  })
  const nav=[...document.querySelectorAll('.rail a[href^="#"]')]
  function active(){
    const best=nav.filter(e=>$(e.hash.slice(1)).getBoundingClientRect().top<125).at(-1)||nav[0]
    for(const e of nav){
      if(e===best)e.setAttribute('aria-current','location')
      else e.removeAttribute('aria-current')
    }
  }
  addEventListener('scroll',active,{passive:true});active()
  setCase('f16-addcmul',16192)
  testing();changed()
}
async function init(){
  [book,ticks,events,changes]=await Promise.all(['programs','ticks','measured','changes'].map(get))
  verify()
  listen()
  $('status').textContent=''
}
init().catch(e=>{$('status').textContent='Unable to check the data. '+e.message;console.error(e)})
