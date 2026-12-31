import {config}from './build/vector.mjs'
const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('en-US')
const pct=n=>n.toFixed(2)+'%'
const signed=n=>(n>0?'+':'')+pct(n)
const put=(id,s)=>$(id).textContent=s
const show=(id,html)=>$(id).innerHTML=html
const defs={
  S:['One queue','All traffic uses HBM'],
  L:['Cache with one queue','Hits skip the HBM queue'],
  Q:['Two queues','L plus an L2 queue'],
  H:['Read delays','Q with 294 or 434 ticks per read'],
  W:['Primary transfer','H with 347 sectors per SM'],
  P:['Larger window','H with 1,736 sectors per SM'],
  C:['Cold reads','W with all reads missing'],
  D:['Half capacity','W with a 63.25 MiB cache'],
  F:['All reads hit','W with all reads hitting'],
  T:['Serialized delay','W with read delay after service'],
  blind:['Original blind test','Original streaming model']
}
const err=e=>{const x=$('fault');x.hidden=false;x.textContent=e.message||String(e)}
const digests={'paths.json':'97c8141c640a3d001620000adc4bf376ee24c4c87903b2fd3b5c3d0d0bd00215','rows.json':'1ed87e98d9460bf0e1e7e0c647cfb3c1eb54579e97574804a0d5ba264583623d','score.json':'242c40fa8ca25538a1c70604d4258c764f246f95151580f929fad84893a0604b','bounds.json':'179b5d7ebe950632c00624c41139637999acef38adca75fcd1cec65631e013e1','values.json':'0c8f9ba88ef6a7de7717d8a22000fb8b19e964d4f5daa2418de17e42cb3a1017'}
async function read(p){
  const r=await fetch(new URL(p,import.meta.url))
  if(!r.ok)throw Error(p+' returned '+r.status)
  const b=await r.arrayBuffer()
  if(globalThis.crypto?.subtle){
    const h=await crypto.subtle.digest('SHA-256',b)
    const hex=Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')
    if(hex!==digests[p])throw Error('Unexpected data in '+p+'. Reload the page to get one release.')
  }
  return JSON.parse(new TextDecoder().decode(b))
}
const [paths,rows,report,bounds,values]=await Promise.all(Object.keys(digests).map(read)).catch(e=>{err(e);throw e})
const entry=Object.fromEntries(rows.map(x=>[x.key,x]))
const operators=Object.keys(paths).sort()
const keys=['blind','W','S','L','Q','H','P','C','D','F','T']
const initial=new URL(location.href).searchParams
const opt=(v,t)=>new Option(t,v)
const ofOp=name=>rows.filter(x=>x.op===name).sort((a,b)=>a.tiles-b.tiles)
const board=()=>$('card').value
const same=(x,j)=>x&&x.op===j.op&&x.rule===j.rule&&x.tiles===j.tiles
let task=null,current=null,busy=null
function invalid(){
  const f=$('blocks')
  return !f.checkValidity()||!Number.isInteger(f.valueAsNumber)
}
function chosen(){
  if(invalid())return null
  const op=$('op').value, rule=$('rule').value,tiles=$('blocks').valueAsNumber
  return {op,rule,tiles,cases:ofOp(op)}
}
function progress(s){put('state',s)}
function empty(s){
  progress(s);put('headline','');show('readout','');show('compare','')
  $('trace').hidden=true;$('trace').open=false
}
function lock(on){
  $('controls').setAttribute('aria-busy',String(on))
  $('cancel').hidden=!on
  $('go').disabled=on
}
function halt(){
  if(task)task.terminate()
  if(busy)clearInterval(busy)
  busy=task=null;lock(false)
}
function renderResult(j,z){
  const ref=j.cases.find(x=>x.tiles===j.tiles)
  if(ref&&ref.ns[j.rule]!==z.ns)throw Error('Replay does not match the C++ archive.')
  progress(ref?'Local replay matches the archived time':'Local replay · unmeasured size')
  put('headline',num(z.ns)+' ns')
  const b=board(),v=ref?.times[b]
  const rows=[['Machine ticks',num(z.ticks)],['Warp instructions',num(z.issues)],['Peak sectors / SM',num(z.peak)]]
  if(v)rows.push(['Board '+b+' median',num(v[1])+' ns'],['Range',num(v[0])+'–'+num(v[2])+' ns'],['Error',signed(100*(z.ns-v[1])/v[1])])
  show('readout',rows.map(([k,t])=>'<dt>'+k+'</dt><dd>'+t+'</dd>').join(''))
  const note=!v?'No comparison for this size.':z.ns<v[0]?
    '<span class="orange">'+num(v[0]-z.ns)+' ns before the fastest sample.</span>':
    z.ns>v[2]?'<span class="orange">'+num(z.ns-v[2])+' ns after the slowest sample.</span>':'<span class="teal">Inside the measured range.</span>'
  show('compare',note)
  $('trace').hidden=false
  put('counter',Object.entries(z).map(([k,v])=>k+'  '+v).join('\n'))
}
function run(){
  halt()
  const j=chosen()
  if(!j){$('blocks').reportValidity();return}
  current=null
  draw(j)
  const path=paths[j.op]
  const start=performance.now()
  function tick(){
    progress('Simulating '+num(4*j.tiles*path.path.length)+' instructions · '+((performance.now()-start)/1000).toFixed(1)+' s elapsed')
  }
  function fail(e){halt();empty('Replay failed. '+(e.message||String(e)))}
  empty('Starting…');lock(true);tick();busy=setInterval(tick,250)
  try{
    const w=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
    task=w
    w.onerror=e=>{if(task===w)fail(e)}
    w.onmessage=({data})=>{
      if(task!==w)return
      halt()
      if(data.error){fail(Error(data.error));return}
      try{renderResult(j,data.result);current={...j,result:data.result}}
      catch(e){fail(e)}
    }
    w.postMessage({...path,tiles:j.tiles,rule:j.rule})
  }catch(e){fail(e)}
}
function select(n,op){
  if(op)$('op').value=op
  $('blocks').value=n;run()
}
function describe(x,rule,b){
  if(!x){put('cursor','This size has no recorded samples.');return}
  const r=x.times[b]
  put('cursor',num(x.tiles)+' blocks · '+rule+' '+num(x.ns[rule])+' ns · blind '+num(x.ns.blind)+' ns · '+b+' '+num(r[0])+'–'+num(r[2])+' ns')
}
function chart(j){
  const b=board(),r=j.rule,a=j.cases,t=j.tiles
  const w=Math.max(300,$('curve').clientWidth||600),h=w<450?227:260
  const left=w<450?42:54,right=w-15,top=12,bot=h-33
  const lo=Math.min(t,32),hi=35300
  const ymin=32,ymax=100000
  const scale=(u,v,x)=>Math.log(x/u)/Math.log(v/u)
  const X=x=>left+(right-left)*scale(lo,hi,x)
  const Y=y=>bot-(bot-top)*scale(ymin,ymax,y)
  const label=v=>v>=1000?v/1000+'k':v
  const line=(x,y,xx,yy,c,z=1)=>'<line x1="'+x+'" x2="'+xx+'" y1="'+y+'" y2="'+yy+'" stroke="'+c+'" stroke-width="'+z+'"/>'
  const txt=(x,y,s,u='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+u+'">'+s+'</text>'
  const c1='#39c5cf',c2='#58a6ff',c3='#bc8cff',grid='#30363d'
  let s='<svg role="img" aria-label="Measured and predicted duration in nanoseconds by block count" viewBox="0 0 '+w+' '+h+'">'
  for(const y of [50,200,1000,5000,20000,80000]){
    s+=line(left,Y(y),right,Y(y),grid)+txt(left-6,Y(y)+4,label(y),'end')
  }
  for(const x of (w<460?[64,512,4096,16384]:[64,256,1024,4096,16384])){
    s+=line(X(x),top,X(x),bot,grid)+txt(X(x),bot+15,num(x))
  }
  s+=txt(left-6,10,'ns','end')+txt((right+left)/2,h-1,'Blocks')
  s+=line(X(t),top,X(t),bot,'#a1a9b4',1.5)
  for(const [f,c,d]of [[x=>x.ns.blind,c3,1],[x=>x.ns[r],c2,0],[x=>x.times[b][1],c1,0]]){
    const pts=a.map(x=>X(x.tiles)+','+Y(f(x))).join(' ')
    s+='<polyline points="'+pts+'" fill="none" stroke="'+c+'" stroke-width="1.7"'+(d?' stroke-dasharray="5 3"':'')+'/>'
    for(const x of a){
      const u=X(x.tiles),y=Y(f(x)),active=x.tiles===t
      if(c===c1){
        const [l,,m]=x.times[b]
        s+=line(u,Y(m),u,Y(l),c,1.6)
        for(const v of [m,l])s+=line(u-3,Y(v),u+3,Y(v),c,1.3)
      }
      s+='<circle cx="'+u+'" cy="'+y+'" r="'+(active?4.4:2.45)+'" fill="'+c+'" stroke="'+(active?'#fff':'#161b22')+'"/>'
    }
  }
  for(let i=0;i<a.length;i++){
    const x=a[i],z=X(x.tiles),p=i?(X(a[i-1].tiles)+z)/2:left,q=i<a.length-1?(X(a[i+1].tiles)+z)/2:right
    s+='<rect data-i="'+i+'" class="target" x="'+p+'" y="'+top+'" width="'+(q-p)+'" height="'+(bot-top)+'"/>'
  }
  show('curve',s+'</svg>')
  const active=a.find(x=>x.tiles===t)
  describe(active,r,b)
  for(const el of $('curve').querySelectorAll('.target')){
    const x=a[+el.dataset.i]
    el.onpointerenter=()=>describe(x,r,b)
    el.onclick=()=>select(x.tiles)
  }
  $('curve').onpointerleave=()=>describe(active,r,b)
}
function draw(j){
  const p=paths[j.op],m=config(j.tiles,p.arity)[j.rule]
  const bytes=2048*(1+p.arity)*j.tiles
  put('geometry',num(j.tiles*1024)+' values · '+p.path.length+' instructions per warp · '+num(bytes)+' bytes · '+p.cap+' slots per SM · '+(m[1]?'all reads hit':'all reads miss'))
  put('which','Rule '+j.rule);put('selected',j.rule)
  const b=board()
  const keys=j.cases.map(x=>'<button type="button" data-n="'+x.tiles+'" aria-pressed="'+(x.tiles===j.tiles)+'">'+num(x.tiles)+'</button>')
  show('sizes',keys.join(''))
  show('details',j.cases.map(x=>{
    const [l,v,h]=x.times[b]
    const cells=[x.tiles,x.ns.blind,x.ns[j.rule],l,v,h].map(q=>'<td>'+num(q)+'</td>').join('')
    return '<tr'+(x.tiles===j.tiles?' class="focus"':'')+'><th scope="row"><button type="button" data-n="'+x.tiles+'">'+x.t+' × '+x.d+'</button></th>'+cells+'<td>'+signed(100*(x.ns[j.rule]-v)/v)+'</td></tr>'
  }).join(''))
  chart(j)
}
function scores(){
  const c=$('scoreBoard').value,a=report.scores[c]
  show('models',keys.map(k=>{
    const v=a[k]
    const name=(k==='blind'?'<a href="../benchmarks/#challenge">Blind</a>':'<button type="button" data-rule="'+k+'">'+k+' · '+defs[k][0]+'</button>')+'<span class="sub">'+defs[k][1]+'</span>'
    return '<tr'+(k==='W'?' class="focus"':'')+'><th scope="row">'+name+'</th>'+[pct(v.mape),pct(v.balanced),v.within3,v.within10,v.below,v.above,num(v.sizes.correct)+' / '+num(v.sizes.disjoint)].map(s=>'<td>'+s+'</td>').join('')+'</tr>'
  }).join(''))
  const z=a.W.operators,v=a.W.ranges
  show('rank','On board '+c+', W ranks every clear size comparison correctly. At fixed size it orders <b>'+num(z.correct)+' of '+num(z.disjoint)+'</b> disjoint operator pairs correctly, reverses '+num(z.reversed)+' and ties '+num(z.ties)+'.')
  const describe=k=>{const x=entry[k];return '<code>'+x.op+'</code> at '+num(x.tiles)+' blocks'}
  show('offset','Even the best common nonnegative delay leaves at least <b>'+pct(v.percent)+'</b> error on '+describe(v.witness[0])+' or '+describe(v.witness[1])+'. This gives each case its entire measured range. No delay was added.')
}
import {prepare,inspect,full,distinctCount,least}from './build/order.mjs'
const universe=prepare(values)
const names={blocks:'Blocks',bytes:'Requested bytes',issues:'Total warp instructions',peak:'Peak sectors in W',waves:'Residency waves',arity:'Input tensors',path:'Instructions per warp',blind:'Blind'}
const label=x=>names[x]||x
const axes=bounds.axes
const allBoxes=()=>[...document.querySelectorAll('#order input[type=checkbox]')]
const presets={none:0,...Object.fromEntries(Object.entries(bounds.tests.ARange.fixed).map(([k,x])=>[k,x.mask]))}
const switchMask=m=>{for(const e of allBoxes())e.checked=!!(m&(1<<+e.value));test()}
const cache=new Map()
function checkboxes(){
  const box=(x,i)=>'<label title="'+(defs[x]?.[0]||label(x))+'"><input type="checkbox" value="'+i+'">'+label(x)+'</label>'
  show('times',axes.slice(0,11).map(box).join(''));show('more',axes.slice(11).map((k,i)=>box(k,11+i)).join(''))
  for(const e of allBoxes())e.onchange=test
  for(const x of ['board','mid','budget'])$(x).onchange=test
  for(const e of $('presets').querySelectorAll('button'))e.onclick=()=>switchMask(presets[e.dataset.set])
  $('choices').onclick=e=>{if(e.target.dataset.q!==undefined)switchMask(+e.target.dataset.q)}
  switchMask(presets.clocks)
}
function test(){
  const mask=allBoxes().reduce((m,x)=>x.checked?m|(1<<+x.value):m,0)
  const board=$('board').value,mid=$('mid').value==='1',e=parseInt($('budget').value,10)
  const mode=board+(mid?'Mid':'Range'),base=bounds.tests[mode].budgets[e]
  const ks=mode+'-'+e
  if(!cache.has(ks)){
    const {total,minimum,solutions,irreducible}=least(universe,board,mid,e)
    if(total!==base.total||minimum!==base.minimum||String(solutions)!==String(base.solutions)||String(irreducible)!==String(base.irreducible))throw Error('Independent subset calculation differs from the archive.')
    cache.set(ks,{total,minimum,solutions,irreducible})
  }
  const {total,minimum,solutions,irreducible}=cache.get(ks)
  const v=inspect(universe,mask,board,mid,e)
  for(const b of $('presets').querySelectorAll('button'))b.setAttribute('aria-pressed',String(presets[b.dataset.set]===mask))
  const col=v.over?'orange':'teal'
  show('verdict','<b class="'+col+'">'+(v.over?'Impossible at ':'Consistent at ')+e+'%</b><span>Best possible worst error <b>'+v.percent.toFixed(4)+'%</b></span><span><b>'+distinctCount(mask)+'</b> of 18 inputs</span><span><b>'+num(v.over)+'</b> violating pairs</span>')
  $('coord').hidden=!v.witness
  if(!v.witness){
    put('reason','Every required comparison is consistent even without an error allowance.');show('pair','');show('differences','')
  }else{
    const [l,h,i,j]=v.witness,a=values[i],b=values[j]
    const explain=board==='AB'&&i===j?'The same program and size have to receive one time on both boards.':'The first case is no larger on any selected coordinate. Its prediction cannot exceed the second.'
    show('reason',explain+' The most restrictive pair requires at least <b>('+num(l)+' − '+num(h)+') / ('+num(l)+' + '+num(h)+') = '+v.ratio.join('/')+'</b> relative error.')
    const side=(r,first)=>{
      const x=entry[r.key],n=first?l:h
      const c=board!=='AB'?board:(r.A[mid?1:first?0:2]===n?'A':'B')
      const q=r[c]
      const title=first?'First':'Second'
      return '<div class="detail"><span class="muted">'+title+' · board '+c+' · '+(mid?'median':first?'minimum':'maximum')+'</span><h3>'+x.op+' · '+num(x.tiles)+' blocks</h3><div class="number '+(first?'orange':'teal')+'">'+num(n)+' ns</div><div class="comparebar"><span class="'+(first?'orange':'teal')+'" style="width:'+100*n/l+'%"></span></div><div class="muted">Range '+num(q[0])+'–'+num(q[2])+' ns</div><button class="word" data-key="'+x.key+'" data-card="'+c+'" type="button">Run this size ↑</button></div>'
    }
    show('pair','<div class="two">'+side(a,true)+side(b,false)+'</div>')
    show('differences',axes.map((k,h)=>{
      const x=a.features[h],y=b.features[h],chosen=(mask&(1<<h))!==0
      return '<tr'+(chosen?' class="focus"':'')+'><th scope="row">'+label(k)+(h<11?' (ns)':'')+'</th><td>'+(chosen?'Yes':'—')+'</td><td>'+num(x)+'</td><td class="'+(x>y?'orange':'')+'">'+(x<y?'&lt;':x===y?'=':'&gt;')+'</td><td>'+num(y)+'</td></tr>'
    }).join(''))
  }
  const short=solutions.length
  put('sets',num(total)+' of '+num(full+1)+' subsets are consistent.'+(total?' Of these, '+num(irreducible.length)+' stop working when any one coordinate is removed. The shortest use '+minimum+' coordinates.':' No choice can meet this target.'))
  show('choices',short?solutions.map(m=>'<button type="button" data-q="'+m+'" aria-pressed="'+(m===mask)+'">'+(axes.filter((_,i)=>m&(1<<i)).map(label).join(' + ')||'No coordinates')+'</button>').join(''):'There are no feasible choices.')
}
function setup(){
  $('op').replaceChildren(...operators.map(x=>opt(x,x)))
  $('rule').replaceChildren(...keys.slice(1).map(x=>opt(x,x+' · '+defs[x][0])))
  const op=initial.get('op'),rule=initial.get('rule'),n=Number(initial.get('blocks'))
  $('op').value=operators.includes(op)?op:'frac'
  $('rule').value=keys.slice(1).includes(rule)?rule:'W'
  if(Number.isInteger(n)&&n>=1&&n<=32768)$('blocks').value=n
  if(initial.get('card')==='B')$('scoreBoard').value=$('card').value='B'
  $('op').disabled=$('rule').disabled=false
  $('controls').onsubmit=e=>{e.preventDefault();run()}
  $('cancel').onclick=()=>{halt();empty('Stopped. Select Run simulation to start again.')}
  $('op').onchange=$('rule').onchange=()=>run()
  $('blocks').oninput=()=>{
    halt();current=null;empty(invalid()?'Enter a whole number from 1 to 32,768.':'Select Run simulation or press Enter.')
    if(!invalid())draw(chosen())
    else put('geometry','The chart shows the last valid size.')
  }
  $('card').onchange=()=>{
    $('scoreBoard').value=board();scores()
    const j=chosen();if(!j)return
    draw(j)
    if(same(current,j))renderResult(j,current.result)
  }
  $('scoreBoard').onchange=scores
  $('sizes').onclick=$('details').onclick=e=>{if(e.target.dataset.n)select(+e.target.dataset.n)}
  $('models').onclick=e=>{
    const k=e.target.dataset.rule
    if(!k)return
    $('rule').value=k;$('card').value=$('scoreBoard').value
    $('run').scrollIntoView();run()
  }
  $('pair').onclick=e=>{
    const x=entry[e.target.dataset.key]
    if(!x)return
    $('card').value=$('scoreBoard').value=e.target.dataset.card
    scores();$('run').scrollIntoView();select(x.tiles,x.op)
  }
  scores()
  run()
  checkboxes()
  let last=0
  new ResizeObserver(([d])=>{
    const w=Math.round(d.contentRect.width)
    if(w!==last){last=w;const j=chosen();if(j)chart(j)}
  }).observe($('curve'))
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  function active(){
    let a=links[0]
    for(const link of links)if($(link.hash.slice(1)).getBoundingClientRect().top<=110)a=link
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)a=links.at(-1)
    for(const link of links)if(link===a)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')
  }
  addEventListener('scroll',active,{passive:true});active()
  const anchor=location.hash.slice(1)
  if(anchor&&$(anchor))$(anchor).scrollIntoView()
}
try{setup()}catch(e){err(e);throw e}
