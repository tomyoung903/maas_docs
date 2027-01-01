import {band,compare,budget,optimal,anyRate,witness} from './ranges.mjs'
const $=k=>document.getElementById(k)
const fmt=(n,d=0)=>n.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d})
const range=(a,b,d=0)=>fmt(a,d)+' to '+fmt(b,d)
const signed=x=>(x>0?'+':'')+fmt(x,2)
const tiles=[8192,16384,32768]
const allBoards=['A','B']
const ternary='lerp_tensor'
const fromFile=async file=>{
  const response=await fetch('./'+file+'.json')
  if(!response.ok)throw new Error(file)
  return response.json()
}
const nominal=()=>budget(25400,762,12500)
let rows,bounds,scores,differences,all,ones,twos,matrix
let board='A',unary='sign',binary='mse',set=nominal(),chosen=new Map()
let editOp='sign',filter='all'
function select(names){
  chosen=new Map(names.map(k=>[k,7]))
}
function picked(){
  return all.filter(k=>chosen.get(k)===7)
}
function setBit(op,i,value){
  const n=chosen.get(op)||0
  const mask=value?(n|(1<<i)):(n&~(1<<i))
  if(mask===0)chosen.delete(op)
  else chosen.set(op,mask)
}
function pop(n){return ((n>>2)&1)+((n>>1)&1)+(n&1)}
function matches(b,ops){
  return matrix.filter(v=>v.boards.includes(b)&&ops.includes(v.x)&&ops.includes(v.y)&&ops.includes(ternary))
}

function verify(){
  all=Object.keys(rows).sort()
  ones=all.filter(k=>rows[k].arity===1)
  twos=all.filter(k=>rows[k].arity===2)
  if(all.length!==35||ones.length!==30||twos.length!==4||rows[ternary].arity!==3)throw new Error('panel')
  matrix=ones.flatMap(x=>twos.map(y=>{
    const vs=[x,y,ternary]
    const boards=allBoards.filter(b=>!anyRate(rows,b,100,3,vs).ok).join('')
    return {x,y,boards}
  }))
  if(matrix.filter(v=>v.boards==='AB').length!==54)throw new Error('shared count')
  for(const b of allBoards){
    if(matches(b,all).length!==(b==='A'?80:55))throw new Error('count')
    for(const mode of ['nominal','common']){
      const t=optimal(bounds,b,mode),p=compare(rows,b,t)
      if(!p.fit||p.gap!==0)throw new Error('endpoint')
      for(const z of p.rows)witness(z,p.lower.left)
    }
  }
}
function number(name){
  return '<b>'+name+'</b>'
}
const textFor=(k)=>k==='AB'?'both boards':k?'board '+k:'neither board'
function displayGrid(){
  const v=matrix.find(t=>t.x===unary&&t.y===binary)
  $('pairChoice').innerHTML=number(unary)+' + '+number(binary)+' + '+number(ternary)+' at all three sizes. This group fails the free-clock test at 3% on '+number(textFor(v.boards))+'. <a href="#run">Inspect the timings ↑</a>'
  $('heads').innerHTML='<tr><th>One input ↓</th>'+twos.map(k=>'<th>'+k+'</th>').join('')+'</tr>'
  const visible=v=>filter==='all'||(v.boards||'none')===filter
  const color=v=>v.boards==='AB'?'dual':v.boards||'neither'
  const trs=[]
  for(const x of ones){
    const vs=matrix.filter(v=>v.x===x)
    if(!vs.some(visible))continue
    const entries=vs.map(v=>visible(v)?'<td><button data-unary="'+x+'" data-binary="'+v.y+'" aria-label="'+x+' and '+v.y+' fail on '+textFor(v.boards)+'" aria-pressed="'+(unary===x&&binary===v.y)+'" class="'+color(v)+'">'+(v.boards||'·')+'</button></td>':'<td></td>')
    trs.push('<tr><th scope="row">'+x+'</th>'+entries.join('')+'</tr>')
  }
  $('cells').innerHTML=trs.join('')
}

function selector(names,compact){
  const titles='<tr><th scope="col">Operator</th>'+tiles.map(n=>'<th scope="col">'+fmt(n)+' blocks</th>').join('')+'</tr>'
  const items=names.map(op=>{
    const v=rows[op],mask=chosen.get(op)||0
    const active=mask===7
    const cells=tiles.map((n,j)=>{
      const tag=op+', '+fmt(n)+' blocks'+(compact?'':' in full list')
      const val=fmt(v[board][j][1])
      return '<td><label title="'+tag+'"><input type="checkbox" data-key="'+op+'" data-col="'+j+'" aria-label="'+tag+'"'+(mask&(1<<j)?' checked':'')+'><span>'+val+'</span></label></td>'
    })
    return '<tr class="'+(active?'on':'off')+'"><th scope="row"><button data-series="'+op+'" aria-label="'+(active?'Clear all ':'Select all ')+op+(compact?'':' in full list')+'">'+op+'</button></th>'+cells.join('')+'</tr>'
  })
  return '<div class="scroller"><table class="selector"><caption>Board '+board+' · medians in ns · click an operator to toggle all three</caption><thead>'+titles+'</thead><tbody>'+items.join('')+'</tbody></table></div>'
}
function displayFull(){
  const key=$('find').value.trim().toLowerCase()
  const names=all.filter(x=>x.includes(key))
  $('fullGrid').innerHTML=names.length?selector(names,false):'<p>No matching operator.</p>'
}
function recommend(names){
  const hits=matches(board,names)
  if(hits.length)return [hits[0].x,hits[0].y,ternary]
  return names.slice(0,3)
}
function displaySelection(){
  const complete=picked()
  const failures=matches(board,complete)
  const count=Array.from(chosen.values()).reduce((n,x)=>n+pop(x),0)
  const possible=!failures.length
  if(complete.length&&anyRate(rows,board,100,3,complete).ok!==possible)throw new Error('Time and set tests disagree')
  const note=failures.length===1?'Contains one minimal failure.':failures.length?'Contains '+failures.length+' minimal failures.':'Contains no minimal failures.'
  $('verdict').className='headline '+(possible?'yes':'no')
  $('verdict').innerHTML='<div><strong>'+count+' of 105 inputs</strong><span>'+complete.length+' complete operators</span></div><div><strong>'+(possible?'3% is possible':'3% is impossible')+'</strong><span>Free clock on '+board+'. '+note+'</span></div>'
  const listed=chosen.size>6?recommend(complete.length?complete:[...chosen.keys()]):[...chosen.keys()]
  $('selection').innerHTML=(!chosen.size?'<p class="muted">Use the full list below to choose timings.</p>':
    (chosen.size>6?'<p class="muted">Showing '+(failures.length?'one failing group':'a sample')+' from your selection. The calculation uses every checked input.</p>':'')+selector(listed,true))
  displayFull()
  $('drop').disabled=!complete.length
  $('cardA').setAttribute('aria-pressed',String(board==='A'))
  $('cardB').setAttribute('aria-pressed',String(board==='B'))
}
function clockText(win,w){
  const tick=z=>fmt(1000*z.n/(z.d*w),3)+' ps'
  const why=z=>z.from.length?' ('+z.from.join(' and ')+')':''
  if(win.bad)return 'No clock can bridge the gap between '+win.bad.join(' and ')+'.'
  if(!win.ok||win.hi&&win.hi.n<=0)return 'No positive tick works. The lower bound is '+tick(win.lo)+why(win.lo)+' and the upper bound is '+tick(win.hi)+why(win.hi)+'.'
  if(win.lo.n===0&&!win.hi)return 'Every positive tick length works at this tolerance.'
  if(win.lo.n===0)return 'Any positive tick up to '+tick(win.hi)+' works at this tolerance.'
  if(!win.hi)return 'Any tick of at least '+tick(win.lo)+' works at this tolerance.'
  if(BigInt(win.lo.n)*BigInt(win.hi.d)===BigInt(win.hi.n)*BigInt(win.lo.d))return 'Only one tick length works at this tolerance, '+tick(win.lo)+' (rounded).'
  return 'Feasible tick lengths run from '+tick(win.lo)+' to '+tick(win.hi)+'.'
}
function drawGraph(){
  const ops=picked(), {w,e,q}=set
  const ps=1000*q/w, pct=100*e/w
  $('q').value=Math.round(ps)
  $('eps').value=Math.round(100*pct)
  $('qValue').textContent=fmt(ps,3)+' ps'
  $('eValue').textContent=fmt(pct,Number.isInteger(100*pct)?2:5)+'%'
  $('q').setAttribute('aria-valuetext',$('qValue').textContent)
  $('eps').setAttribute('aria-valuetext',$('eValue').textContent)
  $('bars').hidden=!ops.length
  if(!ops.length){
    $('current').textContent='No operator has three sizes selected. There is no restriction on the shared grid contribution.'
    $('rates').textContent='Every positive clock works.'
    return
  }
  const p=compare(rows,board,set,ops)
  const order=ops.length<=6?ops:[...new Set([p.lower.op,p.upper.op,...ops])].slice(0,6)
  const group=order.map(k=>p.rows.find(r=>r.op===k))
  const mi=Math.min(0,...group.map(z=>z.lo)),ma=Math.max(0,...group.map(z=>z.hi))
  const margin=Math.max((ma-mi)*.05,1),a=mi-margin,b=ma+margin
  const pos=n=>Math.min(100,Math.max(0,100*(n-a)/(b-a)))
  function rect(lo,hi,cls='bar'){
    return '<span class="'+cls+'" style="left:'+pos(lo)+'%;width:'+(pos(hi)-pos(lo))+'%"></span>'
  }
  function line(name,r,z,kind){
    return '<div class="brow '+kind+'"><b>'+name+'</b><div class="track"><i style="left:'+pos(0)+'%"></i>'+r+'</div><span>'+z+'</span></div>'
  }
  $('bars').innerHTML='<div class="caption">Allowed shared contribution to C · ns</div>'+
    group.map(r=>line(r.op,rect(r.lo,r.hi),range(r.lo,r.hi,1),'arity'+r.arity)).join('')+
    line(p.fit?'Common':'Gap',p.fit?rect(p.lower.lo,p.upper.hi):rect(p.upper.hi,p.lower.lo),
      (p.fit&&p.gap===0?'One point':fmt(Math.abs(p.gap),2)+' ns'),p.fit?'yes':'no')+
    (ops.length>6?'<small>Showing six operators, including the tightest constraints. All '+ops.length+' contribute.</small>':'')
  $('current').textContent=p.fit?(p.gap===0?'At this precise setting the only shared contribution is '+fmt(p.lower.lo,5)+' ns.':'At this setting the shared contribution can be '+range(p.lower.lo,p.upper.hi,2)+' ns.'):'At this setting '+p.lower.op+' requires at least '+fmt(p.lower.lo,2)+' ns while '+p.upper.op+' allows at most '+fmt(p.upper.hi,2)+' ns.'
  $('rates').textContent=clockText(anyRate(rows,board,w,e,ops),w)
}

const policies=['D','Whole','First','Last','Even','Open']
const descriptions=['21 slots per SM','22 slots per SM','Extra slot on first 93 SMs','Extra slot on last 93 SMs','93 extra slots spaced across SMs','No slot limit']
function inspector(){
  $('inspect').value=editOp
  $('insBoard').textContent='Board '+board+' · 2,032 MHz'
  const v=rows[editOp], r=band(v,board,budget(254,0,125))
  $('readingRows').innerHTML=tiles.map((n,i)=>{
    const time=v[board][i]
    return '<tr><td>'+fmt(n)+'</td><td>'+v.ticks[i].map(x=>fmt(x)).join(' · ')+'</td><td>'+range(time[0],time[2])+'</td><td>'+fmt(time[1])+'</td></tr>'
  }).join('')
  const dir=r.left>0?'The observed increase exceeds every modeled increase by at least '+fmt(r.lo,2)+' ns in C.':r.right<0?'Every modeled increase exceeds the observed increase by at least '+fmt(-r.hi,2)+' ns in C.':'The two ranges for C overlap.'
  $('readingGap').innerHTML='<b>'+editOp+'</b> on '+board+' gives C between '+range(...r.raw)+' ns. The six forecasts allow '+range(r.model[0]*125/254,r.model[1]*125/254,2)+' ns. '+dir
}
function update(){
  displaySelection()
  drawGraph()
  inspector()
}
let special=''
function caseSet(x,y,recenter=true){
  unary=x;binary=y;editOp=x
  special='';set=nominal()
  select([x,y,ternary])
  displayGrid()
  update()
  if(recenter)$('pairChoice').scrollIntoView({block:'nearest'})
}
function resetFilter(){
  filter='all'
  $('filter').value=filter
  $('find').value=''
}
function events(){
  for(const b of allBoards)$('card'+b).onclick=()=>{
    board=b
    if(special)set=optimal(bounds,b,special)
    update()
  }
  $('defaultSet').onclick=()=>{resetFilter();caseSet('sign','mse',false)}
  $('drop').onclick=()=>{
    const k=picked().includes(ternary)?ternary:picked().at(-1)
    if(k)setBit(k,2,false)
    special=''
    update()
  }
  $('everything').onclick=()=>{select(all);update()}
  $('clear').onclick=()=>{
    select([]);special='';$('find').value='';$('editAll').open=true;update()
  }
  $('find').oninput=displayFull
  for(const id of ['selection','fullGrid']){
    function refresh(old){
      special=''
      update()
      const again=Array.from($(id).querySelectorAll('input,button')).find(w=>w.getAttribute('aria-label')===old.getAttribute('aria-label')||
        (w.dataset.series&&w.dataset.series===old.dataset.series))
      if(again)again.focus({preventScroll:true})
    }
    $(id).onchange=e=>{
      const t=e.target
      if(!t.dataset.key)return
      setBit(t.dataset.key,Number(t.dataset.col),t.checked)
      refresh(t)
    }
    $(id).onclick=e=>{
      const t=e.target.closest('button[data-series]')
      if(!t)return
      const k=t.dataset.series
      if(chosen.get(k)===7)chosen.delete(k)
      else chosen.set(k,7)
      refresh(t)
    }
  }
  $('nominal').onclick=()=>{special='';set=nominal();drawGraph()}
  for(const [id,type]of [['best','common'],['fixed','nominal']])$(id).onclick=()=>{
    special=type
    select(all);set=optimal(bounds,board,type);update()
  }
  for(const id of ['q','eps'])$(id).oninput=()=>{
    special=''
    set=id==='eps'&&set.q*254===set.w*125?budget(2540000,254*Number($('eps').value),1250000):budget(10000,Number($('eps').value),10*Number($('q').value))
    drawGraph()
  }
  $('filter').onchange=()=>{filter=$('filter').value;displayGrid()}
  $('onlyB').onclick=()=>{
    $('filter').value=filter='B'
    const pair=matrix.find(v=>v.boards==='B')
    caseSet(pair.x,pair.y)
  }
  $('cells').onclick=e=>{
    const t=e.target.closest('button[data-unary]')
    if(!t)return
    const {unary:x,binary:y}=t.dataset
    caseSet(x,y,false)
    const active=Array.from($('cells').querySelectorAll('button')).find(k=>k.dataset.unary===x&&k.dataset.binary===y)
    if(active)active.focus({preventScroll:true})
    $('pairChoice').scrollIntoView({block:'nearest'})
  }
  $('inspect').onchange=()=>{editOp=$('inspect').value;inspector()}
}
async function run(){
  ;[rows,bounds,scores,differences]=await Promise.all(['triples','bends','hardware','differences'].map(fromFile))
  verify()
  $('policies').innerHTML=policies.map((k,i)=>'<tr><td>'+k+'</td><td>'+descriptions[i]+'</td><td>'+fmt(scores.A[k].mae[2],2)+'</td><td>'+fmt(scores.B[k].mae[2],2)+'</td><td>'+fmt(differences.later.ns[k].changed)+'</td></tr>').join('')
  $('inspect').innerHTML=all.map(x=>'<option>'+x+'</option>').join('')
  events()
  caseSet('sign','mse',false)
  $('status').textContent=''
}
run().catch(err=>{
  $('status').textContent='Interactive checks could not load. Download the verified archive for offline use.'
  console.error(err)
})
