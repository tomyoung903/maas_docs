import * as c from './counter.mjs'
const $=id=>document.getElementById(id)
const show=(id,s)=>$(id).textContent=s
const html=(id,s)=>$(id).innerHTML=s
const assert=(b,s)=>{if(!b)throw Error(s)}
const names=['Early','Packed','Scalar']
const groupName=j=>names[j]
const labels=i=>['Legacy','Rate','Pipe / Wait / Own','Merge','Slow pack','Scalar pack'][i]
const op=q=>q.name.replaceAll('_',' ')
const ns=x=>Number(x.toFixed(3)).toString()
const cells=(a,el='td')=>a.map(x=>'<'+el+'>'+x+'</'+el+'>').join('')
const table=(a,rows)=>'<div class="scroll"><table><thead><tr>'+cells(a,'th')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cells(r)+'</tr>').join('')+'</tbody></table></div>'
const changed=e=>{show('status','Experiment paused. '+e.message);$('status').className='warning'}
const on=(id,fn,ev='click')=>$(id).addEventListener(ev,e=>{try{fn(e)}catch(x){changed(x);throw x}})
let game,paths,example,last
let history=[],copyTimer
async function data(n,hash){
  const r=await fetch(n+'.json')
  assert(r.ok,'Could not read '+n)
  const raw=await r.arrayBuffer()
  const sum=await crypto.subtle.digest('SHA-256',raw)
  const h=Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join('')
  assert(h===hash,n+' changed. Reload the page.')
  return JSON.parse(new TextDecoder().decode(raw))
}
// Union every feasible integer interval. All 141 floors are covered, or
// reduced to a common offset when every probe so far has one wave.
function options(h,q){
  const live=c.infer(h.concat([])),codes=new Map()
  const expanded=live.every(a=>a.every(v=>v.p===0))&&h.every(z=>z.q.knee===140)&&q.knee!==140
  for(let i=0;i<6;i++){
    let ranges=live[i]
    if(expanded){
      ranges=[]
      for(let p=0;p<=140;p++){
        let r=[0,Infinity]
        for(const {q:b,k}of h)r=c.intersect(r,c.offsets(c.duration(b,i,p,0),k))
        if(c.feasible(r))ranges.push({p,r})
      }
    }
    for(const {p,r}of ranges){
      const lo=c.readings(c.duration(q,i,p,r[0]))[0]
      const hi=c.readings(c.duration(q,i,p,r[1]))[1]
      for(let k=lo;k<=hi;k++){
        if(!codes.has(k))codes.set(k,new Set())
        codes.get(k).add(c.group[i])
      }
    }
  }
  const entries=Array.from(codes).sort((x,y)=>x[0]-y[0])
  for(const [k,a]of entries){
    const g=c.groups(c.infer(h.concat({q,k})))
    assert(g.length===a.size&&g.every(z=>a.has(z)),'Inconsistent readings')
  }
  return entries
}
function chart(id,h,q,pick){
  const entries=options(h,q)
  assert(entries.length,'No possible answers')
  const cols=entries.map(([k])=>k)
  const map=Array.from(new Set(entries.flatMap(([,s])=>[...s]))).sort()
  const rows=map.map(g=>'<b class="rowname c'+g+'">'+names[g]+'</b>'+entries.map(([k,s])=>'<span class="pixel '+(s.has(g)?'lit c'+g:'')+'">'+(s.has(g)?'✓':'·')+'</span>').join('')).join('')
  const buttons=cols.map(k=>'<button type="button" data-k="'+k+'" aria-label="Count '+k+'">'+k+'</button>').join('')
  html(id,'<div class="lattice"><div class="tiles" style="--cols:'+cols.length+'"><span class="small muted">Count</span>'+buttons+rows+'</div></div>')
  const press=k=>{
    for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.k===k))
    const g=c.groups(c.infer(h.concat({q,k})))
    pick(k,g,entries.every(([,s])=>s.size===1))
  }
  for(const b of $(id).querySelectorAll('button'))b.onclick=()=>press(+b.dataset.k)
  press(entries.find(([,a])=>a.size>1)?.[0]??cols[Math.floor((cols.length-1)/2)])
}
function demo(){
  const w=c.witnesses(example)
  assert(w.length===2&&w.every(x=>x.o===417),'Sample offsets changed')
  html('strip',example.map(({q,k},j)=>'<div><small>Test '+(j+1)+'</small><b>'+k+'</b><span>'+op(q)+'</span><small>'+q.n+' block'+(q.n===1?'':'s')+'</small></div>').join('')+'<div class="end"><small>Test 6</small><b>?</b><span>f16-tanh backward</span><small>115 blocks</small></div>')
  chart('sixth',example,last,(k,g)=>{
    const a=c.infer(example.concat({q:last,k})).flatMap((r,i)=>r.length?[labels(i)]:[])
    html('answer','<strong class="c'+g[0]+'">'+k+' marks → '+groupName(g[0])+'</strong> &nbsp; Possible rules include '+a.join(', ')+'.')
  })
  html('explanation',table(['Kernel','Blocks','Slow phase (ns)','Scalar phase (ns)','Both report'],example.map(({q,k},i)=>[op(q),q.n,...w.map(t=>ns(t.phases[i]/1016)),k])))
  html('menu',table(['Path','Blocks','Slow ticks','Scalar ticks','Role'],game.menu.map(([j,n],i)=>{
    const q=c.question(paths,j,n)
    return [op(q),n,q.ticks[4],q.ticks[5],i===0?'Early split':i<=9?'Final contrast':'Reference']
  })))
}
const current=()=>c.question(paths,+$('path').value,$('grid').valueAsNumber)
const suggested=()=>{
  if(history.every(({q},i)=>q.j===example[i].q.j&&q.n===example[i].q.n))return history.length<5?example[history.length].q:last
  return [last,...example.map(x=>x.q)].find(q=>history.every(x=>x.q.j!==q.j||x.q.n!==q.n))
}
function promptFor(q){
  $('path').value=String(q.j)
  $('grid').value=String(q.n)
}
function preview(){
  const final=history.length===5
  $('preview').hidden=!final
  const ok=$('grid').checkValidity()&&$('grid').value!==''
  $('submit').disabled=final||!ok
  $('repeat').disabled=!ok
  if(!ok){show('hint','Use a whole number of blocks from 1 to 148.');$('preview').hidden=true;return}
  const q=current(),a=paths[q.j]
  show('hint',(a.group==='forward'?'Prospective':'Earlier')+' path · '+a.aliases.join(', ')+' · '+(final?'Change the path or grid to preview a different sixth test.':'The selection updates after each answer. You can change it before testing.'))
  if(final){
    chart('probe',history,q,(k,g,complete)=>{
      const lead=complete?'Every possible count decides the group.':'This test can leave more than one group possible.'
      show('decision',lead+' A count of '+k+' allows '+g.map(groupName).join(' and ')+'.')
    })
  }
}
function paint(reset=true){
  const n=history.length
  if(reset)promptFor(suggested())
  show('turn',n===5?'Preview test 6':'Test '+(n+1)+' of 5')
  html('dots',[1,2,3,4,5].map(i=>'<i class="'+(i<=n?'done':'')+'"></i>').join(''))
  $('undo').disabled=!n
  $('restart').disabled=!n
  $('submit').hidden=n===5
  $('share').disabled=!n
  show('share','Copy link')
  const rows=history.map(({q,k},i)=>[i+1+' · '+op(q),q.n,'<b>'+k+'</b>',c.groups(c.infer(history.slice(0,i+1))).map(groupName).join(', ')])
  html('history',n?table(['Kernel','Blocks','Count','Groups still possible'],rows):'')
  const w=c.witnesses(history)
  if(n){
    assert(w.length>=2,'Counter strategy failed')
    const all=c.groups(c.infer(history))
    show('outcome',all.length+' groups still fit after '+n+' test'+(n===1?'':'s')+'. Here are '+w.length+' fixed worlds that reproduce every answer.')
    const cell=w.map(x=>'<div class="w c'+c.group[x.law]+'"><b>'+labels(x.law)+'</b><span>Offset '+x.o+' quarter ticks</span><span>'+ns(x.o*125/1016)+' ns · same for all '+n+' answers</span></div>')
    html('witness','<div class="wset">'+cell.join('')+'</div><details><summary>Check the phases for these worlds</summary>'+table(['Test',...w.map(x=>labels(x.law)+' (ns)')],history.map((t,i)=>[i+1,...w.map(x=>ns(x.phases[i]/1016))]))+'</details>')
  }else{
    show('outcome','All three groups are possible. Choose the first test or load the six-test example.')
    html('witness','')
  }
  preview()
}
function add(q){history.push(c.reply(game,history,q))}
function connect(){
  const a=paths.map((p,i)=>[i,p.aliases[0]]).sort((x,y)=>x[1].localeCompare(y[1]))
  $('path').replaceChildren(...a.map(([i,n])=>new Option(n,i)))
  on('path',preview,'change')
  on('grid',preview,'input')
  on('submit',()=>{if(history.length<5)add(current());paint()})
  on('restart',()=>{history=[];paint()})
  on('undo',()=>{const q=history.pop()?.q;if(q)promptFor(q);paint(false)})
  on('smart',()=>{history=example.slice();paint()})
  on('repeat',()=>{const q=current();history=[];for(let i=0;i<5;i++)add(q);paint()})
  on('share',async()=>{
    const url=new URL(location.href)
    const qs=history.map(x=>x.q)
    if(history.length===5&&$('grid').checkValidity())qs.push(current())
    url.search='';url.searchParams.set('probes',qs.map(q=>q.j+'-'+q.n).join('.'));url.hash='play'
    try{await navigator.clipboard.writeText(url.toString());show('share','Copied')}
    catch{show('hint',url.toString());show('share','Link below')}
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>show('share','Copy link'),2100)
  })
  const encoded=new URL(location.href).searchParams.get('probes')
  if(encoded){
    try{
      const data=encoded.split('.')
      assert(data.length<=6&&data.every(s=>/^\d{1,3}-\d{1,3}$/.test(s)),'Invalid link')
      const a=data.map(z=>c.question(paths,...z.split('-').map(Number)))
      for(const q of a.slice(0,5))add(q)
      if(a.length===6){promptFor(a[5]);paint(false);return}
    }catch{history=[]}
  }
  paint()
}
async function main(){
  [paths,game]=await Promise.all([data('probes','22dc85b2881dfdb3f072c62b467ef3199b5ea61c5a7d587124892eae53c97bb3'),data('game','b11cff660d88d081142ee9572d48d4dc7e729bd20bde895410178684323f0345')])
  example=c.challenge(game,paths)
  last=c.choose(game,paths,example.map(t=>t.k))
  demo()
  connect()
  show('status','')
}
main().catch(e=>{changed(e);throw e})
