import {names}from '../names.mjs'
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')
import {show}from './queue.mjs'
import {compute,summary,compare,policies,panelDigest}from './records.mjs'
const $=s=>document.getElementById(s)
const fmt=x=>Number(x).toLocaleString('en-US')
const us=t=>(t/1000).toFixed(3)+' µs'
const option=(id,value,text)=>$(id).add(new Option(text,value))
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n))
const write=(id,text)=>{$(id).textContent=text}
const byName=op=>names[op]??op
const round=v=>v.toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3})
function chart(v,p){
 const high=Math.max(v.hi,...[...'RPW'].map(p=>v[p].ns))*1.018
 const pct=n=>(n*100/high).toFixed(4)+'%'
 const lines=['actual','R','P','W'].map(m=>{
  const actual=m==='actual',title=actual?'B300':policies[m],t=actual?v.actual:v[m].ns,d=t-v.actual
  const band='<i style="left:'+pct(v.lo)+';width:'+pct(v.hi-v.lo)+'"></i><em style="left:'+pct(v.actual)+'"></em>'
  return '<div class="measure '+(actual?'device':m===p?'focus':'')+'"><span>'+title+'</span><div aria-hidden="true" class="track"><div style="width:'+pct(t)+'"></div>'+band+'</div><strong>'+us(t)+'</strong><span>'+(actual?'median':(d>0?'+':'')+(d*100/v.actual).toFixed(2)+'%')+'</span></div>'
 })
 $('scale').innerHTML=lines.join('')+'<p id="caption">The green band spans all 13 B300 calls from '+us(v.lo)+' to '+us(v.hi)+'. The dashed line marks the median. All bars start at zero.</p>'
}
function results(rows){
 const groups=new Map()
 function add(id,label,filter){groups.set(id,rows.filter(filter));option('group',id,label)}
 const transfer=r=>r.group==='Comparison'
 add('comparison','Comparison · 384 shapes',transfer)
 add('repeated','Comparison · 94 with repeated stores',r=>transfer(r)&&r.distinct!==r.writes)
 add('single','Comparison · 290 with unique stores',r=>transfer(r)&&r.distinct===r.writes)
 add('discovery','Discovery · 12 RMSNorm shapes',r=>r.group==='Discovery')
 add('control','Controls · 12 LayerNorm shapes',r=>r.group==='Control')
 add('combined','All except controls · 396 shapes',r=>r.group!=='Control')
 add('all','Full experiment · 408 shapes',()=>true)
 for(const k of Array.from(new Set(rows.map(r=>r.op))).sort((a,b)=>byName(a).localeCompare(byName(b))))add(k,byName(k),r=>r.op===k)
 const render=()=>{
    const data=groups.get($('group').value),all=[...'RPW'].map(m=>summary(data,m))
    const [r,p,w]=all
    write('n',data.length+' shapes · '+fmt(r.n)+' timings · '+fmt(r.k)+' changes')
    $('metric').innerHTML=all.map((s,i)=>'<tr><td>'+policies['RPW'[i]]+'</td><td>'+s.ape.toFixed(3)+'%</td><td>'+round(s.mae)+' ns</td><td>'+round(s.delta)+' ns</td><td>'+(i?fmt(s.improved):'—')+'</td><td>'+(i?fmt(s.worse):'—')+'</td><td>'+fmt(s.merged)+'</td></tr>').join('')
    write('readout',p.merged?'Waiting merges '+fmt(p.cross)+' requests across warps and '+fmt(p.merged-p.cross)+' within a warp. Its total absolute error changes by '+signed(p.a-r.a)+' ns, and the total error in timing changes by '+signed(p.d-r.d)+' ns. Same warp changes total absolute error by '+signed(w.a-r.a)+' ns.':'There are no eligible mergers. All three rules make identical predictions for this group.')
 }
 $('group').onchange=render;render()
}
function setup(rows){
 const d=new Map(rows.map(v=>[v.key,v]))
 const ops=[...new Set(rows.map(v=>v.op))].sort((a,b)=>byName(a).localeCompare(byName(b)))
 for(const op of ops)option('op',op,byName(op))
 rows[0].arr.forEach((v,i)=>option('history',i,v.name))
 const subset=()=>rows.filter(v=>v.op===$('op').value).sort((x,y)=>x.rows-y.rows)
 const changeRows=t=>{
   $('rows').replaceChildren()
   const list=subset()
   for(const u of list)option('rows',u.key,fmt(u.rows))
   $('rows').value=(list.find(u=>u.rows===+t)??list.at(-1)).key
 }
 let worker=null,serial=0
 function stop(){
    worker?.terminate();worker=null;serial++
    $('go').disabled=false;$('stop').hidden=true
 }
 const active=()=>[d.get($('rows').value),+$('history').value,$('rule').value]
 const render=()=>{
    stop()
    const [r,j,m]=active(),v=r.arr[j],q=v[m]
    const diff=Math.abs(q.ns-v.actual)-Math.abs(v.R.ns-v.actual)
    const link=new URL(location.href)
    link.search=new URLSearchParams({input:r.key,history:j,rule:m})
    history.replaceState(null,'',link)
    write('where',r.group+' · '+byName(r.op)+' · '+fmt(r.rows)+' rows · '+v.name+' · '+fmt(v.tags)+' scratch tags')
    chart(v,m)
    write('writes',fmt(r.writes));write('distinct',fmt(r.distinct)+' distinct sectors')
    write('merged',fmt(q.merged));write('outside',fmt(q.crossWarp)+' from another warp')
    write('gain',signed(diff)+' ns');$('gain').className=diff<0?'good':diff>0?'bad':''
    write('detail',policies[m]+' takes '+fmt(q.ticks)+' ticks. The service lanes carry '+fmt(q.sectors)+' transfers, including '+fmt(q.miss)+' read misses. '+(m==='R'?'Separate skips the merge test.':fmt(q.late)+' requests arrive after service begins or at its start, including '+fmt(q.equal)+' exact ties. '+(m==='W'?fmt(q.wrongWarp)+' otherwise eligible stores came from another warp.':'')))
    write('samples',r.targets.map(a=>a[j]).join(' · '))
    write('prime','This input issues '+fmt(q.issues)+' simulated instructions per call. The target reads '+fmt(q.ready)+' ready sectors and encounters '+fmt(q.pending)+' pending fills.')
    $('matrix').innerHTML=r.arr.map((a,i)=>'<tr class="'+(i===j?'chosen':'')+'"><td><button data-idx="'+i+'">'+a.name+'</button></td><td>'+fmt(a.actual)+'</td>'+[...'RPW'].map(p=>'<td>'+fmt(a[p].ns)+'</td>').join('')+'<td>'+fmt(a.P.merged)+'</td></tr>').join('')
    write('go','Run '+policies[m].toLowerCase()+' in browser')
    write('stage','Showing archived predictions. Recompute this one locally.'+(q.issues>30e6?' This is a large trace.':''))
 }
 const jump=(key,j=0,p='P')=>{
    const r=d.get(key)
    $('op').value=r.op;changeRows(r.rows)
    $('history').value=j;$('rule').value=p;render()
 }
 $('op').onchange=()=>{const t=d.get($('rows').value).rows;changeRows(t);render()}
 for(const id of ['rows','rule','history'])$(id).onchange=render
 $('matrix').onclick=e=>{
    const b=e.target.closest('[data-idx]')
    if(b){$('history').value=b.dataset.idx;render();$('history').focus()}
 }
 $('large').onclick=()=>jump('47-6048')
 $('small').onclick=()=>jump('47-560')
 $('fail').onclick=()=>jump('2-1216',1)
 $('no').onclick=()=>jump('1-6048')
 $('share').onclick=async()=>{
    const link=new URL(location.href);link.hash='experiment'
    try{await navigator.clipboard.writeText(link.href);write('share','Link copied');setTimeout(()=>write('share','Copy link'),2000)}
    catch{write('stage','Copy this link to share the same example. '+link.href)}
 }
 $('stop').onclick=()=>{stop();write('stage','Stopped. The recorded predictions are unchanged.')}
 $('go').onclick=()=>{
    stop()
    const token=serial,[r,j,m]=active(),tags=r.arr[j].tags,t0=performance.now()
    const fail=error=>{
        if(token!==serial)return
        stop();write('stage','Local replay failed. '+error)
    }
    try{
        worker=new Worker(new URL('worker.mjs',import.meta.url),{type:'module'})
        $('go').disabled=true;$('stop').hidden=false
        write('stage','Starting the local WebAssembly simulator…')
        worker.onerror=e=>fail(e.message||'Worker unavailable.')
        worker.onmessage=({data})=>{
            if(token!==serial)return
            if(data.error)return fail(data.error)
            if(data.stage)return write('stage',data.stage+'…')
            try{
                const q=data.result
                compare(r,m,tags,q)
                write('stage','Verified '+fmt(q.target.ns)+' ns · all 31 counters match · '+((performance.now()-t0)/1000).toFixed(2)+' s in this browser.')
                write('prime','First prime '+fmt(q.first)+' ns, second prime '+fmt(q.second)+' ns. The local target issued '+fmt(q.target.issues)+' simulated instructions.')
                stop()
            }catch(e){fail(e.message)}
        }
        worker.postMessage({op:r.op,rows:r.rows,policy:m,tags})
    }catch(e){fail(e.message)}
 }
 const params=new URL(location.href).searchParams
 const k=params.get('input'),j=Number(params.get('history')),m=params.get('rule')
 jump(d.has(k)?k:'47-6048',Number.isInteger(j)&&j>=0&&j<23?j:0,Object.hasOwn(policies,m)?m:'P')
}
show(6,false)
try{
 const response=await fetch(new URL('panel.json',import.meta.url))
 if(!response.ok)throw Error('HTTP '+response.status)
 const packet=await response.arrayBuffer()
 if(await sha(packet)!==panelDigest)throw Error('Data version mismatch')
 const rows=compute(JSON.parse(new TextDecoder().decode(packet)))
 results(rows);setup(rows)
 $('load').hidden=true;$('lab').hidden=false
}catch(e){write('load','Could not open the timing comparison. '+e.message+'. Reload the page or download the experiment below.')}
