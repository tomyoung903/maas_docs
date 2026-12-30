import {ids,key,stats,solve,basis,check,movement} from './exclusions.mjs'
const $=id=>document.getElementById(id)
const put=(id,x)=>{$(id).innerHTML=x}
const fmt=n=>n.toLocaleString('en-US')
const many=(n,word)=>fmt(n)+' '+word+(n===1?'':'s')
const num=id=>Number($(id).value)
const opt=(k,v)=>'<option value="'+k+'">'+v+'</option>'
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const links=[...document.querySelectorAll('.rail a[href^="#"]')]
function active(){
  const current=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=100).at(-1)||links[0]
  links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
active()
addEventListener('scroll',active,{passive:true})
function histogram(r){
  const min=Math.min(r.first,r.test),max=Math.max(r.last,r.test)+1
  const bins=64,scale=v=>bins*(v-min)/(max-min)
  const data=Array.from({length:bins},()=>[0,0])
  for(const [t,f]of r.hist)data[Math.floor(scale(t))][+(t>=r.test)]+=f
  const height=Math.max(...data.map(([a,b])=>a+b))
  const h=f=>Math.sqrt(f/height)*36
  const bars=data.map(([a,b],i)=>{
    const a1=h(a),total=h(a+b)
    return '<rect x="'+(i*5)+'" y="'+(40-a1)+'" width="4" height="'+a1+'" fill="#39c5cf"/><rect x="'+(i*5)+'" y="'+(40-total)+'" width="4" height="'+(total-a1)+'" fill="#66788e"/>'
  }).join('')
  const x=Math.min(319,Math.max(1,5*scale(r.test)))
  return '<div class="strip"><div><b>'+r.size+' multiplies</b><span class="'+(r.count?'teal':'muted')+'">'+r.count+' / 148 exclude</span></div><svg viewBox="0 0 320 43" preserveAspectRatio="none" aria-hidden="true"><rect width="320" height="43" rx="3" fill="#0d141d"/>'+bars+'<path d="M'+x+' 2V41" stroke="#e4ad46" stroke-width="1.5"/></svg><small>Span '+fmt(r.first)+'–'+fmt(r.last)+' ticks · cutoff '+fmt(r.test)+'</small></div>'
}
function renderStudy(r){
  const all=Object.values(r.sets)
  const names={single:'One warp',pair_seen:'Earlier pairs',pair_new:'New pairs',triple:'All triples',lane:'One group · 4–8 IDs',dense:'First 4–32 IDs'}
  const rows=Object.entries(names).map(([k,v])=>{
    const z=r.sets[k]
    return [v,fmt(z.grids),fmt(z.blocks),fmt(z.voteMiss),fmt(z.belowLower),fmt(z.pointEqual),fmt(z.within10),(100*z.ape/z.blocks).toFixed(2)+'%']
  })
  put('scoreboard',table(['Board '+r.board,'Grids','Blocks','Vote errors','Below bound','Exact time','Within 10%','Mean error'],rows))
  const z=r.sets.pair_new,w=r.sets.triple,t=r.labels
  const sum=k=>all.reduce((s,y)=>s+y[k],0)
  put('voteDetail','Board '+r.board+' · <b>'+r.votes.correct+' of 496</b> pair majorities matched the proposed grouping. The vote missed '+many(z.voteMiss,'block')+' among new pairs and '+many(w.voteMiss,'block')+' among triples. Across all '+fmt(sum('blocks'))+' blocks, '+fmt(sum('belowLower'))+' beat the lower bound and '+fmt(sum('early'))+' took longer than the point prediction.')
  put('labelReport','<p>On board '+r.board+', <b>'+t.anchor+' of '+t.tested+' SM labels</b> supplied all 90 original exclusions individually. '+t.full+' supplied all 384 possible exclusions between groups. We found '+t.conflicts+' exclusions within a proposed group. Each count uses zero assumed clock error.</p>')
  const [a,b]=r.proofs
  put('limitsTable',table(['Board '+r.board+' · target','Last passing error','What changes one tick later'],[
    ['All 384 cross-group edges',r.exclusion.fullRadius,'At least one edge disappears'],
    ['The original 90 edges',r.exclusion.anchorRadius,'The fixed proof loses a premise'],
    ['Unique · any group sizes',a.radius,movement(a)],
    ['Unique · exactly eight',b.radius,movement(b)]
  ]))
}
function init(data){
  const maps=data.map(check)
  let record,proof,pairs,edges,selected=new Set(),tape=[],indexes=[],a=0,b=1,e=0,order=''
  for(const id of ['first','second'])put(id,ids.map(i=>opt(i,i)).join(''))
  put('board',data.map((r,i)=>opt(i,'Board '+r.board)).join(''))
  function cellSetup(){
    order=$('ordering').value
    indexes=order==='groups'?ids.toSorted((a,b)=>(a%4-b%4)||a-b):ids
    const label=(i,s,j)=>'<span data-'+s+'="'+i+'" class="'+(j%2?'skipOdd':'')+'">'+i+'</span>'
    let html='<span></span>'+indexes.map((x,j)=>label(x,'col',j)).join('')
    for(const [i,x]of indexes.entries()){
      html+=label(x,'row',i)
      for(const [j,y]of indexes.entries()){
        if(i===j){html+='<i aria-hidden="true" class="diag"></i>';continue}
        html+='<button type="button" data-rowid="'+x+'" data-colid="'+y+'" data-top="'+Number(i<j)+'" tabindex="-1"></button>'
      }
    }
    put('chart',html)
    tape=[...$('chart').querySelectorAll('button')].map(el=>{
      const x=Number(el.dataset.rowid),y=Number(el.dataset.colid)
      el.onclick=()=>pick(x,y)
      el.onkeydown=t=>{
        const dir={ArrowDown:[1,0],ArrowUp:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}[t.key]
        if(!dir)return
        t.preventDefault()
        let u=indexes.indexOf(x),v=indexes.indexOf(y)
        do{u=(u+32+dir[0])%32;v=(v+32+dir[1])%32}while(u===v)
        pick(indexes[u],indexes[v])
        $('chart').querySelector('button[tabindex="0"]').focus({preventScroll:true})
      }
      return {el,x,y,top:el.dataset.top==='1',k:key(x,y)}
    })
  }
  function pick(x,y){
    a=x;b=y
    $('first').value=String(a);$('second').value=String(b)
    for(const [id,z]of [['first',b],['second',a]])for(const o of $(id).options)o.disabled=Number(o.value)===z
    for(const {el,x:u,y:v,k} of tape){
      el.setAttribute('aria-pressed',String(k===key(x,y)))
      el.tabIndex=(u===x&&v===y)?0:-1
    }
    for(const el of $('chart').querySelectorAll('span'))el.classList.toggle('on',[el.dataset.row,el.dataset.col].some(z=>z!==undefined&&(Number(z)===x||Number(z)===y)))
    const p=pairs.get(key(a,b))
    const {rows,votes,forbid}=stats(p,e)
    put('headline','Warps '+a+' &amp; '+b+' · <span class="'+(forbid?'teal':'orange')+'">'+(forbid?'cannot share':'inconclusive')+'</span>')
    const strongest=rows.find(q=>q.size===p.steps)
    put('result','<b>'+votes+' / 444</b> blocks rule out sharing. Strongest comparison at '+p.steps+' multiplies per warp, '+fmt(strongest.first)+' + '+fmt(2*e)+' '+(forbid?'&lt;':'≥')+' '+fmt(4*p.steps)+' ticks.<br><span class="muted">'+(p.unseen?'New':'Earlier')+' pair · '+(p.shared?'same':'different')+' proposed '+(p.shared?'group':'groups')+' · '+many(p.miss,'vote error')+'</span>')
    put('hist',rows.map(histogram).join(''))
    put('rawTable',table(['Multiplies','Span','Blocks','Excludes'],rows.flatMap(r=>r.hist.map(([t,n])=>[r.size,fmt(t),n,t<r.test?'Yes':'No']))))
  }
  function redraw(){
    if(order!==$('ordering').value)cellSetup()
    e=num('budget')
    const basisMode=$('basis').value
    const z=solve(record,proof,e)
    edges=z.edges
    const valid=e<=proof.radius
    $('ticks').textContent=many(e,'tick')
    for(const b of $('levels').children)b.setAttribute('aria-pressed',String(Number(b.value)===e))
    put('verdict','<b class="'+(valid?'teal':'orange')+'">'+(valid?'Unique up to labels':'Two or more groupings fit')+'</b> · '+edges.size+' exclusions survive. '+(valid?movement(proof)+'? '+many(z.violation.size,'comparison')+' still '+(z.violation.size===1?'rules':'rule')+' it out.':movement(proof)+' and every surviving exclusion still holds.'))
    let n=0
    for(const {el,x,y,k,top} of tape){
      const p=pairs.get(k),all=top||basisMode==='all'
      const use=all||(basisMode==='sharp'?selected.has(k):p.anchor)
      const css=use?(edges.has(k)?(all?'deny':'use'):(p.shared?'quiet':'fade')):'empty'
      if(css==='use')n++
      el.className=css
      const desc='Pair '+x+' and '+y+' · '+(edges.has(k)?'cannot share':'inconclusive')+(use&&!all?' · selected proof':'')
      el.title=desc;el.setAttribute('aria-label',desc)
    }
    $('matrixNote').textContent='Choose any cell or use arrow keys. '+(basisMode==='all'?'The two halves mirror each other.':'Above the diagonal, all pairs. Below it, '+n+' of '+(basisMode==='sharp'?selected.size:90)+' proof edges survive. Dark cells are unused.')
    pick(a,b)
  }
  function critical(){
    const k=[...solve(record,proof,proof.radius).violation][0]
    const p=pairs.get(k);pick(p.a,p.b)
  }
  function setup(){
    const i=num('board')
    record=data[i];pairs=maps[i];proof=record.proofs[num('sizes')]
    selected=new Set(basis(proof))
    renderStudy(record)
    const {radius,tree,omit,seed}=proof
    put('logic','With '+(proof.swap?'eight IDs per unit':'unrestricted sizes')+', board '+record.board+' still forces a single partition at <b>'+radius+' ticks</b>. Start with IDs '+seed.join(', ')+'. Each new ID is excluded from three already identified groups.'+(proof.swap?' The last ID, '+omit+', must take the only remaining place.':''))
    put('tree',tree.map(([v,...w])=>'<div>ID <b>'+v+'</b> → group '+v%4+' · excludes '+w.join(', ')+'</div>').join(''))
    const levels=[[0,'Zero error'],[record.exclusion.fullRadius,'All edges'],[record.exclusion.anchorRadius,'Original 90'],[radius,'Limit'],[radius+1,'One more tick']]
    put('levels',levels.map(([n,s])=>'<button value="'+n+'">'+s+' · '+n+'</button>').join(''))
    for(const b of $('levels').children)b.onclick=()=>{$('budget').value=b.value;redraw();if(Number(b.value)>=radius)critical()}
    redraw()
  }
  $('budget').oninput=redraw
  for(const id of ['ordering','basis'])$(id).onchange=redraw
  for(const id of ['first','second'])$(id).onchange=()=>pick(num('first'),num('second'))
  for(const id of ['sizes','board'])$(id).onchange=setup
  $('nextPair').onclick=critical
  setup();$('waiting').hidden=true;$('loaded').hidden=false
}
fetch('../scheduling/warps.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(init).catch(e=>{
  $('waiting').textContent='Could not check the proof inputs. '+e.message+'. Use the archive below to replay the measurements.'
})
