import {ALL,positions,plans,run,mask,compare,validate,matrix,call,name,combined,retained,nearest} from './engine.mjs'
const $=id=>document.getElementById(id)
const read=async key=>{
  const r=await fetch(new URL(key+'.json',import.meta.url))
  if(!r.ok)throw Error(key+' is unavailable')
  return r.json()
}
const pad=(n,d=3)=>n.toFixed(d)
const signed=(n,d=2)=>(n>0?'+':'')+pad(n,d)
const summary=(n,t,b)=>`<div><b>${n}</b><span>${t}</span><small>${b}</small></div>`
const joins=m=>positions(m).map(call).join(', ')
const pct=(n,q)=>q?pad(100*n/q,1)+'%':'—'
const csvLink=(v,labels)=>{
  const contents=['rule,placement,workload,launch,ticks,us_at_2032_MHz']
  for(const [p,r]of v.entries())for(const [i,a]of r.entries())for(const [k,x]of a.entries()){
    contents.push([labels[p],name(i),k<12?'addcmul':'fmax',k%12+1,x/4,(x/8128).toFixed(9)].join(','))
  }
  const anchor=$('download')
  anchor.href=URL.createObjectURL(new Blob([contents.join('\n')+'\n'],{type:'text/csv'}))
  anchor.download='virtual-b300-forecasts.csv'
}
const rules=[
'Immediate store, wait for memory','Immediate store, acknowledge at L2','Delayed write, clean start','Delayed write, all dirty','Delayed write, prepared cache','Clean after eight dirty lines','Demand before dirty eviction','Wait for dirty eviction',
'One aggregate memory queue','Two queues, one per die','240 queues, no turn cost','One line per write group','Four lines per group','Eight lines per group','Sixteen lines per group','Four lines, longer turns',
'Flexible issue, compare on A','Flexible issue, compare on H','Flexible issue, compare on H or A','Flexible issue, compare on H or F','Paired issue, compare on A','Paired issue, compare on H','Paired issue, compare on H and A','Paired issue, compare on H and F']
function table(head,rows){
  return `<table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((c,i)=>i?'<td>'+c+'</td>':'<th scope="row">'+c+'</th>').join('')+'</tr>').join('')}</tbody></table>`
}
const pairText=y=>y.map(call).join(' and ')
function proof(g){
  if(g.flat)return `${pairText(g.flat)} require a difference larger than the allowance even when the other trace is flat.`
  const explanation=(s,r,label)=>s?`${pairText(s)} set ${label} ${r.join('/')}`:`the clock limit sets ${label} ${r.join('/')}`
  return `${explanation(g.lower,g.low,'a minimum of')}. ${explanation(g.upper,g.high,'a maximum of')}. <b>${pad(g.low[0]/g.low[1],6)} &gt; ${pad(g.high[0]/g.high[1],6)}</b>`
}
async function start(){
  const [file,frontier]=await Promise.all([read('ticks'),read('frontiers')])
  const v=validate(file.values),label=file.labels
  let chosen=plans.joint,p=13,q=14,mode='both',e=32,target,current
  const sets={mean:[plans.mean],seeds:frontier.seeds.wins,both:frontier.both.wins,joint:combined(frontier,'both')}
  const tie=sets.joint.filter(t=>positions(t).length===5)
  if(!tie.includes(chosen)||tie.length!==14)throw Error('Missing timing options')
  csvLink(v,label)
  const opts=label.map((a,i)=>`<option value="${i}">${a} · ${rules[i]}</option>`).join('')
  $('ruleA').innerHTML=$('ruleB').innerHTML=opts
  $('options').innerHTML='<option value="">Choose any five-reading plan</option>'+tie.map(m=>`<option value="${m}">${positions(m).map(i=>i<12?'add '+(i+1):'max '+(i-11)).join(' · ')}</option>`).join('')
  for(const [idx,k]of ['add','max'].entries()){
    $(k).innerHTML=Array.from({length:12},(_,i)=>`<button type="button" data-k="${idx*12+i}" aria-label="Time ${call(idx*12+i)}">${i+1}</button>`).join('')
    $(k).onclick=ev=>{if(ev.target.dataset.k!==undefined){chosen^=1<<Number(ev.target.dataset.k);update()}}
  }
  const cells=[]
  let h='<span></span>'
  for(const a of label)h+='<span class="matrix-col">'+a+'</span>'
  for(let i=0;i<24;i++){
    h+='<span class="matrix-row">'+label[i]+'</span>'
    for(let j=0;j<24;j++)h+=(i===j?'<span class="same"></span>':`<button type="button" data-i="${i}" data-j="${j}" tabindex="-1"></button>`)
  }
  $('grid').innerHTML=h
  for(const el of $('grid').querySelectorAll('button'))cells.push([el,+el.dataset.i,+el.dataset.j])
  const focusPair=(i,j,focus=false)=>{
    p=i;q=j
    if(p===q)q=(p+1)%24
    $('ruleA').value=String(p);$('ruleB').value=String(q)
    for(const [el,u,t]of cells){
      const picked=(p===u&&q===t)||(p===t&&q===u)
      el.classList.toggle('selected',picked)
      el.tabIndex=p===u&&q===t?0:-1
      if(focus&&el.tabIndex===0)el.focus({preventScroll:true})
    }
    const x=compare(v,p,q,chosen,mode,e,true)
    const split=x.separate
    const full=target.grid[p][q]
    $('result').innerHTML=`<b>${label[p]} and ${label[q]} ${split?'are distinguishable':full?'need more readings':'can agree even with all 24 readings'}.</b> `
    $('clashes').innerHTML=''
    $('gapbox').hidden=!split
    if(split){
      $('result').innerHTML+=x.cases.length===1?'The mean forecasts cannot agree in either clock order.':`All ${x.cases.length} placement combinations fail in both clock orders.`
      const select=$('cases')
      select.innerHTML=x.cases.map(({i,j},n)=>`<option value="${n}">${label[p]} ${name(i)} · ${label[q]} ${name(j)}</option>`).join('')
      select.onchange=()=>{
        const r=x.cases[+select.value]
        $('cuts').innerHTML=`<p><b>${label[p]} at the faster clock</b> · ${proof(r.left)}</p><p><b>${label[q]} at the faster clock</b> · ${proof(r.right)}</p>`
      }
      select.onchange()
    }else{
      const a=label[p],b=label[q]
      let shifts=[]
      for(const [k,offset]of x.offset.entries())if(run(chosen)[k]){
        shifts.push(`${k?'fmax':'addcmul'} offsets ${signed(-offset)} and ${signed(offset)} ns`)
      }
      $('result').innerHTML+=`One possible common record uses ${a} (${name(x.i)}, ${pad(x.frequency[0],2)} MHz) and ${b} (${name(x.j)}, ${pad(x.frequency[1],2)} MHz). `
      if(shifts.length)$('result').innerHTML+=shifts.join(' · ')+'. Maximum absolute adjustment after offsets is <b>'+pad(Math.max(...x.rows.map(r=>Math.abs(r.err))),3)+' ns</b>.'
      else $('result').innerHTML+='Select at least one observation to see a common record.'
      if(x.rows.length)$('clashes').innerHTML=table(['Observation',a+' shifted (ns)',b+' shifted (ns)','Shared time (ns)','Each error (ns)'],x.rows.map(r=>[call(r.k),pad(r.a),pad(r.b),pad(r.obs),pad(Math.abs(r.err))]))
    }
    $('rawLabel').textContent=label[p]+' and '+label[q]+' at the reference 2,032 MHz'
    chart()
  }
  function chart(){
    const seed=+$('seed').value
    let rows=[]
    for(let k=0;k<24;k++){
      const a=v[p][seed][k],b=v[q][seed][k]
      rows.push([call(k),chosen>>k&1?'yes':'—',a/4,pad(a/8128,5),b/4,pad(b/8128,5),signed((a-b)*1000/8128,2)])
    }
    $('raw').innerHTML=table(['Call','Used',label[p]+' ticks',label[p]+' µs',label[q]+' ticks',label[q]+' µs','Difference (ns)'],rows)
    const max=Math.max(...v[p][seed],...v[q][seed])/8128,top=Math.ceil(max/2)*2
    const pick=(a,i)=>v[a][seed][i]/8128
    const px=i=>49+i%12*30+(i<12?0:380),py=t=>178-151*t/top
    let bars='',band=''
    for(let i=0;i<24;i++){
      const pos=px(i)
      if(chosen>>i&1)band+=`<rect x="${pos-13}" y="22" width="26" height="160" rx="4" fill="#345479" opacity=".46"/>`
      bars+=`<text x="${pos}" y="200" text-anchor="middle">${i%12+1}</text>`
      for(const [a,index]of [p,q].entries()){
        const y=py(pick(index,i))
        bars+=`<rect x="${pos-10+a*11}" y="${y}" width="9" height="${178-y}" fill="${a?'#f6b969':'#66dbca'}" rx="1.5"><title>${label[index]} · ${call(i)} · ${pad(pick(index,i),5)} µs</title></rect>`
      }
    }
    let guides=''
    for(let m=0;m<=4;m++){
      const u=m*top/4,y=py(u)
      guides+=`<path d="M32 ${y}H778" stroke="#344359"/><text x="26" y="${y+4}" text-anchor="end">${u}</text>`
    }
    $('chart').innerHTML=`<svg viewBox="0 0 782 208" role="img" aria-label="Forecast durations for each launch, shown in the table below"><text x="49" y="14">FP16 addcmul</text><text x="429" y="14">BF16 fmax</text>${band}${guides}${bars}</svg>`
    $('chartKey').innerHTML=`<span class="swatch primaryBar">${label[p]}</span><span class="swatch otherBar">${label[q]}</span><span>µs · shaded calls are selected</span>`
  }
  $('grid').onclick=ev=>{
    if(ev.target.dataset.i!==undefined)focusPair(+ev.target.dataset.i,+ev.target.dataset.j)
  }
  $('grid').onkeydown=ev=>{
    const [dx,dy]=({ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]})[ev.key]??[]
    if(dx===undefined)return
    ev.preventDefault()
    let a=p+dx,b=q+dy
    if(a===b){a+=dx;b+=dy}
    if(Math.min(a,b)>=0&&Math.max(a,b)<24)focusPair(a,b,true)
  }
  $('ruleA').onchange=()=>focusPair(+$('ruleA').value,q)
  $('ruleB').onchange=()=>{const b=+$('ruleB').value;focusPair(b===p?(p+1)%24:p,b)}
  $('seed').onchange=chart
  const cache=new Map()
  function update(){
    mode=$('mode').value;e=+$('noise').value
    const code=mode+'-'+e
    if(!cache.has(code))cache.set(code,matrix(v,ALL,mode,e))
    target=cache.get(code)
    current=matrix(v,chosen,mode,e)
    const size=positions(chosen).length,[x,y]=run(chosen)
    for(const el of document.querySelectorAll('[data-k]'))el.setAttribute('aria-pressed',String(!!(chosen>>+el.dataset.k&1)))
    for(const el of document.querySelectorAll('[data-mask]'))el.setAttribute('aria-pressed',String(chosen===+el.dataset.mask))
    $('options').value=tie.includes(chosen)?String(chosen):''
    $('stats').innerHTML=summary(size+' / 24','Timings used',x+' addcmul · '+y+' fmax launches')+
      summary(current.n+' / 276','Distinguishable pairs',target.n+' possible using all calls')+
      summary(target.n-current.n,'Distinctions lost',pct(current.n,target.n)+' of available pairs kept')
    let first=null
    for(const [el,i,j]of cells){
      const loss=target.grid[i][j]&&!current.grid[i][j]
      const state=loss?'lost':current.grid[i][j]?'split':'agree'
      if(loss&&!first)first=[i,j]
      el.dataset.state=state
      el.title=label[i]+' vs '+label[j]+' · '+({lost:'lost by selection',split:'distinguished',agree:'compatible even in full test'})[state]
      el.setAttribute('aria-label',el.title)
    }
    $('inspect').hidden=!first
    $('inspect').onclick=()=>{if(first){focusPair(...first);$('result').scrollIntoView({block:'center'})}}
    let msg=first?'Some full-test distinctions are missing.':'This selection keeps every distinction available under these assumptions.'
    $('repair').hidden=true
    if(e===32){
      const possible=mode==='mean'?(chosen&plans.mean)===plans.mean:retained(chosen,frontier[mode].losses)
      if(possible!==!first)throw Error('Classification error')
      if(first){
        const a=nearest(chosen,sets[mode])
        msg+=' A shortest repair adds <b>'+joins(a)+'</b>.'
        $('repair').hidden=false
        $('repair').onclick=()=>{chosen|=a;update()}
      }
      const keeps=sets.joint.some(m=>(m&chosen)===m)
      msg+=' '+(keeps?'The same selection also covers all three placement settings.':'It does not cover all three placement settings together.')
    }else msg+=' The minimum-size proofs apply at ±32 ns only.'
    $('verdict').innerHTML=msg
    focusPair(p,q)
  }
  for(const [id,m]of Object.entries({all:ALL,three:plans.mean,four:plans.seeds,five:plans.joint,none:0})){
    const el=$(id)
    el.dataset.mask=m
    el.onclick=()=>{chosen=m;update()}
  }
  $('mode').onchange=$('noise').onchange=update
  $('options').onchange=()=>{if($('options').value){chosen=+$('options').value;update()}}
  $('demo').onclick=()=>{chosen=plans.mean;$('mode').value='mean';$('noise').value='32';p=13;q=14;update()}
  $('example').onclick=()=>{chosen=plans.joint;$('mode').value='both';$('noise').value='32';p=13;q=14;update()}
  update()
  $('loading').hidden=true
  $('controls').hidden=false
}
start().catch(err=>{$('loading').hidden=false;$('loading').textContent='The interactive table could not load. '+err.message+' The proof summary and downloads are available below.'})
