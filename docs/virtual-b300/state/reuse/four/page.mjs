import {validate as ok,pressures,pressureInput,collisions,encode,analyze,changes,verifyStep,layerLimit,cmp,quant,kinds} from './limits.mjs'
const $=id=>document.getElementById(id)
const format=new Intl.NumberFormat('en-US')
const num=x=>format.format(x)
const time=x=>(x/1000).toFixed(3)
const pct=(r,d=3)=>(100*quant(r)).toFixed(d)+'%'
const fraction=r=>r.p+'/'+r.q
const pair=(x,y)=>x+'–'+y
const capInfo=c=>num(c)+' tags · '+(c/8192).toFixed(3)+' MiB'
const exacts=['exact','exact2'],sliders=['cap','cap2']
const arm=[0,5,7,10]
const colors={hit:'#39c5cf',warn:'#e4ad46',line:'#30363d',fg:'#e6edf3',mute:'#9aa6b4',blue:'#58a6ff'}
const hashes={
 histories:'7b08eb93126775fa7e5dfc7ba0fac83ede982b14461261e391c4e1c7fb251620',
 limits:'50b77fe028c6c07b158f2b8f85e4cb0f20c27022b55b9071cee5154ff797d292',
 scenarios:'6a097d12c69f5826dd77402432766064e036ed013dddf554c5e7b3e25af21349',
 trials:'d8825c44aa232bda04b4926863da71a08effeb7525a8439de1b8e22af61c8519'
}
async function get(k){
  const r=await fetch(new URL(k+'.json',import.meta.url))
  ok(r.ok,'Missing '+k+'.json')
  const b=await r.arrayBuffer()
  const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')
  ok(h===hashes[k],'Record digest mismatch')
  return JSON.parse(new TextDecoder().decode(b))
}
function card(caption,text,detail,style=''){
  return '<div><span>'+caption+'</span><b class="'+style+'">'+text+'</b><small>'+detail+'</small></div>'
}
function btn(action,value,caption,active=false){
  return '<button type="button" data-run="'+action+'" data-x="'+value+'" aria-pressed="'+active+'">'+caption+'</button>'
}
const sweep=['No sweep','16 MiB','32 MiB','40 MiB','48 MiB','56 MiB','64 MiB','72 MiB','88 MiB','104 MiB','144 MiB','320 MiB','Short delay','Long delay',
 '32 + 32 same','32 + 32 apart','32 + 32 half','48 + 48 same','48 + 48 apart','48 + 48 half','64 + 64 same','64 + 64 apart','64 + 64 half']
const state={policy:'layers',C:589825,omit:10,pad:0,kind:'range',probe:2,cc:786433}
let data,limits,times,ret,front,rawView,whole,over,selected
const focus='4c6cb2b874d644e2a4f790baf27344fc9728aa64249c727e1087e0550d5c1c99'
function samples(raw){
  const trials=raw[focus]
  ok(trials.length===14)
  const values=trials.slice(1).map(row=>row.slice().sort((a,b)=>a[0]-b[0]).map((a,i)=>{ok(i===a[0]);return a[4]}))
  const y=data.rows[60].y
  times=y.map(([l,m,h],j)=>{
    const v=values.map(row=>row[j]),q=v.slice().sort((a,b)=>a-b)
    ok(l===q[0]&&m===q[6]&&h===q[12])
    return v
  })
  $('rawHead').innerHTML='<tr><th>Round</th>'+arm.map(i=>'<th>'+sweep[i]+'</th>').join('')+'</tr>'
  $('rawRows').innerHTML=values.map((v,i)=>'<tr><td>'+(i+1)+'</td>'+arm.map(j=>'<td>'+num(v[j])+'</td>').join('')+'</tr>').join('')
}
function four(){
  const {C}=state,{p}=rawView
  const row=rawView.xs[0],T=row.tags
  const only={...row,points:row.points.filter(v=>arm.includes(v.i))}
  const {hits,best}=collisions(only,p,C)
  const at=k=>encode(T,C,p[k])
  const span=n=>100*(n-7100)/(11800-7100)
  $('quick').innerHTML=[[0,'Empty'],[T+p[5]-1,'Before first pair fits'],[T+p[5],'First pair fits'],[p[7],'Last cold pair'],[p[7]+1,'One more tag'],[1036288,'126.5 MiB']].map(([v,k])=>btn('cap',v,k,v===C)).join('')
  $('timeline').innerHTML='<div class="arm hdr"><span>Sweep</span><span>13 measured durations</span><span>Range in µs</span><span>Surviving tags</span></div>'+arm.map(j=>{
    const key=at(j),{lo,hi}=row.points[j],shared=key===best.key
    const dots=times[j].map((x,i)=>'<i title="Round '+(i+1)+' · '+num(x)+' ns" style="left:'+span(x)+'%;top:'+(2+5*(i%5))+'px"></i>').join('')
    return '<div class="arm '+(shared?'linked':'')+'"><b>'+sweep[j]+'</b><div class="ruler"><u style="left:'+span(lo)+'%;width:'+(span(hi)-span(lo))+'%"></u>'+dots+'</div><span>'+pair(time(lo),time(hi))+'</span><strong>'+num(key)+'<small>'+(key===T?'all':key===0?'none':'partial')+'</small></strong></div>'
  }).join('')
  ok(best.p>0&&best.p*487>=19*best.q)
  const names=new Intl.ListFormat('en',{type:'conjunction'}).format(hits.get(best.key).ids.map(i=>i?sweep[i]:'0 MiB'))
  $('collision').innerHTML='<b>'+capInfo(C)+'</b> · All histories in this group retain '+num(best.key)+' target tags. <b>'+names+'</b> must share one prediction. Their closest compatible endpoints are '+time(best.b)+' and '+time(best.a)+' µs. A shared price needs at least <b class="orange">'+pct(best,4)+'</b> error.'
  const explain=(title,why,amount,yes)=>'<div class="case '+(yes?'required':'')+'"><span class="flag">'+(yes?'Forced here':'Condition inactive')+'</span><h3>'+title+'</h3><span>'+why+'</span><b>'+amount+' minimum</b></div>'
  $('reasons').innerHTML=explain('0 and 56 MiB','Both fully warm at '+num(T+p[5])+' tags or more. The nearest times are 7.488 and 8.096 µs.','19/487 · 3.9014%',C>=T+p[5])+
   explain('72 and 144 MiB','Both fully evicted at '+num(p[7])+' tags or fewer. The nearest times are 10.208 and 11.040 µs.','13/332 · 3.9157%',C<=p[7])
}
function three(){
  const {p}=rawView,{omit}=state
  $('omit').innerHTML=arm.map(i=>btn('omit',i,sweep[i],i===omit)).join('')
  const u=arm.filter(i=>i!==omit),c=p[u[1]]+1
  const z=rawView.xs[0]
  const selected=new Set(u.map(i=>p[i]))
  const match={...rawView,xs:rawView.xs.map(row=>({...row,points:row.points.filter(v=>selected.has(p[v.i]))}))}
  ok(analyze(match,c).worst.p===0)
  $('triple').innerHTML='<p>At <strong>'+num(c)+' tags</strong>, one capacity works for all twelve inputs. Here is the 560-row example.</p><div class="compare">'+u.map(i=>{
    const k=encode(z.tags,c,p[i])
    const same=match.xs[0].points.filter(t=>p[t.i]===p[i])
    const y=Math.max(...same.map(a=>a.lo))
    return card(sweep[i]+' · '+num(p[i])+' scratch tags',num(k)+' left','One feasible answer · '+time(y)+' µs','teal')
  }).join('')+'</div><p class="muted">The three answers illustrate why no contradiction is possible with these histories. They were chosen from the ranges. A physical execution model need not attain them.</p>'
}
const yes=r=>100*r.p<=3*r.q
const noData='<span class="teal">Every shared group has an intersection.</span>'
function binding(w,label){
  if(!w.p)return '<p class="note">'+noData+' Each group permits an exact shared price.</p>'
  const row=data.rows[w.n],key=w.key
  const pctClass=yes(w)?'teal':'orange'
  return '<div class="note"><b>'+row.op+' · '+num(row.t)+' rows · '+num(key)+' '+label+'</b><p>'+sweep[w.i]+' requires at least '+time(w.a)+' µs. '+sweep[w.j]+' allows at most '+time(w.b)+' µs. These histories force <b class="'+pctClass+'">'+fraction(w)+' = '+pct(w,4)+'</b> worst error.</p></div>'
}
function showChart(){
  const {curve,lo,best}=front
  const space=$('chart')
  const width=Math.max(288,Math.floor(space.getBoundingClientRect().width)),height=231
  const lx=43,rx=width-17,top=19,base=196
  const ceiling=Math.max(5,Math.ceil(Math.max(...curve.map(x=>quant(x)*100))/5)*5)
  const xmax=Math.max(1500000,Math.ceil((curve.at(-1).start+1)/500000)*500000)
  const x=k=>lx+(rx-lx)*k/xmax
  const y=t=>base-(base-top)*t/ceiling
  let d='',s='<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Best achievable worst error by cache capacity. Minimum '+pct(best,4)+' at '+num(lo)+' tags.">'
  const count=width<525?3:6
  for(let k=0;k<=count;k++){
    const xx=x(k*xmax/count),last=k===count
    s+='<text text-anchor="'+(last?'end':'middle')+'" fill="'+colors.mute+'" x="'+xx+'" y="220">'+(k?(k*xmax/count/1000000).toFixed(2).replace(/0$/,'')+'M':'0')+'</text>'
  }
  for(let j=0;j<=ceiling;j+=ceiling>20?5:ceiling>10?5:2){
    s+='<path d="M'+lx+' '+y(j)+' H'+rx+'" stroke="'+colors.line+'"/><text x="'+(lx-8)+'" y="'+(y(j)+4)+'" text-anchor="end" fill="'+colors.mute+'">'+j+'%</text>'
  }
  for(const t of curve){
    const yy=y(100*quant(t))
    d+=d?' H'+x(t.start)+' V'+yy:'M'+lx+' '+yy
  }
  d+=' H'+rx
  const tx=x(Math.min(xmax,state.C)),by=y(quant(best)*100)
  s+='<path d="'+d+' V'+base+' H'+lx+' Z" fill="'+colors.blue+'" fill-opacity=".075"/><path d="M'+lx+' '+y(3)+' H'+rx+'" stroke="'+colors.warn+'" stroke-dasharray="4 4"/><path d="'+d+'" stroke="'+colors.blue+'" stroke-width="2.4" fill="none" stroke-linejoin="round"/>'
  s+='<path d="M'+tx+' '+top+' V'+base+'" stroke="'+colors.fg+'" stroke-dasharray="3 3"/><circle r="5" cx="'+x(lo)+'" cy="'+by+'" fill="'+colors.hit+'" stroke="#161b22" stroke-width="1.5"/>'
  const cy=y(100*quant(selected))
  s+='<circle r="8" fill="none" stroke="'+colors.fg+'" cx="'+tx+'" cy="'+cy+'"/><text x="'+(tx<width/2?tx+12:tx-12)+'" y="'+Math.min(190,Math.max(13,cy-14))+'" fill="'+colors.fg+'" stroke="#141b24" stroke-width="4" stroke-linejoin="round" paint-order="stroke" text-anchor="'+(tx<width/2?'start':'end')+'">'+pct(selected,4)+'</text></svg>'
  space.innerHTML=s
  space.onclick=e=>{
    const left=space.getBoundingClientRect().left
    const u=Math.max(0,Math.min(1,(e.clientX-left-lx)/(rx-lx)))
    changeCap(Math.round(u*xmax))
  }
}
function drawCapacity(){
  const {C}=state
  const {curve,best,lo,end}=front
  selected=analyze(ret,C).worst
  const active=curve.findLastIndex(w=>w.start<=C)
  ok(cmp(selected,curve[active])===0)
  $('stats').innerHTML=card('Best across all capacities',pct(best,4),fraction(best)+' · '+(yes(best)?'3% is feasible':'3% is impossible'),yes(best)?'teal':'orange')+
    card('At '+num(C)+' tags',pct(selected,4),fraction(selected)+' · '+(yes(selected)?'within 3%':'exceeds 3%'),yes(selected)?'teal':'orange')+
    card('First optimum',num(lo),end===null?'Every larger capacity works':'Through '+num(end)+' tags inclusive','blue')
  $('bind').innerHTML=binding(selected,'surviving tags')
  $('curve').innerHTML=curve.map((w,i)=>{
    const u=data.rows[w.n]
    return '<tr'+(i===active?' data-on':'')+'><td>'+btn('cap',w.start,num(w.start),i===active)+'</td><td>'+(curve[i+1]?num(curve[i+1].start-1):'∞')+'</td><td>'+fraction(w)+'</td><td>'+pct(w,4)+'</td><td>'+(u?num(u.t)+' rows':'—')+'</td></tr>'
  }).join('')
  showChart()
}
function changeCap(c){
  state.C=c
  for(const k of exacts)$(k).value=c
  for(const k of sliders){
    $(k).max=Math.max(1300000,c)
    $(k).value=c
  }
  four()
  drawCapacity()
}
function chooseFit(){
  const {kind,pad,policy}=state
  const med=kind==='median'
  $('basis').value=kind
  $('pad').disabled=med
  $('pad').value=pad
  $('padNow').value=med?'off':pad+' ns'
  $('margins').innerHTML=[0,32,70,71,164,368].map(n=>btn('width',n,n===0?'No expansion':'± '+n+' ns',!med&&pad===n)).join('')
  ret=pressureInput(data,policy,kind,med?0:pad)
  front=changes(ret)
  if(!med)ok(cmp(layerLimit(pad),front.best)===0)
  drawCapacity()
}
function choosePolicy(label){
  state.policy=label
  $('policy').value=$('policy2').value=label
  rawView=pressureInput(data,label)
  four();three();chooseFit()
}
function renderCount(){
  const c=state.cc,k=$('countCase').value
  const {best,curve,lo}=over
  const {worst,freq}=analyze(whole,c)
  const wanted=curve.find(yes)
  const ix=curve.findLastIndex(v=>v.start<=c)
  ok(cmp(curve[ix],worst)===0)
  $('countC').value=c
  $('countValue').value=num(c)+' tags'
  $('countSteps').innerHTML=[0,589824,589825,786432,786433,1036288].map(y=>btn('count',y,num(y),y===c)).join('')
  $('countStats').innerHTML=card('Best across all limits',pct(best,4),'From '+num(lo)+' tags',yes(best)?'teal':'orange')+
    card('At '+num(c)+' tags',pct(worst,4),freq[2]+' of 528 targets fail at 3%',yes(worst)?'teal':'orange')+
    card('First limit permitting 3%',wanted?num(wanted.start):'None',k==='median'?'Medians only':k==='range'?'Original ranges':'32 ns expansion','blue')
  $('countPair').innerHTML=binding(worst,'visible scratch tags')
  $('ctable').innerHTML=curve.map((w,i)=>{
    const r=data.rows[w.n]
    return '<tr'+(i===ix?' data-on':'')+'><td>'+btn('count',w.start,num(w.start),i===ix)+'</td><td>'+pct(w,4)+'</td><td>'+r.op+'</td><td>'+num(r.t)+'</td><td>'+sweep[w.i]+' / '+sweep[w.j]+'</td></tr>'
  }).join('')
}
function setCount(){
  const kind=$('countCase').value
  whole=pressureInput(data,'all',kind)
  over=changes(whole)
  ok(cmp(limits['all-'+kind].best,over.best)===0)
  renderCount()
}
function drawProbe(){
  const a=+$('s1').value,b=+$('s2').value
  const names=[...'ABCDEF']
  $('s1val').value=a+' tags';$('s2val').value=b+' tags'
  const k=n=>Math.max(0,6-n)
  const possible=k(a)!==k(b)
  const one=n=>{
    const z=k(n),hit=state.probe<z
    const cells=Array.from({length:6},(_,j)=>j<6-z?'<span class="old">×</span>':'<span class="'+(state.probe===j-(6-z)?'seen':'')+'">'+names[j-(6-z)]+'</span>').join('')
    return '<div class="stack"><small>'+z+' retained</small><div>'+cells+'</div><b class="'+(hit?'teal':'orange')+'">'+(hit?'Hit':'Miss')+'</b></div>'
  }
  $('stacks').innerHTML='<p class="muted">Most recent first · × is a foreign tag</p>'+one(a)+one(b)
  $('letters').innerHTML=names.map((j,i)=>btn('probe',i,j,i===state.probe)).join('')+(possible?btn('separate',Math.min(k(a),k(b)),'Find a difference'):'')
  const seen=(state.probe<k(a))!==(state.probe<k(b))
  $('answer').innerHTML=!possible?'The retained states agree. No target-only probe can distinguish them.':seen?'<b class="teal">Read '+names[state.probe]+' first.</b> The replies differ, so a scheduler can distinguish the histories in one step.':'Both replies agree on '+names[state.probe]+'. Another tag can distinguish these histories.'
}
function trap(e){
  $('status').className='warning'
  $('status').textContent='Check failed. '+e.message+'. Reload to retry or run the offline package.'
}
function start(){
  drawProbe()
  $('s1').oninput=$('s2').oninput=drawProbe
  $('basis').onchange=e=>{state.kind=e.target.value;chooseFit()}
  $('pad').oninput=e=>{state.pad=+e.target.value;chooseFit()}
  $('jump').onclick=()=>changeCap(front.lo)
  $('countCase').onchange=setCount
  $('countC').oninput=e=>{state.cc=+e.target.value;renderCount()}
  for(const k of sliders)$(k).oninput=e=>changeCap(+e.target.value)
  for(const k of exacts){
    $(k).onchange=e=>changeCap(e.target.value!==''&&e.target.validity.valid?+e.target.value:state.C)
    $(k).onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
  }
  $('policy').onchange=$('policy2').onchange=e=>choosePolicy(e.target.value)
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-run]')
    if(!b)return
    const v=+b.dataset.x
    const area=b.parentElement
    switch(b.dataset.run){
      case 'cap':changeCap(v);break
      case 'omit':state.omit=v;three();break
      case 'width':state.pad=v;state.kind='range';chooseFit();break
      case 'count':state.cc=v;renderCount();break
      case 'probe':case 'separate':state.probe=v;drawProbe();break
    }
    if(ev.detail===0)area.querySelector('button[data-x="'+v+'"]')?.focus({preventScroll:true})
  })
  for(const x of document.querySelectorAll('.rail a[href^="#"]')){
    x.onclick=()=>{document.querySelector('.rail a[aria-current]')?.removeAttribute('aria-current');x.setAttribute('aria-current','location')}
  }
  let last=0
  new ResizeObserver(list=>{
    const w=list[0].contentRect.width
    if(last!==w){last=w;showChart()}
  }).observe($('chart'))
}
async function init(){
  const [d,v,s,t]=await Promise.all(['histories','limits','scenarios','trials'].map(get))
  data=d;limits=v
  ok(JSON.stringify(pressures(s))===JSON.stringify(d.p)&&d.rows.length===528)
  samples(t)
  let segments=0
  for(const m of ['layers','read','count','all'])for(const k of kinds){
    const a=pressureInput(data,m,k),b=changes(a),r=limits[m+'-'+k]
    ok(b.lo===r.lo&&b.end===r.end&&b.curve.length===r.curve.length)
    b.curve.forEach((q,i)=>{
      ok(q.start===r.curve[i].start&&cmp(q,r.curve[i])===0)
      verifyStep(r.curve[i],a,q.start)
    })
    segments+=r.curve.length
  }
  choosePolicy(state.policy)
  setCount()
  start()
  $('status').textContent='Verified 52 displayed calls against the raw record and recomputed '+segments+' capacity intervals in this browser. The offline package checks all 170,016 records.'
}
init().catch(trap)
