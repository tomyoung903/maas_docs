// The worker returns only a schedule. All trial handling stays here.
const el=id=>document.getElementById('split'+id)
const fmt=n=>n.toLocaleString('en-US')
const ns=n=>fmt(n)+' ns'
const med=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)]
export function splitView(items){
  if(items.length!==4)throw Error('Expected four split attention graphs')
  const buttons=[...el('Cases').querySelectorAll('button')]
  const sample=el('Sample')
  const prev=sample.value
  sample.replaceChildren()
  sample.add(new Option('Median per column','-1'))
  for(let j=0;j<21;j++)sample.add(new Option('Trial '+(j+1),String(j)))
  sample.value=prev||'-1'
  let selected=0
  function show(k){
    selected=k
    const p=items[k],j=+sample.value
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)))
    if(p.trials.length!==21||p.trials.some(([a,b,c,d],i)=>a+b+c!==d||p.samples[i]!==d)||p.y!==med(p.samples))
      throw Error('Graph time does not match the three components')
    const ms=[p.stages[0].ns,0,p.stages[1].ns,p.ns]
    const bs=j<0?ms.map((_,i)=>med(p.trials.map(t=>t[i]))):p.trials[j]
    const best=Math.min(...p.trials.map(([,b,,d])=>Math.abs((p.ns+b)/d-1)))
    const limit=Math.max(p.ns,...p.samples)
    for(let i=0;i<4;i++){
      el('Pred'+i).textContent=fmt(ms[i])
      el('Obs'+i).textContent=fmt(bs[i])
      const delta=ms[i]-bs[i]
      el('Diff'+i).textContent=(delta>0?'+':'')+fmt(delta)
    }
    // Use unrounded stage proportions. Only actual trials have exact
    // measured partitions. Medians are shown in the table independently.
    const q=j<0?p.trials.find(t=>t[3]===p.y):p.trials[j]
    for(let i=0;i<3;i++){
      const ticks=i===1?0:p.stages[i?1:0].ticks
      el('Bar'+i).style.width=100*ticks/p.ticks*p.ns/limit+'%'
      el('Ref'+i).style.width=100*q[i]/limit+'%'
    }
    el('Observed').textContent=(j<0?'B300 · trial '+(1+p.trials.indexOf(q))+' at the median':'B300 · trial '+(1+j))
    el('Actual').textContent=ns(q[3])
    el('Time').textContent=ns(p.ns)
    el('Status').textContent=(p.mode==='stream'?'Stream':'Local')+' · '+p.t+' tokens · '+p.d/128+' heads'
    el('Note').textContent='The model is '+ns(Math.abs(ms[3]-bs[3]))+(ms[3]>bs[3]?' slower':' faster')+
      (j<0?' than the median.':' than this trial.')+' Even if we supply the exact gap for each of these 21 trials after prediction, the smallest absolute error is '+(100*best).toFixed(2)+'%.'
    el('Caption').textContent=j<0?'Each column uses its own median. The lower bar shows one real run with the median total.':'This row uses the same trial for all four times.'
  }
  buttons.forEach((b,i)=>{b.disabled=false;b.onclick=()=>show(i)})
  sample.onchange=()=>show(selected)
  sample.disabled=false
  show(Math.max(0,buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')))
  el('Figures').hidden=false
}
