import {selected,checked,series,record,surface,match,scale} from './reader.mjs'
const el=id=>document.getElementById(id),val=id=>el(id).value
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const fmt=(v,d=0)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const ns=v=>Math.abs(v)>=1e3?fmt(v/1e3,3)+' µs':fmt(v,2)+' ns'
const title={at_add:'ATen add',at_mul:'ATen multiply',at_silu:'ATen SiLU',at_gelu:'ATen GELU',
  at_tanhgelu:'ATen tanh GELU', v_combine:'vLLM MoE sum',fi_swiglu:'FlashInfer SwiGLU'}
const card=(label,result,short,lead=false)=>`<div${lead?' class="primaryresult"':''}>${label}<b>${result}</b>${short}</div>`
const svg=(height,caption,s)=>`<svg viewBox="0 0 840 ${height}" role="img" aria-label="${caption}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`
const line=(x,y,X,Y,c,w=1,dash='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#10161e" stroke-width="2"/>`
const label=(x,y,str,c='#b6c5d7',anchor='start',size=13)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}">${str}</text>`
const blue='#78baff',mint='#75dfc5',gold='#efbb77',grid='#283543'
const signed=(x,d=3)=>(x>0?'+':'')+fmt(x,d)
const time=x=>fmt(x/1e3,3),change=x=>signed(x/1e3)
const td=x=>`<td>${x}</td>`
const tr=(arr,cls='')=>`<tr class="${cls}">${arr.map(td).join('')}</tr>`
const opt=(id,t)=>`<option value="${id}">${t}</option>`
const scope=(n,d)=>fmt(n)+' / '+fmt(d)
const modes=['1 → 2','2 → 3','1 → 3']
const pretty=k=>`${title[data.evidence[k].name]} · ${fmt(data.evidence[k].rows)} rows`
let data,bounds,panel,seed,mode,which,ids,samples,table,current,worker
function cancel(){
  if(worker)worker.terminate()
  worker=null
  el('run').disabled=false
  el('cancel').hidden=true
  say('message','')
}
function failure(x){
  cancel()
  say('message','Simulation stopped. '+x)
}
function run(){
  cancel()
  try{
    const k=current.k,job=record(data,k,mode,seed)
    el('run').disabled=true
    el('cancel').hidden=false
    say('message','Loading the simulator…')
    worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
    const token=worker
    worker.onerror=ev=>{if(worker===token)failure(ev.message||'Browser worker failed.')}
    worker.onmessage=({data:x})=>{
      if(worker!==token)return
      try{
        if(x.event==='begin')say('message',`Running seed ${x.seed} on this device…`)
        if(x.event==='error')failure(x.text)
        if(x.event==='done'){
          if(!x.records||x.records.length!==job.seeds.length||x.records.some((r,i)=>r.seed!==job.seeds[i]))throw Error('Incomplete simulation result.')
          const n=match(data,k,mode,x.records)
          const text=x.records.map(r=>`Seed ${r.seed}   ${r.result.map(t=>fmt(t.ticks)).join(' → ')} cycles`).join('\n')
          cancel()
          say('message',`Matched all ${n} launches, including cycle counts and memory traffic.\n${text}`)
        }
      }catch(err){failure(err.message)}
    }
    worker.postMessage(job)
  }catch(err){failure(err.message)}
}
function compare(){
  const zero=table[0].pairs[which].zero,row=table[mode+1],p=row.pairs[which]
  const n=samples.length
  put('stats',card('Mean error in change',ns(p.mae),ns(zero)+' for a flat prediction',true)+
    card('Improved · tied · worse',`${p.better} · ${n-p.better-p.worse} · ${p.worse}`,`vs. the earlier prediction on ${n} inputs`)+
    card('Mean time error',fmt(row.mape,2)+'%',`${scope(row.within,row.n)} within 10%`))
  const cols=table.map((t,j)=>{
    const s=t.pairs[which]
    const select=!j?`<b>${t.title}</b>`:`<button class="rowpick" data-rule="${j-1}" aria-pressed="${j===mode+1}">${t.title}</button>`
    return tr([select,time(s.mae),change(s.bias),fmt(s.nonzero),time(t.mae),fmt(t.mape,2)+'%',t.within,t.early],j===mode+1?'active':'')
  })
  put('body',cols.join(''))
  say('selected',`${row.title} · ${modes[which]} · ${n} inputs · ${seed<0?'Mean of four seeds':'Seed '+seed}`)
  put('worst',`The largest absolute error in this change is <b>${ns(p.worst)}</b> on <button class="casepick" data-k="${p.key}">${pretty(p.key)}</button>.`)
  el('body').querySelectorAll('button').forEach(e=>e.onclick=()=>{el('policy').value=e.dataset.rule;refresh()})
  el('worst').querySelector('button').onclick=()=>pick(p.key)
  const sorted=samples.map(s=>{
    const a=s.paired[which],b=s.rules[mode+1].drops[which],base=s.rules[0].drops[which]
    return {k:s.k,a,b,base,loss:Math.abs(a-b),gain:Math.abs(a-base)-Math.abs(a-b)}
  })
  const order=val('sort')
  sorted.sort((x,y)=>order==='change'?Math.abs(y.a)-Math.abs(x.a):order==='gain'?y.gain-x.gain:order==='loss'?y.loss-x.loss:0)
  put('cases',sorted.map(t=>tr([
    `<button class="casepick" data-k="${t.k}">${pretty(t.k)}</button>`,
    change(t.a),change(t.base),change(t.b),time(t.loss),change(t.gain)
  ],t.k===current.k?'active':'')).join(''))
  el('cases').querySelectorAll('button').forEach(e=>e.onclick=()=>pick(e.dataset.k))
}
function pick(k){
  if(!ids.includes(k)){
    el('panel').value='all'
    loadGroup(k)
  }else{
    el('job').value=k
    refresh()
  }
  el('single').scrollIntoView({block:'start'})
  el('job').focus({preventScroll:true})
}
function draw(){
  const obs=current.positions,early=current.rules[0].estimate,chosen=current.rules[mode+1].estimate
  const mx=Math.max(...obs.flat(),...early,...chosen)
  const top=Math.ceil(mx/5000)*5000
  const x=t=>136+t/top*656
  let g=''
  for(let j=0;j<6;j++){
    const ux=x(top*j/5)
    g+=line(ux,25,ux,247,grid)+label(ux,275,fmt(top*j/5000),'#a5b4c7','middle',13)
  }
  g+=label(136,16,'Time (µs)')
  obs.forEach(([a,m,b],i)=>{
    const y=58+i*76
    g+=label(15,y+5,'Call '+(i+1),'#ceDBed','start',15)
    g+=line(136,y,792,y,grid)
    g+=line(x(a),y,x(b),y,mint,5)
    g+=dot(x(m),y,6,mint)
    for(const v of [a,b])g+=line(x(v),y-6,x(v),y+6,mint,2)
    for(const [ty,v,c]of [[y+18,early[i],gold],[y-18,chosen[i],blue]]){
      g+=line(136,ty,x(v),ty,c,1.2)+dot(x(v),ty,5,c)
    }
  })
  put('plot',svg(288,'Observed time range and two predictions for each launch',g))
}
function details(){
  const {ref,raw,k,positions,paired,rules}=current
  const model=rules[mode+1],before=rules[0]
  const selected=data.policies[mode]
  const job=data.sim.jobs[k],path=data.sim.programs[job.path]
  say('sub',`${selected} · ${seed<0?'Four seeds':'Seed '+seed} · ${fmt(job.tiles)} blocks × ${path.warps} warps · ${ref.size} MiB sweep · ${ref.trials.length} trials`)
  const traffic=surface(raw,mode,seed)
  const pct=z=>fmt(100*z/raw.reads,2)+'%'
  const mib=n=>fmt(n/8192,3)
  put('traffic',traffic.map((t,i)=>tr([i+1,pct(t.hits),pct(t.partial),pct(t.misses),mib(t.read),mib(t.all)])).join(''))
  put('readings',positions.map(([lo,m,hi],j)=>tr([j+1,time(m),time(lo)+' – '+time(hi),time(before.estimate[j]),time(model.estimate[j]),change(model.bias[j])])).join(''))
  put('observations',ref.trials.map((t,i)=>tr([i+1,...t.slice(1).map(f=>fmt(f)),...[[1,2],[2,3],[1,3]].map(([a,b])=>fmt(t[a]-t[b]))])).join(''))
  put('changes',modes.map((text,j)=>tr([text,change(paired[j]),change(before.drops[j]),change(model.drops[j]),change(model.drops[j]-paired[j])],j===which?'active':'')).join(''))
  put('seeds',raw.ticks[mode].map((line,j)=>tr([j,...line.map(v=>fmt(v)),change((line[1]-line[2])*scale)],j===seed?'active':'')).join(''))
  say('run','Simulate '+(seed<0?'all four seeds':'seed '+seed))
  draw()
}
function certificates(){
  const frequency=val('freq'),span=val('span')
  const selection=ids.map(k=>bounds[k][frequency][span])
  const z=bounds[current.k][frequency][span]
  const n=selection.filter(b=>b.blocked).length
  put('floors',card('Cases ruled out',scope(n,selection.length),'At ±32 ns in this panel',true)+
    card('This input',ns(z.floor),'Least required allowance')+
    card('One feasible delay',ns(z.shift),'Shared by the three calls'))
  const fraction=z.numerator.toLocaleString('en-US')+(z.denominator===1n?'':' / '+z.denominator.toLocaleString('en-US'))
  put('witness',`<b>${pretty(current.k)}</b> ${z.blocked?'needs more than 32 ns':'passes at 32 ns'}. The exact minimum is ${fraction} ns. One combination reaches it.`)
  put('support',z.components.map(([j,s,v])=>tr([data.policies[j],s,fmt(100*v,4)+'%',...current.raw.ticks[j][s].map(y=>fmt(y))])).join(''))
}
function refresh(){
  cancel()
  mode=Number(val('policy'))
  which=Number(val('pair'))
  current=samples.find(r=>r.k===val('job'))
  compare()
  details()
  certificates()
}
function loadGroup(k){
  panel=val('panel')
  ids=selected(data,panel)
  seed=Number(val('seed'))
  ;({samples,table}=series(data,ids,seed))
  put('job',ids.map(id=>opt(id,pretty(id))).join(''))
  el('job').value=ids.includes(k)?k:ids[0]
  refresh()
}
function reset(){
  el('panel').value='diagnostic'
  el('seed').value='-1'
  el('pair').value='1'
  el('policy').value=data.name==='conflicts'?'1':'4'
  el('freq').value='wide'
  el('span').value='full'
  el('sort').value='change'
  loadGroup('248808e33337a1cf')
}
async function start(){
  const response=await fetch('./data.json')
  if(!response.ok)throw Error('Could not load the observations.')
  data=await response.json()
  if(data.kit!==el('digest').textContent.trim())throw Error('The report and data are different versions. Reload this page.')
  bounds=checked(data)
  put('policy',data.policies.map((n,j)=>opt(j,n)).join(''))
  for(const id of ['seed','panel'])el(id).onchange=()=>loadGroup(current.k)
  for(const id of ['policy','job','pair'])el(id).onchange=refresh
  for(const id of ['freq','span'])el(id).onchange=certificates
  el('sort').onchange=compare
  el('run').onclick=run
  el('cancel').onclick=cancel
  el('reset').onclick=reset
  for(const btn of document.querySelectorAll('[data-single]')){btn.disabled=false;btn.onclick=()=>pick(btn.dataset.single)}
  reset()
  for(const id of ['controls','inputs','settings','sort','run'])el(id).disabled=false
  say('error','')
}
start().catch(e=>{
  say('error','The comparison could not start. '+e.message)
  console.error(e)
})
