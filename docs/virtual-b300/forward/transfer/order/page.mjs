import * as q from './order.mjs'
const $=id=>document.getElementById(id)
const html=(id,s)=>$(id).innerHTML=s
const show=(id,s)=>$(id).textContent=s
const assert=(b,msg)=>{if(!b)throw Error(msg)}
const fmt=n=>n.toLocaleString('en-US')
const sign=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0'
const cells=(row,t='td')=>row.map(x=>'<'+t+'>'+x+'</'+t+'>').join('')
const table=(head,rows,cls='')=>'<div class="scroll"><table class="'+cls+'"><thead><tr>'+cells(head,'th')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cells(row)+'</tr>').join('')+'</tbody></table></div>'
const short=x=>x.name.replace(/-\d+x\d+$/,'')
const first=(x,y)=>short(x)+' − '+short(y)
const label=a=>a.board+' · '+a.blocks
const fail=e=>{$('status').className='warning';show('status','Experiment paused. '+e.message)}
const on=(el,callback,how='click')=>{
  const node=typeof el==='string'?$(el):el
  node.addEventListener(how,e=>{try{callback(e)}catch(x){fail(x);throw x}})
}
async function data(n,hash){
  const r=await fetch(n+'.json')
  assert(r.ok,'Could not read '+n)
  const raw=await r.arrayBuffer()
  const sum=await crypto.subtle.digest('SHA-256',raw)
  const h=Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join('')
  assert(h===hash,n+' changed. Reload the page.')
  return JSON.parse(new TextDecoder().decode(raw))
}

let C,O,S,T,result,offset=0,timer,marked=-1
const knobs=['e','r','s']
function choice(){return knobs.map(k=>Number($(k).value))}
function choose(d,which=-1){
  assert(d.length===3&&d.every(v=>Number.isInteger(v)&&v>=1&&v<=48),'Delays must be between 1 and 48 ticks.')
  d.forEach((v,i)=>$(knobs[i]).value=v)
  marked=which
  run()
}
function layout(){
  const a=[1,8,16,24,32,40,48],b=[1,8,16,24,32,40,48]
  const v=a.map(i=>'<text text-anchor="middle" x="'+(39.5+7*i)+'" y="265">'+i+'</text>').join('')
  const u=b.map(i=>'<text text-anchor="end" x="35" y="'+(254.5-5*i)+'">'+i+'</text>').join('')
  const lines=a.map(i=>'M'+(39.5+7*i)+' 8v240').join('')+b.map(i=>'M43 '+(250.5-5*i)+'h336').join('')
  html('map','<svg viewBox="0 0 396 292" role="group" aria-label="Passing EX2 and RCP delays. Use sliders or click on the grid."><rect x="43" y="8" width="336" height="240" fill="var(--bg)" stroke="var(--line)"/><path id="possible" fill="#566986"/><path id="active" fill="var(--teal)"/><path d="'+lines+'" stroke="#8090ac" stroke-opacity=".26" fill="none"/>'+u+v+'<text x="211" y="285" text-anchor="middle">EX2 · ticks</text><text transform="translate(11,128) rotate(-90)" text-anchor="middle">RCP · ticks</text><g id="pointer"><circle r="8.6" fill="#0d1117" stroke="white" stroke-width="1.6"/><path d="M-4.4 0h8.8M0 -4.4v8.8" stroke="white" stroke-width="2"/></g><rect id="gridArea" x="43" y="8" width="336" height="240" fill="transparent"/></svg>')
  on('gridArea',e=>{
    const rect=$('gridArea').getBoundingClientRect()
    const x=1+Math.floor((e.clientX-rect.left)*48/rect.width)
    const y=48-Math.floor((e.clientY-rect.top)*48/rect.height)
    const cap=v=>Math.max(1,Math.min(48,v))
    choose([cap(x),cap(y),choice()[2]])
  })
}
function chart([e,r,s]){
  let possible='',pass='',n=0
  for(let x=1;x<40;x++)for(let y=1;y<31;y++){
    const low=q.lowerS(O.sheet,x,y)
    if(low>29)continue
    const shape='M'+(36+7*x)+' '+(248-5*y)+'h7v5h-7Z'
    possible+=shape
    if(s>=low&&s<=29){pass+=shape;n++}
  }
  $('possible').setAttribute('d',possible)
  $('active').setAttribute('d',pass)
  $('pointer').setAttribute('transform','translate('+(39.5+7*e)+' '+(250.5-5*r)+')')
  show('region',fmt(n)+' pairs pass at RSQ = '+s+'. Select a point or move a slider.')
}
function cards(d){
  const diff=d.map((v,j)=>Math.abs(v-q.baseline[j]))
  const a=result.fail.length,b=result.gaps.filter(z=>z<=0).length
  const score=(v,s,c='blue')=>'<div><b class="'+c+'">'+v+'</b>'+s+'</div>'
  html('score',score(fmt(a)+' / 3,191','Full set · mistakes',a?'orange':'teal')+score(b+' / 8','Small set · mistakes',b?'orange':'teal')+score(diff.reduce((p,x)=>p+x)+' ticks','Total absolute change')+score(Math.max(...diff)+' ticks','Largest single change'))
  show('see',a?'Inspect '+fmt(a)+' order mistake'+(a===1?'':'s'):'All 3,191 comparisons pass')
  show('s1',sign(q.price(C[56],d)-q.price(C[71],d)))
  show('s2',sign(q.price(C[27],d)-q.price(C[56],d)))
}
function errorRows(){
  const rows=result.fail.slice(offset,offset+12)
  const size=result.fail.length
  html('errors',size?table(['Kernel difference','Board · blocks','Codes','Median gap','Model ticks'],rows.map(([a,b])=>[first(a,b),label(a),a.med+' vs '+b.med,sign(a.ns-b.ns)+' ns',sign(result.gap(a,b))])):'')
  $('pages').hidden=size<=12
  $('prev').disabled=offset===0
  $('next').disabled=offset+12>=size
  show('range',size?'Showing '+fmt(offset+1)+'–'+fmt(offset+rows.length)+' of '+fmt(size)+'. A tie also fails the test.':'This setting still misses the time gaps below.')
}
function basis(){
  const rows=T.tests.map(({x,y,w},j)=>[j+1,first(x,y),label(x),x.med+' vs '+y.med,'<b class="gap" id="g'+j+'"></b>','<button aria-label="Fail only comparison '+(j+1)+' with '+w.join(', ')+'" id="test'+j+'">'+w.join(' · ')+'</button>'])
  html('witnesses',table(['#','Kernel difference','Board · blocks','Codes','Model ticks','Try example'],rows,'pairs'))
  for(const [j,t]of T.tests.entries())on('test'+j,()=>choose(t.w,j))
}
function explain(d){
  const bad=result.gaps.map((gap,i)=>gap>0?0:i+1).filter(Boolean)
  result.gaps.forEach((g,j)=>{
    const cell=$('g'+j),btn=$('test'+j)
    cell.textContent=(g>0?'✓ ':'× ')+sign(g)
    cell.className='gap '+(g>0?'teal':'orange')
    btn.setAttribute('aria-pressed',String(marked===j))
    btn.closest('tr').classList.toggle('chosen',marked===j)
  })
  const verdict=bad.length?'Failed '+bad.length+' of eight.':'All eight pass.'
  const k=result.fail.length
  const detail=k===1?'This is the only failure in the entire archive.':'All '+k+' failures in the archive involve the same pair of paths.'
  const note=marked<0?verdict+' The full test found '+fmt(k)+(k===1?' mistake.':' mistakes.'):('Remove row '+(marked+1)+' and this setting passes the other seven. '+detail)
  show('why','Delays ('+d.join(', ')+'). '+note)
}
function run(){
  const d=choice()
  d.forEach((v,j)=>show('v'+j,v))
  result=T.evaluate(d)
  offset=0
  chart(d);cards(d);errorRows();explain(d)
  show('shareText','')
}
function archive(){
  const gaps=[[352,528],[356,532],[353,529],[354,530],[912,1088],[916,1092],[913,1089],[914,1090]].map(z=>z.map(i=>T.table.get(i)))
  let s=['Board · blocks','Median gap','','Codes','Pipe'].map(t=>'<span class="head">'+t+'</span>').join('')
  const rows=[]
  for(const [a,b]of gaps){
    const gap=a.ns-b.ns
    assert(a.board===b.board&&a.blocks===b.blocks&&a.med>=b.med+2&&a.ticks[2]-b.ticks[2]===-4&&first(a,b)==='log10 − tanh','Archive mismatch')
    s+='<span>'+label(a)+'</span><div class="track"><i class="'+(a.board==='B'?'second':'')+'" style="width:'+gap+'%"></i></div><b>+'+gap+' ns</b><span>'+a.med+' vs '+b.med+'</span><span class="orange">−4</span>'
    for(const v of [a,b])rows.push([v.board,v.name,v.ns,v.med,v.times.join(', ')])
  }
  html('bars','<div class="barbox">'+s+'</div>')
  html('raw',table(['Board','Input','Median ns','Code','Durations in ns'],rows))
}
function collision(){
  if(['blocks','extra'].some(k=>!$(k).value||!$(k).checkValidity())){
    show('collision','Use a whole number of blocks from 1 to 148 and from 0 to 10,000 extra ticks.');return
  }
  const id=+$('path').value,n=+$('blocks').value,o=+$('extra').value
  const z=q.commonCode(C,id,n,500*o)
  const ns=x=>(x/1016).toFixed(3)+' ns'
  const row=(name,x,p)=>{
    assert(p>=0&&p<32512&&Math.floor((x+p)/32512)===z.k,'Invalid start phase')
    return[name,ns(x),ns(p),ns(x+p),'<b class="teal">'+z.k+'</b>']
  }
  html('collision',table(['Timing rule','Duration','Start phase','Sum','Code'],[row('Pipe · 294',z.x,z.px),row('Example · 352',z.y,z.py)])+
    '<div class="eq">The durations differ by <b>'+ns(Math.abs(z.x-z.y))+'</b>. Both launches can cross <b>'+z.k+'</b> marks.</div>')
}
function connect(){
  knobs.forEach(k=>on(k,()=>{marked=-1;run()},'input'))
  on('reset',()=>choose(q.baseline))
  on('near',()=>choose(q.example))
  on('drop',()=>choose([33,30,19]))
  on('next',()=>{if(offset+12<result.fail.length){offset+=12;errorRows()}})
  on('prev',()=>{offset=Math.max(0,offset-12);errorRows()})
  on('copy',async()=>{
    const url=new URL(location.href)
    url.search='';url.searchParams.set('ticks',choice().join('-'));url.hash='run'
    clearTimeout(timer)
    try{await navigator.clipboard.writeText(url.href);show('shareText','Copied');timer=setTimeout(()=>show('shareText',''),2000)}
    catch{show('shareText',url.href)}
  })
  const ids=Object.keys(C).map(Number).filter(i=>i<74)
  assert(ids.length===70,'Expected 70 prospective paths')
  for(const id of ids.sort((a,b)=>C[a].names[0].localeCompare(C[b].names[0]))){
    const o=document.createElement('option')
    o.value=id;o.textContent=C[id].names.join(' / ');$('path').append(o)
  }
  ;[27,56,71].forEach((id,i)=>on(['worst','second','third'][i],()=>{$('path').value=id;collision()}))
  $('path').value=27
  for(const id of ['blocks','extra','path'])on(id,collision,'input')
  collision()
  const v=new URL(location.href).searchParams.get('ticks')||''
  const d=v.split('-').map(Number)
  choose(/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(v)&&d.every(x=>x>=1&&x<=48)?d:q.baseline)
}
async function main(){
  [C,O,S]=await Promise.all([data('curves','2090e23a508e93d9c8f73b7e4e501b6588e29ba19ed7d809bae052b1de5203e2'),data('order','9532efdd3b56d98f253d202255d996f2579a6f3bc047030269e92448d343cd60'),data('samples','5519e227ca598d827dee99fcb5b3222ecee7b2534221fe61ea1e016a35a150de')])
  T=q.constraints(S,O,C)
  assert(T.evaluate(q.baseline).fail.length===32&&T.evaluate(q.example).fail.length===0,'Invalid proof data')
  T.tests.forEach(({w},j)=>{
    const r=T.evaluate(w)
    assert(r.gaps.every((v,i)=>(v<=0)===(j===i)),'Invalid witness')
  })
  layout();basis();archive();connect()
  show('status','')
}
main().catch(e=>{fail(e);throw e})
