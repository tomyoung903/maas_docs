const pick=id=>document.getElementById('f-'+id)
const int=n=>n.toLocaleString('en-US')
const us=n=>(n/1000).toFixed(3)
const change=(a,b)=>((b>a?'+':'')+((b/a-1)*100).toFixed(1))+'%'
export const alternatives={
  SWB:"Wait for the whole wave",
  stream:"Grouped · shared link",
  local:"Grouped · local service",
  SCR:"Cyclic order · refill",
  SCB:"Cyclic order · wait",
  LWR:"Local service · refill",
  LWB:"Local service · wait",
  LCR:"Local · cyclic order · refill",
  LCB:"Local · cyclic order · wait"
}
export const heads=Array.from({length:12},(_,i)=>18+i*4)
export const groups=['one','inside','two']
const guard=k=>{if(!k)throw new Error('Invalid forecast')}
export function validate(data){
  const words=['SWR',...Object.keys(alternatives)]
  const {rows}=data
  guard(rows.length===108&&data.model==='ede45c2a1910ebdae125d3a620ece2586588bbd2c33527697e4ac26f0c55300c')
  for(const q of ['archive','forecast','sha'])guard(/^[0-9a-f]{64}$/.test(data[q]))
  guard(data.reference.outputs===682131456&&new Set(rows.map(r=>r.key)).size===108)
  let sum=0
  for(const [i,r] of rows.entries()){
    const h=heads[Math.floor(i/9)],g=groups[Math.floor((i%9)/3)]
    const b=128*(Math.floor((g==='two'?592:296)/h)+(g==='inside'?1:0))
    guard(r.id===300+i&&r.heads===h&&r.group===g&&r.step===(i%3-1)*4)
    guard(r.tokens===r.step+b&&r.boundary===b&&r.blocks===Math.ceil(r.tokens/128)*h)
    guard(Number.isSafeInteger(r.issues)&&r.issues>0)
    guard(Object.keys(r.ns).length===words.length&&Object.keys(r.ticks).length===words.length)
    for(const k of words){
      guard(Number.isSafeInteger(r.ticks[k])&&r.ticks[k]*592>=r.issues)
      guard(r.ns[k]===Math.ceil(1000*r.ticks[k]/2032))
    }
    guard(r.ticks.local===r.ticks.LCB)
    if(r.blocks<=296)for(const k of ['SW','SC','LW','LC'])guard(r.ticks[k+'B']===r.ticks[k+'R'])
    sum+=r.issues
  }
  guard(sum===data.issues)
  guard(rows[2].ns.SWR===76660&&rows[2].ns.SWB===129838)
  return data
}
export function triple(rows,h,g){
  const a=rows.filter(r=>r.heads===h&&r.group===g)
  guard(a.length===3&&a[2].blocks-a[0].blocks===h&&a[1].blocks===a[0].blocks)
  return a
}
export function view(rows,h,g,mode){
  const a=triple(rows,h,g)
  guard(Object.hasOwn(alternatives,mode))
  const ceiling=Math.max(...a.flatMap(r=>[r.ns.SWR,r.ns[mode]]))
  const bar=(v,css)=>'<div class="fc-bar"><span class="'+css+'" style="width:'+(100*v/ceiling).toFixed(3)+'%"></span></div><span class="fc-time '+css+'">'+us(v)+' µs</span>'
  const body=a.map(r=>'<div class="fc-line"><div class="fc-case"><b>'+int(r.tokens)+' tokens</b><span>'+int(r.blocks)+' blocks · '+Math.ceil(r.blocks/296)+' '+(r.blocks<=296?'wave':'waves')+'</span></div>'+bar(r.ns.SWR,'teal')+bar(r.ns[mode],'purple')+'</div>').join('')
  const x=a[0],y=a[2]
  return '<div class="fc-legend"><b class="teal">Slot refill</b><b class="purple">'+alternatives[mode]+'</b><span>Predicted kernel time</span></div>'+body+
    '<p class="eq">From '+int(x.tokens)+' to '+int(y.tokens)+' tokens, the predicted change is <b class="teal">'+change(x.ns.SWR,y.ns.SWR)+'</b> with refill and <b class="purple">'+change(x.ns[mode],y.ns[mode])+'</b> with the comparison clock.</p>'
}
const med=a=>[...a].sort((x,y)=>x-y)[(a.length-1)/2]
const pc=x=>(100*x).toFixed(2)+'%'
const delta=x=>(x>0?'+':'')+pc(x)
const floor4=x=>(x/10000).toFixed(4)
const label={SWR:'Refill when free',...alternatives}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const low=a=>Math.min(...a)
const high=a=>Math.max(...a)
const metric=(x,y)=>Math.abs(x-y)/y
const tol=(x,y)=>guard(Number.isFinite(x)&&Math.abs(x-y)<1e-12)
function fraction(v){return v<0n?-v:v}
function rowBound(a,b,d,l,q,h,r){
  const left=a*q-d*l,right=a*r-d*h
  guard(left>=0n&&right>=0n||left<=0n&&right<=0n)
  const parts=(u,p,n)=>{
    const den=d*p,num=1000000n*(fraction(u)-fraction(b*n-den))
    return Number(num>=0n?num/den:(num-den+1n)/den)
  }
  return Math.min(parts(left,l,q),parts(right,h,r))
}
export function results(data,raw){
  guard(raw.forecast===data.forecast&&raw.archive===data.archive&&data.sha===raw.seal)
  guard(['A','B','AB'].includes(Object.keys(raw.boards).join('')))
  for(const info of Object.values(raw.boards)){
    const {rows,score,proof}=info
    guard(rows.length===108&&score.accepted===108&&score.completeTriples===36&&info.verified===682131456)
    guard(Object.keys(score.excluded).length===0&&proof.rows.length===48)
    for(const [i,r]of rows.entries()){
      guard(r.key===data.rows[i].key&&r.id===i+300)
      for(const a of [r.first,r.repeat])guard(a.length===21&&a.every(n=>Number.isSafeInteger(n)&&n>0&&n<1e9))
    }
    for(const [sample,c]of ['first','repeat'].entries()){
      const y=rows.map(r=>med(r[c]))
      const zones=data.rows.filter(r=>r.group!=='inside'&&r.step===-4).map(r=>r.id-300)
      const compare=score.conditions[c]
      for(const mode of Object.keys(label)){
        const a=data.rows.map(r=>r.ns[mode])
        const abs=compare[mode].absolute
        tol(abs.mape,mean(a.map((x,i)=>metric(x,y[i]))))
        guard(abs.early===a.filter((x,i)=>x<y[i]).length&&abs.n===108)
        const changes=zones.map(i=>a[i+2]/a[i]),measures=zones.map(i=>y[i+2]/y[i])
        const edge=compare[mode].transitions['edge-across']
        guard(edge.n===24&&edge.correct===zones.filter(i=>Math.sign(a[i+2]-a[i])===Math.sign(y[i+2]-y[i])).length)
        tol(edge.ratioMAPE,mean(changes.map((x,i)=>metric(x,measures[i]))))
        tol(edge.predictedMedian,([11,12].map(n=>[...changes].sort((a,b)=>a-b)[n]).reduce((a,b)=>a+b,0))/2-1)
        tol(edge.observedMedian,([11,12].map(n=>[...measures].sort((a,b)=>a-b)[n]).reduce((a,b)=>a+b,0))/2-1)
      }
      const names=['First','Repeat'][sample]
      const time=data.rows.map(({ns},i)=>rowBound(BigInt(ns.SWR),BigInt(ns.SWB),1n,BigInt(low(rows[i][c])),1n,BigInt(high(rows[i][c])),1n))
      const ratio=zones.map((i,n)=>{
        const x=rows[i][c],v=rows[i+2][c],a=data.rows[i].ns,b=data.rows[i+2].ns
        const ppm=rowBound(BigInt(b.SWB)*BigInt(a.SWR),BigInt(b.SWR)*BigInt(a.SWB),BigInt(a.SWB)*BigInt(a.SWR),
          BigInt(low(v)),BigInt(high(x)),BigInt(high(v)),BigInt(low(x)))
        const ref=proof.rows[sample*24+n]
        guard(ref.id===i+300&&ref.ppm===ppm&&ref.sample===sample)
        return ppm
      })
      for(const [k,array] of [['Times',time],['Ratios',ratio]]){
        const z=proof.summary[k+names],sum=array.reduce((x,y)=>x+y,0)
        guard(z.count===array.length&&z.sumPPM===sum&&z.lowerPpm===Math.floor(sum/z.count)&&sum>0)
      }
    }
    const pairs=rows.map(r=>med(r.repeat)/med(r.first)-1)
    guard(pairs.filter(v=>v<0).length===score.repeatEffect.faster)
    guard(rows.filter(r=>high(r.first)<low(r.repeat)||high(r.repeat)<low(r.first)).length===score.repeatEffect.separated)
  }
  return raw
}
export function outcome(data,info,c,mode){
  guard(c==='first'||c==='repeat')
  const z=info.score.conditions[c],a=z.SWR,b=z[mode],group='edge-across'
  const first=c==='first',display=first?'First replay':'Immediate repeat'
  const facts=(title,x,y)=>'<div><span>'+title+'</span><b class="teal">'+pc(x)+'</b><b class="purple">'+pc(y)+'</b></div>'
  const table=Object.entries(label).map(([k,l])=>{
    const {absolute:q,transitions:t}=z[k]
    return '<tr'+(k==='SWR'||k===mode?' class="fc-accent"':'')+'><td>'+l+'</td><td>'+pc(q.mape)+'</td><td>'+q.early+'</td><td>'+pc(t[group].ratioMAPE)+'</td><td>'+t[group].correct+' / 24</td><td>'+delta(t[group].predictedMedian)+'</td></tr>'
  }).join('')
  const suffix=first?'First':'Repeat',pr=info.proof.summary
  const n=pr['Ratios'+suffix],w=pr['Times'+suffix]
  const score='<div class="fc-tally"><div class="fc-key"><span>'+display+' · mean absolute percentage error</span><b class="teal">Refill</b><b class="purple">Comparison</b></div>'+
    facts('Runtime · 108 shapes',a.absolute.mape,b.absolute.mape)+facts('Timing ratio · 24 crossings',a.transitions[group].ratioMAPE,b.transitions[group].ratioMAPE)+'</div>'
  const body='<p>Across the 24 boundaries, the median measured change was <b class="blue">'+delta(a.transitions[group].observedMedian)+'</b>. Refill predicted <b class="teal">'+delta(a.transitions[group].predictedMedian)+'</b>. The selected comparison predicted <b class="purple">'+delta(b.transitions[group].predictedMedian)+'</b>.</p>'
  const proof='<p><b>Refill versus whole waves only.</b> Choose any times inside the observed sample ranges. Across all 108 cases, whole waves still have at least <b>'+floor4(w.lowerPpm)+' percentage points</b> less runtime error on average. For the 24 boundary ratios, refill has at least <b>'+floor4(n.lowerPpm)+' points</b> less error. Refill predicts the closer ratio for '+n.medianWins+' of 24 median pairs.</p>'
  return {score:score+body,proof,table}
}
export function measured(data,info,c,h,g,mode){
  const a=triple(data.rows,h,g)
  guard(Object.hasOwn(alternatives,mode))
  const samples=r=>info.rows[r.id-300][c]
  const max=Math.max(...a.flatMap(r=>[r.ns.SWR,r.ns[mode],high(samples(r))]))
  const at=x=>(100*x/max).toFixed(4)+'%'
  const bar=(v,css,s)=>{
    const range=s?'<i style="left:'+at(low(s))+';width:'+at(high(s)-low(s))+'"></i>':''
    return '<div class="fc-bar"><span class="'+css+'" style="width:'+at(v)+'"></span>'+range+'</div><span class="fc-time '+css+'">'+us(v)+' µs</span>'
  }
  const body=a.map(r=>{
    const s=samples(r)
    return '<div class="fc-line fc-measured"><div class="fc-case"><b>'+int(r.tokens)+' tokens</b><span>'+int(r.blocks)+' blocks</span><span>'+us(low(s))+'–'+us(high(s))+' µs</span></div>'+bar(r.ns.SWR,'teal')+bar(r.ns[mode],'purple')+bar(med(s),'blue',s)+'</div>'
  }).join('')
  const x=a[0],y=a[2]
  return '<div class="fc-legend"><b class="teal">Refill when free</b><b class="purple">'+alternatives[mode]+'</b><b class="blue">B300 median</b><span>White line shows range</span></div>'+body+
    '<p class="eq">From '+int(x.tokens)+' to '+int(y.tokens)+' tokens, the measured change was <b class="blue">'+change(med(samples(x)),med(samples(y)))+'</b>. Refill predicts <b class="teal">'+change(x.ns.SWR,y.ns.SWR)+'</b> and the comparison predicts <b class="purple">'+change(x.ns[mode],y.ns[mode])+'</b>.</p>'
}
function start([data,raw]){
  const q=results(validate(data),raw)
  const node=pick('head'),zone=pick('group'),mode=pick('rule'),card=pick('board'),c=pick('condition')
  for(const h of heads)node.add(new Option(String(h),String(h)))
  for(const [k,name]of Object.entries(alternatives))mode.add(new Option(name,k))
  for(const k of Object.keys(q.boards))card.add(new Option('B300 '+k,k))
  card.value=Object.hasOwn(q.boards,'B')?'B':'A'
  card.disabled=card.options.length===1
  const draw=()=>{
    const info=q.boards[card.value],r=outcome(data,info,c.value,mode.value)
    pick('score').innerHTML=r.score
    pick('proof').innerHTML=r.proof
    pick('table').innerHTML=r.table
    pick('display').innerHTML=measured(data,info,c.value,+node.value,zone.value,mode.value)
    pick('counts').textContent='The immediate repeat had a lower median in '+info.score.repeatEffect.faster+' of 108 cases. The two sample ranges were disjoint in '+info.score.repeatEffect.separated+'. All ten models predict identical times for the two replays.'
  }
  for(const n of [node,zone,mode,card,c])n.onchange=draw
  draw()
  pick('hash').textContent=data.forecast
  pick('archive').textContent=data.archive
  pick('wait').hidden=true
  pick('ready').hidden=false
}
if(typeof document!=='undefined'){
  Promise.all(['frontier.json','frontier-results.json'].map(f=>fetch(f).then(r=>{
    if(!r.ok)throw new Error('HTTP '+r.status)
    return r.json()
  }))).then(start).catch(e=>{
    pick('wait').textContent='Could not verify the observations and forecast table. Download both archives to check them locally.'
    console.error(e)
  })
}
