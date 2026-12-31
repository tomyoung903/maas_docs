import {loadTables,problem,requireThat as check} from './replay.mjs'
const $=id=>document.getElementById(id)
const f=x=>x.toLocaleString('en-US')
const ns=t=>Math.ceil(t*125/254)
const numeric=(n,label)=>'<b>'+f(n)+'</b> '+label
const text=(id,v)=>{$(id).textContent=v}
const html=(id,v)=>{$(id).innerHTML=v}
const choices=(id,items)=>{$(id).replaceChildren(...items.map(([label,value])=>new Option(label,String(value))))}
const options=(id,list)=>choices(id,list.map(v=>[v,v]))
const names=['Ticks','Nanoseconds','Decisions','Grants','Reservations','Grants + reservations']
const tags=['ticks','ns','choices','grants','reservations','both']
const demos=[
 [16,'0000','0001','At batch 10 with 128 tokens, the first change occurs at instruction grant 26,174, counting from zero. Both rules issue the instruction at tick 12,719. Its completion moves from 12,740 to 12,727.'],
 [17,'00001','00002','Every instruction grant is identical on this repeat call. The first change is reservation 22. A four-tick transfer from 1,369 to 1,373 becomes four separate pieces. The first ends at 1,370.'],
 [20,'0010','00003','Both rules finish at tick 17,485. The first instruction grant to change is 1,840. Thirteen grants later the two rules choose different warps at tick 468.']
]
const fields=[
 ['Warp','PC','Issue','Poll code','Next index'],
 ['Warp','PC','Issue','Completion','Eligibility','Bytes','Local end'],
 ['Port','Start','End','PC','Channel','Warp']
]
let T,book,state,tests,labels,job
function label(key,phase){
  const [b,q]=key.split('-').map(Number)
  return b+' · '+f(q*128)+' · '+phase
}
function showNote(message,bad=false){
  text('live',message)
  $('live').className=bad?'warning':'muted'
}
function halt(){
  if(job){job.terminate();job=null}
  $('stop').hidden=true
  $('start').disabled=$('left').value===$('right').value
}
function pairHTML(rule,values,i){
  const [t,g,l]=values
  return '<div><span class="kicker">'+(i?'B':'A')+' · '+rule+'</span><strong>'+f(t)+' ticks</strong><span>'+f(ns(t))+' ns · '+f(g)+' grants · '+f(l)+' reservations</span></div>'
}
function showDifferences(list,source){
  if(!list){html('events','');return}
  const cards=list.map((d,i)=>{
    const title=names[i+2]
    if(!d)return '<div class="same"><span class="teal">✓</span> '+title+' match byte for byte</div>'
    const [ordinal,a,b]=d
    const cells=fields[i].map((name,j)=>{
      const x=a?.[j],y=b?.[j]
      return '<tr'+(x!==y?' class="diff"':'')+'><th>'+name+'</th><td>'+(x===undefined?'—':f(x))+'</td><td>'+(y===undefined?'—':f(y))+'</td></tr>'
    })
    return '<details open><summary>'+title+' · first difference at record '+f(ordinal)+'</summary><div class="scroll"><table><thead><tr><th>Field</th><th>Rule A</th><th>Rule B</th></tr></thead><tbody>'+cells.join('')+'</tbody></table></div></details>'
  })
  html('events','<div class="kicker">'+source+' · indices start at zero</div>'+cards.join(''))
}
function badges(flags){
  html('verdict',flags.map((ok,i)=>'<span class="badge '+(ok?'teal':'orange')+'">'+names[i]+' '+(ok?'match':'differ')+'</span>').join(''))
}
function sync(){
  halt()
  const i=+$('case').value,l=$('left').value,r=$('right').value
  const hit=demos.findIndex(e=>e[0]===i&&e[1]===l&&e[2]===r)
  document.querySelectorAll('[data-demo]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.demo===hit)))
  text('insight',hit>=0?demos[hit][3]:(i<394?'The two rules receive identical instructions and addresses.':'This test falls outside the original 394 calls.'))
  if(l===r){
    html('pair','');html('verdict','');html('events','');showNote('Choose two different rules.');return
  }
  const d=problem(T,i,l,r)
  html('pair',d.groups.map((g,j)=>pairHTML(g.rule,g.values,j)).join(''))
  let ref
  if(i<394){
    const row=book.cells[i][2]
    const a=row[book.rules.indexOf(l)],b=row[book.rules.indexOf(r)]
    badges(a.map((x,j)=>x===b[j]))
    ref=state.first[d.key]?.[[d.phase,l,r].join('_')]
  }else{
    const ext=state.extra[i-394]
    if(l==='0000'&&r==='00001')ref=ext.first
    const [a,b]=d.groups.map(g=>g.values[0])
    badges([a===b,ns(a)===ns(b)])
  }
  showDifferences(ref?[ref.choices,ref.grants,ref.reservations??ref.locks??null]:null,'Saved comparison')
  showNote('Showing recorded results. Replay to check the full streams locally.')
}
function choose(i,l,r,jump=false){
  const selected=i<394?book.rules:state.extra[i-394].rules
  $('case').value=String(i)
  options('left',selected);options('right',selected)
  $('left').value=selected.includes(l)?l:selected[0]
  $('right').value=selected.includes(r)&&r!==$('left').value?r:selected.find(x=>x!==$('left').value)
  sync()
  if(jump)$('replay').scrollIntoView({block:'start'})
}
function play(){
  halt()
  const id=+$('case').value,left=$('left').value,right=$('right').value
  const w=job=new Worker('./worker.mjs',{type:'module'})
  showNote('Starting the replay…')
  $('start').disabled=true;$('stop').hidden=false
  const fail=e=>{if(job===w){halt();showNote(e||'Worker error. Run the offline check for this test.',true)}}
  w.onerror=e=>fail(e.message)
  w.onmessage=({data})=>{
    if(job!==w)return
    if(data.failure){fail(data.failure);return}
    if(data.stage){showNote(data.stage);return}
    const {rows,diffs}=data.out,[a,b]=rows
    badges([a.ticks===b.ticks,a.ns===b.ns,...diffs.map(x=>x===null)])
    showDifferences(diffs,'Live comparison')
    showNote('Verified six fingerprints across '+f(a.grants+b.grants)+' instruction grants and '+f(a.locks+b.locks)+' reservations.')
    halt()
  }
  w.postMessage({id,left,right})
}
function confirm(){
  const hist={}
  check(state.rows.length===394,'Missing clock row')
  for(let k=0;k<394;k++){
    const items=book.cells[k][2],clk=state.rows[k]
    check(items.length===46&&clk.length===46,'Missing rule')
    for(let i=0;i<46;i++)for(let j=i+1;j<46;j++){
      const bits=items[i].map((n,h)=>+(items[j][h]===n))
      const a=clk[i][0],b=clk[j][0]
      check(bits[0]===+(a===b)&&bits[1]===+(ns(a)===ns(b)),'Clock label changed')
      const s=bits.join('')
      hist[s]=(hist[s]||0)+1
    }
  }
  check(Object.keys(hist).length===Object.keys(state.stats).length&&Object.entries(hist).every(([k,v])=>state.stats[k]===v),'Witness counts changed')
}
function evidence(){
  const take=Array.from($('channels').children,b=>b.getAttribute('aria-pressed')==='true')
  let admitted=0,hidden=0,example
  for(const [s,n] of Object.entries(state.stats)){
    if(take.some((v,j)=>v&&s[j]!=='1'))continue
    admitted+=n
    if(!s.endsWith('111')){
      hidden+=n
      if(!example||n>example[0])example=[n,state.examples[s]]
    }
  }
  const pct=100*hidden/admitted
  $('bar').children[0].style.width=pct+'%'
  $('bar').children[1].style.width=(100-pct)+'%'
  html('summary','<div class="summary"><span class="orange">'+numeric(hidden,'hidden differences')+'</span><span class="teal">'+numeric(admitted-hidden,'matching histories')+'</span></div><p>'+(
    hidden?f(admitted)+' pairs agree on your fields. In <b>'+pct.toFixed(2)+'%</b> of those pairs, at least one event signature differs.':
    'All '+f(admitted)+' pairs that pass this check agree on every event signature.'+(take.filter(Boolean).length===2?' This is the unique minimum among the five fields.':' You can also omit time and decision fields.'))+'</p>')
  $('falsePair').disabled=!example
  $('falsePair').onclick=()=>{
    if(!example)return
    const [key,phase,l,r]=example[1]
    choose(book.cells.findIndex(x=>x[0]===key&&x[1]===phase),l,r,true)
  }
}
function mountChannels(){
  names.slice(0,5).forEach((s,i)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=s;b.setAttribute('aria-pressed',String(!i))
    b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));evidence()}
    $('channels').append(b)
  })
  $('minimal').onclick=()=>{
    Array.from($('channels').children,(b,i)=>b.setAttribute('aria-pressed',String(i>=3)))
    evidence()
  }
  evidence()
}
function probes(){
  const field=+$('sensor').value,i=+$('probeA').value,j=+$('probeB').value
  const metrics=tests.channels[tags[field]]
  const groups=new Map()
  function reading(test,rule){
    const v=book.cells[test][2][rule]
    return field===5?v.slice(3).join('+'):v[field]
  }
  book.rules.forEach((name,k)=>{
    const pair=reading(i,k)+'/'+(j>=0?reading(j,k):'')
    if(!groups.has(pair))groups.set(pair,[])
    groups.get(pair).push(name)
  })
  const rows=[...groups.values()].sort((u,v)=>v.length-u.length||u[0].localeCompare(v[0]))
  const tied=rows.reduce((n,v)=>n+v.length*(v.length-1)/2,0)
  const remain=tied-metrics.ties.length
  if(j<0)check(tied===1035-metrics.counts[i],'Separation count changed')
  html('separate','<strong>'+groups.size+' of 46</strong> response groups · <b>'+f(tied)+'</b> unresolved pairs')
  html('partitions',rows.map(v=>'<div class="'+(v.length>1?'ambiguous':'single')+'">'+v.join('<span> / </span>')+'</div>').join(''))
  text('hint','All 394 tests together yield '+metrics.classes.length+' groups. '+
    (remain?f(remain)+(remain===1?' more pair can':' more pairs can')+' be separated. ':'Your selection separates every pair distinguishable this way. ')+
    (metrics.singles.length?metrics.singles.length+' individual tests reach this limit.':'Exactly 946 two-test combinations reach this limit.'))
  $('separating').disabled=!tied
  $('separating').onclick=()=>{if(tied)choose(i,rows[0][0],rows[0][1],true)}
}
function setProbes(field,a,b=-1){
  $('sensor').value=String(field);$('probeA').value=String(a);$('probeB').value=String(b);probes()
}
function outside(){
  const idx=+$('extra').value,d=state.extra[idx]
  const anchor=d.rows[0][0]
  const width=Math.max(...d.rows.map(v=>Math.abs(v[0]-anchor)))
  const labels=['At issue','Whole transfer','128-byte pieces']
  const rows=d.rows.map(([t,g,r],i)=>{
    const relative=t-anchor
    return '<tr><th>'+labels[i]+'</th><td>'+f(g)+'</td><td>'+f(r)+'</td><td>'+f(t)+'</td><td>'+f(ns(t))+'</td><td class="teal">'+(relative>0?'+':'')+f(relative)+'</td></tr>'
  })
  html('delta','<div class="scroll"><table><thead><tr><th>Reservation</th><th>Grants</th><th>Bookings</th><th>Ticks</th><th>ns</th><th>Δ ticks</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>')
  const duration=d.rows[1][0]-anchor
  text('interpret','Both deferred policies finish '+f(width)+' ticks '+(duration>0?'later':'earlier')+' than the original policy. Their rounded times differ from the original by '+f(Math.abs(ns(d.rows[1][0])-ns(anchor)))+' ns.')
}
function mount(){
  labels=book.cells.map(([key,phase],i)=>[label(key,phase),i])
  const extra=state.extra.map((v,i)=>[label(v.key,v.phase),i])
  choices('case',[...labels,...extra.map(([tag,n])=>[tag+' · new',n+394])])
  choices('sensor',names.map((s,i)=>[s,i]))
  choices('probeA',labels);choices('probeB',[['None',-1],...labels])
  choices('extra',extra)
  $('case').onchange=()=>choose(+$('case').value,$('left').value,$('right').value)
  $('left').onchange=sync;$('right').onchange=sync;$('start').onclick=play
  $('stop').onclick=()=>{halt();showNote('Replay stopped. Showing the saved comparison.')}
  document.querySelectorAll('[data-demo]').forEach(b=>{
    b.onclick=()=>choose(...demos[+b.dataset.demo].slice(0,3))
  })
  $('extra').onchange=outside
  $('expand').onclick=()=>choose(394+(+$('extra').value),'0000','00001',true)
  for(const id of ['sensor','probeA','probeB'])$(id).onchange=probes
  document.querySelectorAll('[data-setting]').forEach(b=>{
    b.onclick=()=>setProbes(...[[0,372],[1,1,372],[3,167]][+b.dataset.setting])
  })
  $('maximal').onclick=()=>{
    const k=+$('sensor').value,index=tests.channels[tags[k]].singles
    setProbes(k,...(index.length?[index[0]]:tests.two[0]))
  }
  choose(16,'0000','0001');mountChannels();setProbes(0,372);outside()
  text('status','Checked 407,790 within-test comparisons against the five recorded fields.')
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  function mark(){
    const best=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=96).at(-1)||links[0]
    for(const a of links)if(a===best)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  addEventListener('scroll',mark,{passive:true});mark()
}
try{
  T=await loadTables()
  ;({book,state,tests}=T)
  confirm();mount()
}catch(e){
  $('status').className='warning'
  text('status','Unable to check these inputs. '+e.message+' Use the offline archive to replay the tests.')
}
