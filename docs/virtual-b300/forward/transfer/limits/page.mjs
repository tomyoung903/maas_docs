import * as q from './units.mjs'
const $=id=>document.getElementById(id)
const html=(id,s)=>$(id).innerHTML=s
const show=(id,s)=>$(id).textContent=s
const assert=(b,msg)=>{if(!b)throw Error(msg)}
const fmt=n=>n.toLocaleString('en-US')
const cells=(row,t='td')=>row.map(x=>'<'+t+'>'+x+'</'+t+'>').join('')
const table=(head,rows,cls='')=>'<div class="scroll"><table class="'+cls+'"><thead><tr>'+cells(head,'th')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cells(row)+'</tr>').join('')+'</tbody></table></div>'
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

let src,tick=q.nominal,err=[300,10000],selected=q.trio.slice()
const colors=['var(--blue)','var(--teal)','var(--purple)']
const tone=i=>colors[q.trio.indexOf(i)]
const ratePS=()=>1000*tick[0]/tick[1]
const pct=()=>100*err[0]/err[1]
const fixed=(n,places=2)=>Number(n).toFixed(places)
const frac=(n,places=2)=>Number(fixed(n,places)).toString()
const tickValue=()=>frac(ratePS(),3)+' ps'
const errValue=()=>fixed(pct(),err===q.exactError?5:2)+'%'
function chart(x){
  const {rows,lower,upper,den,ok}=x
  const low=Math.floor((Math.min(...rows.map(r=>r.lo))/den-8)/20)*20
  const high=Math.ceil((Math.max(...rows.map(r=>r.hi))/den+8)/20)*20
  const span=high-low,at=v=>100*(v/den-low)/span
  const block=(cls,a,b)=>'<i class="'+cls+'" style="left:'+at(a)+'%;width:'+(at(b)-at(a))+'%"></i>'
  let out='<div class="legendRow"><span>Kernel</span><span>Allowed overhead · ns</span><span>Interval · ns</span></div>'
  for(const r of rows){
    const tint='style="--c:'+tone(r.id)+'"'
    const rule=ok?block('pin',lower,upper):''
    out+='<div class="trackRow" '+tint+'><b>'+r.name+'</b><div class="track" aria-hidden="true">'+block('bar',r.lo,r.hi)+rule+'</div><span>'+fixed(r.lo/den)+' – '+fixed(r.hi/den)+'</span></div>'
  }
  out+='<div class="trackRow"><b style="--c:'+(ok?'var(--teal)':'var(--orange)')+'">'+(ok?'Overlap':'Gap')+'</b><div class="track" aria-hidden="true">'+(ok?block('pin',lower,upper):block('blank',upper,lower))+'</div><span>'+fixed(Math.abs(lower-upper)/den,3)+' ns</span></div>'
  out+='<div class="trackRow"><span></span><div class="stripAxis">'+[0,1,2,3,4].map(i=>'<span>'+frac(low+i*span/4)+'</span>').join('')+'</div><span></span></div>'
  html('chart',out)
  const v=lower/den,u=upper/den
  let phrase
  if(lower===upper)phrase='The only possible overhead is '+fixed(v,5)+' ns.'
  else if(ok)phrase='Any overhead from '+fixed(v,3)+' to '+fixed(u,3)+' ns works.'
  else phrase='The largest lower bound exceeds the smallest upper bound by '+fixed(v-u,3)+' ns.'
  html('offset','<b class="'+(ok?'teal':'orange')+'">'+(ok?'Fits':'Cannot fit')+' at '+tickValue()+' and '+errValue()+'.</b> '+phrase)
  if(err===q.exactError&&selected.length===3){
    show('any','At the exact 3.16049% limit (rounded), the only feasible tick is 211232/319223 ns.');return
  }
  const bp=err===q.exactError?Math.floor(pct()*100):err[0]
  const z=q.possible(src,selected,bp)
  if(selected.length<=1){
    show('any','Any positive tick length can fit one row by adjusting the overhead.');return
  }
  if(err===q.exactError){show('any','At the exact limit every pair can also fit.');return}
  const ps=t=>fixed(t[0]/(10*t[1]),3)+' ps'
  if(z.right&&z.right[0]<=0){show('any','The selected rows reverse the model’s order by more than this tolerance permits at any positive tick length.');return}
  if(!z.ok){show('any','No tick length works. One pair needs at least '+ps(z.left)+', while another allows at most '+ps(z.right)+'.');return}
  show('any','Across all clocks, '+(z.left[0]?'the lower limit is '+ps(z.left):'the tick must be positive')+
    (z.right?' and the upper limit is '+ps(z.right)+'.':'. There is no upper limit.'))
}
function update(){
  for(const id of q.trio){
    const el=$('pick'+id)
    el.checked=selected.includes(id)
    el.disabled=el.checked&&selected.length===1
  }
  $('rate').value=Math.round(ratePS())
  $('tol').value=Math.round(100*pct())
  show('rateValue',tickValue())
  show('tolValue',errValue())
  $('rate').setAttribute('aria-valuetext',tickValue())
  $('tol').setAttribute('aria-valuetext',errValue())
  chart(q.windows(src,selected,tick,err))
}
function choose(t,e,ids=q.trio){
  tick=t;err=e;selected=ids.slice();update()
}
function prepare(){
  html('rows',q.trio.map((id,i)=>{
    const x=src.get(id)
    return '<label for="pick'+id+'" style="--c:'+colors[i]+'"><input type="checkbox" id="pick'+id+'" checked><b>'+x.name+'</b><em>'+fmt(x.ns)+' ns</em><small>'+x.blocks+' blocks · '+x.ticks([1,1,1])+' ticks</small></label>'
  }).join(''))
  for(const id of q.trio)on('pick'+id,()=>{
    selected=q.trio.filter(z=>$('pick'+z).checked)
    if(!selected.length)selected=[id]
    update()
  },'change')
  on('rate',()=>{tick=[+$('rate').value,1000];update()},'input')
  on('tol',()=>{err=[+$('tol').value,10000];update()},'input')
  on('reset',()=>choose(q.nominal,[300,10000]))
  on('opt',()=>choose(q.extremal,[300,10000]))
  on('exact',()=>choose(q.extremal,q.exactError))
  on('pair',()=>choose([700,1000],[300,10000],[560,882]))
  update()
}
function dots({a,xs,m,changed}){
  const min=Math.min(...a.times),hi=Math.max(...a.times)
  const y=v=>16+68*(v-min)/(hi-min)
  let s='<div class="hist"><div class="histTop"><b>'+a.name+' · '+a.blocks+' blocks</b><span>Median '+fmt(a.ns)+' → <strong>'+fmt(m)+' ns</strong></span></div>'
  s+='<div class="dots" aria-hidden="true">'
  xs.forEach((v,i)=>{
    const b=changed.includes(i)
    s+='<span title="Launch '+(i+1)+' · '+(b?a.times[i]+' → ':'')+v+' ns">'+
      (b?'<i class="old" style="--y:'+y(a.times[i])+'%"></i>':'')+
      '<i class="'+(b?'edit':'')+'" style="--y:'+y(v)+'%"></i></span>'
  })
  return s+'</div><div class="muted">'+fmt(min)+'–'+fmt(hi)+' ns · '+changed.length+(changed.length===1?' replacement':' replacements')+'</div></div>'
}
function adjust(a,b){
  $('nabs').value=a;$('nlog').value=b
  const z=q.edits(src,a,b)
  html('strips',z.vals.map(dots).join(''))
  const n=a+b,yes=z.violations===0
  assert(yes===(n===4),'Unexpected edit result')
  const verdict=yes?'One setting now meets 3% on all 280 rows.':'No setting can meet 3% on all 280 rows.'
  html('decision','<b class="'+(yes?'teal':'orange')+'">'+n+' of 5,880 readings changed.</b> '+verdict)
  const wt=z.tight
  show('audit','For the fixed example below, '+(z.violations?z.violations+(z.violations===1?' row misses':' rows miss'):'no rows miss')+
    ' the target. The largest error is '+fixed(wt.diff/(10*wt.m),4)+'% on '+wt.a.name+', board '+wt.a.board+', '+wt.a.blocks+' blocks.')
  const body=z.vals[0].xs.map((v,i)=>[i+1,...z.vals.map(s=>s.changed.includes(i)?'<b class="orange">'+s.a.times[i]+' → '+s.xs[i]+'</b>':s.xs[i])])
  html('raw',table(['Retained launch','abs · ns','log10 · ns'],body))
}
async function main(){
  const [curves,rows]=await Promise.all([data('curves','2090e23a508e93d9c8f73b7e4e501b6588e29ba19ed7d809bae052b1de5203e2'),data('samples','5519e227ca598d827dee99fcb5b3222ecee7b2534221fe61ea1e016a35a150de')])
  src=q.catalog(curves,rows)
  const exact=q.windows(src,q.trio,q.extremal,q.exactError)
  assert(exact.ok&&exact.lower===exact.upper&&!q.possible(src,q.trio).ok,'Certificate mismatch')
  prepare()
  const redraw=()=>adjust(+$('nabs').value,+$('nlog').value)
  on('nabs',redraw,'change');on('nlog',redraw,'change')
  on('zero',()=>adjust(0,0));on('three',()=>adjust(3,0));on('four',()=>adjust(3,1))
  adjust(0,0)
  show('status','')
}
main().catch(e=>{fail(e);throw e})
