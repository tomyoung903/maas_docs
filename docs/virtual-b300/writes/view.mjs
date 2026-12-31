import * as w from './logic.mjs'
const $=id=>document.getElementById(id)
const on=(id,fn,type='click')=>$(id).addEventListener(type,fn)
const set=(id,v)=>{$(id).value=String(v)}
const val=id=>+$(id).value
const text=(id,v)=>{$(id).textContent=v}
const html=(id,v)=>{$(id).innerHTML=v}
const fmt=(n,d=0)=>n.toLocaleString('en-US',{maximumFractionDigits:d})
const us=n=>fmt(n/1000,3)+' µs'
const option=(id,pairs)=>$(id).replaceChildren(...pairs.map(([k,label])=>new Option(label,k)))
const names={0:'no reuse',1:'query',2:'KV',3:'query + KV',4:'metadata',8:'output',15:'all buffers',31:'all + graph'}
const label=r=>r.b+' × '+fmt(r.t)+(r.board==='archive'?'':' · '+r.board)+(r.part==='crossover'?' · '+names[r.condition]:'')
const bar=(name,n,max,c)=>'<div class="row"><span>'+name+'</span><div class="railbar"><i style="width:'+n/max*100+'%" class="'+c+'"></i></div><b>'+us(n)+'</b></div>'
let models,table,curves,ref,pic,test,scenario
function renderWarp(){
  const s=val('stride'),i=Math.log2(s)*2+val('order'),q=val('store')-1
  const {active,focus,filled,partial,words,moves,k,values}=pic=w.picture(models[i],q)
  const gap=moves[1]-moves[0]
  text('counter',(q+1)+' of 64')
  $('prev').disabled=q===0
  $('next').disabled=q===63
  const summary=active.length+' sectors × '+(8/s)+' '+(s===8?'word':'words')+' = 128 bytes'
  text('touched',summary)
  text('coverage',filled+' full · '+partial+' partial · '+(256-filled-partial)+' untouched')
  $('matrix').setAttribute('aria-label','After store '+(q+1)+', '+$('coverage').textContent+'. '+summary+'.')
  html('matrix',values.map((v,index)=>{
    const width=v.toString(2).replaceAll('0','').length
    return '<i class="'+(active.includes(index)?'hit ':'')+(v===255?'full':'')+'" title="Sector '+index+' · '+width+' of 8 words"><b style="height:'+width*12.5+'%"></b></i>'
  }).join(''))
  text('whichSector','Sector '+focus+' · bytes '+fmt(32*focus)+'–'+fmt(32*focus+31))
  html('words',words.map(({q:n,lane},j)=>'<span class="'+(q===n?'now':q>n?'past':'later')+'"><small>Word '+j+'</small><b>'+ (n+1) +'</b><small>Lane '+lane+'</small></span>').join(''))
  text('gap',moves.length===1?'This store fills the entire sector.':('Visit '+(k+1)+' of '+s+' · '+(gap===1?'consecutive stores':gap+' stores apart')+' · '+(8/s)+' of 8 words this visit'))
  $('visit').disabled=moves.length===1
  text('visit',moves.length>1&&k===moves.length-1?'First visit':'Next visit')
  renderLimit()
}
function move(q){set('store',q+1);renderWarp()}
function renderLimit(){
  const s=val('stride'),size=val('mib'),z=val('slack'),r=val('cap'),pair=val('dur')===2
  const cases=w.limit(size,s,r,z,pair)
  scenario=cases[1]
  const names=['One HBM transfer per update',s===1?'Full sector · one write':'Two HBM transfers per update','One L2 transfer at 23 TB/s',s===1?'No old data needed':'One HBM read per distinct sector']
  const top=Math.max(1,scenario.floor)
  html('bars',cases.map(({floor},i)=>bar(names[i],floor,top,i===1?'orange':'teal')).join(''))
  text('required',fmt(size)+' MiB · stride '+s+' · '+fmt(cases[0].required/32)+' sector updates · '+fmt(scenario.required/1048576)+' MiB of HBM traffic under the '+(s===1?'full-sector':'two-transfer')+' rule.')
  const t=val('custom'),el=$('custom')
  $('boundary').disabled=!scenario.floor
  if(el.validity.badInput||!el.checkValidity()||!Number.isSafeInteger(t)){
    text('diagnosis','Use an integer from 0 to 999,999,999 ns.')
  }else if(el.value===''){
    text('diagnosis',scenario.floor?'Test an interval below '+fmt(scenario.floor)+' ns.':'The allowance covers this entire floor.')
  }else{
    const missing=w.deficit(scenario,t,z)
    text('diagnosis',missing?'At '+fmt(t)+' ns, at least '+fmt(missing)+' bytes would need to be avoided or served outside the interval.':'At '+fmt(t)+' ns the time budget can cover this traffic.')
  }
}
function explain(){
  const row=table[val('record')],q=test.result[row.i]
  const max=Math.max(1,row.high,q.threshold)
  const cost=val('cost')
  const compare=[bar('Required time',q.threshold,max,'orange'),bar('Fastest recorded',row.low,max,'teal'),bar('Slowest recorded',row.high,max,'blue')]
  html('compare',compare.join(''))
  text('trial',q.n+' of '+row.count+' below the cut · '+fmt(q.units)+' updates at or after tick '+fmt(q.start)+' · '+cost+' × 32 B each')
  text('samples','Times in ns, sorted by duration. '+row.values.map(t=>fmt(t)).join(' · '))
}
function chooseRow(i){
  const part=$('part').value
  const v=table.filter(r=>r.part===part).sort((a,b)=>a.b-b.b||a.t-b.t||a.board.localeCompare(b.board)||a.condition-b.condition)
  option('record',v.map(r=>[r.i,label(r)]))
  if(i!==undefined)set('record',i)
  explain()
}
function goTo(row){
  set('part',row.part)
  chooseRow(row.i)
}
function analyze(){
  const opts={cost:val('cost'),rate:val('rate'),slack:val('extra'),gap:$('release').value}
  test=w.historical(table,curves,opts)
  w.confirm(ref,test,opts)
  text('aggregate',(opts.cost===3?'Exploratory comparison. ':'')+fmt(test.hits)+' of 20,102 timings are below the required time. In '+fmt(test.groups)+' of 882 groups, even the slowest timing is too short.')
  html('counts',test.counts.map(v=>'<tr><td>'+w.categories[v.part]+'</td><td>'+v.groups+'</td><td>'+v.fail+'</td><td>'+fmt(v.individual)+' / '+fmt(v.total)+'</td></tr>').join(''))
  text('triple',opts.cost===3?'Return to two transfers':'Try three transfers')
  if($('record').value!=='')explain()
}
function defaults(){
  for(const [id,n]of Object.entries({cost:2,rate:8000000,extra:0,release:'none'}))set(id,n)
  analyze()
  goTo(table.find(r=>r.b===74&&r.t===128&&r.part==='repeat'&&r.board==='B'))
}
function initial(){
  for(const [id,n]of Object.entries({stride:8,order:0,store:4,mib:256,slack:1024,cap:8000,dur:1,custom:''}))set(id,n)
  renderWarp()
}
async function main(){
  const [plan,f]=await Promise.all(['scatter-plan.json','forecast.json'].map(w.load))
  models=w.validate(plan,f)
  initial()
  on('start',initial)
  on('prev',()=>move(val('store')-2))
  on('next',()=>move(val('store')))
  on('store',renderWarp,'input')
  on('stride',renderWarp,'change')
  const flip=()=>move(w.transpose(val('store')-1))
  on('order',flip,'change')
  on('transpose',()=>{set('order',1-val('order'));flip()})
  on('visit',()=>move(pic.moves[(pic.k+1)%pic.moves.length]))
  for(const n of ['cap','slack','mib','dur'])on(n,renderLimit,'change')
  on('custom',renderLimit,'input')
  on('boundary',()=>{set('custom',scenario.floor-1);renderLimit()})
  text('status','Checked all eight address patterns. Replaying the archived observations…')
  const [g,c,r]=await Promise.all(['groups.json','cuts.json','counts.json'].map(w.load))
  curves=c
  ref=r
  table=w.rows(g,c)
  option('part',Object.entries(w.categories))
  defaults()
  for(const n of ['cost','rate','release','extra'])on(n,analyze,'change')
  on('part',()=>chooseRow(),'change')
  on('record',explain,'change')
  on('tight',()=>goTo(table[test.tight.id]))
  on('triple',()=>{set('cost',val('cost')===3?2:3);analyze()})
  on('original',defaults)
  text('status','')
  document.body.dataset.ready='true'
}
const anchors=[...document.querySelectorAll('.rail > a[href^="#"]')]
function position(){
  const active=anchors.filter(a=>document.getElementById(a.hash.slice(1)).getBoundingClientRect().top<100).at(-1)??anchors[0]
  for(const a of anchors)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
position()
addEventListener('scroll',position,{passive:true})
main().catch(e=>{text('status','Could not verify this page. '+e.message);$('status').className='warning'})
