const ok=b=>{if(!b)throw new Error('The Tensor Memory observations do not reproduce the published count')}
const fmt=n=>n.toLocaleString('en-US')
const rate=v=>v.toLocaleString('en-US',{minimumFractionDigits:4,maximumFractionDigits:4})
const count=m=>m.toString(2).split('1').length-1
const hex=m=>'0x'+m.toString(16).toUpperCase().padStart(2,'0')
const pressure=m=>1+Number(Boolean(m&(m>>4)))
const levels=['all','local']
const rateOf=r=>Math.floor((r.work+r.ticks-1)/r.ticks)
export function capacity(raw,d,label){
  ok(Number.isSafeInteger(d)&&d>=0&&d<=300&&levels.includes(label))
  const cap=label==='all'?1024:256
  let fastest=null,bad=0,at=0
  for(const r of raw){
    const t=(r.n-d)*r[label]
    if(t>(cap-1)*r.ticks)bad++
    if(t>cap*r.ticks)at++
    if(t<=0)continue
    // Use integer cross-products. Each operand is at most 2^33 or 2^25.
    if(!fastest||BigInt(t)*BigInt(fastest.ticks)>BigInt(fastest.work)*BigInt(r.ticks))fastest={...r,work:t}
  }
  const need=rateOf(fastest)
  return {cap,need,bad,at,fastest}
}
function collect(data,q){
  const records=[],infos=[]
  let a=0,b=0,nPairs=0,k=0
  for(const w of data.widths)for(const m of data.masks){
    const [width,mask,v]=q.windows[k++]
    const f=q.period.features[w],p=q.period.rows.find(s=>s.width===w&&s.mask===m)
    const group=pressure(m),crowd=count(m)
    ok(w===width&&m===mask&&v.length===17&&p.mask===m&&p.width===w)
    ok(f.slots.length*w===128&&f.tail===f.slots.at(-1)&&f.closed===Boolean((f.wait>>f.tail)&1))
    const condition=group===2?'overlap':f.closed?'wait':'free'
    ok(condition===p.condition)
    const tests=v.map((xs,j)=>{
      const n=data.lengths[j]
      ok(xs.length===5&&xs.every(t=>Number.isSafeInteger(t)&&t>0))
      for(const ticks of xs)records.push({w,m,n,ticks,all:crowd*16384,local:group*16384})
      return {n,lo:Math.min(...xs),hi:Math.max(...xs)}
    })
    for(let i=1;i<tests.length;i++){
      const x=tests[i-1],y=tests[i],diff=y.n-x.n
      const test=t=>x.lo+t*diff<=y.hi&&y.lo<=x.hi+t*diff
      a+=Number(test(group*64));b+=Number(test(crowd*16));nPairs++
    }
    let lower=0,upper=Number.MAX_SAFE_INTEGER
    for(const [i,x]of tests.entries())if(x.n>=256)for(const y of tests.slice(i+1)){
      lower=Math.max(lower,Math.ceil((y.lo-x.hi)/(y.n-x.n)))
      upper=Math.min(upper,Math.floor((y.hi-x.lo)/(y.n-x.n)))
    }
    if(p.value){
      const [v,shift]=p.value
      ok(lower===upper&&v===lower&&tests.filter(x=>x.n>=256).every(r=>r.lo<=v*r.n+shift&&v*r.n+shift<=r.hi))
    }else ok(lower>upper)
    infos.push({w,m,condition,period:p.value?.[0]??null})
  }
  ok(q.windows.length===75&&q.period.rows.length===75&&q.period.count===infos.filter(i=>i.period!==null).length)
  ok(records.length===q.records.stable&&records.length===6375&&nPairs===1200&&a===q.adjacent.local&&b===q.adjacent.shared)
  for(const l of levels){
    const g=q.bounds[l]
    for(const [i,d]of data.skips.entries()){
      const y=capacity(records,d,l)
      const [n,t,r]=g.sharp[d]
      ok(y.need===r&&Math.abs(n/t-y.fastest.work/y.fastest.ticks)<1e-10)
      ok(y.bad===g.reject[y.cap-1][i]&&y.at===g.reject[y.cap][i])
    }
    for(const [rate,entry]of Object.entries(g.margin)){
      let last=-1
      for(const r of records)last=Math.max(last,r.n-1-Math.floor(Number(rate)*r.ticks/r[l]))
      ok(last===entry[0])
    }
  }
  return {records,infos,q,table:heatmap(data,infos,q)}
}
export function checked(data){
  ok(data.seal==='29b8bdcdc973c23847ddc63a437e1acea845095b7edc8b1df857eb0b7d5f255b')
  ok(data.replication==='3b584b949d1f082fea2ef788aa29cc60692b7f0ed5a4f93c4da221b0608ac34a')
  ok(data.lengths.join(',')==='1,2,3,4,5,6,7,8,16,32,64,128,256,1024,4096,16384,65536')
  ok(data.widths.join(',')==='8,16,32,64,128'&&data.masks.join(',')==='1,2,16,3,5,7,15,17,34,136,51,85,119,127,255')
  ok(data.skips.join(',')==='0,1,2,4,8,16,32,64'&&data.boards.B)
  return Object.fromEntries(Object.entries(data.boards).map(([id,q])=>[id,collect(data,q)]))
}
export function heatmap(data,infos,q){
  const head='<tr><th>Readers</th>'+data.widths.map(w=>'<th>×'+w+'</th>').join('')+'</tr>'
  const hint='<tr><th>Wait for final slot</th>'+data.widths.map(w=>'<td>'+(q.period.features[w].closed?'Yes':'No')+'</td>').join('')+'</tr>'
  const lines=data.masks.map(m=>{
    const ids=Array.from({length:8},(_,i)=>i).filter(i=>m>>i&1).join(', ')
    const cells=data.widths.map(w=>{
      const a=infos.find(v=>v.w===w&&v.m===m)
      return '<td class="sr-'+a.condition+'">'+(a.period===null?'None':fmt(a.period))+'</td>'
    }).join('')
    return '<tr><th><code>'+hex(m)+'</code> '+ids+'</th>'+cells+'</tr>'
  }).join('')
  return '<thead>'+head+'</thead><tbody>'+hint+lines+'</tbody>'
}
export function details(r,d){
  const card=l=>{
    const x=capacity(r.records,d,l)
    const q=x.fastest,ok=x.need<=x.cap
    const current=ok?'teal':'orange'
    const label=l==='all'?'Whole SM':'Busiest proposed path'
    const z=r.q.bounds[l]
    const fail=x.at===0?'No windows reject '+fmt(x.cap):fmt(x.at)+' windows reject '+fmt(x.cap)
    return '<article><strong>'+label+'</strong><b class="'+current+'">'+fmt(x.need)+' <small>bytes per tick</small></b>'+
      '<p>'+fmt(x.bad)+' windows reject '+fmt(x.cap-1)+'. '+fail+'.</p>'+
      '<div class="sr-line"><span class="muted">Strongest witness</span><span>×'+q.w+' · '+hex(q.m)+' · '+fmt(q.n)+' rounds</span></div>'+
      '<div class="sr-line"><span class="muted">Volume</span><span>'+fmt(q.work)+' B</span></div>'+
      '<div class="sr-line"><span class="muted">Window</span><span>'+fmt(q.ticks)+' ticks</span></div>'+
      '<div class="sr-line"><span class="muted">Ratio</span><span>'+rate(q.work/q.ticks)+' B/tick</span></div>'+
      '<p class="muted">The candidate rate of '+fmt(x.cap-1)+' B/tick first passes all windows after omitting '+fmt(z.margin[x.cap-1][0]+1)+' rounds.</p></article>'
  }
  return levels.map(card).join('')
}
export function status(id,r){
  const q=r.q
  return 'Board '+id+' · '+fmt(q.records.stable)+' stable windows. Four paths match <b>'+fmt(q.adjacent.local)+' of 1,200</b> adjacent changes. One shared path matches <b>'+q.adjacent.shared+'</b>. The rate bounds below remain necessary even when an exact increment fails.'
}
const el=id=>document.getElementById(id)
function start(d){
  const all=checked(d),device=el('sr-board'),slider=el('sr-loss')
  for(const id of Object.keys(all))device.add(new Option('B300 · board '+id,id))
  const display=()=>{
    const n=+slider.value
    el('sr-output').textContent=fmt(n)
    el('sr-cards').innerHTML=details(all[device.value],n)
  }
  const pick=()=>{
    const r=all[device.value]
    el('sr-verdict').innerHTML=status(device.value,r)
    el('sr-periods').innerHTML=r.table
    display()
  }
  device.onchange=pick;slider.oninput=display
  for(const b of document.querySelectorAll('[data-omit]'))b.onclick=()=>{slider.value=b.dataset.omit;display()}
  pick()
  el('sr-wait').hidden=true
  el('sr-evidence').hidden=false
}
if(typeof document!=='undefined'){
  fetch('stride-results.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(start)
    .catch(e=>{el('sr-wait').textContent='Could not verify the window counts. Use the offline checks below.';console.error(e)})
}
