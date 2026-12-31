import {files,history,batches,lengths,fields,name,bits,key,median,saved,ticksToNs,confirm,compare,readGroups,obstruction,check,okAt,minimal,bestBits,policy} from './logic.mjs'
import {rules,digest} from './sim.mjs'
const $=id=>document.getElementById(id)
const put=(id,text)=>{$(id).textContent=text}
const html=(id,s)=>{$(id).innerHTML=s}
const format=(x,n=0)=>x.toLocaleString('en-US',{maximumFractionDigits:n})
const signed=(v,n=2)=>Math.abs(v)<0.5*10**(-n)?'0':(v>0?'+':'−')+Math.abs(v).toFixed(n)
const us=(y,n=4)=>format(y/2000,n)+' µs'
const micro=t=>format(t/2032,4)+' µs'
const press=(group,id)=>group.forEach(k=>$(k).setAttribute('aria-pressed',String(k===id)))
const option=(v,s)=>'<option value="'+v+'">'+s+'</option>'
const radio=(a,id,fn)=>a.forEach(s=>$(s).onclick=()=>{press(a,s);fn(s)})
const stat=(title,value,text,col='')=>'<div><span>'+title+'</span><b class="'+col+'">'+value+'</b><small>'+text+'</small></div>'
const blockTable=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(q=>'<td>'+q+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
let data,label=3,choice=3,scale='time',heatMode='observed',worker=null,inspect=3,lastPick=null
function params(){
  const b=+$('batch').value,t=+$('length').value,k=key(b,t),device=$('deviceId').value,rule=$('rule').value
  const cs=data.contrasts
  return {k,b,t,rule,device,a:cs.measured[k][device],r:data.support.parts[k][rule],cold:cs.models[k][rule].first}
}
function nav(){
  let anchor='top'
  for(const s of document.querySelectorAll('main>header,main>section'))if(s.getBoundingClientRect().top<126)anchor=s.id
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)anchor='verify'
  for(const a of document.querySelectorAll('.rail>a[href^="#"]')){
    if(a.hash==='#'+anchor)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
function resetExample(){
  $('batch').value='70';$('length').value='192';$('deviceId').value='A';$('rule').value='1210'
  label=3;choice=3;scale='time';press(['time','saving'],scale)
}
function chart(){
  const {a,r,rule,k,b,t,device}=params()
  put('config',policy(rule))
  const isTime=scale==='time',base=a[0].target
  const rows=history.map(h=>{
    const y=a[h],tick=r.finish[h&15]
    const measured=isTime?y.target/2000:saved(base,y.target)
    const sim=isTime?tick/2032:saved(r.finish[0],tick)
    const lo=isTime?y.small/2000:h?saved(base,y.large):0
    const hi=isTime?y.large/2000:h?saved(base,y.small):0
    return {h,measured,sim,lo,hi}
  })
  const min=Math.min(...rows.flatMap(o=>[o.lo,o.sim]))
  const max=Math.max(...rows.flatMap(o=>[o.hi,o.sim]))
  const pad=Math.max(.01,(max-min)/16),low=min-pad,high=max+pad,span=high-low
  const pos=v=>100*(v-low)/span
  const ticks=[0,.25,.5,.75,1],dec=span<5?2:1
  html('axis',ticks.map(x=>'<span style="left:'+x*100+'%">'+(low+span*x).toFixed(dec)+'</span>').join(''))
  const unit=isTime?'µs':'%'
  put('scaleNote',isTime?'Time per target launch · µs':'Time saved vs. disjoint median · %')
  const fmt=v=>isTime?format(v,4):signed(v,2)+'%'
  for(const row of rows){
    const {h,measured:y,sim:p,lo,hi}=row
    const bar=$('mask'+h),near=Math.abs(pos(y)-pos(p))<3?' near':''
    const desc=name(h)+', '+fmt(y)+(isTime?' µs':'')+' measured, '+fmt(p)+(isTime?' µs':'')+' simulated'
    bar.title=desc+' · device range '+lo.toFixed(3)+' to '+hi.toFixed(3)+' '+unit
    bar.setAttribute('aria-pressed',String(h===label))
    bar.setAttribute('aria-label',desc)
    bar.innerHTML='<span class="itemName"><span class="id">'+h+'</span>'+name(h)+'</span><span class="railLine">'+
      ticks.map(x=>'<i class="axisC" style="left:'+x*100+'%"></i>').join('')+
      (low<=0&&high>=0?'<i class="axisC zero" style="left:'+pos(0)+'%"></i>':'')+
      '<i class="spread" style="left:'+pos(lo)+'%;width:'+Math.max(0,pos(hi)-pos(lo))+'%"></i>'+
      '<i class="sim'+near+'" style="left:'+pos(p)+'%"></i><i class="med'+near+'" style="left:'+pos(y)+'%"></i></span>'+
      '<span class="teal">'+fmt(y)+'</span><span class="orange">'+fmt(p)+'</span>'
  }
  const obs=a[label],pred=r.finish[label&15],mis=r.miss[label&15],gain=saved(base,obs.target),change=pred-r.finish[0]
  const d=mis-r.miss[0]
  html('detail',stat(name(label)+' · card '+device,us(obs.target),signed(gain)+'% saved vs. none','teal')+
    stat('Virtual target · '+rule,micro(pred),change?signed(change,0)+' ticks vs. none':'No change in finish tick','orange')+
    stat('Virtual read misses',format(mis),d?format(Math.abs(d))+(d<0?' fewer':' more')+' vs. none':'No change in read misses'))
  const z=data.rounds.points[k][device][label]
  html('rawView','<p class="muted">Batch '+b+' · '+format(t)+' live tokens · '+name(label)+' · first two rounds discarded. Position is the randomized order within each round.</p>'+
    blockTable(['Round','Position','Previous · ns','Target · ns'],z.target.map((x,i)=>[i+1,z.place[i]+1,format(z.before[i]),format(x)])))
}
function table(){
  const {a,r,k,b,t,device,rule}=params(),m=+$('versus').value
  const rows=compare(data,rule,m),real=rows.map(s=>s.measured),model=rows.map(s=>s.model)
  const fields=rows.map(({measured:x,model:y})=>heatMode==='observed'?x:heatMode==='predicted'?y:x-y)
  const bound=Math.max(.5,...fields.map(Math.abs)),diff=heatMode==='residual'
  put('gridTitle',name(m)+' vs. none · '+rule)
  html('summary',stat('Median measured saving',signed(median(real))+'%',real.filter(x=>x>0).length+' of 40 medians were faster','teal')+
    stat('Median simulated saving',signed(median(model))+'%',model.filter(x=>!x).length+' of 40 predicted ties','orange')+
    stat('Entire observed ranges apart',rows.filter(s=>s.separate).length+' / 40',rows.filter(s=>s.blocks).length+' / 40 faster in all three blocks'))
  for(let i=0;i<rows.length;i++){
    const y=rows[i],v=fields[i],target=$('cell'+i)
    const a=.08+.42*Math.abs(v)/bound
    target.style.background=v>0?'rgba(20,169,162,'+a+')':v<0?'rgba(226,143,64,'+a+')':'#202934'
    target.setAttribute('aria-current',String(y.k===k&&y.device===device))
    target.title='B300 '+y.device+' · batch '+y.b+' · '+y.t+' live tokens · '+signed(y.measured)+'% measured, '+signed(y.model)+'% simulated'
    target.setAttribute('aria-label',target.title)
    target.textContent=signed(v,2)
  }
  put('heatCaption',(diff?'Measured minus simulated savings in percentage points.':'Time saved in percent relative to the disjoint median.')+
    ' Columns show live tokens. Rows show the card and batch. Teal marks positive values, amber marks negative values. Color intensity scales to this selection.')
}
function selectMask(h,update){
  label=h
  if(update){if(h!==0)$('versus').value=String(h);choice=h&15;controls()}
  chart();table()
}
function pick(b,t,d,m){
  $('batch').value=String(b);$('length').value=String(t);$('deviceId').value=d
  selectMask(m,true);grouping()
  $('one').scrollIntoView()
  $('mask'+m).focus({preventScroll:true})
}
function stop(message){
  if(worker)worker.terminate()
  worker=null
  $('cancel').hidden=true;$('start').disabled=false
  $('simStatus').classList.remove('error')
  put('simStatus',message)
}
function controls(){
  const {k,b,t,rule,device}=params()
  const cfg=[k,rule,choice].join('_')
  if(cfg!==lastPick){
    stop('Ready · '+name(choice)+' · mask '+choice+(history.includes(choice)?' · measured condition':' · simulation only'))
    html('runOut','');lastPick=cfg
  }
  put('pairTitle','Batch '+b+' · '+format(t)+' live tokens · rule '+rule)
  for(let n=0;n<4;n++){
    const on=!!(choice&(1<<n)),item=$('link'+n)
    item.setAttribute('aria-pressed',String(on))
    item.setAttribute('aria-label','Share '+fields[n]+' addresses')
    item.innerHTML='<b>'+fields[n]+'</b><span class="connector"></span><span>'+(on?'Shared':'Separate')+'</span>'
  }
}
function changeMask(x){
  choice=x
  if(history.includes(x))selectMask(x,false)
  controls()
}
function run(){
  const {k,b,t,r,rule,cold}=params()
  if(worker)return
  const mask=choice
  const fail=why=>{
    stop('Could not finish the replay. '+why)
    $('simStatus').classList.add('error')
  }
  try{
    $('start').disabled=true;$('cancel').hidden=false;html('runOut','')
    put('simStatus','Starting the simulator…')
    const w=worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
    w.onerror=e=>{if(worker===w)fail(e.message||'Worker error')}
    w.onmessage=({data:z})=>{
      if(worker!==w)return
      if(z.error){fail(z.error);return}
      if(z.stage){put('simStatus',z.stage+'…');return}
      const o=z.result,a=o.before,v=o.target
      if(o.b!==b||o.t!==t||o.mask!==mask||o.rule!==rule||a.ns!==cold||
         v.ticks!==r.finish[mask]||v.miss!==r.miss[mask]||v.ns!==ticksToNs(v.ticks)){
        fail('The live result disagrees with the recorded run.');return
      }
      const pairs=[['Time',micro(a.ticks),micro(v.ticks)],...[
        ['Finish tick','ticks'],['Instructions issued','issues'],['Port reservations','locks'],['Read misses','miss'],['Pending reads','held'],['Ready hits','hit'],['Sectors written','writes'],['Evicted tags','evict']
      ].map(([f,key])=>[f,format(a[key]),format(v[key])])]
      html('runOut','<div class="answer">'+blockTable(['Simulation','Previous','Target'],pairs)+'</div>'+
       '<p>For this target and rule, changing '+(r.required[0]?'metadata reuse was the only way to move the finish tick across the 16 address combinations.':'any of the four address groups left the finish tick unchanged.')+' The set affecting individual completions was <strong>'+bits(r.required[3]).toLowerCase()+'</strong>.</p>')
      stop('Verified mask '+mask+' · target ticks and misses match C++ · '+format(a.issues+v.issues)+' instructions issued')
    }
    w.postMessage({b,t,mask,rule})
  }catch(e){fail(e.message)}
}
function lens(){
  const variant=$('population').value,board=$('board').value,mode=$('mode').value,bp=+$('tol').value
  const profile=data.coding.profiles[variant+board]
  return {variant,board,mode,bp,profile,list:profile[mode].entries}
}
function grouping(){
  const {variant,board,mode,bp,profile,list}=lens()
  const {k,b,t,device}=params(),g=profile.order.indexOf(k+(board==='Common'?'':'_'+device))
  const curr=list[inspect-1]
  check(g>=0&&curr,'No group')
  const p=curr.partition[mode==='fixed'?0:g],cells=Array.from({length:curr.n},()=>[])
  for(let i=0;i<8;i++)cells[p[i]].push(name(history[i]))
  const local=mode==='chosen'
  const label=local?'Batch '+b+' · '+t+' tokens'+(board==='Common'?' · both cards':' · card '+device):'Same labels at every shape and card'
  const y=obstruction(readGroups(data,variant,board),curr.partition)
  html('grouping','<div class="headrow"><h3>'+label+'</h3><span class="digits '+(okAt(curr,bp)?'teal':'orange')+'">'+curr.n+' '+(curr.n===1?'label':'labels')+' · '+curr.pct.toFixed(4)+'% floor</span></div><div class="groups">'+
    cells.map((group,i)=>'<div class="bucket"><small>Label '+String.fromCharCode(65+i)+'</small>'+group.map(w=>'<span>'+w+'</span>').join('')+'</div>').join('')+'</div>')
  if(y.worst){
    const {x,y:z}=y.worst,shape=data.contrasts.keys[x.key]
    put('where','The tightest comparison for this assignment is at batch '+shape[0]+', '+format(shape[1])+' tokens. '+name(x.mask)+' on '+x.device+' ('+us(x.lo)+') and '+name(z.mask)+' on '+z.device+' ('+us(z.hi)+') must receive one prediction.'+
      (local?' The labels above follow the shape and device you selected at the top.':''))
  }else put('where','For this assignment, the target intervals have a common point within every class.')
}
function frontier(){
  const {variant,board,bp,mode,list}=lens(),n=minimal(data,variant,board,mode,bp)
  put('tolerance',(bp/100).toFixed(2)+'%')
  const best=bestBits(data,variant,board,bp)
  const f=n?list[n-1]:list[7]
  html('minResult',n?
   '<b>'+n+' '+(n===1?'label':'labels')+' required</b><span>Best worst error with '+n+' is '+f.pct.toFixed(4)+'%.'+(n>1?' With '+(n-1)+' it is '+list[n-2].pct.toFixed(4)+'%.':'')+'</span>':
   '<b class="orange">No solution</b><span>Even eight labels leave '+f.pct.toFixed(4)+'% error when both cards share one output.</span>')
  for(const x of list){
    const u=$('budget'+x.n),yes=okAt(x,bp)
    u.setAttribute('aria-pressed',String(inspect===x.n))
    u.title=x.n+' labels · '+x.num+'/'+x.den+' · '+(yes?'meets':'exceeds')+' the target'
    u.setAttribute('aria-label',u.title)
    u.innerHTML='<b>'+x.n+'</b><span class="meter '+(yes?'teal':'orange')+'" style="--limit:'+bp/10+'%"><i style="height:'+10*x.pct+'%"></i></span><span>'+x.pct.toFixed(2)+'%</span>'
  }
  html('subsets','<b>If we retain specific address flags</b><br>'+
    (best.length?best.map(x=>'<span class="teal">'+bits(x)+'</span>').join(' &nbsp; or &nbsp; '):'No subset meets this tolerance.')+
    '<br><span class="muted">These are all sufficient subsets with no removable flag. This comparison uses a fixed selection of flags, even when labels above vary by group. “Graph” distinguishes the same graph from another instance with shared pointers.</span>')
  grouping()
}
function resetBound(){
  $('population').value='Median';$('board').value='Separate';$('mode').value='fixed';$('tol').value='300'
  inspect=3;frontier()
}
function witness(){
  const c=data.coding.profiles.MedianSeparate.fixed.entries[2]
  const ix=+$('edge').value,e=c.edges[ix],[b,t]=data.contrasts.keys[e.key]
  const points={1:[78,42],2:[312,42],3:[312,204],4:[78,204]}
  const line=a=>{
    const [x1,y1]=points[a.a],[x2,y2]=points[a.b]
    return '<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" stroke="'+(a===e?'#f2b15c':'#46556b')+'" stroke-width="'+(a===e?4:1.7)+'"/>'
  }
  html('graph',c.edges.filter(a=>a!==e).map(line).join('')+line(e)+Object.entries(points).map(([k,[x,y]])=>{
    const active=e.a===+k||e.b===+k
    return '<g transform="translate('+x+','+y+')"><rect x="-68" y="-28" width="136" height="56" rx="9" fill="'+(active?'#3b3022':'#1f2a37')+'" stroke="'+(active?'#f2b15c':'#51627a')+'"/><text text-anchor="middle" y="-5" font-weight="600">'+name(+k)+'</text><text text-anchor="middle" y="14" style="font-size:11px;fill:'+(active?'#f9cf94':'#a1aec1')+'">'+(active?us(e.a===+k?e.x:e.y):'Mask '+k)+'</text></g>'
  }).join(''))
  const lo=e.x*.97/2000,hi=e.y*1.03/2000
  html('clash','<p>Batch '+b+' · '+format(t)+' live tokens · B300 '+e.board1+'</p><p>'+name(e.a)+' requires at least <strong>'+lo.toFixed(4)+' µs</strong> at 3%. '+name(e.b)+' allows at most <strong>'+hi.toFixed(4)+' µs</strong>.</p>'+
    '<div class="eq">One shared prediction forces at least <strong class="orange">'+(100*(e.x-e.y)/(e.x+e.y)).toFixed(4)+'%</strong> error.</div>')
  $('example').onclick=()=>pick(b,t,e.board1,e.a)
}
function build(){
  const conditions=history.filter(z=>z!==0)
  html('batch',batches.map(x=>option(x,x)).join(''))
  html('length',lengths.map(x=>option(x,format(x))).join(''))
  html('rule',rules.map(x=>option(x,x+(x==='1210'?' · read delays':x==='0000'?' · service only':''))).join(''))
  html('versus',conditions.map(x=>option(x,name(x))).join(''));$('versus').value='3'
  html('timeline',history.map(x=>'<button type="button" class="lineRow" id="mask'+x+'"></button>').join(''))
  html('links',fields.slice(0,4).map((_,i)=>'<button type="button" id="link'+i+'"></button>').join(''))
  html('trade',Array.from({length:8},(_,i)=>'<button type="button" id="budget'+(i+1)+'"></button>').join(''))
  const edges=data.coding.profiles.MedianSeparate.fixed.entries[2].edges
  html('edge',edges.map((a,i)=>option(i,name(a.a)+' and '+name(a.b))).join(''))
  $('edge').value=String(edges.findIndex(e=>(e.x-e.y)*1855===(e.x+e.y)*59))
  const rows=[]
  let grid='<div class="hm"><span>Batch</span>'+lengths.map(x=>'<span>'+format(x)+'</span>').join('')+'</div>'
  for(const b of batches)for(const d of ['A','B']){
    grid+='<div class="hm'+(d==='A'&&b!==6?' separator':'')+'"><span>'+d+' · '+b+'</span>'
    for(const t of lengths){
      grid+='<button type="button" class="cell" id="cell'+rows.length+'"></button>'
      rows.push({b,t,d})
    }
    grid+='</div>'
  }
  html('heatmap',grid)
  rows.forEach(({b,t,d},i)=>$('cell'+i).onclick=()=>pick(b,t,d,+$('versus').value))
  for(const h of history)$('mask'+h).onclick=()=>selectMask(h,true)
  for(let j=0;j<4;j++)$('link'+j).onclick=()=>changeMask(choice^(1<<j))
  for(const [id,n] of [['none',0],['both',3],['all',15]])$(id).onclick=()=>changeMask(n)
  $('start').onclick=run
  $('cancel').onclick=()=>stop('Canceled. You can rerun with the same settings.')
  $('edge').onchange=witness
  $('versus').onchange=table
  for(const f of ['batch','length','deviceId','rule'])$(f).onchange=()=>{chart();table();controls();grouping()}
  for(const f of ['population','board','mode'])$(f).onchange=frontier
  $('tol').oninput=frontier
  for(let i=1;i<=8;i++)$('budget'+i).onclick=()=>{inspect=i;frontier()}
  $('restoreBound').onclick=resetBound
  $('reset').onclick=()=>{resetExample();selectMask(3,true);grouping()}
  radio(['time','saving'],scale,k=>{scale=k;chart()})
  radio(['observed','predicted','residual'],heatMode,k=>{heatMode=k;table()})
  resetExample();resetBound();witness();chart();table();controls()
  nav();addEventListener('scroll',nav,{passive:true})
  addEventListener('pagehide',()=>{if(worker)stop('Canceled.')})
}
async function load(){
  const all=await Promise.all(Object.entries(files).map(async([name,hash])=>{
    const res=await fetch(name+'.json')
    if(!res.ok)throw Error(name+' data unavailable')
    const buf=await res.arrayBuffer()
    if(await digest(buf)!==hash)throw Error(name+' data changed')
    return [name,JSON.parse(new TextDecoder().decode(buf))]
  }))
  data=Object.fromEntries(all)
  const a=confirm(data)
  check(data.contrasts.rules.join()===rules.join(),'Missing rules')
  build()
  put('status','Verified '+format(a.pairs)+' measured pairs · '+format(a.cases)+' simulated pairs · '+a.slots+' exact bounds · retrospective study')
}
load().catch(e=>{
  if(worker)stop('')
  $('start').disabled=true
  $('status').classList.add('error')
  put('status','Could not verify the experiment. '+e.message)
})
