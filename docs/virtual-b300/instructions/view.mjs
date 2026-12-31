import {step,laws,interpret} from './clock.mjs'
const $=id=>document.getElementById(id)
const put=(id,v)=>$(id).textContent=v
const html=(id,v)=>$(id).innerHTML=v
const num=x=>x.toLocaleString('en-US')
const unit=n=>num(n)+(n===1?' cycle':' cycles')
const opt=(k,v)=>`<option value="${k}">${v}</option>`
const label={legacy:'Legacy',merge:'Merge',own:'Own',pipe:'Pipe',rate:'Rate',scalarpack:'Scalar pack',slowpack:'Slow pack',wait:'Wait'}
const colors={legacy:'blue',rate:'blue',wait:'purple',pipe:'teal',own:'teal',merge:'purple',slowpack:'orange',scalarpack:'orange'}
const titles={ex:'EX2',rc:'Reciprocal',sq:'Inverse square root',el:'EX2 then LG2',bf:'Pack BF16 × 2',fp:'Pack FP16 × 2',ff:'FFMA',xr:'EX2 + reciprocal',xb:'EX2 + pack BF16',xf:'EX2 + FFMA',bfma:'Pack BF16 + FFMA'}
const short={ex:'EX2',lg:'LG2',rc:'RCP',sq:'RSQ',bf:'BF16×2',fp:'FP16×2',ff:'FFMA',clock:'Clock',param:'Load',red:'Reduce',bar:'Wait',int:'Logic',cmp:'Compare',cond:'Branch',nop:'NOP'}
const rules={legacy:'Eight cycles for each special function. Its result is available when the unit frees up.',rate:'Four cycles for EX2. The original barrier rules still govern its consumers.',wait:'The original issue rates with explicit dependencies. Each EX2 result takes 38 cycles.',pipe:'Issue one EX2 every four cycles in each partition. A dependent operation waits 38 cycles.',own:'Every special operation has its own pipeline. EX2 and reciprocal no longer compete for the same unit.',merge:'All target operations contend for a single pipeline per partition.',slowpack:'The packed conversion unit accepts one warp every eight cycles. Each result takes four cycles.',scalarpack:'Each packed conversion occupies the unit for sixteen cycles. Each result takes four cycles.'}
const menuHash='31c0e0b16de01506927412b3e55bb9dbfdbe90b7b8c5395e4bf407a35e55456e'
const traceHash='abc587c0b144b26190314d6b197d73c08f78f73797a9b01e9fda556ce30c050e'
const ensure=x=>{if(!x)throw Error('The files differ from the published run. Reload the page or verify the download.')}
const duration=(id)=>{const el=$(id);return el.validity.valid&&Number.isInteger(el.valueAsNumber)?el.valueAsNumber:null}
function title(t){const [f,p,n,w]=t.split('_');return `${titles[f]} · ${p} ${p==='1'?'chain':'chains'} · ${n} ops · ${w} ${w==='1'?'warp':'warps'}`}
async function loadData(url,hash){
  const r=await fetch(url)
  if(!r.ok)throw Error('A test file is unavailable. Try a reload or download the proof kit.')
  const b=await r.arrayBuffer()
  const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(u=>u.toString(16).padStart(2,'0')).join('')
  ensure(h===hash)
  if(url.endsWith('.bin'))return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  return JSON.parse(new TextDecoder().decode(b))
}
function fail(e){$('fault').hidden=false;put('fault','Simulator stopped. '+e.message)}
async function setup(){
  const [d,panel]=await Promise.all([loadData('./menu.json',menuHash),loadData('./clocks.bin',traceHash)])
  ensure(laws.every((v,j)=>v===d.laws[j])&&d.sha===panel.sha&&d.probes.length===290)
  const probes={}
  d.probes.forEach((k,i)=>{
    for(const [j,l] of laws.entries())ensure(d.output[i][j]===panel.projections[k].models[l].span)
    probes[k.slice(6)]=d.output[i]
  })
  const pick=d.select
  let keys=[],rule='pipe',run
  html('sample',laws.map(k=>opt(k,label[k])).join(''));$('sample').value=rule
  const view=()=> $('design').value
  const maxError=()=>({fixed:109,adaptive:782,three:1673})[view()]
  const seq=first=>({fixed:['fixedA','fixedB'],adaptive:['branch',first<=d.cut?'low':'high'],three:['wideA','wideB','wideC']})[view()].map(n=>pick[n])
  const center=k=>probes[k][laws.indexOf($('sample').value)]
  function slot(k,j,y){
    return `<div class="test"><label><span class="kicker">Reading ${j+1} · cycles</span><input id="rd${j}" aria-label="Reading ${j+1} in cycles" type="number" min="0" max="10000000" value="${y}" step="1" required></label><button class="word" type="button" data-go="${k}" title="Run this program in the simulator">${title(k)} ↘</button></div>`
  }
  function assess(reset=false){
    if(reset){
      const one=seq(0)[0],start=center(one)
      keys=seq(start)
      html('tests',keys.map((k,j)=>slot(k,j,center(k))).join(''))
    }
    const x=duration('rd0'),r=duration('err')
    if(x!==null&&view()==='adaptive'&&seq(x)[1]!==keys[1]){
      keys=seq(x)
      $('tests').children[1].outerHTML=slot(keys[1],1,center(keys[1]))
      put('explain','The second test changed. Its reading was reset to the example rule’s prediction.')
    }else{
      const context=view()==='adaptive'?`At or below ${num(d.cut)}, test EX2 with LG2. Above it, test reciprocal. `:'These programs are selected before the readings. '
      put('explain',context+`The sharp guarantee for this strategy is ±${num(maxError())} cycles.`)
    }
    const y=keys.map((_,j)=>duration('rd'+j))
    const incomplete=y.includes(null)||r===null
    const hdr=$('compare').tHead,body=$('compare').tBodies[0]
    const invalid='Enter nonnegative whole numbers in the ranges shown by the controls.'
    if(incomplete){put('verdict',invalid);hdr.innerHTML='';body.innerHTML='';return}
    const results=interpret(probes,keys,y,r)
    const good=results.filter(x=>x.ok).map(x=>label[x.law])
    const msg=good.length===0?'No rule fits all readings.':good.length===1?`Only ${good[0]} fits these readings.`:`${good.length} rules still fit — ${good.join(', ')}.`
    put('verdict',msg)
    $('verdict').dataset.single=good.length===1?'true':'false'
    hdr.innerHTML='<tr><th>Rule</th>'+keys.map((k,j)=>`<th>Prediction ${j+1}</th>`).join('')+'<th>Largest gap</th><th>Fits?</th></tr>'
    body.innerHTML=results.map(({law,worst,ok},i)=>`<tr class="${ok?'focus':''}"><th>${label[law]}</th>${keys.map(k=>`<td>${num(probes[k][i])}</td>`).join('')}<td>${num(worst)}</td><td class="${ok?'teal':'muted'}">${ok?'Yes':'No'}</td></tr>`).join('')
  }
  function reset(){$('err').value=maxError();assess(true)}
  $('design').onchange=reset
  $('sample').onchange=()=>assess(true)
  $('use').onclick=reset
  $('tests').oninput=()=>assess()
  $('err').oninput=()=>assess()
  $('tests').onclick=e=>{if(e.target.dataset.go){select(e.target.dataset.go);$('simulate').scrollIntoView()}}
  $('none').onclick=()=>{reset();$('rd0').value=1;assess()}
  $('tie').onclick=()=>{
    $('sample').value='pipe';reset()
    const alt=view()==='adaptive'?'rate':'merge'
    for(const [j,k]of keys.entries())$('rd'+j).value=Math.floor((center(k)+probes[k][laws.indexOf(alt)])/2)
    $('err').value=maxError()+1;assess()
  }
  for(const a of document.querySelectorAll('[data-design]'))a.onclick=()=>{$('design').value=a.dataset.design;reset()}
  function setChain(p){
    const ids=['xr','xb','xf','bfma'].includes($('family').value)?[4,16]:[1,4,16]
    html('chains',ids.map(v=>opt(v,v)).join(''))
    $('chains').value=ids.includes(+p)?p:ids[0]
  }
  function select(k){
    const [f,p,n,w]=k.split('_')
    $('family').value=f;setChain(p);$('ops').value=n;$('warps').value=w
    refresh(true)
  }
  function refresh(start){
    const [f,p,n,w]=['family','chains','ops','warps'].map(id=>$(id).value)
    const tag=[f,p,n,w].join('_'),arr=probes[tag],max=Math.max(...arr)
    ensure(Array.isArray(arr))
    for(const btn of document.querySelectorAll('[data-probe]'))btn.setAttribute('aria-pressed',String(btn.dataset.probe===tag))
    html('blockmeta',`<span><b>${num(32*w)}</b> threads</span><span><b>${num(n/p)}</b> target instructions per chain</span><span><b>${num(w*n)}</b> target warp instructions</span>`)
    html('bars',laws.map((k,j)=>`<button type="button" data-rule="${k}" class="bar" aria-pressed="${k===rule}"><span>${label[k]}</span><i><b class="${colors[k]}" style="width:${arr[j]*100/max}%"></b></i><span>${num(arr[j])}</span></button>`).join(''))
    const code=panel.streams[`micro_${f}_${p}_${n}`],expected=panel.projections['micro_'+tag].models[rule]
    const {events,cost}=step(code,+w,rule,true)
    ensure(['span','first','last','grants'].every(k=>cost[k]===expected[k])&&JSON.stringify(cost.clocks)===JSON.stringify(expected.clocks))
    run={events,cost,code,tag}
    put('rulename',label[rule]);put('clockval',num(cost.span)+' cycles');put('ruledesc',rules[rule])
    put('check',`${num(cost.grants)} instructions scheduled. The timing matches the frozen prediction.`)
    const prior=+$('warp').value||0
    html('warp',Array.from({length:+w},(_,i)=>opt(i,i)).join(''));$('warp').value=Math.min(prior,w-1)
    $('step').max=code.length-1
    if(start)$('step').value=code.findIndex(k=>['ex','rc','sq','ff','fp','bf'].includes(k[0]))
    draw()
  }
  function draw(){
    if(!run)return
    const warp=+$('warp').value,i=+$('step').value,v=run.events.filter(e=>e[1]===warp)
    const lo=Math.max(0,Math.min(v.length-7,i-3)),rows=v.slice(lo,lo+7)
    const [a,wi,pc,kind,u,free,done]=v[i]
    const t0=rows[0][0],end=Math.max(...rows.map(r=>Math.max(r[5],r[6]))),delta=end-t0
    const w=Math.max(246,$('plot').clientWidth),h=29,indent=w<380?70:94,span=w-indent-10
    const pos=t=>indent+span*(t-t0)/delta
    const grid=[0,.5,1].map((k,j)=>{
      const t=t0+Math.round(k*delta),x=pos(t)
      return `<path stroke="#303c4d" d="M${x},17v${h*rows.length}"/><text x="${x}" y="11" text-anchor="${['start','middle','end'][j]}">${num(t)}</text>`
    }).join('')
    const gantt=rows.map(([t,j,index,o,port,until,ready],z)=>{
      const dy=18+z*h
      return `<g transform="translate(0,${dy})">${i===index?`<rect width="${w}" height="${h-1}" rx="4" fill="#213045"/>`:''}<text x="3" y="18" class="${i===index?'selected':''}">${short[o]}</text><rect fill="#39c5cf" x="${pos(t)}" y="10" width="${Math.max(1,pos(until)-pos(t))}" height="9" rx="1"/>${ready>until?`<rect fill="#a57ae7" x="${pos(until)}" y="12" width="${pos(ready)-pos(until)}" height="5"/>`:''}<circle fill="#f2bd62" r="3.2" cx="${pos(ready)}" cy="14.5"/><rect width="${w}" height="${h}" fill="transparent" data-index="${index}"/></g>`
    }).join('')
    html('plot',`<svg aria-hidden="true" viewBox="0 0 ${w} ${h*rows.length+22}">${grid}${gantt}</svg>`)
    $('plot').setAttribute('aria-label',`Warp ${warp}, cycles ${t0} to ${end}. Instruction ${pc}, ${short[kind]}, issued ${a}, unit free ${free}, result ${done}.`)
    put('idx',`Instruction ${pc} of ${v.length-1} · warp ${wi}`)
    $('prev').disabled=i===0;$('next').disabled=i===v.length-1
    put('tick',`${short[kind]} issues at cycle ${num(a)}. Its unit can take another instruction at ${num(free)}. The modeled result is available at ${num(done)}.`)
  }
  const tests={port:[32760,16573,'32 × 512 × 8 ÷ 4 − 8','Four ports serve 16,384 warps of EX2. Each can have one final unfinished service at the end.'],
    count:[32767,16573,'32 × 512 × 32 ÷ 16 − 1','Every scalar result must complete inside the bracket. Count both endpoint ticks. Bursty completions could violate the per-tick assumption.'],
    fast:[16380,16573,'32 × 512 × 4 ÷ 4 − 4','Each port can start one warp every four cycles. Allow the last service on every port to finish later.'],
    depth:[19418,19496,'511 × 38','A chain of 512 EX2 instructions has 511 adjacent gaps. The final result delay is omitted.'],
    mixed:[24568,24756,'32 × (256 × 4 + 256 × 8) ÷ 4 − 8','Each warp issues 256 EX2 and 256 reciprocal instructions. Charge both kinds on each shared port.']}
  function floor(){
    const [need,,expr,note]=tests[$('bound').value],x=duration('span'),e=duration('jitter')
    put('reason',note)
    if(x===null||e===null){
      put('math','Enter nonnegative whole cycle counts up to 10,000,000.');put('result','');return
    }
    const edge=Math.max(0,need-2*e)
    put('math',`${expr} = ${unit(need)}. With ±${num(e)} at each endpoint, the observed span must be at least ${unit(edge)}.`)
    put('result',x>=edge?`The example clears this bound by ${unit(x-edge)}. The assumption remains possible.`:`This example falls short by ${unit(edge-x)}. It would contradict the assumption. An allowance of ±${num(Math.ceil((need-x)/2))} per endpoint would remove this contradiction.`)
    $('result').className=x>=edge?'teal':'orange'
  }
  $('bound').onchange=()=>{$('span').value=tests[$('bound').value][1];floor()}
  $('span').oninput=$('jitter').oninput=floor
  $('edge').onclick=()=>{const e=duration('jitter');if(e!==null)$('span').value=Math.max(0,tests[$('bound').value][0]-2*e);floor()}
  html('family',Object.entries(titles).map(([k,v])=>opt(k,v)).join(''))
  $('family').onchange=()=>{setChain($('chains').value);refresh(true)}
  for(const id of ['chains','ops','warps'])$(id).onchange=()=>refresh(true)
  for(const btn of document.querySelectorAll('[data-probe]'))btn.onclick=()=>select(btn.dataset.probe)
  $('bars').onclick=e=>{const el=e.target.closest('[data-rule]');if(el){rule=el.dataset.rule;refresh(false);$('bars').querySelector('[data-rule="'+rule+'"]').focus({preventScroll:true})}}
  $('plot').onclick=e=>{if(e.target.dataset.index!==undefined){$('step').value=e.target.dataset.index;draw()}}
  $('prev').onclick=()=>{$('step').stepDown();draw()};$('next').onclick=()=>{$('step').stepUp();draw()}
  $('start').onclick=()=>refresh(true)
  $('step').oninput=$('warp').onchange=draw
  for(const tag of document.querySelectorAll('main [disabled]'))tag.disabled=false
  reset();floor();select('ex_16_512_32')
  let width
  new ResizeObserver(([box])=>{
    const w=Math.round(box.contentRect.width)
    if(w!==width){width=w;draw()}
  }).observe($('plot'))
  const links=Array.from(document.querySelectorAll('.rail a[href^="#"]'))
  function updated(){
    let a=links[0]
    for(const el of links)if($(el.hash.slice(1)).getBoundingClientRect().top<=110)a=el
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)a=links.at(-1)
    for(const el of links)if(el===a)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')
  }
  addEventListener('scroll',updated,{passive:true});updated()
  const anchor=location.hash.slice(1)
  if(anchor&&$(anchor))$(anchor).scrollIntoView()
}
setup().catch(e=>{fail(e);throw e})
