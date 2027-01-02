import {all,records,verify,essential,classify,index,ok,ratio} from './engine.mjs'
const $=id=>document.getElementById(id)
const read=async key=>{
  const r=await fetch(new URL(key+'.json',import.meta.url))
  if(!r.ok)throw Error(key+' is unavailable')
  return r.json()
}
const title={at_add:'ATen add',at_mul:'ATen multiply',at_gelu:'ATen GELU',at_tanhgelu:'ATen tanh GELU',at_silu:'ATen SiLU',v_combine:'vLLM MoE sum',fi_swiglu:'FlashInfer SwiGLU'}
const nf=new Intl.NumberFormat('en-US')
const fmt=n=>nf.format(n)
const fix=(n,d=3)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const as=v=>fix(ratio(v))+' ns'
const table=(head,rows)=>`<table><thead><tr>${head.map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr><th scope="row">'+r[0]+'</th>'+r.slice(1).map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table>`
const summary=(v,l,t)=>`<div><b>${v}</b><span>${l}</span><small>${t}</small></div>`
const setText=(id,s)=>{$(id).textContent=s}
const range=(a,b)=>a+'–'+b
const modes=new Map()
const get=key=>{
  if(!modes.has(key))modes.set(key,read(key).catch(e=>{modes.delete(key);throw e}))
  return modes.get(key)
}
function compact(i){
  const q=data[i]
  return (i===54?'SwiGLU':'MoE')+' '+fmt(q.rows)
}
let data,tests,quart,seq=0,url=''
const label=i=>title[data[i].name]+' · '+fmt(data[i].rows)+' rows · '+data[i].size+' MiB'
const position=(i,p)=>`#${i} · call ${p+1}`
const subset=a=>tests.power.find(u=>u.ids.length===a.length&&u.ids.every(j=>a.includes(j)))
const opt=v=>ratio(v.cert.value)
function renderQuartet(){
  const buttons=Array.from($('quartet').children)
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(quart.includes(+b.value))))
  const e=subset(quart),sol=verify(data,'free',e.ids,e.cert)
  const pairs=tests.power.filter(r=>r.ids.length===2&&r.ids.every(j=>quart.includes(j))).sort((a,b)=>opt(b)-opt(a))
  const maxPair=pairs.length?opt(pairs[0]):0
  const v=ratio([sol.n,sol.d]),axis=120
  const bar=(name,x)=>`<div class="line"><span>${name}</span><span class="track"><i class="${x>32?'fail':'pass'}" style="width:${100*x/axis}%"></i></span><b>${fix(x)} ns</b></div>`
  $('plot').innerHTML=bar('Allowance',32)+(pairs.length?bar('Hardest pair',maxPair):'')+bar('Selected group',v)
  $('plot').setAttribute('aria-label',`32 ns allowed. Selected group minimum ${fix(v)} ns. Hardest pair ${pairs.length?fix(maxPair)+' ns':'unavailable'}.`)
  const pass=ok(e.cert,32)
  const verdict=pass?'A single mixture works.':'No single mixture works.'
  const note=pass?'All selected ranges are within the allowance.':`The best possible mixture exceeds the allowance by ${fix(v-32)} ns.`
  $('groupDecision').innerHTML=`<strong>${verdict}</strong> ${note} ${quart.length===1?'Select another input to form a pair.':pairs.length+' of '+pairs.length+' pairs pass separately.'}`
  $('six').innerHTML=pairs.length?table(['Inputs · rows','Best miss','At 32 ns'],pairs.map(r=>[r.ids.map(compact).join(' + '),as(r.cert.value),'Pass'])):''
}
function setupQuartet(){
  const choices=[14,76,38,54]
  const select=items=>{quart=items;renderQuartet()}
  for(const i of choices){
    const b=document.createElement('button')
    b.type='button';b.value=i
    b.innerHTML=`<span>${i===54?'FlashInfer SwiGLU':'vLLM MoE sum'}</span><b>${fmt(data[i].rows)} rows</b><small>${data[i].size} MiB sweep</small>`
    b.onclick=()=>{
      const next=quart.includes(i)?quart.filter(j=>j!==i):[...quart,i]
      if(next.length)select(next)
      else setText('groupDecision','Keep one input selected. Select another input first to switch.')
    }
    $('quartet').append(b)
  }
  $('useAll').onclick=()=>select([...choices])
  $('useHard').onclick=()=>select([14,54])
  $('useThree').onclick=()=>select([14,38,54])
  $('noSwi').onclick=()=>select([14,76,38])
  select(choices)
  $('fourbox').hidden=false
}
function showEdge(){
  const x=+$('extra').value
  setText('extraValue',x+' ns')
  const enough=BigInt(x)*1493526942n>=40996263307n
  const label=enough?'Pass. A common mixture exists.':'Fail. No common mixture exists.'
  $('edgeAnswer').innerHTML=`<b>${label}</b> The first SwiGLU range is now ${range(fmt(3648-x),'4,160')} ns. The other five ranges and 32 ns allowance stay fixed.`
}
function setupEdge(){
  $('extra').oninput=showEdge
  for(const [key,x]of [['original',0],['short',27],['enough',28]])$(key).onclick=()=>{$('extra').value=x;showEdge()}
  showEdge();$('edgebox').hidden=false
}
function details(sol,ids){
  const mix=sol.weights.map(([j,w])=>'column '+j+' × '+fix(100*ratio([w,sol.w]),5)+'%')
  const h=sol.seen.filter(z=>z.h!==0n).map(z=>position(z.id,z.p)+' '+(z.h>0n?'early':'late')+' × '+fix(Math.abs(ratio([z.h,2n*sol.Q])),6))
  const msg=h.length?`The following weighted errors give at least ${as([sol.n,sol.d])} on each of the 161 columns. The same inequality holds for any average. ${h.join(', ')}.`:'Zero is the lower bound because the error cannot be negative.'
  const cycle=sol.n+' / '+sol.d
  $('proofText').innerHTML=`<p><b>Achievable.</b> ${mix.join(', ')}. The same weights apply to every selected call.</p><p><b>Lower bound.</b> ${msg}</p><p>The two numbers agree exactly at <code>${cycle}</code> ns. The displayed weights are rounded.</p>`
  const rows=ids.flatMap(i=>data[i].trials.map(t=>[i,...t]))
  $('observations').innerHTML=table(['Input','Order','Call 1 (ns)','Call 2 (ns)','Call 3 (ns)'],rows)
  if(url)URL.revokeObjectURL(url)
  const csv=['id,key,operator,rows,sweep_mib,order,first_ns,second_ns,third_ns',...rows.map(([i,...t])=>[i,data[i].key,data[i].name,data[i].rows,data[i].size,...t].join(','))]
  url=URL.createObjectURL(new Blob([csv.join('\n')+'\n'],{type:'text/csv'}))
  $('download').href=url;$('download').download='b300-'+ids.join('-')+'.csv'
}
function choose(i,j,mode,budget=32){
  $('first').value=i;$('second').value=j
  $('profile').value=mode;$('budget').value=budget
  return showPair()
}
function printPair(board,mode,i,j,b){
  const ids=[Math.min(i,j),Math.max(i,j)],c=board[index(i,j)]
  const sol=verify(data,mode,ids,c)
  const s=classify(board,b)
  const a=ids.map(i=>board[index(i,i)])
  const pass=ok(c,b),both=a.every(q=>ok(q,b))
  const item=i=>summary(as(board[index(i,i)][3]),'#'+i+' on its own',title[data[i].name]+' · '+fmt(data[i].rows))
  $('pairStats').innerHTML=item(i)+item(j)+summary(as(c[3]),'One rule for both',b+' ns allowed')
  const reason=pass?'A common mixture exists.':both?'They pass separately and fail together.':'At least one input already fails on its own.'
  const value=ratio([sol.n,sol.d])
  $('pairAnswer').innerHTML=`<strong>${reason}</strong> The best common mixture ${pass?'has '+fix(b-value)+' ns to spare.':'needs '+fix(value-b)+' ns more per call.'}`
  const z=n=>fix(ratio([n,sol.den]),3)
  const sorted=sol.seen.slice().sort((a,b)=>(a.id===i?0:1)-(b.id===i?0:1)||a.p-b.p)
  $('calls').innerHTML=table(['Input · position','Measured (ns)','Delay (ns)','Clock interval + delay (ns)','Gap (ns)'],sorted.map(t=>[
    position(t.id,t.p),range(fmt(t.lo),fmt(t.hi)),z(t.offset),t.first===t.last?z(t.first):range(z(t.first),z(t.last)),t.gap>BigInt(b)*sol.den?'<strong class="warn">'+z(t.gap)+'</strong>':z(t.gap)]))
  details(sol,ids)
  $('survey').innerHTML=`<p>Across the archive, <b>${s.ready} of 126</b> inputs pass separately. Among pairs of those inputs, <b>${fmt(s.compatible)}</b> pass together and <b>${fmt(s.conflict)}</b> conflict.</p>`
  $('hardest').hidden=!s.pair
  $('hardest').onclick=()=>choose(...s.pair,mode,b)
  const ps=s.partners[i].filter(k=>k!==j)
  $('nextPartner').hidden=!ps.length
  $('nextPartner').onclick=()=>choose(i,ps.find(r=>r>j)??ps[0],mode,b)
}
async function showPair(){
  const now=++seq,mode=$('profile').value,i=+$('first').value,b=+$('budget').value
  if(+$('second').value===i)$('second').value=(i+1)%126
  for(const option of $('second').options)option.disabled=+option.value===i
  const j=+$('second').value
  $('pairbox').setAttribute('aria-busy','true')
  for(const el of ['pairStats','calls','survey','proofText','observations'])$(el).replaceChildren()
  $('hardest').hidden=$('nextPartner').hidden=$('download').hidden=true
  setText('pairAnswer','Checking the common rule…')
  try{
    const board=await get(mode)
    if(now!==seq)return
    printPair(board,mode,i,j,b)
    $('download').hidden=false
  }catch(err){
    if(now===seq)setText('pairAnswer','Could not check this selection. Reload to try again.')
    console.error(err)
  }finally{if(now===seq)$('pairbox').removeAttribute('aria-busy')}
}
async function init(){
  const [a,test]=await Promise.all([read('board'),read('essential'),get('free')])
  data=records(a);tests=test
  essential(data,'free',tests.cases.free)
  for(const node of [$('first'),$('second')]){
    for(const i of [...all].sort((i,j)=>title[data[i].name].localeCompare(title[data[j].name])||data[i].rows-data[j].rows)){
      node.add(new Option(label(i)+' · #'+i,i))
    }
  }
  for(const key of ['profile','first','second','budget'])$(key).onchange=showPair
  for(const [k,i,j,p]of [['exception',45,54,'free'],['near',14,54,'free'],['multiply',11,88,'direct'],['commonDelay',54,64,'flex']])$(k).onclick=()=>choose(i,j,p)
  setupQuartet()
  setupEdge()
  await choose(45,54,'free')
  $('pairbox').hidden=false
  $('status').hidden=true
}
init().catch(err=>{
  console.error(err)
  setText('status','The interactive checks could not load. The tables and downloads remain available.')
})
