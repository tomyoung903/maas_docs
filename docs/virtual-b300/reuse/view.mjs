import {cases,row,solve,audit} from './rates.mjs'
const $=id=>document.getElementById(id)
const val=id=>$(id).value
const set=(id,v)=>{$(id).textContent=v}
const el=(tag,content,cls='')=>{const o=document.createElement(tag);o.textContent=content;o.className=cls;return o}
const fixed=(n,k=3)=>Number(n).toFixed(k)
const span=x=>val('stat')==='range'?fixed(x[0]/1000)+'–'+fixed(x[2]/1000):fixed(x[1]/1000)
const title=r=>'B = '+r.d.b+' · T = '+r.d.t.toLocaleString('en-US')
const rate=v=>fixed(v)+' TB/s'
let data,current
function showRows(){
  const batch=Number(val('batch')),miss=val('filter')==='miss'
  const rows=$('rows'),board=val('board')
  rows.replaceChildren()
  const part=current.sorted.filter(r=>(!batch||r.a.d.b===batch)&&(!miss||r.rejected))
  set('count',part.length+' of 90 shapes')
  for(const x of part){
    const a=x.a,d=a.d,[first,again]=d[board],label=el('th',d.b+' × '+d.t)
    label.scope='row'
    const tr=el('tr','',x.rejected?'warn':'')
    tr.append(label,el('td',span(first)),el('td',span(again)),
      el('td',fixed(Number(a.x-a.n)/254000)),el('td',fixed(Number(a.cap)/1e6)),
      el('td',x.missing>0&&x.missing<1?'<0.001':fixed(x.missing/1000),x.rejected?'orange':'muted'))
    rows.append(tr)
  }
  if(!part.length){
    const tr=el('tr',''),td=el('td','No unexplained gains match this filter.')
    td.colSpan=6;tr.append(td);rows.append(tr)
  }
}
function render(){
  const board=val('board'),mode=val('mode'),stat=val('stat'),tol=BigInt(val('tol')),s=Number(tol)/10000
  const rows=data.rows.map(r=>row(r,mode,board,stat))
  const a=solve(rows,tol),v=a.h,f=a.tight
  current=a
  set('rule',cases[mode][4])
  set('amount',fixed(s*100,2)+'%')
  const cap=Math.max(a.minRate,Number.isFinite(a.maxRate)?a.maxRate:0)
  const mag=10**Math.floor(Math.log10(cap))
  const end=mag*Math.ceil(cap*1.08/mag*2)/2
  const precision=end>20?0:2
  set('middle',fixed(end/2,precision))
  set('end',fixed(end,precision)+' TB/s')
  set('min',rate(a.minRate));set('max',f?rate(a.maxRate):'No upper limit')
  $('lower').style.width=a.minRate*100/end+'%'
  $('upper').style.width=f?a.maxRate*100/end+'%':'0%'
  set('large',title(v))
  set('need','The first call must move at least '+fixed(Number(v.bytes)/1e6)+' MB in at most '+fixed(Number(v.y)*(1+s)/254000)+' µs. The link must sustain at least '+rate(a.minRate)+'.')
  set('small',f?title(f):'No gain required')
  if(f){
    const saving=Number((10000n-tol)*f.x-(10000n+tol)*f.n)/2540000000
    const bonus=Number(f.extra)/254000
    set('save','The repeat must save at least '+fixed(saving)+' µs. It can avoid at most '+fixed(Number(f.cap)/1e6)+' MB'+(bonus?' and receive an extra '+fixed(bonus)+' µs':'')+'. The link can run at most '+rate(a.maxRate)+'.')
  }else set('save','The two prediction intervals can already overlap for every shape, after any extra allowance. There is no upper limit from the repeats.')
  const msg=a.feasible?'Possible under these inequalities. Every shape permits at least one common rate.':'No common rate works. '+a.denied+' of 90 gains cannot be explained at the slowest allowed rate. The largest remaining gap is '+(a.sorted[0].missing<1?'<0.001':fixed(a.sorted[0].missing/1000))+' µs.'
  $('answer').classList.toggle('ok',a.feasible)
  set('answer',msg+' The smallest possible worst error is '+fixed(a.pct,4)+'%.')
  const model=data.models[board][stat][mode]
  set('fraction','Lean verified the exact fraction '+model.num+'/'+model.den+'. '+(model.num?'The limiting shapes at equality are '+title(a.worst.a)+' and '+title(a.worst.h)+'.':'The inequalities permit exact agreement.')+' The slider moves by 0.01 percentage points.')
  for(const tr of $('rules').rows)tr.classList.toggle('active',tr.dataset.name===mode)
  showRows()
}
function schedule(){
  const n=Number(val('tail')),lane=$('timeline')
  set('ticks',n+' ticks')
  lane.replaceChildren()
  function draw(name,a,b,total){
    const r=el('div','','laneRow')
    const queue=el('div','','jobs')
    queue.style.gridTemplateColumns='repeat('+(2*n+1)+',1fr)'
    queue.setAttribute('aria-hidden','true')
    for(const [start,size]of [[a,1],[a+1,n],[b,n]]){
      const i=el('i','')
      i.style.gridColumn=(start+1)+' / span '+size
      queue.append(i)
    }
    r.append(el('span',name),queue,el('b',total+' ticks'))
    lane.append(r)
  }
  draw('A ready at 0',0,1,n+1)
  draw('A arrives at 1',n,0,2*n+1)
  draw('Wait for A at 1',1,2,n+2)
  set('late','Starting B immediately costs '+n+' tick'+(n===1?'':'s')+' versus the original schedule. Waiting for A costs one tick.')
}
function setup(){
  for(const [name,[text]]of Object.entries(cases)){
    $('mode').add(new Option(text,name))
    const line=el('tr','');line.dataset.name=name
    const th=el('th','');th.scope='row'
    const button=el('button',text);button.type='button'
    button.addEventListener('click',()=>{$('mode').value=name;render();$('rates').scrollIntoView();$('mode').focus({preventScroll:true})})
    th.append(button);line.append(th)
    for(const t of ['range','median'])for(const b of ['A','B'])line.append(el('td',fixed(data.models[b][t][name].exact,4)+'%'))
    $('rules').append(line)
  }
  for(const b of new Set(data.rows.map(r=>r.b)))$('batch').add(new Option(b,b))
  for(const id of ['board','stat','mode'])$(id).addEventListener('change',render)
  for(const id of ['filter','batch'])$(id).addEventListener('change',showRows)
  $('tol').addEventListener('input',render)
  const change=n=>{$('tol').value=n;render()}
  $('zero').onclick=()=>change(0)
  $('try').onclick=()=>change(300)
  $('edge').onclick=()=>{
    const {num,den}=current.worst
    change(Number((num*10000n+den-1n)/den))
  }
  render()
  $('loading').hidden=true;$('console').hidden=false
}
function rail(){
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  const update=()=>{
    let chosen=links[0]
    for(const a of links)if($(a.hash.slice(1)).getBoundingClientRect().top<=85)chosen=a
    for(const a of links)if(a===chosen)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  addEventListener('scroll',update,{passive:true})
  update()
}
schedule();$('tail').addEventListener('input',schedule);rail()
try{
  const r=await fetch(new URL('reuse.json',import.meta.url))
  if(!r.ok)throw Error('Could not read the timing archive.')
  data=await r.json()
  if(audit(data)!==28)throw Error('Incomplete arithmetic check.')
  setup()
}catch(err){set('loading','Verification stopped. '+err.message);$('loading').hidden=false}
