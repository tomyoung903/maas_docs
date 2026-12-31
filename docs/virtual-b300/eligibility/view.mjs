import {asset,ok,median,shape,names,modelRows,sensitivity,nearestInterval,snapshot,validateLive,deviceHash,policyHash} from './logic.mjs'

const by = id => document.getElementById(id)
const num = (n,k=0) => n.toLocaleString('en-US',{maximumFractionDigits:k})
const pct = n => (100*n).toFixed(3)+'%'
const val = id => +by(id).value
const text = (id,s) => {by(id).textContent=s}
const choose = (id,items) => by(id).replaceChildren(...items.map(([v,t])=>new Option(t,v)))
const opt = (id,v) => {by(id).value=String(v)}
const one = n => n===1?'call':'calls'
const radiusText = n => n<0?'±'+(-n)+'%':n===0?'Exact':'±'+n+' ns'
const short = (x,d=3) => (x/1000).toFixed(d)+' µs'
const at = (id,fn) => by(id).addEventListener('click',fn)
const on = (id,fn) => by(id).addEventListener('change',fn)
const list = x => x.map(k=>'#'+k).join(', ')
const bar = (label,v,w,c) => '<div class="hrow"><span>'+label+'</span><div class="strip"><div class="ink '+c+'" style="width:'+Math.min(w,100)+'%"></div></div><b>'+v+'</b></div>'
const input = (x,m=32767) => Number.isInteger(x) && x>=0 && x<=m
const die = e => {
  by('status').className='warning'
  text('status','Could not check this experiment. '+e.message)
  text('running','Check failed')
  by('run').disabled=true
}
let rows,lookup,policies,device,worker,latest,summary,nonce=0, custom=3812, pending=0, current=null
const state = () => {
  const a=val('policy'), what=by('toggle').value
  const b=what==='custom'?custom:what==='all'?32767:a^(1<<Number(what))
  const mode=by('mode').value
  const r=by('unit').value==='ns'?val('radius'):-val('radius')
  return {a,b,mode,r,id:val('case')}
}
function labels(){
  const {a,b}=state()
  opt('policy',a)
  opt('target',b)
  const active=[]
  for (const [i,op] of policies.ops.entries()){
    const choice=by('op'+i)
    choice.checked=!!(a>>i&1)
    if(choice.checked)active.push(op)
    choice.parentNode.classList.toggle('changed',!!((a^b)>>i&1))
  }
  text('permissionTitle','Edit rule A · '+active.length+' of 15 allowed · orange underline marks changes in B')
}
function ranges(a,b,r) {
  const q=nearestInterval(a,b,r)
  const margin=Math.max(1,Math.ceil((q.gap+q.ra+q.rb)*.11))
  const lo=Math.floor(Math.min(a-q.ra,b-q.rb))-margin, hi=Math.ceil(Math.max(a+q.ra,b+q.rb))+margin
  const pos=x=>(x-lo)/(hi-lo)*100
  function draw(n,err,caption,color){
    return '<div class="bandline '+color+'"><span>'+caption+'</span><div class="band">'+
      (err?'<i class="range" style="left:'+pos(n-err)+'%;width:'+100*(2*err)/(hi-lo)+'%"></i>':'')+
      (q.overlap?'<i class="middle" style="left:'+pos(q.mid)+'%"></i>':'')+
      '<i class="pt" style="left:'+pos(n)+'%"></i></div><strong>'+num(n)+' ns</strong></div>'
  }
  const x=by('intervals')
  x.innerHTML=draw(a,q.ra,'Rule A','teal')+draw(b,q.rb,'Rule B','orange')+
    '<div class="bandline axis"><div class="ticks"><span>'+num(lo)+'</span><span>'+num((lo+hi)/2,1)+'</span><span>'+num(hi)+' ns</span></div></div>'
  x.setAttribute('aria-label','A predicts '+a+' ns and B predicts '+b+' ns. '+(q.overlap?'Both could yield '+num(q.mid,3)+' ns.':'The intervals do not overlap.'))
  text('difference',num(q.gap)+' ns apart')
  text('intersection',q.overlap?'Both allow a reading of '+num(q.mid,3)+' ns.':'These intervals are disjoint.')
  text('gapText',q.overlap?'Overlap width '+num(Math.max(0,q.high-q.low),3)+' ns':'Gap between intervals '+num(q.low-q.high,3)+' ns')
}
function draw(){
  const {a,b,mode,r,id}=state()
  const key=lookup.get(id)
  if(!key||!input(a)||!input(b))return
  text('eps',radiusText(r))
  text('pair','A · '+a+'   /   B · '+b)
  labels()
  const p=snapshot(key,mode,a),q=snapshot(key,mode,b)
  ranges(p.ns,q.ns,r)
  summary=sensitivity(rows,mode,a,b,r)
  const {different,count,worst,alternatives,near,minimum}=summary
  text('everywhere',num(different)+' of 2,153 calls change duration. '+num(count)+' can separate A and B at this uncertainty. The largest time difference is '+num(worst)+' ns.')
  text('closest',num(alternatives)+' other '+(alternatives===1?'rule overlaps':'rules overlap')+' A on every call. Nearest in absolute time · '+near+' ('+num(minimum)+' ns).')
  by('strongest').disabled=worst===0 || id===summary.first
}
function setR(r) {
  const unit=r<0?'pct':'ns'
  opt('unit',unit)
  by('radius').step=unit==='ns'?'.5':'.1'
  by('radius').max=unit==='ns'?String(Math.max(32,Math.abs(r))):'10'
  opt('radius',Math.abs(r))
}
function selectPair(a,b,mode,id,r){
  if(mode)opt('mode',mode)
  if(id!==undefined)pick(id)
  if(r!==undefined)setR(r)
  opt('policy',a); custom=b
  const single=(a^b) !== 0 && ((a^b)&((a^b)-1))===0
  const c=by('toggle').querySelector('[value="custom"]')
  c.textContent='Rule '+b
  opt('toggle',single?Math.log2(a^b):b===32767?'all':'custom')
  refresh()
}
function showPair(a,b,mode,id,r){
  selectPair(a,b,mode,id,r)
  by('compare').scrollIntoView({block:'start'})
}
function reset() {
  selectPair(3684,3812,'stream',42,8)
  opt('testMode','stream');opt('testRadius',0)
  opt('metricMode','stream');opt('group','all')
  tests();metrics()
}
function refresh() {
  drawMargins()
  draw()
  queueRun()
}
function queueRun(now=false) {
  const {a,b,id,mode}=state()
  if(!input(a)||!input(b)||!lookup.has(id))return
  const token=++nonce
  const row=lookup.get(id)
  by('export').disabled=true;by('run').disabled=true
  by('replayRows').replaceChildren()
  for(const tag of ['judgment','issue','work','trials'])text(tag,'')
  text('runTitle',shape(row))
  text('running','Replaying…')
  clearTimeout(pending)
  pending=setTimeout(()=>{
    current={id,a,b,mode,nonce:token}
    worker.postMessage(current)
  },now?0:60)
}
function complete({data}) {
  if(data.nonce!==nonce)return
  if(data.error){die(new Error(data.error));return}
  try {
    const {id,a,b,mode}=current,row=lookup.get(id)
    const {left:L,right:R,first,detail}=data
    validateLive(row,mode,a,L);validateLive(row,mode,b,R)
    const samples=device.samples[id], y=median(samples)
    latest={experiment:'deferred barrier',inputs:{id,op:row.op,t:row.t,d:row.d,mode,a,b},left:L,right:R,first,detail,deviceNs:samples}
    const norm=(n,z)=>'<div><span class="'+(n==='A'?'teal':'orange')+'">Rule '+n+' · '+(n==='A'?a:b)+'</span><strong>'+short(z.ns)+'</strong><small>'+num(z.ticks)+' ticks · '+num(z.early)+' early issues</small></div>'
    by('replayRows').innerHTML=norm('A',L)+norm('B',R)+'<div><span>Device median</span><strong>'+short(y)+'</strong><small>'+samples.length+' trials · '+short(Math.min(...samples))+' to '+short(Math.max(...samples))+'</small></div>'
    if (first) {
      const describe=z=>'at tick '+num(z.issue)+', warp '+z.warp+' in group '+z.group+' issues '+(z.opcode??z.kind)+(z.pending?' while waiting for the block':'')+'.'
      text('issue','First difference · wave '+(first.wave+1)+', grant '+num(first.grant+1)+'\nA · '+describe(detail.left)+'\nB · '+describe(detail.right))
    } else text('issue','Every recorded issue decision matches on this call. The two rules use the same schedule.')
    text('work',num(row.issues)+' warp instructions · '+num(row.bars)+' barrier visits · '+num(L.waves)+(L.waves===1?' wave':' waves'))
    text('trials',samples.map(n=>num(n)).join(' · ')+' ns')
    const vals=row[mode][1], lo=Math.min(...vals),hi=Math.max(...vals)
    const gap=Math.min(...vals.map(p=>Math.abs(y-p)))
    text('judgment',(hi===lo?'Every setting predicts '+short(lo)+'. ':'Predictions span '+short(lo)+' to '+short(hi)+'. ')+(gap?'The closest possible prediction misses the median by '+num(gap)+' ns ('+pct(gap/y)+').':'At least one setting matches the median.'))
    text('running','Verified against both archived predictions')
    by('run').disabled=false;by('export').disabled=false;text('run','Run both again')
  } catch(e) { die(e) }
}
function download(){
  if(!latest)return
  const url=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)+'\n'],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='barrier-'+latest.inputs.id+'-'+latest.inputs.a+'-'+latest.inputs.b+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function drawMargins(){
  const mode=by('mode').value, entries=Object.entries(policies.near[mode]).map(([x,y])=>[+x,y])
  const limit=mode==='stream'?8:15
  const cut=mode==='stream'?[0,.5,1,2,7.5,8]:[0,1,4,8,14.5,15]
  const series=cut.map(i=>[i,entries.reduce((n,[gap,k])=>n+(gap>2*i?k:0),0)])
  text('resTitle',(mode==='stream'?'Streaming':'Local only')+' · uniquely identifiable settings')
  by('resChart').innerHTML=series.map(([r,n])=>bar(radiusText(r),num(n),100*n/series[0][1],n?'teal':'orange')).join('')
  text('resNote','Each bar counts settings that cannot share a possible reading vector with any other setting. The scale starts at zero and ends at '+num(series[0][1])+', the exact count for this model.')
  text('boundary','Try ±'+(limit-.5)+' ns')
}

function curTest(){
  const m=by('testMode').value,r=val('testRadius')
  return {m,r,g:policies.robust[m][String(r)]}
}
function witnessNote(){
  const {g}=curTest(), pair=g.pairs[val('witness')]
  if(!pair) return
  const ids=pair[2], retained=g.panel.filter(id=>ids.includes(id))
  text('witnessNote',num(ids.length)+' '+one(ids.length)+' in the archive can separate this pair. This list uses '+list(retained)+'.')
}
function tests(){
  const {m,r,g}=curTest(), base=policies.panels[m+'-ns']
  text('possible',num(g.available)+' of 2,153 calls can distinguish at least one pair.')
  by('queryStats').innerHTML=[
    ['Minimum calls',g.minimum],['Distinguishable pairs',g.splitPairs],['Unique settings',g.singlePolicies]
  ].map(([s,v])=>'<span>'+s+'<b>'+num(v)+'</b></span>').join('')
  by('testList').replaceChildren(...g.panel.map(id=>{
    const row=lookup.get(id), el=document.createElement('button')
    const eligible=g.pairs.filter(([x,y,ids])=>ids.includes(id))
    const [x,y]=eligible.find(([a,b,ids])=>g.panel.filter(k=>ids.includes(k)).length===1)??eligible[0]
    el.type='button'
    el.title='Replay #'+id+' with rules '+x+' and '+y
    el.innerHTML='<span>#'+id+'</span><small>'+names[row.op]+' · '+row.t+' × '+row.d+'</small>'
    el.onclick=()=>showPair(x,y,m,id,r)
    return el
  }))
  const proof=g.method==='tree'?'The lower bound uses a branching search on '+g.pairs.length+' witness pairs.':'The '+g.minimum+' witness pairs need separate tests.'
  const loss=g.oldMiss?'An exact-time list ('+list(base.panel)+') would miss '+num(g.oldMiss)+' of these pairs at this uncertainty.':''
  text('panelSummary',g.minimum?[proof,loss,'Select a call to replay one pair it distinguishes.'].filter(Boolean).join(' '):
    'All 536,854,528 pairs can produce overlapping readings. The empty list preserves every remaining distinction because none survive.')
  by('witness').closest('details').hidden=!g.pairs.length
  choose('witness',g.pairs.map(([x,y,ids],k)=>[k,'Rules '+x+' and '+y+' · '+ids.length+' '+one(ids.length)]))
  witnessNote()
}
function displayTable(){
  const out=[]
  for(const mode of ['stream','local']) for(const [tag,name] of [['ns','ns'],['ticks','ticks'],['trace','issue records']]){
    const v=policies.panels[mode+'-'+tag]
    out.push('<tr><td>'+(mode==='stream'?'Streaming':'Local only')+' · '+name+'</td><td>'+num(v.images)+'</td><td>'+num(v.singles)+'</td><td>'+num(v.largest)+'</td><td>'+v.minimum+'</td></tr>')
  }
  by('exactTable').innerHTML=out.join('')
}
function metrics(){
  const mode=by('metricMode').value,group=by('group').value
  const v=device.stats[group][mode]
  const plot=[['Hard wait',v.hard.mape,'teal'],['All allowed',v.allow.mape,'orange']]
  if(v.envelope)plot.push(['Best shared rule',v.envelope.mape[0],'teal'],['Worst shared rule',v.envelope.mape[1],'orange'])
  plot.push(['Best per call',v.optimistic,'teal'],['Worst per call',v.pessimistic,'orange'])
  const scale=Math.max(1,...plot.map(p=>p[1]))
  by('errors').innerHTML=plot.map(([name,k,c])=>bar(name,pct(k),100*k/scale,c)).join('')
  text('compareStats','Across '+num(v.trials)+' measurements for '+num(v.count)+' calls, allowing every family improves the error on '+num(v.better)+', makes it worse on '+num(v.worse)+' and leaves it unchanged on '+num(v.count-v.better-v.worse)+'. Bars run from 0 to '+num(scale*100,1)+'%.')
  text('reach','Even with a separate choice for each call, only '+num(v.possibleRange)+' can reach the observed range and '+num(v.possible10)+' can come within 10% of the median. For '+num(v.ahead)+' calls, every prediction is shorter than the fastest trial. For '+num(v.behind)+', every prediction is longer than the slowest.')
  const ops=Object.keys(names).sort((a,b)=>names[a].localeCompare(names[b]))
  by('operators').replaceChildren(...ops.map(op=>{
    const u=device.stats['op-'+op][mode],el=document.createElement('tr')
    el.innerHTML='<td><button type="button">'+names[op]+'</button></td><td>'+num(u.count)+'</td><td>'+pct(u.hard.mape)+'</td><td>'+pct(u.allow.mape)+'</td><td>'+pct(u.optimistic)+'</td><td>'+num(u.possibleRange)+'</td>'
    el.querySelector('button').onclick=()=>{
      let max=-1, id
      for(const row of rows)if(row.op===op){
        const variation=Math.abs(snapshot(row,mode,0).ns-snapshot(row,mode,32767).ns)
        if(variation>max){max=variation;id=row.id}
      }
      showPair(0,32767,mode,id,0)
    }
    return el
  }))
}
function pick(id) {
  const row=lookup.get(id)
  opt('op',row.op);filterCases();opt('case',id)
}
function filterCases(){
  const op=by('op').value
  const ordered=rows.filter(q=>q.op===op).sort((a,b)=>a.t-b.t||a.d-b.d||a.id-b.id)
  choose('case',ordered.map(r=>[r.id,r.t+' × '+r.d+' · #'+r.id]))
}
function mount(){
  const ordered=[...rows].sort((a,b)=>names[a.op].localeCompare(names[b.op])||a.t-b.t||a.d-b.d||a.id-b.id)
  choose('op',[...new Set(ordered.map(q=>q.op))].map(k=>[k,names[k]]))
  on('op',()=>{filterCases();refresh()})
  choose('toggle',[...policies.ops.map((s,i)=>[i,'Flip '+s]),['all','Allow all'],['custom','Rule 3812']])
  by('opbits').replaceChildren(...policies.ops.map((name,i)=>{
    const el=document.createElement('label'),cb=document.createElement('input')
    cb.type='checkbox';cb.id='op'+i
    cb.onchange=()=>{
      let flags=0
      for(let j=0;j<policies.ops.length;j++)if(by('op'+j).checked)flags|=1<<j
      opt('policy',flags); refresh()
    }
    el.append(cb,name);return el
  }))
  choose('testRadius',[0,1,8,16,32,64,128,256,512,-1,-3,-10].map(i=>[i,radiusText(i)]))
  on('case',()=>refresh())
  on('target',()=>{
    if(by('target').value!==''&&input(val('target')))selectPair(val('policy'),val('target'))
    else opt('target',state().b)
  })
  on('mode',()=>refresh())
  on('toggle',()=>refresh())
  on('unit',()=>{setR(by('unit').value==='ns'?8:-1);draw()})
  on('policy',()=>{
    const el=by('policy')
    if(el.value===''||!input(val('policy')))opt('policy',current?.a??3684)
    refresh()
  })
  by('radius').addEventListener('input',draw)
  at('reset',reset)
  at('none',()=>{opt('policy',0);refresh()})
  at('all',()=>{opt('policy',32767);refresh()})
  at('endpoints',()=>selectPair(0,32767))
  at('strongest',()=>{pick(summary.first);refresh()})
  at('neighbor',()=>{const q=state();selectPair(q.a,summary.near,q.mode)})
  at('run',()=>queueRun(true))
  at('export',download)
  at('boundary',()=>by('mode').value==='stream'?showPair(3684,3812,'stream',42,7.5):showPair(3180,3181,'local',43,14.5))
  on('testMode',tests);on('testRadius',tests)
  on('witness',witnessNote)
  at('loadWitness',()=>{
    const {m,r,g}=curTest(), [a,b,ids]=g.pairs[val('witness')]
    showPair(a,b,m,g.panel.find(id=>ids.includes(id)),r)
  })
  on('group',metrics);on('metricMode',metrics)
  displayTable();reset()
}
async function init(){
  ;[policies,device]=await Promise.all([asset('policies.bin',policyHash),asset('device.bin',deviceHash)])
  rows=modelRows(policies)
  lookup=new Map(rows.map(r=>[r.id,r]))
  ok(rows.length===2153&&lookup.size===2153&&policies.ops.length===15&&rows.every(r=>names[r.op]&&device.samples[r.id].length),'Incomplete table')
  worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
  worker.onmessage=complete
  worker.onerror=die
  mount()
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  const update=()=>{
    const target=links.filter(a=>by(a.hash.slice(1)).getBoundingClientRect().top<=140).at(-1)??links[0]
    links.forEach(a=>a===target?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  update();addEventListener('scroll',update,{passive:true})
  text('status','')
}
init().catch(die)
