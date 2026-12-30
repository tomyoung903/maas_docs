import {infer,rotation,predict,audit,earlier} from './placement.mjs'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-US')
const msg=(k,v)=>{$(k).textContent=v}
const put=(k,t)=>{$(k).innerHTML=t}
function launch(data){
  const groups=infer(data.ordinary,data.explicit)
  const boardMap=Object.fromEntries(Object.entries(data.observations).map(([k,v])=>[k,audit(groups,v)]))
  const seen=boardMap.A
  if(!seen || seen.report.hits!==61612 || seen.rows.newflat.exact!==16 || seen.rows.newones.exact!==56) throw Error('Unexpected recorded results for board A')
  for(const key of Object.keys(boardMap)) $('board').add(new Option(key,key))
  $('boardLabel').hidden=Object.keys(boardMap).length===1
  msg('verification',Object.entries(boardMap).map(([k,{report:r}])=>'Browser replay on board '+k+' matched '+fmt(r.hits)+' of '+fmt(r.blocks)+' block assignments across '+r.grids+' grids.').join(' '))
  const starts=groups.map(g=>g[0])
  for(const [name,xs,len]of [['compact',data.ordinary,19],['rotate',data.explicit,12]]){
    put(name,xs.slice(0,len).map(x=>'<span class="'+(starts.includes(x)?'head':x===data.ordinary[1]?'pivot':'')+'">'+x+'</span>').join('')+'<span>…</span>')
  }
  msg('allOrd','Ordinary\n'+data.ordinary.join('  '))
  msg('allExp','Explicit width one\n'+data.explicit.join('  '))
  let state,idx=26,previous='pairs'
  function inspect(id,doFocus=false){
    const {pred,obs,n}=state, a=pred.indexOf(id), b=obs.indexOf(id)
    const describe=i=>i<0?'Unused':'Block '+i
    const g=groups.findIndex(row=>row.includes(id))
    for(const cell of $('map').querySelectorAll('button')){
      const on=+cell.value===id
      cell.tabIndex=on?0:-1
      cell.setAttribute('aria-pressed',String(on))
      if(on&&doFocus)cell.focus()
    }
    put('inspect','<b>SM '+id+' · G'+(g+1)+'</b><span>Predicted &nbsp;'+describe(a)+'</span><span>Recorded &nbsp;'+describe(b)+'</span><b class="'+(a===b?'teal':'orange')+'">'+(a===b?'Match':'Different')+'</b>')
    idx=b>=0?b:a>=0?a:idx
    if(idx<n) $('pick').value=idx
    msg('picked','Predicted SM '+pred[idx]+' · recorded SM '+obs[idx])
    state.selected=id
  }
  const small=(i,x,y)=>'<tr><td>'+i+'</td><td>'+x+'</td><td>'+y+'</td><td class="'+(x===y?'teal':'orange')+'">'+(x===y?'Yes':'No')+'</td></tr>'
  function draw(){
    const k=+$('mode').value,w=k||1,cap=rotation(groups,k||2).length,rep=+$('rep').value
    const n=Math.min(cap,Math.max(w,Math.round((+$('blocks').value)/w)*w))
    $('blocks').min=String(w);$('blocks').max=String(cap);$('blocks').step=String(w);$('blocks').value=String(n)
    $('prev').disabled=n<=w;$('next').disabled=n>=cap
    if($('policy').value!=='explicit')previous=$('policy').value
    $('policy').disabled=!!k
    $('policy').value=k?'explicit':previous
    const rule=$('policy').value,pred=predict(groups,k,n,rule),obs=boardMap[$('board').value].byKey.get([k,n,rep].join('/'))
    if(!obs)throw Error('Missing launch')
    const hits=pred.filter((x,i)=>obs[i]===x).length
    msg('gridSize',n+(n===1?' block':' blocks'))
    msg('hits',hits+' / '+n)
    $('hits').className=hits===n?'teal':'orange'
    msg('spare',148-n)
    msg('cap',k?(n/k)+' / '+(cap/k)+' clusters':'Up to 148 blocks')
    msg('cohort',k?'Explicit launch':earlier.includes(n)?'Earlier grid size':'New grid size')
    for(const b of document.querySelectorAll('[data-case]'))b.setAttribute('aria-pressed',String(b.dataset.case===[k,n,rule].join(',')))
    put('rows',pred.map((x,i)=>small(i,x,obs[i])).join(''))
    const sm=$('values').value==='sm'
    put('map',groups.map((row,gi)=>'<span style="grid-column:1">G'+(gi+1)+'</span>'+row.map(x=>{
      const a=pred.indexOf(x),b=obs.indexOf(x),t=(v)=>v<0?'unused':'block '+v
      const title='SM '+x+', predicted '+t(a)+', observed '+t(b)
      return '<button type="button" tabindex="-1" class="'+(a!==b?'diff':a<0?'free':'hit')+'" aria-label="'+title+'" title="'+title+'" value="'+x+'">'+(sm?x:b<0?'·':b)+'</button>'
    }).join('')).join(''))
    state={pred,obs,n}
    $('pick').max=n-1
    idx=Math.min(n-1,idx)
    inspect(obs[idx])
  }
  $('map').addEventListener('click',ev=>{
    if(ev.target.tagName==='BUTTON')inspect(+ev.target.value)
  })
  $('map').addEventListener('keydown',ev=>{
    if(ev.target.tagName!=='BUTTON')return
    const move={ArrowRight:1,ArrowLeft:-1,ArrowDown:20,ArrowUp:-20}[ev.key]
    if(!move)return
    ev.preventDefault()
    const id=state.selected,g=groups.findIndex(row=>row.includes(id))
    let next
    if(Math.abs(move)===1)next=data.ordinary[data.ordinary.indexOf(id)+move]
    else{
      const row=groups[g+Math.sign(move)]
      if(row)next=row[Math.min(row.length-1,groups[g].indexOf(id))]
    }
    if(next!==undefined)inspect(next,true)
  })
  $('pick').addEventListener('change',()=>{
    idx=Math.min(state.n-1,Math.max(0,Math.floor(+$('pick').value||0)))
    inspect(state.obs[idx])
  })
  for(const [id,step]of [['prev',-1],['next',1]])$(id).onclick=()=>{
    $('blocks').stepUp(step);draw()
  }
  for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>{
    const [k,n,rule]=b.dataset.case.split(',')
    $('blocks').step=1;$('blocks').min=1;$('blocks').max=148
    $('blocks').value=n;$('mode').value=k;$('policy').value=rule
    idx=26
    draw()
  }
  for(const id of ['mode','policy','rep','values','board'])$(id).onchange=draw
  $('blocks').oninput=draw
  draw()
  $('live').hidden=false
  $('loading').hidden=true
}
fetch('./grids.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(launch).catch(e=>{
  msg('loading','Could not check the recordings. '+e.message+'. The CPU replay is available below.')
  msg('verification','The browser check did not complete.')
})
const active=()=>{
  const links=[...document.querySelectorAll('.rail a[href^="#"]')]
  const current=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=100).at(-1)||links[0]
  links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
active()
addEventListener('scroll',active,{passive:true})
