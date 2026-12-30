const $=id=>document.getElementById(id)
const keys=obj=>Object.keys(obj)
const count=n=>n.toLocaleString('en-US')
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const median=xs=>{const z=xs.toSorted((a,b)=>a-b);return (z[z.length>>1]+z[(z.length-1)>>1])/2}
const pct=x=>x.toFixed(2)+'%'
const us=n=>(n/1000).toFixed(3)
const delta=x=>(x>0?'+':'')+pct(x)
const error=(x,mode='stream')=>(x[mode]/x.measured-1)*100
const abs=(x,mode='stream')=>Math.abs(error(x,mode))
const by=(xs,k)=>{const a=new Map();for(const v of xs){const z=v[k];if(!a.has(z))a.set(z,[]);a.get(z).push(v)}return [...a.values()]}
const hue={PyTorch:'#58a6ff',FlashInfer:'#39c5cf',vLLM:'#bc8cff',Unseen:'#bc8cff',Reused:'#39c5cf'}
const shape=x=>x.op==='v_mla'?'16 sequences · 48 tokens':x.kind==='tile'||['fi_mxmm','v_cutlass','v_blockmm'].includes(x.op)?[x.t,x.d/2,x.d].map(count).join(' × '):count(x.t)+' × '+count(x.d)
const label=x=>x.lib+' '+x.name+' · '+shape(x)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const td=values=>values.map(x=>'<td>'+x+'</td>').join('')
const list=values=>'<dl>'+values.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>'
const stats=values=>values.map(([a,b])=>'<span><b>'+a+'</b> '+b+'</span>').join('')
const option=(key,name)=>'<option value="'+esc(key)+'">'+esc(name)+'</option>'
const getJSON=async name=>{const res=await fetch(name+'.json');if(!res.ok)throw Error('Unable to load '+name);return res.json()}
const check=(cond,reason)=>{if(!cond)throw Error(reason)}
const sections=[...document.querySelectorAll('.rail a[href^="#"]')]
const highlight=()=>{
  const current=sections.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=95).at(-1)||sections[0]
  for(const a of sections)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
window.addEventListener('scroll',highlight,{passive:true});highlight()
let D,sets,intervals,active=[],point,mode='stream',sortKey='mape',ascending=false
const scope=()=>$('cohort').value
const colorGroup=x=>scope()==='fresh'?(x.prior==='new'?'Unseen':'Reused'):x.lib
const filterInputs=()=> {
  const query=$('search').value.toLowerCase().trim()
  const exact=sets[scope()].some(x=>x.op===query)
  return sets[scope()].filter(x=>($('library').value==='All'||x.lib===$('library').value)&&
    (exact?x.op===query:(label(x)+' '+x.op+' '+x.t+' '+x.d).toLowerCase().includes(query)))
}
function choose(id,focus=false) {
  point=active.find(x=>x.id===id)||active[0]
  if(!point){$('inspection').textContent='No matching inputs.';return}
  const x=point, p=x[mode], e=error(x,mode)
  $('choice').value=x.id
  for(const circle of $('plot').querySelectorAll('circle[aria-pressed=true],circle[data-id="'+x.id+'"]')){
    circle.setAttribute('tabindex',circle.dataset.id===x.id?'0':'-1')
    circle.setAttribute('aria-pressed',circle.dataset.id===x.id?'true':'false')
    circle.setAttribute('r',circle.dataset.id===x.id?6:active.length>400?2.65:4.4)
  }
  const el=$('plot').querySelector('[data-id="'+x.id+'"]')
  if(el){
    const ring=$('pointRing')
    for(const a of ['cx','cy'])ring.setAttribute(a,el.getAttribute(a))
    if(focus)el.focus({preventScroll:true})
  }
  const mx=Math.max(...x.samples),mn=Math.min(...x.samples)
  const text=x.kind==='operator'?'Unseen operator · board '+x.board:x.kind?((x.kind==='tile'?'FP8 tile replay':'Repeated instruction path')+(x.published?' · In earlier panels':' · Archive only')):x.prior?({new:'Unseen grid',grid:'Grid in the earlier study',cache:'Grid in the earlier cache study'})[x.prior]:
      x.repeat?'Also in the expanded suite':x.id.startsWith('g')?'Earlier grid study':x.primary?'Primary suite':'Additional operator'
  const modeName=mode==='stream'?'Stream':mode==='cold'?'Panel-sharing':x.kind==='tile'?'Resident':'Local'
  $('inspection').innerHTML='<h3>'+esc(x.name)+'</h3><div class="muted">'+esc(x.lib)+' · '+esc(shape(x))+'<br>'+text+'</div>'+
    list([['Measured median',us(x.measured)+' µs'],[modeName+' prediction',us(p)+' µs'],['Signed error','<b class="'+(Math.abs(e)<=10.00000001?'green':'orange')+'">'+delta(e)+'</b>'],
     ['GPU range',count(mn)+'–'+count(mx)+' ns'],['Model ticks',count(mode==='stream'?x.ticks:mode==='cold'?x.coldTicks:x.localTicks)],
     ...(x.kind==='tile'?[['Tile M × N × K',x.tile.join(' × ')],['Active clusters',count(x.workers)],['Tasks',count(x.taskCount)],['Buffer stages',x.stages]]:[['Warp instructions',count(x.issues)]]),
     ['Request bytes',count(x.requests)],...(x.kind==='tile'?[['Launch blocks',count(x.tiles)]]:x.tiles?[['Blocks / waves',count(x.tiles)+' / '+x.waves]]:[['Kernel launches',x.launches.length]])])+
    '<details><summary>'+x.samples.length+' recorded trials in ns</summary><div class="trials">'+x.samples.join(', ')+'</div></details>'+
    (x.launches?'<details><summary>Grid and block dimensions</summary>'+x.launches.map(z=>'<p>'+z.grid.join(' × ')+' blocks<br>'+z.block.join(' × ')+' threads'+(z.cluster?.some(n=>n>1)?'<br>'+z.cluster.join(' × ')+' blocks per cluster':'')+'</p>').join('')+'</details>':'')+
    (intervals.some(v=>v.id===x.id)?'<p><a href="#lean" data-window="'+x.id+'">Check issue-order limits ↓</a></p>':'')
}
function renderPlot() {
  $('legend').innerHTML=[...new Set(active.map(colorGroup))].map(name=>'<span><i style="color:'+hue[name]+'"></i>'+name+'</span>').join('')+
    '<span>— Equal time</span><span>Band ±10%</span>'
  if(!active.length){$('legend').textContent='';$('plot').innerHTML='<p class="note">No matches. Try another filter or reset the chart.</p>';return}
  const L=68,T=18,W=476,H=352
  const values=active.flatMap(x=>[x.measured,x[mode]])
  const low=Math.floor(Math.log10(Math.min(...values)/1.12)*2)/2, high=Math.ceil(Math.log10(Math.max(...values)*1.12)*2)/2
  const coord=n=>(Math.log10(n)-low)/(high-low)
  const px=n=>L+W*coord(n),py=n=>T+H*(1-coord(n))
  const ticks=[]
  for(let i=Math.floor(low);i<=high;i++)for(const j of [1,2,5]){
    const n=j*10**i
    if(coord(n)>=-1e-8&&coord(n)<=1.00000001&&(high-low<=3.5||j===1||j===5))ticks.push(n)
  }
  const a=10**low,b=10**high
  const line=(x1,y1,x2,y2,c,w=1)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'"/>'
  const text=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>'
  let chart='<svg viewBox="0 0 568 430" role="group" aria-label="Logarithmic parity plot in microseconds. Choose points with Enter or use the input list."><defs><clipPath id="field"><rect x="'+L+'" y="'+T+'" width="'+W+'" height="'+H+'"/></clipPath></defs>'
  for(const n of ticks){
    const lab=Number((n/1000).toPrecision(4)).toString()
    chart+=line(px(n),T,px(n),T+H,'#30363d')+line(L,py(n),L+W,py(n),'#30363d')+
      text(px(n),T+H+20,lab)+text(L-10,py(n)+4,lab,'end')
  }
  chart+='<g clip-path="url(#field)"><polygon fill="#8b949e35" points="'+[[a,.9*a],[a,1.1*a],[b,1.1*b],[b,.9*b]].map(([x,y])=>px(x)+','+py(y)).join(' ')+'"/>'+
    line(L,T+H,L+W,T,'#a9b4c2',1.3)+'</g>'+text(L+W/2,424,'Measured median (µs)')+
    '<text transform="translate(14 194) rotate(-90)" text-anchor="middle">Simulated time (µs)</text>'
  for(const x of active){
    const tip=esc(label(x)+' · measured '+us(x.measured)+' µs · predicted '+us(x[mode])+' µs · '+delta(error(x,mode)))
    chart+='<circle cx="'+px(x.measured)+'" cy="'+py(x[mode])+'" r="'+(active.length>400?2.65:4.4)+'" data-id="'+x.id+'" tabindex="-1" role="button" aria-label="'+tip+'" fill="'+hue[colorGroup(x)]+'"><title>'+tip+'</title></circle>'
  }
  $('plot').classList.toggle('dense',active.length>400)
  $('plot').innerHTML=chart+'<circle id="pointRing" r="8" fill="none" stroke="white" stroke-opacity=".9" pointer-events="none"/></svg>'
}
function rank() {
  const grouped=by(active,'op').map(a=>({name:a[0].name,lib:a[0].lib,op:a[0].op,n:a.length,
    mape:mean(a.map(v=>abs(v,mode))),worst:Math.max(...a.map(v=>abs(v,mode))),
    med:median(a.map(x=>x.measured)),pred:median(a.map(x=>x[mode]))}))
  grouped.sort((a,b)=>{
    const u=a[sortKey],v=b[sortKey]
    return (ascending?1:-1)*(typeof u==='number'?u-v:u.localeCompare(v))||a.op.localeCompare(b.op)
  })
  for(const b of document.querySelectorAll('[data-sort]')){
    if(b.dataset.sort===sortKey)b.parentElement.setAttribute('aria-sort',ascending?'ascending':'descending')
    else b.parentElement.removeAttribute('aria-sort')
  }
  $('rankingRows').innerHTML=grouped.map(x=>'<tr><th><button type="button" data-op="'+esc(x.op)+'">'+esc(x.name)+'</button></th>'+
   td([x.lib,x.n,us(x.med),us(x.pred),'<span class="'+(x.mape<=10?'green':'orange')+'">'+pct(x.mape)+'</span>',pct(x.worst)])+'</tr>').join('')||'<tr><td colspan="7">No matching inputs</td></tr>'
  detailTable()
}
function archives(data){
  const earlier=Object.fromEntries([...D.main,...D.history,...D.fresh].map(q=>[q.id,q]))
  const labels=Object.fromEntries(D.main.map(x=>[x.op,x]))
  const sweep=data.rows
  const spec=Object.entries(data.coverage)
  check(sweep.length===3219&&spec.length===44&&spec.reduce((n,[,v])=>n+v[1],0)===6052,'Incomplete archive')
  check(sweep.every(x=>median(x.samples)===x.measured&&(!x.published||earlier[x.published]?.measured===x.measured)),'Archive trial mismatch')
  for(const key of ['union','tile','warp','unionExtra','tileExtra','warpExtra']){
    const rows=sweep.filter(x=>(key.startsWith('union')||key.startsWith(x.kind))&&(!key.endsWith('Extra')||!x.published))
    const q=data.metrics[key]
    check(q.n===rows.length&&Math.abs(mean(rows.map(x=>abs(x)))-q.mape)<1e-7&&q.within10===rows.filter(x=>abs(x)<=10.0000001).length,'Score mismatch in '+key)
    sets[key]=rows
  }
  check(sets.unionExtra.length+D.distinct===3229,'Archive overlap')
  check(['local','cold'].every(m=>Math.abs(mean(sets.tile.map(x=>abs(x,m)))-data.metrics[m==='cold'?'tile_cold':'tile_resident'].mape)<1e-7),'Matrix controls')
  const sorted=spec.toSorted((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]||a[0].localeCompare(b[0]))
  $('archiveRows').innerHTML=sorted.map(([op,[n,total]])=>{
    const v=labels[op],tag=esc(v.name),action=n?'<a href="#scatter" data-archive="'+op+'">'+tag+'</a>':tag
    return '<tr><th>'+action+'</th>'+td([v.lib,count(n),count(total),pct(100*n/total)])+'</tr>'
  }).join('')
}
function ruleNote(){
  const opTest=scope().startsWith('operators'),tile=scope().startsWith('tile'),both=scope().startsWith('union'),warp=scope().startsWith('warp')
  $('mode').querySelector('[value=cold]').disabled=!tile
  $('mode').querySelector('[value=local]').textContent=tile?'Resident':both?'Local / resident':'Local'
  if(!tile&&$('mode').value==='cold')$('mode').value='stream'
  $('ruleNote').hidden=!(tile||both||warp||opTest)
  $('ruleNote').textContent=opTest?'Each dot is a single input from the precommitted new-operator test on board '+scope().slice(-1)+'. Predictions are identical on both boards.':tile?'Matrix dimensions are M × N × K. Stream charges every request. Resident removes the external charge. Share panels charges each input panel once, with no eviction.':both?'Instruction and matrix replays use different levels of detail. Filter to FP8 tiles for the panel-sharing rule.':'A matched block repeats across the grid. Its actual instruction path can vary. The timing data predates this replay.'
}
function detailTable(){
  if(!$('each').open){$('caseRows').replaceChildren();return}
  $('caseRows').innerHTML=active.map(x=>'<tr><th><button type="button" data-pick="'+x.id+'">'+esc(label(x))+'</button></th>'+
    td([x.samples.length,us(x.measured),us(x[mode]),delta(error(x,mode))])+'</tr>').join('')
}
function render(id) {
  ruleNote()
  active=filterInputs();mode=$('mode').value
  const n=active.length, es=active.map(x=>abs(x,mode))
  $('summaryBar').innerHTML=n?stats([[count(n),'inputs'],[count(active.reduce((a,x)=>a+x.samples.length,0)),'trials'],[pct(mean(es)),'MAPE'],[pct(median(es)),'median error'],
    [count(es.filter(e=>e<=10.00000001).length),'within 10%'],[count(active.filter(x=>x[mode]<x.measured).length),'early']]):'0 inputs'
  $('choice').innerHTML=active.map(x=>option(x.id,label(x))).join('')
  $('choice').disabled=$('save').disabled=!n
  renderPlot();rank();choose(id||point?.id)
}
function show(set='all',id='',query='',rule='stream'){
  $('cohort').value=set;$('search').value=query;$('library').value='All';$('mode').value=rule
  render(id)
}
function download(){
  const quote=z=>'"'+String(z).replaceAll('"','""')+'"'
  const rows=[['set','id','operator','library','t','d','stream_ns','local_ns','measured_median_ns','mode','signed_pct','history','samples_ns','method','program_id','panel_sharing_ns','earlier_id']]
  for(const r of active)rows.push([scope(),r.id,r.op,r.lib,r.t,r.d,r.stream,r.local,r.measured,mode,error(r,mode).toFixed(6),r.prior||'',r.samples.join(' '),r.kind||'',r.path??'',r.cold??'',r.published||''])
  const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='b300-'+scope()+'-'+mode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function registerOperators(frozen,o){
  const ids=Object.keys(o.boards).sort()
  for(const key of ids){
    const a=o.boards[key],metric=o.scores[key],lookup=new Map(a.rows.map(x=>[x.key,x]))
    check(a.board===key&&lookup.size===560&&metric.tasks+metric.omitted.length===560,'Incomplete operator measurements')
    const group=[]
    frozen.forEach((v,i)=>{
      const s=lookup.get(v.key)
      if(s.status==='excluded')return
      check(s.status==='matched'&&s.samples.length===21&&s.samples.every(t=>Number.isInteger(t)&&t>0),'Invalid trials')
      group.push({id:'new'+key+i,key:v.key,kind:'operator',board:key,op:v.op,lib:'PyTorch',name:v.op,t:v.t,d:v.d,
        samples:s.samples,measured:median(s.samples),stream:v.stream.ns,local:v.local.ns,ticks:v.stream.ticks,localTicks:v.local.ticks,
        requests:v.request_bytes,issues:v.issues,tiles:v.tiles,waves:v.waves,path:v.path,regs:v.regs,cap:v.cap,maxAbs:s.max_abs,
        launches:[{grid:[v.tiles,1,1],block:[128,1,1]}]})
    })
    for(const m of ['stream','local']){
      const q=metric[m],ae=group.map(x=>abs(x,m)),per=by(group,'path').map(grp=>mean(grp.map(x=>abs(x,m))))
      check(q.n===group.length&&Math.abs(mean(ae)-q.mape)<1e-7&&Math.abs(mean(per)-q.byPath)<1e-7&&
        ae.filter(x=>x<=10.00000001).length===q.within10&&group.filter(x=>x[m]<x.measured).length===q.short,'Operator score mismatch')
    }
    sets['operators'+key]=group
  }
  const bar=v=>'<div class="bar"><span><i style="width:'+v.toFixed(4)+'%"></i></span><b>'+pct(v)+'</b></div>'
  check(ids.join('')==='AB','Missing operator replication')
  const paired=sets.operatorsA.map((x,i)=>[x,sets.operatorsB[i]])
  check(paired.length===560&&paired.every(([x,y])=>x.key===y.key&&x.stream===y.stream),'Operator pair mismatch')
  const early=paired.filter(([x,y])=>x.stream<Math.min(...x.samples,...y.samples)).length
  const late=paired.filter(([x,y])=>x.stream>Math.max(...x.samples,...y.samples)).length
  const close=paired.filter(([x,y])=>Math.max(abs(x),abs(y))<=10).length
  const gap=median(paired.map(([x,y])=>Math.abs(x.measured-y.measured)*100/y.measured))
  const sided=paired.filter(([x,y])=>(x.stream-x.measured)*(y.stream-y.measured)>0)
  check(early===541&&late===14&&close===31&&sided.length===560&&pct(gap)==='0.57%','Cross-board comparison failed')
  $('pairedSummary').innerHTML=stats([[early,'faster than all 42 trials'],[late,'slower than all 42'],[close,'within 10% on both'],[pct(gap),'median gap between cards']])
  $('operatorSizes').innerHTML=o.scores.A.sizes.map((v,i)=>{
    const cells=ids.map(b=>{
      const a=o.scores[b].sizes[i],q=sets['operators'+b].filter(x=>x.t===v.t&&x.d===v.d)
      check(a.t===v.t&&a.d===v.d&&q.length===a.n&&Math.abs(mean(q.map(x=>abs(x)))-a.mape)<1e-7,'Operator size accounting')
      return '<a href="#scatter" data-board="'+b+'" data-operatorgrid="'+esc(shape(a))+'" aria-label="Board '+b+' at '+count(a.t*a.d/1024)+' blocks, '+pct(a.mape)+' mean error">'+bar(a.mape)+'</a>'
    })
    const y=o.scores.B.sizes[i]
    return '<tr><th>'+count(v.t*v.d/1024)+'</th>'+td([...cells,v.within10+' / '+y.within10,v.short+' / '+y.short])+'</tr>'
  }).join('')
  return ids
}
function challenge(rows,screen,opData){
  const boards=registerOperators(rows,opData)
  check(rows.length===560&&by(rows,'path').length===30&&by(rows,'op').length===35,'Incomplete forecast file')
  $('newOp').innerHTML=by(rows,'op').map(a=>option(a[0].op,a[0].op)).join('')
  function update(){
    const r=rows.find(x=>x.op===$('newOp').value&&x.t+'x'+x.d===$('newShape').value)
    const linked=[...new Set(rows.filter(x=>x.path===r.path&&x.op!==r.op).map(x=>x.op))]
    $('newPrediction').innerHTML=stats([[us(r.stream.ns)+' µs','stream'],[us(r.local.ns)+' µs','local'],[count(r.tiles),'blocks'],[r.waves,'waves'],[count(r.issues),'warp instructions']])
    $('newObserved').innerHTML=boards.map(b=>{
      const g=sets['operators'+b],x=g.find(y=>y.key===r.key)
      if(!x)return '<p>Board '+b+' · excluded by the test protocol</p>'
      return '<p>Board '+b+' · <b>'+us(x.measured)+' µs</b> median · '+delta(error(x))+' stream error · <a href="#scatter" data-operatorpoint="'+x.id+'">View on chart ↑</a></p>'+
        '<details><summary>21 trials on board '+b+' in ns</summary><div class="trials">'+x.samples.join(', ')+'</div></details>'
    }).join('')
    $('newPath').textContent=r.regs+' registers per thread · '+r.cap+' blocks per SM · '+count(r.request_bytes)+' bytes requested. '+
      (linked.length?'Same modeled program as '+linked.join(', ')+'. ':'Distinct among the 35 modeled programs. ')+(screen.rounding.includes(r.op)?'Uses the rounding rule.':'')
  }
  $('newShape').innerHTML=rows.filter(r=>r.op===rows[0].op).map(r=>option(r.t+'x'+r.d,shape(r))).join('')
  $('newOp').value='mish';$('newShape').value='1024x4096'
  $('newShape').onchange=$('newOp').onchange=update;update()
  const reason=by(Object.entries(screen.rejections).map(([op,cause])=>({op,cause})),'cause')
  $('rejected').innerHTML=reason.map(a=>'<p><b>'+esc(a[0].cause==='different branch structure'?'Unsupported control flow':'Unsupported instruction '+a[0].cause)+'</b></p><p>'+esc(a.map(r=>r.op).join(', '))+'</p>').join('')
}
function bounds(info) {
  intervals=info.rows.map(x=>({...x,r:D.main.find(r=>r.id===x.id)})).sort((a,b)=>a.status.localeCompare(b.status)||a.r.case-b.r.case)
  const floor=mean(intervals.map(({lo,hi,r})=>Math.max(0,lo-r.measured,r.measured-hi)/r.measured*100))
  check(intervals.length===69&&info.waves.length===93&&pct(floor)==='19.72%','Incorrect timing bound')
  const names={early:'Always early',late:'Always late',open:'Unresolved'}
  const rejected=intervals.filter(x=>x.status!=='open')
  check(rejected.length===27&&rejected.reduce((n,x)=>n+x.r.samples.length,0)===677,'Missing exclusions')
  $('boundCase').innerHTML=intervals.map(v=>option(v.id,names[v.status]+' · '+label(v.r))).join('')
  function draw(){
    const x=intervals.find(v=>v.id===$('boundCase').value),r=x.r
    const a=Math.min(...r.samples),b=Math.max(...r.samples),max=Math.max(x.hi,b)*1.03
    const bar=(l,u,n,c)=>'<div class="lane"><span>'+n+'</span><div class="baseline"><i style="color:'+c+';left:'+100*l/max+'%;width:'+100*(u-l)/max+'%"></i></div><span>'+count(l)+'–'+count(u)+' ns</span></div>'
    $('boundChart').innerHTML=bar(x.lo,x.hi,'Model bounds',hue.PyTorch)+bar(a,b,'Measured range',hue.FlashInfer)
    const msg=x.hi<a?'Even the model upper bound is '+count(a-x.hi)+' ns below the fastest trial.':
      x.lo>b?'The model lower bound exceeds the slowest trial by '+count(x.lo-b)+' ns.':'The ranges overlap. This test cannot rule out a different order.'
    $('boundResult').textContent=msg+' The measured median was '+count(r.measured)+' ns across '+r.samples.length+' trials.'
  }
  $('boundCase').value='m73';$('boundCase').onchange=draw;draw()
}
async function init(){
  const [data,forecasts,screen,limits,archive,opData]=await Promise.all(['measurements','forecasts','screen','intervals','sweep','operators'].map(getJSON))
  D=data;sets={primary:D.main.filter(r=>r.primary),all:D.main,grid:D.history,fresh:D.fresh,strict:D.fresh.filter(x=>x.prior==='new'),repeat:D.fresh.filter(x=>x.prior!=='new')}
  for(const [k,rows]of Object.entries(sets)){
    const m=D.metrics[k]
    check(rows.length===m.n&&rows.every(x=>median(x.samples)===x.measured)&&
      ['stream','local'].every(rule=>Math.abs(mean(rows.map(r=>abs(r,rule)))-m[rule==='stream'?'mape':'local'])<1e-7),'Inconsistent inputs for '+k)
  }
  $('strictOps').innerHTML=by(sets.strict,'op').map(a=>'<tr><th><a href="#scatter" data-strict="'+esc(a[0].op)+'">'+esc(a[0].name)+'</a></th>'+
    td([a.length,count(a.reduce((n,r)=>n+r.samples.length,0)),pct(mean(a.map(r=>abs(r)))),pct(mean(a.map(r=>abs(r,'local')))),a.filter(x=>abs(x)<=10.00000001).length])+'</tr>').join('')
  challenge(forecasts,screen,opData);bounds(limits);archives(archive)
  $('each').ontoggle=detailTable
  $('reset').onclick=()=>show('all','m15')
  $('search').oninput=()=>render()
  $('mode').onchange=$('library').onchange=()=>render()
  $('cohort').onchange=()=>{$('search').value='';$('library').value='All';render()}
  $('choice').onchange=()=>choose($('choice').value)
  $('save').onclick=download
  $('plot').addEventListener('keydown',e=>{
    if(!e.target.dataset.id)return
    if(['Enter',' '].includes(e.key)){e.preventDefault();choose(e.target.dataset.id)}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault()
      const i=active.findIndex(x=>x.id===e.target.dataset.id)
      choose(active[(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+active.length)%active.length].id,true)
    }
  })
  document.addEventListener('click',e=>{
    const u=e.target.closest('[data-set],[data-case],[data-id],[data-sort],[data-pick],[data-op],[data-strict],[data-window],[data-archive],[data-operatorgrid],[data-operatorpoint]')
    if(!u)return
    const a=u.dataset
    if(a.set)show(a.set,'','',a.mode||'stream')
    if(a.operatorgrid)show('operators'+a.board,'',a.operatorgrid)
    if(a.operatorpoint)show('operators'+a.operatorpoint[3],a.operatorpoint)
    if(a.archive)show(sets.tile.some(x=>x.op===a.archive)?'tile':'warp','',a.archive)
    if(a.case)show('all',a.case)
    if(a.id)choose(a.id)
    if(a.strict)show('strict','',a.strict)
    if(a.pick){choose(a.pick);$('scatter').scrollIntoView()}
    if(a.window){$('boundCase').value=a.window;$('boundCase').onchange()}
    if(a.sort){ascending=sortKey===a.sort?!ascending:['name','lib'].includes(a.sort);sortKey=a.sort;rank()}
    if(a.op){
      $('search').value=a.op
      const selected=active.find(x=>x.op===a.op)
      $('library').value=selected.lib
      render(selected.id);$('scatter').scrollIntoView()
    }
  })
  const query=new URLSearchParams(location.search)
  show(Object.hasOwn(sets,query.get('set'))?query.get('set'):'all',query.get('case')||'m15',query.get('op')||'', ['stream','local','cold'].includes(query.get('mode'))?query.get('mode'):'stream')
  document.body.dataset.ready='yes'
}
init().catch(e=>{$('error').hidden=false;$('error').textContent='Could not load the interactive report. '+e.message;console.error(e)})
