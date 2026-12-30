import {capacities,simulate,relief,L2} from './panels.mjs'
const $=id=>document.getElementById(id)
const text=(id,v)=>{$(id).textContent=v}
const html=(id,v)=>{$(id).innerHTML=v}
const fmt=(n,p=0)=>n.toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})
const mi=(n,p=3)=>fmt(n/1048576,p)
const name=op=>({fi_mxmm:'FlashInfer',v_cutlass:'vLLM axis',v_blockmm:'vLLM block'}[op])
const shape=p=>p.args.slice(0,3).map(v=>fmt(v)).join(' × ')
const us=n=>fmt(n/1000,3)+' µs'
const width=n=>Math.max(0,Math.min(100,n*100))+'%'
const add=(id,pairs,value)=>{
  $(id).replaceChildren(...pairs.map(([k,v])=>new Option(v,k)))
  if(value!==undefined)$(id).value=String(value)
}
function bar(labels){
  const max=Math.max(...labels.map(x=>x[1]))
  return labels.map(([label,n,t,c])=>'<div class="bar"><span>'+label+'</span><div><i class="'+c+'" style="width:'+width(n/max)+'"></i></div><b>'+t+'</b></div>').join('')
}
function start({inputs,placement},observed,forecast){
  const groups=capacities(placement)
  const rows=observed.rows,offset=rows.length
  if(offset!==546||inputs.length!==735||inputs.some((x,i)=>x.id!==i||x.key!==(rows[i]??forecast.width[i-offset]).key))throw Error('Program and report versions differ')
  const order=[...inputs].sort((a,b)=>a.args[0]-b.args[0]||a.args[2]-b.args[2]||a.args[1]-b.args[1])
  let prog,ref,pred,choice,seq=0
  const byId=k=>inputs[Number(k)]
  function options(id){
    const list=order.filter(p=>+(p.id>=offset)===Number($('set').value)&&p.op===$('op').value)
    const next=list.find(x=>x.id===id)||list.find(x=>prog&&shape(x)===shape(prog))||list[0]
    add('shape',list.map(p=>[p.id,shape(p)]),next.id)
    select(next.id)
  }
  function select(id){
    prog=byId(id)
    ref=rows[id]
    pred=ref??forecast.width[id-offset]
    const [r,c,k,m,n,sm,g,s,scale,stride,t]=prog.args
    text('geometry','Program '+prog.code+'  ·  '+fmt(m)+' × '+fmt(n*g)+' output per cluster  ·  '+sm*g+' SM'+(sm*g>1?'s':'')+'  ·  '+s+' stages  ·  '+fmt(k/t)+' K sections  ·  '+(stride?'persistent stride':'next free worker'))
    $('budget').value=L2
    $('groups').value='1'
    syncThreshold()
    document.querySelectorAll('.exampleRow [data-row]').forEach(b=>b.setAttribute('aria-pressed',String(id===Number(b.dataset.row))))
    run()
  }
  function pick(id){
    $('set').value=String(+(id>=offset))
    $('op').value=byId(id).op
    options(id)
  }
  function syncThreshold(){
    for(const id of ['less','needed']){
      $(id).disabled=!ref||$('groups').value!=='1'
      $(id).title=$(id).disabled?'Thresholds are available for the archive with recovered groups.':'Use the program’s computed threshold'
    }
  }
  function run(){
    const ticket=++seq
    $('result').hidden=true
    const amount=$('budget').valueAsNumber
    if(!$('budget').checkValidity()||!Number.isSafeInteger(amount)){
      text('status','Enter an integer from 0 to 8,589,934,592 bytes.')
      return
    }
    text('status','Running…')
    requestAnimationFrame(()=>setTimeout(()=>{
      if(ticket!==seq)return
      try{
        const flat=simulate(prog.args,[148],Infinity)
        const fixed=simulate(prog.args,groups,Infinity)
        const selected=$('groups').value==='1'?groups:[148]
        const base=selected===groups?fixed:flat
        choice=simulate(prog.args,selected,amount)
        const t=ref??pred.ns
        if(flat.ns!==t.cold||fixed.ns!==t.slots||(amount===L2&&base===fixed&&choice.ns!==t.finite))throw Error('Reference clock mismatch')
        const lines=[['Flat · unlimited',flat,'purple'],['Grouped · unlimited',fixed,'blue'],['Your run',choice,'teal']]
        text('runStats',fmt(choice.actions)+' events  ·  '+fmt(choice.tasks)+' tiles  ·  '+fmt(choice.inflight)+' in-flight hits  ·  '+mi(choice.peak)+' MiB peak  ·  '+fmt(choice.workers)+' workers')
        const bars=lines.map(([label,x,c])=>[label,x.ns,us(x.ns),c])
        if(ref)bars.push(['B300 median',ref.y,us(ref.y),'orange'])
        html('bars',bar(bars))
        html('metric',lines.map(([label,v,c])=>'<tr><th class="'+c+'">'+label+'</th><td>'+[fmt(v.workers),mi(v.hbm),mi(v.extra),fmt(v.hits),fmt(v.evictions),fmt(v.ticks)].join('</td><td>')+'</td></tr>').join(''))
        const gap=choice.ticks-base.ticks
        let note=choice.extra?'The model refetched '+fmt(choice.extra)+' bytes. ':choice.evictions?'It evicted '+fmt(choice.evictions)+' packets and never had to fetch one again. ':'Every reused packet remained available. '
        note+=gap?'The last worker finished '+fmt(Math.abs(gap))+' ticks '+(gap<0?'earlier':'later')+' than with the same placement and unlimited sharing.':'With the same placement, unlimited sharing finishes on the same tick.'
        if(ref&&base===fixed)note+=' This program preserves every hit at '+fmt(ref.minimum)+' bytes.'
        if(!ref)note+=' This is a prediction on a wider input.'
        text('insight',note)
        const ends=choice.tracks.map(t=>t.at(-1)[2])
        add('focus',ends.map((v,i)=>[i,'Worker '+i+(v===choice.ticks?' · last':'')]),ends.indexOf(choice.ticks))
        worker()
        text('details','Each K section uses '+fmt(choice.matrix)+' matrix ticks and '+fmt(choice.reduce)+' reduction ticks. The first local delivery takes '+fmt(choice.init)+' ticks and each following one takes '+fmt(choice.load)+'. The final arithmetic and output cost '+fmt(choice.tail+choice.put)+' local ticks. Without external stalls, a worker needs '+fmt(choice.job)+' ticks per tile.')
        text('raw',ref?'Board A · '+ref.samples.length+' activities, in ns. '+ref.samples.map(v=>fmt(v)).join(' · '):'The frozen finite clock is '+us(pred.ns.finite)+'. There is no measured duration in this input file.')
        $('result').hidden=false
        text('status','Completed at '+fmt(amount)+' B')
      }catch(e){text('status','Check failed. '+e.message)}
    },0))
  }
  function worker(){
    const i=Number($('focus').value),segments=choice.tracks[i]
    text('workerStatus',fmt(segments.length)+' tiles · finish at tick '+fmt(segments.at(-1)[2]))
    html('timeline',segments.map(([id,a,b],j)=>'<span title="Tile '+id+' · ticks '+a+' through '+b+'" style="width:'+width((b-a)/choice.ticks)+';background:var(--'+(j%2?'blue':'teal')+')"></span>').join(''))
    text('tileStatus','Left to right, output tiles '+segments.map(x=>x[0]).join(', ')+'. The full strip spans '+fmt(choice.ticks)+' ticks. Gray indicates time after this worker finishes.')
    $('timeline').setAttribute('aria-label','Worker '+i+' finishes at '+segments.at(-1)[2]+' of '+choice.ticks+' ticks')
  }
  $('focus').onchange=worker
  $('set').onchange=$('op').onchange=()=>options()
  $('shape').onchange=()=>select(Number($('shape').value))
  $('groups').onchange=()=>{syncThreshold();run()}
  $('run').onclick=run
  $('budget').oninput=()=>{seq++;$('result').hidden=true;text('status','Run to apply this capacity.')}
  $('budget').onkeydown=e=>{if(e.key==='Enter')run()}
  for(const [id,f]of Object.entries({full:()=>L2,none:()=>0,needed:()=>ref.minimum,less:()=>ref.minimum-1})){
    $(id).onclick=()=>{$('budget').value=f();run()}
  }
  document.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{
    pick(Number(b.dataset.row))
    if(!b.closest('.lab'))$('simulate').scrollIntoView()
  })
  for(const b of document.querySelectorAll('[data-probe]'))b.onclick=()=>{
    pick(39)
    $('budget').value=b.dataset.probe
    run()
    $('simulate').scrollIntoView()
  }
  let serial=0
  async function census(force=false){
    const token=++serial,n=Number($('countCap').value)
    const cases=rows.filter(r=>r.minimum>n)
    $('allClocks').disabled=false
    text('checking','')
    if(!force&&cases.length>8){
      text('sameTime','A changed hit sequence can still produce the same time. Run the timing check to count those cases.')
      return
    }
    $('allClocks').disabled=true
    let earlier=0,later=0,bytes=0
    text('sameTime','')
    try{
      const work=force?rows:cases
      for(let j=0;j<work.length;j++){
        if(j>0&&j%24===0){
          text('checking',fmt(j)+' of '+fmt(work.length)+' runs')
          await new Promise(resolve=>requestAnimationFrame(resolve))
          if(token!==serial)return
        }
        const r=work[j],t=simulate(inputs[r.id].args,groups,n)
        if((t.extra>0)!==(r.minimum>n))throw Error('Reuse check failed')
        earlier+=+(t.ticks<r.ticks)
        later+=+(t.ticks>r.ticks)
        bytes+=t.extra
      }
      text('checking',force?'Replayed every program':'Replayed '+fmt(work.length)+' affected programs. The hit bound covers the rest.')
      text('sameTime',fmt(546-earlier-later)+' / 546 finish on the original tick. '+fmt(later)+' finish later and '+fmt(earlier)+' earlier. Total refetched across the 546 runs is '+fmt(bytes)+' bytes.')
    }catch(e){text('checking',e.message)}
    finally{if(token===serial)$('allClocks').disabled=false}
  }
  $('allClocks').onclick=()=>census(true)
  function count(){
    const n=Number($('countCap').value)
    const ok=rows.filter(r=>r.minimum<=n).length
    const next=rows.filter(r=>r.minimum>n).sort((a,b)=>a.minimum-b.minimum)[0]
    text('countBytes',fmt(n)+' B · '+mi(n,6)+' MiB')
    $('kept').style.width=width(ok/rows.length)
    text('coverage',fmt(ok)+' / 546 preserve all hits. '+fmt(rows.length-ok)+' require at least one different decision.')
    text('distance',next?'The next threshold is '+fmt(next.minimum)+' bytes for '+name(next.op)+' at '+shape(inputs[next.id])+'.':'All 6,014,857 requests have the same hit decisions as the unlimited run, including 5,435,576 hits.')
    census()
  }
  $('countCap').oninput=count
  for(const [id,n]of [['cliff',57143296],['below',57143295],['clockCap',56636416],['earlyCap',56636415]])$(id).onclick=()=>{$('countCap').value=n;count()}
  const trafficOrder=order.filter(x=>x.id<offset)
  add('trafficPick',trafficOrder.map(x=>[x.id,name(x.op)+' · '+shape(x)]),83)
  function traffic(){
    const rate=Number($('rate').value),gap=Number($('extra').value)
    const all=rows.map(r=>relief(inputs[r.id].args,r.hi,rate,gap))
    const vals=[['Total exceeds',v=>v.sum>0],['A alone exceeds',v=>v.left>0],['B alone exceeds',v=>v.right>0],['At least 25% avoided',v=>4*v.sum>=v.a+v.b]]
    html('totals',vals.map(([k,test])=>'<div><b>'+fmt(all.filter(test).length)+'</b>'+k+'</div>').join(''))
    const idx=Number($('trafficPick').value),p=rows[idx],q=all[idx]
    html('volume',bar([['A demand',q.a,mi(q.a)+' MiB','teal'],['B demand',q.b,mi(q.b)+' MiB','blue'],['Combined',q.a+q.b,mi(q.a+q.b)+' MiB','purple'],['Maximum charge',q.grant,mi(q.grant)+' MiB','orange']]))
    const saved=Math.ceil(q.sum)
    text('trafficNote','Slowest trial '+us(p.hi)+' plus '+us(gap)+'. '+(saved?'At least '+fmt(saved)+' input bytes ('+fmt(100*saved/(q.a+q.b),2)+'%) must avoid this charge.':'The combined byte count fits the grant. This test alone cannot establish reuse.')+(q.left?' A alone needs a reduction of '+fmt(Math.ceil(q.left))+' bytes.':'')+(q.right?' B alone needs a reduction of '+fmt(Math.ceil(q.right))+' bytes.':''))
  }
  for(const id of ['rate','extra','trafficPick'])$(id).onchange=traffic
  count();traffic()
  $('loading').hidden=true;$('live').hidden=false
  pick(39)
}
const read=async url=>{const response=await fetch(url);if(!response.ok)throw Error('Unavailable '+url);return response.json()}
const links=[...document.querySelectorAll('.rail a[href^="#"]')]
function active(){
  const target=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=90).at(-1)||links[0]
  for(const a of links)if(a===target)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
window.addEventListener('scroll',active,{passive:true})
active()
Promise.all(['programs.json','../benchmarks/capacity.json','predicted.json'].map(read)).then(v=>start(...v)).catch(e=>text('loading','Could not open the test inputs. '+e.message))
