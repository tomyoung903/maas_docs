import {parseMachine,selection,decode,execute,differences} from './sector-machine.mjs'
const el=id=>document.getElementById(id)
function node(p,tag,text,cls){
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  p.append(n)
  return n
}
const num=x=>x.toLocaleString('en-US'),us=x=>(x/1000).toFixed(3)+' µs'
const change=x=>(x>0?'+':'')+num(x)+(Math.abs(x)===1?' tick':' ticks')
const label={at:'PyTorch',fi:'FlashInfer',v:'vLLM'}
const names={
  rms:'RMSNorm',add:'add',mul:'multiply',tanhgelu:'GELU (tanh)',gelu:'GELU (erf)',logsoftmax:'log softmax',softmax:'softmax',
  swiglu:'SwiGLU',geglu:'GeGLU',tanhglu:'tanh gate',rms8:'RMSNorm + FP8',swiglu8:'SwiGLU + FP8',
  rmsdyn8:'RMSNorm + dynamic FP8',dynamic8:'dynamic FP8',fp8:'static FP8',block8:'block FP8',int8:'int8',
  dynamic_int8:'dynamic int8',block_int8:'block int8',merge:'merge states',silu:'SiLU',rope:'RoPE',
  cache:'cache write',combine:'combine',swiglublock8:'SwiGLU + block FP8',rmsblock8:'RMSNorm + block FP8'
}
function display(m){
  const [lib,...rest]=m.op.split('_'),name=rest.join('_')
  return label[lib]+' '+(names[name]||name)+' · '+num(m.t)+' × '+num(m.d)+' · #'+m.case
}
const rules={
  pending:'Requests for the same read-only sector can share a transfer while it is in flight. A later request starts a new transfer once the old one finishes.',
  keep:'A read-only sector travels once. A request for it either waits for the first transfer or uses the completed result.',
  warm:'All read-only sectors start on the chip. The load still occupies the local memory unit. Only writes and reads of sectors that are also written use the link.'
}
function chart(r,text,high){
  const p=el('sectorBars')
  const header=node(p,'div',null,'return-caption')
  node(header,'span',text)
  node(header,'b',num(r.ticks)+' ticks · '+us(r.ns))
  const canvas=node(p,'canvas')
  canvas.width=1680
  canvas.height=90
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',text+' takes '+num(r.ticks)+' ticks, with '+num(r.tail)+' after the last issue across waves. '+r.series.map((z,i)=>'Wave '+(i+1)+' starts at '+z.start+', lasts '+z.duration+' ticks and has '+(z.firstStore==null?'no writes.':'its first store at tick '+(z.start+z.firstStore)+'.')).join(' '))
  const c=canvas.getContext('2d'),x=t=>t*canvas.width/high,h=canvas.height/r.lanes
  c.fillStyle='#e5e8e6'
  c.fillRect(0,0,x(r.ticks),canvas.height)
  for(const [start,end,lane,store]of r.stream){
    c.fillStyle=store?'#bd6827':'#117c73'
    c.fillRect(x(start),lane*h,Math.max(.6,x(end-start)),h)
  }
  for(const z of r.series){
    const at=x(z.start+z.last+1)
    c.fillStyle='#ffffff'
    if(z.start)c.fillRect(x(z.start)-2,0,5,canvas.height)
    c.fillRect(at-4,0,8,canvas.height)
    c.fillStyle='#1e2525'
    c.fillRect(at-2,0,4,canvas.height)
  }
}
function render(program,map,policy,striped){
  const a=execute(program,map,'all',striped)
  const b=execute(program,map,policy,striped)
  const c=execute(program,map,policy,striped,a.log)
  const {count,warps,first}=differences(a,b)
  const labels=['All requests · original order','Selected rule · reschedule','Selected rule · keep original order']
  el('sectorBars').replaceChildren()
  el('sectorCounts').replaceChildren()
  const high=Math.max(a.ticks,b.ticks,c.ticks)*1.012
  for(const [i,r]of [a,b,c].entries()){
    chart(r,labels[i],high)
    const tr=node(el('sectorCounts'),'tr')
    node(tr,'td',['All','Reschedule','Fixed'][i])
    for(const n of [r.sent,r.same,r.joining,r.hits,r.tail])node(tr,'td',num(n))
  }
  const x=b.ticks-a.ticks,y=c.ticks-a.ticks
  el('sectorDelta').textContent=change(x)
  el('sectorFixed').textContent=change(y)
  el('sectorExplain').textContent=(striped?'Each horizontal strip is one of 30 virtual lanes. ':'One pooled memory queue. ')+
    'White lines separate waves. Time runs from zero to '+num(Math.round(high))+' ticks on all three charts.'
  el('sectorStory').textContent='The selected rule sends '+num(b.sent)+' of '+num(a.sent)+' requested sectors to the link. '+
     'Time spent draining after issue changes by '+change(b.tail-a.tail)+'. '+
     (x!==y?'Rescheduling changes the duration by '+change(b.ticks-c.ticks)+' relative to keeping the original order.':'Both schedules finish together.')+
     (c.idle?' Keeping the original order skips '+num(c.idle)+' ticks when other work could issue.':'')
  const loc=([wi,g,u,pc,t])=>'wave '+(wi+1)+', group '+g+', warp '+u+', instruction '+pc+' at tick '+num(t)
  el('sectorChoice').textContent=first?
    'At grant '+num(first[0]+1)+', the original run chooses '+loc(first[1])+'. The new run chooses '+loc(first[2])+'. '+
    'Of '+num(a.log.length)+' positions, '+num(warps)+' switch warp or group. Another '+num(count-warps)+' keep the same warp but change instruction.':
    'Both runs grant all '+num(a.log.length)+' instructions in the same order. Their issue times can still differ.'
  el('sectorRule').textContent=rules[policy]
  el('sectorStatus').textContent=num(a.log.length)+' decisions per run'
  el('sectorBody').hidden=false
}
async function data(file,how='json'){
  const r=await fetch(new URL(file,import.meta.url))
  if(!r.ok)throw Error(file+' unavailable')
  return r[how]()
}
async function launch(){
  const choice=el('sectorCase'),link=el('sectorLanes')
  const buttons=[...el('sectorModes').querySelectorAll('button')]
  const status=el('sectorStatus'),failure=el('sectorFail')
  function warn(e){
    failure.hidden=false
    failure.textContent='Replay failed. '+e.message+'. The offline package contains the same program.'
    status.textContent='Unavailable'
  }
  try{
    const [catalog,source,input]=await Promise.all([data('sector-catalog.json'),data('chip-joint.txt','text'),data('sector-input.bin','arrayBuffer')])
    const desc=parseMachine(source),archive=new Uint8Array(input)
    if(catalog.length!==desc.length||desc.length!==49)throw Error('Incomplete catalog')
    for(const [i,row]of catalog.entries()){
      const option=node(choice,'option',display(row))
      option.value=i
      option.selected=row.case===63
    }
    let selected='warm',request=0,memo,observations
    async function refresh(){
      const key=++request,i=Number(choice.value),id=(link.value==='2'?49:0)+i
      failure.hidden=true
      status.textContent='Replaying…'
      el('sectorActual').textContent='…'
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.read===selected)))
      try{
        if(!memo||memo.id!==id){
          const chunk=selection(archive,id)
          const stream=new Blob([chunk]).stream().pipeThrough(new DecompressionStream('gzip'))
          const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
          if(request!==key)return
          memo={id,map:decode(bytes)}
        }
        if(request!==key)return
        render(desc[i],memo.map,selected,link.value!=='0')
      }catch(e){
        if(key===request){el('sectorBody').hidden=true;warn(e)}
        return
      }
      try{
        observations??=data('sector-samples.json')
        const rows=await observations
        if(key!==request)return
        const vals=rows[i].samples.slice().sort((a,b)=>a-b)
        if(rows[i].case!==catalog[i].case||!vals.length)throw Error('No matching measurement')
        el('sectorActual').textContent=us((vals[Math.floor((vals.length-1)/2)]+vals[Math.floor(vals.length/2)])/2)
        el('sectorActual').title='Median of '+vals.length+' measurements'
      }catch{
        if(key===request)el('sectorActual').textContent='Unavailable'
        observations=null
      }
    }
    for(const f of [choice,link]){f.disabled=false;f.addEventListener('change',refresh)}
    for(const b of buttons){
      b.disabled=false
      b.addEventListener('click',()=>{selected=b.dataset.read;refresh()})
    }
    await refresh()
  }catch(e){warn(e)}
}
if('IntersectionObserver' in window){
  const watch=new IntersectionObserver(rows=>{
    if(rows.some(e=>e.isIntersecting)){watch.disconnect();launch()}
  },{rootMargin:'520px'})
  watch.observe(el('sectorTitle'))
}else launch()
