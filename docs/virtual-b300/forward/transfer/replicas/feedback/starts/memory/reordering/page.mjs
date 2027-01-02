import {readPanel} from './trace.mjs'
import {ns,group,summarize,sum,readSamples,ticket,assess} from './engine.mjs'

const $=id=>document.getElementById(id)
const fmt=(x,n=0)=>x.toLocaleString('en-US',{maximumFractionDigits:n})
const signed=x=>x<0?'−'+fmt(-x):fmt(x)
const text=(key,s)=>{$(key).textContent=s}
const html=(key,s)=>{$(key).innerHTML=s}
const rowsTable=(heads,rows)=>'<table><thead><tr>'+heads.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(a=>'<tr><th scope="row">'+a[0]+'</th>'+a.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const pretty={
  at_sum:'ATen · Sum',at_softmax:'ATen · Softmax',at_layernorm:'ATen · LayerNorm',
  v_rms8:'vLLM · RMSNorm with static quantization',v_dynamic8:'vLLM · Dynamic quantization',
  v_rmsdyn8:'vLLM · RMSNorm with dynamic quantization',v_rms:'vLLM · RMSNorm',
  fi_swiglu:'FlashInfer · SwiGLU',fi_rms:'FlashInfer · RMSNorm',fi_merge:'FlashInfer · Merge',
  v_mla_cache:'vLLM · MLA cache',v_cache:'vLLM · KV cache',v_sigroute:'vLLM · Sigmoid routing'
}
const title=t=>pretty[t]||({at:'ATen',fi:'FlashInfer',v:'vLLM'}[t.split('_')[0]]+' · '+t.split('_').slice(1).join(' '))
const base=r=>title(r.op)+' · '+fmt(r.rows)+' rows'
const options=()=>({rate:$('rate').value,comparison:$('compare').value,pad:Number($('pad').value)})
const tones=['#86bafa','#62d1bd','#f2b47c','#bdacf7']
const meter=(name,v,max,ink,label,mark=null,min=0)=>'<div class="metric"><span>'+name+'</span><div class="track"><span style="--ink:'+ink+';left:'+100*(Math.min(v,0)-min)/(max-min)+'%;width:'+Math.min(100,100*Math.abs(v)/(max-min))+'%"></span>'+
   (min<0?'<i class="zero" style="left:'+100*(-min)/(max-min)+'%"></i>':'')+(mark===null?'':'<i style="left:'+100*(mark-min)/(max-min)+'%"></i>')+'</div><strong>'+label+'</strong></div>'
const plus=(n,units=' ns')=>signed(n)+units
const noteGroup={control:'LayerNorm control',direct:'reconstructed access pattern',proxy:'approximate access pattern'}
const kinds=['','Issue port','Execution unit','Store lane']
let study,rows,r,job=null,ordered=[]
const checked=new Map()

function compare(){
  const opt=options(),v=assess(r,opt),b=readSamples(r)
  const cap=v.cap+2*opt.pad
  const top=Math.max(1,v.upper+2*opt.pad,...v.b),min=Math.min(0,v.b[0])
  text('which',base(r)+' · '+r.op+' · '+noteGroup[r.group])
  html('plot',[
    meter('Cold time',v.upper,top,tones[0],plus(v.upper),null,min),
    meter('Warm minimum',v.lower,top,tones[3],plus(v.lower),null,min),
    meter('Largest change¹',cap,top,tones[1],plus(cap),v.b[0],min),
    meter('Observed minimum',v.b[0],top,tones[2],plus(v.b[0]),null,min)
  ].join(''))
  const answer=v.miss?'<b class="highlight">At least '+plus(v.margin)+' short.</b> No warm order under these assumptions can reach the observed minimum.':
    '<b class="good">Still possible by this test.</b> The upper bound reaches the minimum. We have no guarantee that a schedule can attain it.'
  html('decision',answer+'<br>'+fmt(v.upper)+' − '+fmt(v.lower)+(opt.pad?' + '+fmt(opt.pad*2):'')+' = <b>'+plus(cap)+'</b> allowed. The measured change ranges from '+plus(v.b[0])+' to '+plus(v.b[2])+'.')
  text('roundNote','¹ Includes '+(2*opt.pad)+' ns total slack. '+(v.b[0]>=0?'The dashed line marks the observed minimum. ':'The solid line marks zero. The minimum is negative, so these two sample ranges overlap. ')+
    'The median '+(opt.comparison==='effect'?'of the cold samples minus the median warm time is ':'of the paired changes is ')+plus(v.b[1])+'.')
  html('samples',rowsTable(['Round','Warm (ns)','Cold (ns)','Change (ns)'],r.samples.map(([w,c],i)=>[
    i?i+1:'1 · omitted',fmt(w),fmt(c),signed(c-w)]))+'<p class="muted">Retained warm median '+plus(b.warm[1])+' · cold median '+plus(b.cold[1])+'</p>')
}
function explain(){
  const j=Number($('waveNo').value),w=r.waves[j],s=ticket(w)
  const [value,core,k,slot,h,q,vol,d]=s
  const charge=Math.ceil(vol/d)
  text('resource',kinds[k]+' '+slot+(k===3?' across the chip':' on model SM '+core)+' · '+fmt(w[2])+' warp instructions in this wave')
  const items=[['Earliest start',h],['Exclusive work',charge],['Time left',q]]
  const paint=i=>'style="--ink:'+tones[i]+';flex:'+items[i][1]+'"'
  html('interval','<div class="segments">'+items.map(([name,num],i)=>num?'<span '+paint(i)+'></span>':'').join('')+'</div><div class="keys">'+
    items.map(([name,num],i)=>'<span style="--ink:'+tones[i]+'">'+name+' '+fmt(num)+'</span>').join('')+'</div>')
  html('equation',fmt(h)+' + '+(d===1?fmt(vol):'⌈'+fmt(vol)+' / '+d+'⌉')+' + '+fmt(q)+' = <b>'+fmt(value)+' ticks</b><br><span>'+
    (k===3?fmt(vol/2032)+' store sectors in this interval. ':k===1?fmt(vol)+' issues on this port. ':'The unit must process at least '+fmt(vol)+' ticks of work. ')+
    'This wave uses '+w[1]+(w[1]===1?' SM.':' SMs.')+'</span>')
  const tot=r.bounds.at(-1)
  text('waveSum',(r.waves.length===1?'This wave requires at least ':'All '+r.waves.length+' waves require at least ')+fmt(tot)+' ticks, or '+fmt(ns(tot))+' ns at 2,032 MHz. '+(options().rate==='free'?'The zero-time comparison above intentionally removes this requirement.':options().rate==='loose'?'At 2,400 MHz this becomes '+fmt(ns(tot,2400))+' ns.':''))
  html('cuts',rowsTable(['Resource','Index','Earliest','Work¹','Time left','Ticks'],[13,21,29].map((i,l)=>{
    const [t,c,k,slot,h,q,a,d]=w.slice(i,i+8)
    return [kinds[l+1],t?(k===3?'':'SM '+c+' · ')+slot:'—',fmt(h),fmt(Math.ceil(a/d)),fmt(q),fmt(t)]
  }))+'<p class="muted">¹ Work rounded up to a whole tick after totaling this resource. The longest dependency path takes '+fmt(w[12])+' ticks.</p>')
}

function recorded(){
  const z=checked.get(r.id)
  $('run').disabled=Boolean(job)
  text('run',job?'Checking the stream…':z?'Check this stream again':'Check the instruction and address stream')
  if(!z){text('check',job?'Reconstructing every wave for '+base(r)+'…':'Ready to check '+base(r)+' from the recorded addresses.');return}
  html('check','<b class="good">Verified '+fmt(z.floor)+' ticks '+(z.waves===1?'in one wave':'across '+z.waves+' waves')+'.</b> The checker traced '+fmt(z.issues)+' warp instructions, including '+fmt(z.ops)+' memory operations. '+fmt(z.tags)+' distinct tags fit within the 1,036,288-tag limit.'+
    (z.unique?'<br>'+fmt(z.stores)+' store requests reached '+fmt(z.unique)+' distinct sectors. '+(z.low===z.high?'Each sector received '+fmt(z.low)+(z.low===1?' request.':' requests.'):'Counts ranged from '+fmt(z.low)+' to '+fmt(z.high)+' requests per sector.')+' '+(z.multiple?fmt(z.multiple)+' sectors had multiple issuing warps.':'Each sector had one issuing warp.'):''))
}
function reconstruct(){
  if(job)return
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  job=worker
  function finish(value,error){
    if(job!==worker)return
    worker.terminate();job=null
    if(value)checked.set(r.id,value)
    recorded()
    if(error)text('check','Could not verify this input. '+error)
  }
  worker.onmessage=({data})=>finish(data.result,data.message)
  worker.onerror=e=>finish(null,e.message||'Download the checker to run it locally.')
  worker.postMessage({row:r,chunk:study.chunks[r.packet[0]]})
  text('check','Reconstructing every wave for '+base(r)+'…')
  $('run').disabled=true;text('run','Checking the stream…')
}
function ordering(){
  const [c,w,p,q]=r.times
  text('orderTitle',base(r))
  html('waterfall','<span>Service change − order change = original slowdown</span><br>'+signed(c-p)+' − ('+signed(w-p)+') = <b>'+plus(c-w,' ticks')+'</b>')
  html('replay',rowsTable(['Warm order','Warm ticks','Warm time (ns)','Change (ns)'],[w,p,q].map((v,i)=>[
    ['Ordinary','Replay cold order','Strict replay'][i],fmt(v),fmt(ns(v)),signed(ns(c)-ns(v))])))
  const delta=ns(c)-ns(p)
  text('sign','Cold time is '+plus(ns(c))+'. '+(w>c?'The modeled warm run finished later because the order change outweighed the saving on memory service. ':w>p?'The ordinary order gives back some of the service saving. ':w<p?'The ordinary warm order finishes even sooner than the replay. ':'The ordinary and replayed warm calls finish at the same tick. ')+
    'Replaying the cold order gives a '+plus(delta)+' change. The measured difference of medians is '+plus(r.effect[1])+'.')
}
function details(){
  if(!$('list').open)return
  const pick=$('show').value
  const a=ordered.filter(({v})=>pick==='all'||v.miss===(pick==='fail'))
  html('details',a.length?rowsTable(['Operator','Rows','Allowed (ns)','Minimum (ns)','Shortfall (ns)'],a.map(({row,v})=>[
    '<button type="button" data-id="'+row.id+'" aria-label="Inspect '+row.op+' '+row.rows+' rows">'+row.op+' ↗</button>',
    fmt(row.rows),signed(v.cap+2*options().pad),signed(v.b[0]),v.miss?'<span class="highlight">'+fmt(v.margin)+'</span>':'Open'
  ])):'<p>No inputs in this selection.</p>')
}
function panel(){
  const opt=options(),key=$('scope').value
  const a=group(rows,key==='current'?r.op:key)
  text('assumptions',(key==='current'?title(r.op)+' · ':'')+['rate','compare','pad'].map(k=>$(k).selectedOptions[0].text).join(' · ')+' per endpoint')
  const s=summarize(a,opt)
  const lines=['Average load','Busiest resource','Add dependencies','Add time windows']
  html('curve',lines.map((name,i)=>{
    const f=summarize(a,{...opt,method:9+i}).miss
    return meter(name,f,s.n,tones[i],f+' of '+s.n)
  }).join(''))
  html('aggregate','<b>'+s.miss+' of '+s.n+' inputs fail this test.</b> '+(s.error?'The lower bound on mean absolute error is about '+fmt(s.error/s.n,3)+' ns under the selected assumptions.':'The one-sided bound gives no positive minimum error here.')+
    (opt.rate==='free'?' All four rows are identical because warm time is set to zero.':' Other constraints could rule out more schedules.'))
  ordered=a.map(row=>({row,v:assess(row,opt)})).sort((a,b)=>b.v.margin-a.v.margin||a.row.id.localeCompare(b.row.id))
  details()
}
function traffic(){
  const a=rows.find(x=>x.id===$('quantSize').value)
  const bytes=32*a.stores,latest=readSamples(a).warm[2],time=latest+32
  const cap=Math.floor(time*Math.round(100*Number($('bus').value))/100)
  const unpaid=Math.max(0,a.stores-Math.floor(cap/32))
  html('bytes',fmt(a.stores)+' × 32 B = <b>'+fmt(bytes)+' B</b><br><span>'+fmt(time)+' ns × '+fmt(Number($('bus').value),2)+' B/ns allows '+fmt(cap)+' whole bytes</span>')
  text('deficit','The largest warm time is '+plus(latest)+'. '+(unpaid?'At least '+fmt(unpaid)+' sector requests cannot each consume a separate transfer in the interval.':'The bandwidth ceiling alone cannot exclude a full transfer per request at this size.'))
}

function controls(){
  compare();explain();panel()
}
function select(id,move=false){
  if(job){job.terminate();job=null}
  r=rows.find(v=>v.id===id)
  $('operator').value=r.op
  const same=rows.filter(t=>t.op===r.op).sort((x,y)=>x.rows-y.rows)
  $('size').replaceChildren(...same.map(t=>new Option(fmt(t.rows),t.id)))
  $('size').value=r.id
  $('examples').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===r.id)))
  $('waveNo').replaceChildren(...r.waves.map((w,j)=>new Option('Wave '+(j+1)+' of '+r.waves.length+' · '+fmt(ticket(w)[0])+' ticks',String(j))))
  controls();ordering();recorded()
  if(move){
    $('try').scrollIntoView({block:'start'})
    $('operator').focus({preventScroll:true})
  }
}
async function main(){
  const response=await fetch(new URL('./panel.json',import.meta.url))
  if(!response.ok)throw Error('Panel HTTP '+response.status)
  study=await readPanel(await response.arrayBuffer())
  rows=study.cases
  const ops=[...new Set(rows.map(x=>x.op))].sort((a,b)=>title(a).localeCompare(title(b)))
  $('operator').replaceChildren(...ops.map(t=>new Option(title(t),t)))
  $('quantSize').replaceChildren(...rows.filter(x=>x.op==='v_rms8').sort((a,b)=>a.rows-b.rows).map(x=>new Option(fmt(x.rows)+' rows',x.id)))
  $('quantSize').value='47-6048'
  $('operator').onchange=()=>select(rows.find(y=>y.op===$('operator').value&&y.rows===r.rows)?.id||rows.find(y=>y.op===$('operator').value).id)
  $('size').onchange=()=>select($('size').value)
  $('examples').onclick=e=>{if(e.target.dataset.id)select(e.target.dataset.id)}
  $('details').onclick=e=>{if(e.target.dataset.id)select(e.target.dataset.id,true)}
  $('inspectRms').onclick=()=>select($('quantSize').value,true)
  for(const key of ['rate','pad','compare'])$(key).onchange=controls
  for(const key of ['quantSize','bus'])$(key).onchange=traffic
  $('waveNo').onchange=explain
  $('scope').onchange=panel
  $('show').onchange=details
  $('list').ontoggle=details
  $('run').onclick=()=>{try{reconstruct()}catch(e){if(job)job.terminate();job=null;recorded();text('check','Could not start verification. '+e.message)}}
  select('50-6048');traffic()
  for(const k of ['single','witness','allCases','fixed','traffic'])$(k).hidden=false
  $('status').hidden=true
}
main().catch(e=>{text('status','The interactive comparison failed its checks. '+e.message+' Both downloads are still available.')})
