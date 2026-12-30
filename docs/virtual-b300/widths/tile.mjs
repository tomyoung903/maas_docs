const fmt=x=>x.toLocaleString('en-US')
const percent=([e,d])=>(100*e/d).toFixed(2)+'%'
const get=id=>document.getElementById('tp-'+id)
const opt=(value,label)=>'<option value="'+value+'">'+label+'</option>'
const ensure=y=>{if(!y)throw Error('Inconsistent interval data')}
const mask=['Distinct data','Share 8 KiB tiles','Share 16 KiB tiles','Share both']
export function startTime(d,s,c,g) {
  return s*c+g+Math.floor((s-1)/d)*Math.max(0,g-(d-1)*c)
}
export function model(rows,c,f) {
  const r=rows.proof
  const ok=c+f<=r.sumBound&&c*96+f<=r.pipeline
  let cause=rows.active.map(a=>({a,late:startTime(a.slots,a.steps,c,f)-a.ticks})).sort((a,b)=>b.late-a.late)[0]
  ensure((cause.late<=0)===ok)
  return {ok,cause,limit:Math.min(r.sumBound-c,r.pipeline-96*c)}
}
export function load(data) {
  ensure(data.seal==='13be4fe45bb69b4ced7d5fe0bceb9347542be4506dc8452622bee4bf684cd7d7')
  const cards=Object.keys(data.boards)
  ensure(cards.length>0&&cards.every(q=>['A','B'].includes(q)))
  for(const k of cards){
    const t=data.boards[k]
    ensure(t.board===k&&t.rows.length===200&&t.stats.blocks===353600&&!t.stats.smChanged)
    ensure(t.active.length===12&&t.active.every(x=>Number.isInteger(x.ticks)&&x.ticks>0))
    const a=t.active.find(x=>x.slots===1&&x.steps===t.proof.serialSteps)
    ensure(a&&a.ticks===t.proof.serial&&Math.floor(a.ticks/a.steps)===t.proof.sumBound)
    ensure(t.active.some(x=>x.slots===4&&x.steps===96&&x.ticks===t.proof.pipeline))
    const min=t.active.map(m=>Math.min(...t.rows.filter(r=>r.params[1]===m.steps&&r.params[4]===m.slots).flatMap(q=>q.arms.map(a=>a.sample[0]))))
    ensure(t.active.every((x,i)=>x.ticks===min[i]))
    ensure(t.minimum===Math.max(...t.active.map(x=>Math.ceil(24576*x.steps/x.ticks))))
    let count=0
    for(let c=0;c<=t.proof.limit;c++) {
      const y=Math.min(t.proof.sumBound-c,t.proof.pipeline-96*c)
      ensure(y>=0&&model(t,c,y).ok&&!model(t,c,y+1).ok)
      count+=1+y
    }
    ensure(count===t.proof.choices)
  }
  ensure(cards.length===2&&data.pool)
  const a=data.boards.A.proof,b=data.boards.B.proof
  ensure(a.sumBound>b.sumBound&&a.pipeline===b.pipeline&&a.limit===b.limit)
  ensure(data.pool.observations===data.boards.A.stats.blocks+data.boards.B.stats.blocks)
  ensure(data.pool.pairs===b.choices&&data.pool.fromA===a.choices-b.choices&&data.pool.fromB===0)
  ensure(data.pool.positive===b.positiveService&&data.pool.at192===b.gap128)
  return cards
}
export function transfer(data,c,f) {
  const a=model(data.boards.A,c,f),b=model(data.boards.B,c,f)
  ensure(!b.ok||a.ok)
  return b.ok?'Fits both boards.':a.ok?'Fits A only.':'Fits neither board.'
}
export function sets(t) {
  const groups=new Map()
  for(const q of t.rows){
    const label=q.params.slice(0,4).join('-')
    if(!groups.has(label))groups.set(label,[])
    groups.get(label).push(q)
  }
  for(const group of groups.values()){
    group.sort((a,b)=>a.params[4]-b.params[4])
    ensure(group.map(a=>a.params[4]).join(',')==='1,2,4,8')
  }
  return [...groups.keys()].sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>[k,groups.get(k)])
}
function chart(r,c,f,ok) {
  const P=r.pipeline,B=r.sumBound
  const W=514,H=250,pad=42,bot=212,xMax=240,yMax=640
  const sx=a=>pad+445*a/xMax,sy=b=>bot-178*b/yMax
  const x0=(P-B)/95,y0=B-x0
  const line=(x,y,u,v,color,width)=>'<path d="M'+sx(x)+' '+sy(y)+'L'+sx(u)+' '+sy(v)+'" stroke="'+color+'" stroke-width="'+width+'"/>'
  const txt=(x,y,z,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="currentColor" text-anchor="'+anchor+'">'+z+'</text>'
  const axis=[0,150,300,450,600].map(n=>line(0,n,xMax,n,'var(--line)',1)+txt(34,sy(n)+4,n,'end')).join('')
  const ticks=[0,48,96,144,192,240].map(n=>txt(sx(n),231,n)).join('')
  const shape=[[0,0],[0,B],[x0,y0],[P/96,0]].map(([x,y])=>[sx(x),sy(y)].join(',')).join(' ')
  return '<svg class="hist-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Integer pair '+c+', '+f+' '+(ok?'compatible':'incompatible')+'. The filled region meets both limits.">'+axis+ticks+
     '<polygon fill="var(--teal)" opacity=".16" points="'+shape+'"/>'+
     line(0,B,x0,y0,'var(--teal)',2.7)+line(x0,y0,P/96,0,'var(--purple)',3)+
     line(c,0,c,f,'var(--muted)',1)+line(0,f,c,f,'var(--muted)',1)+
     '<circle cx="'+sx(c)+'" cy="'+sy(f)+'" r="6" fill="'+(ok?'var(--teal)':'var(--orange)')+'" stroke="var(--fg)" stroke-width="1.8"/>'+
     txt(8,15,'Gap (ticks)','start')+txt(488,249,'Service per step (ticks)','end')+'</svg>'
}
export function explain(t,c,f) {
  const v=model(t,c,f),h=v.cause
  const q=v.limit<0?'No nonnegative gap fits.':'The largest compatible gap is <b>'+fmt(v.limit)+' ticks</b>.'
  const status=v.ok?'Compatible with all '+fmt(t.stats.blocks)+' readings.':'Exceeds the '+h.a.steps+'-step reading at depth '+h.a.slots+' by '+fmt(h.late)+' ticks.'
  return '<div class="hist-state '+(v.ok?'teal':'orange')+'">'+status+'</div>'+q
}
export function depth(group){
  const peak=Math.max(...group.flatMap(r=>r.arms.map(x=>x.slow[2])))
  const bars=(a,i)=>'<div class="hist-track"><i style="width:'+100*a.slow[1]/peak+'%;background:var(--'+(i?'teal':'purple')+')"></i></div>'
  const results=group.map(({params,arms})=>{
    const a=arms[0].slow,b=arms[1].slow
    const ratio=100*(b[1]/a[1]-1)
    return '<tr><th scope="row">'+params[4]+'</th><td class="hist-viz">'+arms.map(bars).join('')+'</td><td>'+fmt(a[1])+'</td><td>'+fmt(b[1])+'</td><td>'+(ratio>0?'+':'')+ratio.toFixed(1)+'%</td></tr>'
  }).join('')
  return '<table><thead><tr><th>Slots</th><th>Local ticks</th><th class="purple">First</th><th class="teal">Repeat</th><th>Change</th></tr></thead><tbody>'+results+'</tbody></table>'
}
function init(data) {
  const cards=load(data),selector=get('board')
  selector.innerHTML=cards.map(k=>opt(k,'B300 '+k)).join('')
  if(cards.includes('B'))selector.value='B'
  let cur=null,groups
  function point(){
    const c=Number(get('cost').value),f=Number(get('gap').value)
    get('cx').textContent=c
    get('fx').textContent=f
    get('chart').innerHTML=chart(cur.proof,c,f,model(cur,c,f).ok)
    get('result').innerHTML=explain(cur,c,f)
    get('transfer').textContent=transfer(data,c,f)
  }
  function sample(){
    const group=groups.get(get('set').value)
    get('depth').innerHTML=depth(group)
  }
  function card(){
    const prev=get('set').value
    cur=data.boards[selector.value]
    const b=cur.proof,t=cur.stats
    get('serial').textContent='c + f ≤ '+fmt(b.sumBound)
    get('pipeline').textContent='96c + f ≤ '+fmt(b.pipeline)
    get('summary').innerHTML='<b>'+fmt(b.positiveService)+' compatible pairs</b> with positive integer service and a nonnegative gap. At 128 bytes per tick, service takes at least 192 ticks. Setting c to 192 leaves gaps from 0 to '+b.gap128+' ticks.'
    get('observed').innerHTML='The fastest '+b.serialSteps+'-step block at depth one took <b>'+fmt(b.serial)+' ticks</b>. The fastest 96-step block at depth four took <b>'+fmt(b.pipeline)+' ticks</b>. The latter requires at least <b>'+cur.minimum+' bytes per tick</b> for an integer limit. A limit of 64 fails on '+fmt(t.below64)+' intervals. A limit of 128 fails on '+t.below128+'.'
    const h=cur.history.ranges
    get('witness').innerHTML='At '+h.params[0]+' blocks, '+h.params[1]+' steps and depth '+h.params[4]+', one range starts at <b>'+fmt(h.high)+'</b> ticks and the other ends at <b>'+fmt(h.low)+'</b>. One prediction for both misses by at least <b>'+percent(h.error)+'</b> on one call, even choosing the closest endpoints.'
    groups=new Map(sets(cur))
    get('set').innerHTML=Array.from(groups.entries(),([key,items])=>{
      const [n,s,u,a]=items[0].params
      return opt(key,n+' blocks · '+s+' steps · '+mask[u]+' · '+a+' B padding')
    }).join('')
    get('set').value=groups.has(prev)?prev:h.params.slice(0,4).join('-')
    get('inc').textContent=cur.comparisons.depth[2]+' of 300 depth increases raised the maximum block time with no overlap between the two 13-launch ranges. The minimum legal time can fall even when a measured time rises.'
    point();sample()
  }
  selector.onchange=card
  get('set').onchange=sample
  get('cost').oninput=get('gap').oninput=point
  get('reset').onclick=()=>{get('cost').value=192;get('gap').value=cur.proof.gap128;point()}
  get('try').onclick=()=>{get('cost').value=192;get('gap').value=361;point()}
  card()
  get('start').hidden=true
  get('ready').hidden=false
}
if(typeof document!=='undefined'&&get('start'))fetch('tile-results.json').then(r=>r.json()).then(init).catch(e=>{get('start').textContent='Could not verify the copy records. Reload this page or use the offline archive.';console.error(e)})
