import {windowOf,frame} from './phase.mjs'
const el=k=>document.getElementById('ph'+k)
const num=n=>n.toLocaleString('en-US')
const put=(id,s)=>{el(id).textContent=s}
const tag=(name,cls,value='')=>{const node=document.createElement(name);node.className=cls;node.textContent=value;return node}
const label=o=>'Warp '+o[0]+' · '+(o[7]?num(o[7])+' B':o[6]?'announce':o[5]?'arrive':'expect')
const desc=x=>num(x.pending)+' '+(x.pending===1?'arrival':'arrivals')+' pending · '+num(x.bytes)+' B'
let data,row,axis
function select(){
  const id=el('Launch').value
  row=data.samples[id]
  axis=windowOf(row)
  const {lo,hi,first,submitted,complete}=axis
  const slider=el('Tick')
  slider.min=lo;slider.max=hi;slider.value=first
  const nodes=el('Chart')
  nodes.replaceChildren()
  const range=t=>(100*(t-lo)/(hi-lo))+'%'
  for(const o of row.ops){
    const line=tag('div','ph-line')
    const bar=tag('span','ph-bar')
    bar.style.left=range(o[8])
    bar.style.width=(100*(o[9]-o[8])/(hi-lo))+'%'
    const track=tag('div','ph-track')
    track.append(bar)
    const left=tag('span','',label(o))
    const time=tag('span','ph-end',num(o[9]))
    line.title=label(o)+' · '+num(o[8])+' → '+num(o[9])
    line.append(left,track,time)
    nodes.append(line)
  }
  const items=el('Jump')
  items.replaceChildren()
  function jump(title,t){
    const b=tag('button','',title+' · '+num(t))
    b.type='button'
    b.addEventListener('click',()=>{slider.value=t;render()})
    b.dataset.tick=t
    items.append(b)
  }
  jump('Last issue',submitted)
  for(const test of row.tests)jump(test[0]==='Twait'?'Wait':'Poll',test[3])
  if(!row.tests.some(t=>t[3]===complete))jump('Last completion',complete)
  const rec=data.runs[0].rows.find(r=>r.id===Number(id))
  const [worker,addr,generation]=row.key
  put('Key','Worker '+worker+' · barrier '+num(addr)+' · generation '+generation+'. Across this launch, '+num(rec.premature)+' of '+num(rec.retries)+' failed polls occur after the final submission for their generation.')
  render()
}
function render(){
  const t=Number(el('Tick').value)
  const {lo,hi,complete}=axis
  const {issued,settled,flight,tests}=frame(row,t)
  put('Clock',num(t))
  el('Chart').style.setProperty('--ph-t',100*(t-lo)/(hi-lo)+'%')
  let i=0
  for(const item of el('Chart').children){
    const o=row.ops[i++]
    item.classList.toggle('ph-queued',t<o[8])
    item.classList.toggle('ph-done',t>=o[9])
  }
  put('State',settled.open?'Ready':(flight?num(flight)+' in flight':'Waiting'))
  put('Early',issued.open?'Ready':'Waiting')
  put('Real',settled.open?'Ready':'Waiting')
  put('Debt',desc(issued))
  put('Owed',desc(settled))
  el('Early').classList.toggle('ph-false',issued.open&&!settled.open)
  let msg=''
  for(const [op,warp,,,ok]of tests)msg+='Warp '+warp+(op==='Twait'?' waits and resumes. ':ok?' polls and succeeds. ':' polls and must wait. ')
  if(settled.open)msg+='Both counts reached zero at tick '+num(complete)+'.'
  else if(issued.open)msg+='Counting at issue would release the barrier '+num(complete-t)+(complete-t===1?' tick':' ticks')+' early at this point.'
  else if(issued.bytes<0)msg+='The issue column counts a credit before its announcement. The arrival is still pending.'
  else msg+=num(settled.done)+' of '+num(row.ops.length)+' effects have completed. The final effect is due at tick '+num(complete)+'.'
  put('Note',msg)
  for(const b of el('Jump').children)b.setAttribute('aria-pressed',String(t===Number(b.dataset.tick)))
  el('Chart').setAttribute('aria-label',num(flight)+' in flight, '+num(settled.done)+' complete. Each row shows a warp and operation with its completion tick.')
}
try{
  const r=await fetch(new URL('./phase-audit.json',import.meta.url))
  if(!r.ok)throw Error()
  data=await r.json()
  select()
  el('Launch').addEventListener('change',select)
  el('Tick').addEventListener('input',render)
}catch{
  put('State','Replay unavailable')
  put('Note','The offline archive includes these examples and their source programs.')
}
