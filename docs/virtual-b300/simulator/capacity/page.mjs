import {analyze,witness,policies,lt} from './blocks.mjs'
import {names} from '../names.mjs'
const $=id=>document.getElementById(id)
const set=(id,v)=>{$(id).textContent=v}
const html=(id,v)=>{$(id).innerHTML=v}
const options=(id,items)=>$(id).replaceChildren(...items.map(([k,label])=>new Option(label,k)))
const fmt=x=>x.toLocaleString('en-US')
const percent=([a,b])=>(a*100/b).toFixed(2)+'%'
const us=t=>(t/1000).toFixed(3)
const space=t=>(t/8192).toFixed(2)
const count=(k,s)=>k+' '+s+(k===1?'':'s')
const range=([l,h])=>us(l)+(l===h?'':'–'+us(h))+' µs'
const fields=['group','policy','mode','limit']
const defaults=['direct','wide','pad','3']
const valid=ok=>{if(!ok)throw Error('Unexpected data')}
let rows,mib,groups,tag='',k=1,computed,choice,request=0
const nameOf=r=>names[r.op]+' · '+fmt(r.rows)+' rows'
const duration=(row,i)=>us(row.actual[i][1])+' µs'
const palette=['#75bbff','#f2b969','#4dd9c3','#c9a7ff','#e08ead','#a2ce77','#b2c5da']
function pairTable(p,j,policy){
 const {row,i,j:b,obs,start,end,need}=p
 const tap=idx=>{
   const url=new URL('../',location.href)
   url.search=new URLSearchParams({op:row.op,rows:row.rows,j:idx,mode:policy==='reads'?'R1N':'R1A'})
   url.hash='run'
   return '<a href="'+url.href+'">Run '+(idx?mib[idx]+' MiB':'unswept')+' ↗</a>'
 }
 const sample=idx=>'<div class="sample"><span>'+tap(idx)+'</span><span>'+duration(row,idx)+'</span><span>'+range(obs[idx])+'</span></div>'
 return '<article><h3><span style="color:'+palette[j]+'">'+String.fromCharCode(65+j)+'</span> &nbsp; '+nameOf(row)+'</h3>'+
  '<div class="sample muted"><span>Sweep</span><span>Median</span><span>Allowed time</span></div>'+sample(i)+sample(b)+
  '<p>One time for both would miss by at least <strong>'+percent(need)+'</strong>. Beating that requires <strong>'+fmt(start)+' &lt; c &lt; '+fmt(end)+'</strong> tags.</p></article>'
}
function evidence(){
 const {selected,policy,mode}=choice
 const {curve,x}=computed
 const {need}=curve[k]
 if(!need[0]){
    set('assertion','These observations can share a decoder')
    set('reason','At this many thresholds, every set of sweeps with the same code has at least one common allowed time. The measurements alone cannot exclude the model.')
    html('diagram','');html('detail','')
    const first=curve.findIndex(r=>!r.need[0])
    set('interpret',first?'Try '+count(first-1,'threshold')+' to see why fewer cannot do the same. A physical controller may still perform worse.':'Even a constant time for each selected shape can satisfy the chosen bands.')
    return
 }
 const pairs=witness(selected,x,policy,mode,need,k)
 const max=Math.max(...pairs.map(r=>r.end))
 const units=max/8192
 const delta=[0.25,.5,1,2,5,10,20,30,40,50,60,80,100,125,150,200,250,300,400].find(x=>units<=5*x)??Math.ceil(units/5)
 const bound=Math.ceil(units/delta)*delta
 const place=t=>t*100/(8192*bound)
 const fractions=Array.from({length:Math.round(bound/delta)+1},(_,i)=>i*delta)
 set('assertion',count(pairs.length,'required interval')+' for '+count(k,'threshold'))
 set('reason','To beat '+need[0]+'/'+need[1]+' relative error ('+percent(need)+' rounded), each pair below needs a capacity strictly inside its bar. '+(k?'The bars do not overlap. At least one pair must get the same answer twice.':'Without a threshold the two measurements must get the same answer.'))
 const guides=fractions.map(t=>'<i style="left:'+100*t/bound+'%"></i>').join('')
 const spine=pairs.map((p,a)=>{
    const color=palette[a]
    return '<div class="band"><div class="bandName"><strong style="color:'+color+'">'+String.fromCharCode(65+a)+'</strong> '+nameOf(p.row)+'</div>'+
      '<div class="scale">'+guides+'<div class="stick" style="left:'+place(p.start)+'%;width:'+(place(p.end)-place(p.start))+'%;color:'+color+'"></div></div>'+
      '<div class="bandValue">'+space(p.start)+' – '+space(p.end)+'</div></div>'
 }).join('')
 html('diagram','<div class="bands" role="img" aria-label="'+pairs.map(p=>nameOf(p.row)+' requires an open interval from '+p.start+' to '+p.end+' capacity slots').join('. ')+'">'+spine+
    '<div class="band axis"><div>Capacity in MiB</div><div class="scale">'+fractions.map(t=>'<span style="left:'+100*t/bound+'%">'+t+'</span>').join('')+'</div><div></div></div></div>')
 html('detail',pairs.map((p,i)=>pairTable(p,i,policy)).join(''))
 const last=policy==='wide'?'The run links use the simulator’s R1A rule, which charges scratch writes too. The proof grants the decoder extra freedom by counting only scratch reads.':
 'The run links open '+(policy==='both'?'R1A':'R1N')+' in the simulator. Its predicted times are separate from this hindsight bound.'
 set('interpret',last)
}
function draw(){
  const {limit,selected}=choice
  const {curve}=computed
  const item=curve[k],n=selected.length
  set('worst',percent(item.need))
  set('ratio',item.need[0]+'/'+item.need[1]+' exact relative error')
  set('shapes',fmt(item.shapes)+' / '+fmt(n))
  set('threshold','At '+limit+'% tolerance')
  set('cases',fmt(item.cases)+' / '+fmt(n*12))
  set('bad','At '+limit+'% tolerance')
  set('mean',(item.absolute/(12*n)).toFixed(2)+' ns')
  for(const btn of $('sites').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.k)===k))
  const line=(r,i)=>'<tr'+(i===k?' class="active"':'')+'><td><button data-k="'+i+'" aria-pressed="'+(i===k)+'" aria-label="Select '+count(i,'threshold')+'">'+i+'</button></td>'+
    '<td><span class="cost" style="--p:'+Math.round((r.need[0]/r.need[1])*100/(curve[0].need[0]/curve[0].need[1]||1))+'%">'+percent(r.need)+'</span></td>'+
    '<td>'+fmt(r.shapes)+'</td><td>'+fmt(r.cases)+'</td><td>'+(r.absolute/(n*12)).toFixed(2)+' ns</td></tr>'
  html('frontier',curve.slice(0,7).map(line).join(''))
  const enough=curve.findIndex(q=>!lt([limit,100],q.need))
  const clear=curve.findIndex(q=>!q.need[0])
  set('credit','At '+limit+'% tolerance, '+count(enough,'threshold')+' '+(enough===1?'is':'are')+' sufficient for this abstract decoder. The best possible worst error reaches zero at '+count(clear,'threshold')+'. The other columns minimize misses at '+limit+'% or absolute distance separately.')
  evidence()
}
function pick(i){k=i;draw()}
function recalc(){
  const args=fields.map(id=>$(id).value)
  const [group,policy,mode,tol]=args,limit=Number(tol),selected=groups.get(group)
  const id=++request
  set('load','Checking 2,048 possible sets of thresholds…')
  $('load').hidden=false
  $('box').setAttribute('aria-busy','true')
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(id!==request)return
    try{
      const key=args.join('/')
      if(tag!==key){
        computed=analyze(mib,selected,policy,mode,limit,100)
        choice={group,policy,mode,limit,selected}
        tag=key
      }
      const types=new Set(selected.map(r=>r.op)).size
      const control=selected.filter(r=>r.kind==='layer').length
      const assumed=selected.filter(r=>r.kind==='proxy').length
      set('scope',count(selected.length,'shape')+' across '+count(types,'operator')+' · '+fmt(selected.length*12*13)+' retained trials. '+
       'The sweep adds '+fmt(policies[policy][0])+' tags per MiB. Target width counts '+(policy==='reads'?'read tags only.':'all read and write tags.')+
       (control?' Includes '+control+' LayerNorm controls.':'')+(assumed?' Includes '+assumed+' shapes with assumed indices.':''))
      draw()
      $('load').hidden=true
      $('box').removeAttribute('aria-busy')
    }catch(e){failure(e)}
  }))
}
function apply(args,i){
 fields.forEach((id,j)=>{
   const el=$(id)
   el.value=args[j]
   if(el.selectedIndex<0)el.value=defaults[j]
 })
 k=Number.isInteger(i)&&i>=0&&i<=6?i:1
 recalc()
}
function failure(e){
 console.error(e)
 $('box').removeAttribute('aria-busy')
 $('interactive').hidden=true
 $('load').hidden=false
 set('load','Could not verify the comparison. Reload this page or download the offline study.')
}
async function begin(){
 const res=await fetch(new URL('panel.json',import.meta.url));valid(res.ok)
 const buf=await res.arrayBuffer()
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),a=>a.toString(16).padStart(2,'0')).join('')
 valid(digest==='4adc592a7e0a77a8cc82c057891ed8cd1370b54b0eec07b8330b5ad41243b533')
 const data=JSON.parse(new TextDecoder().decode(buf))
 rows=data.rows;mib=data.mib
 valid(rows.length===456&&rows.every(r=>Object.hasOwn(names,r.op)))
 groups=new Map([['direct',rows.filter(r=>r.kind==='direct')],['plain',rows.filter(r=>r.kind!=='proxy')],['all',rows]])
 for(const r of rows){
    if(!groups.has(r.op))groups.set(r.op,[])
    groups.get(r.op).push(r)
 }
 valid(groups.get('direct').length===408&&groups.size===41)
 const items=[...groups.keys()].slice(3).sort((a,b)=>names[a].localeCompare(names[b]))
 options('group',[['direct','408 direct shapes'],['plain','420 with LayerNorm'],['all','All 456 shapes'],...items.map(v=>[v,names[v]])])
 html('sites',Array.from({length:7},(_,i)=>'<button data-k="'+i+'" aria-label="'+count(i,'threshold')+'">'+i+'</button>').join(''))
 $('interactive').hidden=false
 for(const id of fields)$(id).addEventListener('change',recalc)
 $('sites').onclick=e=>{if(e.target.hasAttribute('data-k')&&computed)pick(Number(e.target.dataset.k))}
 $('frontier').onclick=e=>{
    const tr=e.target.closest('tr')
    if(!tr)return
    const j=Number(tr.querySelector('button').dataset.k)
    pick(j)
    $('evidence').scrollIntoView({block:'start'})
    $('assertion').tabIndex=-1
    $('assertion').focus({preventScroll:true})
 }
 $('reset').onclick=()=>apply(defaults,1)
 $('sum').onclick=()=>apply(['at_sum','both','pad','3'],1)
 $('middle').onclick=()=>apply(['direct','wide','median','3'],1)
 $('share').onclick=async()=>{
   const url=new URL(location.href)
   url.search=new URLSearchParams([...fields.map(id=>[id,$(id).value]),['k',k]])
   url.hash='experiment'
   try{await navigator.clipboard.writeText(url.href);set('share','Copied');setTimeout(()=>set('share','Copy link'),1600)}
   catch{location.replace(url.href)}
 }
 const p=new URLSearchParams(location.search)
 apply(fields.map((id,j)=>p.get(id)??defaults[j]),Number(p.get('k')??1))
 const links=[...document.querySelectorAll('.rail a[href^="#"]')]
 const update=()=>{
   const active=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=100).at(-1)??links[0]
   for(const a of links)a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current')
 }
 addEventListener('scroll',update,{passive:true})
 update()
}
begin().catch(failure)
