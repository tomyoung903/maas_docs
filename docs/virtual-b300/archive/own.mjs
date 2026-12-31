const get=k=>document.getElementById('own-'+k)
const set=(k,v)=>{get(k).textContent=v}
const kernel=get('kernel'),size=get('size'),file=get('file'),answer=get('answer')
const fmt=n=>n.toLocaleString('en-US')
const names=['4 blocks per SM','One full wave','Last byte at capacity','One byte more','Next aligned size','Larger grid','Shift inputs','Largest grid']
const index=()=>8*Number(kernel.value)+Number(size.value)
let worker,bank
function halt(){
  worker?.terminate()
  worker=null
  get('stop').hidden=true
  get('run').disabled=!bank
  get('go').disabled=!file.files.length
}
function clear(){
  halt()
  answer.replaceChildren()
}
function selection(){
  clear()
  if(!bank)return
  const i=index(),r=bank.cases[i],p=bank.predictions[i]
  set('json',JSON.stringify(r.q,null,2))
  set('cuda',bank.source)
  set('running',p.launch.capacity+' blocks per SM in the model · '+fmt(p.work.warps)+' warps · '+p.clock.waves+' wave'+(p.clock.waves===1?'':'s')+'.')
}
function display(x,expected){
  const z=x.result
  const fields=[['Streaming',fmt(z.stream)+' ns'],['Local',fmt(z.local)+' ns'],['Instructions',fmt(z.issues)],
    ['Sector bytes',fmt(z.bytes)],['Blocks',fmt(x.work.blocks)],['Warps',fmt(x.work.warps)],['Waves',fmt(z.waves)],
    ['Warp programs',fmt(x.work.variants)]]
  if(expected){
    if(x.hash!==expected.sha256||z.stream!==expected.clock.stream||z.local!==expected.clock.local)throw Error('Saved prediction mismatch.')
    fields.push(['Registers / thread',expected.launch.registers],['Blocks / SM',expected.launch.capacity],['Deepest bank queue',expected.work.depth])
  }
  const dl=document.createElement('dl')
  for(const [key,val]of fields){
    const a=document.createElement('dt'),b=document.createElement('dd')
    a.textContent=key;b.textContent=val;dl.append(a,b)
  }
  const digest=document.createElement('code');digest.className='hash';digest.textContent=x.hash
  answer.replaceChildren(dl,digest)
  set('running',x.engine+' · '+(expected?'Both clocks match the frozen predictions.':'Local file evaluated. Program SHA-256 below.'))
}
function fail(s){
  halt();answer.replaceChildren()
  set('running','No prediction. '+s)
}
async function start(upload){
  clear()
  get('run').disabled=get('go').disabled=true
  get('stop').hidden=false;set('running','Resolving both clocks…')
  try{
    const next=new Worker(new URL('./local-input.mjs',import.meta.url),{type:'module'})
    worker=next
    const expected=upload?null:bank.predictions[index()]
    next.onerror=e=>{if(worker===next)fail(e.message||'Please try the CPU tool.')}
    next.onmessage=({data:x})=>{
      if(worker!==next)return
      if(x.error)return fail(x.error)
      if(x.progress!=null){set('running','Running both clocks · '+Math.round(100*x.progress)+'%');return}
      halt()
      try{display(x,expected)}catch(e){fail(e.message)}
    }
    if(upload&&(!file.files[0]||file.files[0].size>4*1024*1024))return fail('Choose one text program up to 4 MiB.')
    const text=upload?await file.files[0].text():bank.programs[index()]
    if(worker===next)next.postMessage(text)
  }catch(e){fail(e.message)}
}
async function init(){
  halt()
  file.onchange=()=>{clear();set('running',file.files.length?'Ready to run a local file.':'Choose an example or a file.')}
  get('go').onclick=()=>start(true)
  get('stop').onclick=()=>{clear();set('running','Replay cancelled.')}
  const r=await fetch('./examples.json')
  if(!r.ok)throw Error('Examples unavailable. HTTP '+r.status)
  const x=await r.json()
  if([x.predictions,x.cases,x.programs].some(z=>z.length!==96)||x.cases.some((z,i)=>z.id!==i||z.q.function!==x.predictions[i].launch.function))throw Error('Incomplete example set.')
  bank=x
  for(let j=0;j<12;j++)kernel.add(new Option(x.cases[j*8].q.function,j))
  for(const [j,name]of names.entries())size.add(new Option(name,j))
  kernel.onchange=size.onchange=selection
  get('run').onclick=()=>start(false)
  if(!worker)selection()
}
init().catch(e=>{if(!worker)fail(e.message)})
