// Read the independently verified piecewise-constant failing endpoint.
export function constraint(steps,p){
  let left=0,right=steps.length
  while(left+1<right){
    const m=(left+right)>>1
    if(steps[m][0]<=p)left=m
    else right=m
  }
  return steps[left]
}
export function example(slots,id,a,r,balanced){
  const [home,copies]=slots[id],m=32384
  const inside=p=>p>=a&&p<r
  const weights=new Uint16Array(148)
  for(const p of copies)if(inside(p))weights[(p-a)%148]++
  weights.sort()
  const h=home.filter(inside).length
  let b=0
  if(balanced)for(let i=0;i<74;i++)b+=weights[i]
  const caseID=Math.floor(id/(2*m))
  return {h,b,seed:caseID>>1,t:caseID%2?'FP16 addcmul':'BF16 fmax',side:Math.floor(id/m)%2,set:id%m}
}
export function windowView(windows,ranges,slots,{el,put,num,table,bind,stat}){
  const names=['LRU','Tree PLRU','Static RRIP']
  const scale=x=>Math.round(x/1000)+'k'
  const f=n=>(n/2048).toFixed(2)+' MiB'
  let h=1,q=windows.pool,active,steps,base,k,caseInfo
  let span,limit
  const X=l=>83+753*l/span
  const svg=(content,label)=>`<svg viewBox="0 0 880 272" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`
  const line=(x,y,r,t,stroke,w=1,extra='')=>`<line x1="${x}" y1="${y}" x2="${r}" y2="${t}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`
  const text=(x,y,t,a='middle',color='#9eacbe')=>`<text x="${x}" y="${y}" fill="${color}" font-size="12" text-anchor="${a}">${t}</text>`
  const align=x=>Math.floor(x/h)*h
  const ceil=x=>Math.ceil(x/h)*h
  const Y=n=>210-163*(n-active.length)/(active.all-active.length)
  function graph(){
    let path='',cut=q
    for(let i=0;i<steps.length;i++){
      const [s,r]=steps[i],a=ceil(s),u=align(r),b=ceil(steps[i+1]?.[0]??q+h)-h
      if(a>b)continue
      if(u>=q){cut=Math.min(cut,a);break}
      path+=(path?'L':'M')+X(a)+','+Y(u+h-a)+' L'+X(b)+','+Y(u+h-b)+' '
    }
    let p=span===q?`<rect x="${X(cut)}" y="29" width="${X(q)-X(cut)}" height="195" fill="#1e242c"/>`:''
    p+=text(83,18,'Required length · packets','start')
    if(span===q)p+=text((X(q)+X(cut))/2,115,'Insufficient')+text((X(q)+X(cut))/2,132,'space left')
    else p+=text(835,18,'Last feasible start · '+num(limit),'end')
    for(let i=0;i<5;i++){
      const x=i*span/4,y=active.length+i*(active.all-active.length)/4
      p+=line(83,Y(y),836,Y(y),'#273444')+text(72,Y(y)+4,scale(y),'end')
      p+=line(X(x),29,X(x),224,'#233244')+text(X(x),242,x?scale(x):'0')
    }
    p+=text(459,263,'Starting offset · packets')
    p+=`<path d="${path.trim()}" fill="none" stroke="#68aff5" stroke-width="1.85" stroke-linejoin="round"/>`
    p+=line(83,Y(active.length),X(Math.min(cut,span)),Y(active.length),'#37b998',1,'stroke-dasharray="4 4"')
    p+=`<circle cx="${X(active.start)}" cy="${Y(active.length)}" r="4" fill="#56d6bc"/>`
    return p
  }
  function render(){
    const l=+el('offset').value,[,end,id]=constraint(steps,l),r=align(end)
    const ok=r<q,m=r+h-l
    const a=example(slots,id,l,r,caseInfo.balanced)
    if(a.h+a.b>=caseInfo.need)throw Error('The witness should fail')
    el('where').value=num(l)
    let p=base+line(X(l),29,X(l),224,'#f4bc67',1.5)
    if(ok)p+=`<circle cx="${X(l)}" cy="${Y(m)}" r="5" fill="#ffd184" stroke="#0d1117" stroke-width="2"/>`
    put('surface',svg(p,`Minimum length by starting offset. At ${num(l)}, ${ok?num(m)+' packets suffice':'the remaining pool is too short'}.`))
    stat('windowAnswer',[ok?num(m):'No fit',ok?'Packets required · '+f(m):'Insufficient space at this start'],
         [num(active.length),'Shortest · '+f(active.length)],[num(active.all),'Sufficient at every start where it fits'])
    const reason=caseInfo.balanced?`${a.h} home tags and ${a.b} guaranteed copies`:`${a.h} home tags`
    const intro=ok?`At ${num(r-l)} packets, one ${h===1?'packet':'round'} short`:`Even using all ${num(q-l)} remaining packets`
    put('certificate',`<p>${intro}, <b>set ${num(a.set)} in half ${a.side}</b> has ${reason}. That gives <b>${a.h+a.b} of ${caseInfo.need}</b> required touches for ${a.t} with mapping ${a.seed}.${ok?' One more '+(h===1?'packet':'round')+' clears the threshold in all 518,144 cases.':''}</p>`)
  }
  function show(n){
    if(n>limit&&span!==q){el('extent').value='all';resize()}
    el('offset').value=Math.max(0,Math.min(+el('offset').max,h*Math.round(n/h)))
    render()
  }
  function resize(){
    span=el('extent').value==='all'?q:limit
    el('offset').max=Math.min(q-h,span)
    base=graph()
  }
  function choose(){
    const policy=+el('policy').value,copies=+el('copies').value
    k=copies+policy;steps=ranges[k];caseInfo=windows.cases[k]
    h=+el('stride').value
    q=align(windows.pool)
    const field=h===1?'free':'rounds'
    active=caseInfo[field]
    el('offset').max=q-h;el('offset').step=h
    const n=active.length-h
    const tie=active.ties.length===1?'unique winning start is':'winning starts are'
    el('coverText').textContent=`The ${tie} ${active.ties.map(num).join(' and ')}. At ${num(n)} packets, ${active.cover.length} failing intervals cover all ${num(1+(q-n)/h)} possible starts. Click a starting position to inspect the boundary.`
    const proof=active.cover.map(([a,r,id])=>{
      const e=example(slots,id,a*h,r*h,caseInfo.balanced)
      if(e.h+e.b>=caseInfo.need)throw Error('Lower-bound interval does not fail')
      return `<tr><th><button data-start="${a*h}">${num(a*h)}</button></th><td>${num(r*h-n)}</td><td>${e.t}</td><td>${e.seed}</td><td>${e.side}</td><td>${num(e.set)}</td><td>${e.h+e.b} / ${caseInfo.need}</td></tr>`
    }).join('')
    put('certRows',table(['First start','Through','Kernel','Mapping','Half','Set','Touches'],proof))
    for(const b of el('certRows').querySelectorAll('[data-start]'))b.addEventListener('click',()=>show(+b.dataset.start))
    const body=names.map((name,i)=>{
      const z=windows.cases[copies+i][field]
      return `<tr class="${i===policy?'chosen':''}"><th>${name}</th><td>${num(z.prefix)}</td><td>${num(z.length)}</td><td>${num(z.start)}</td><td>${num(z.all)}</td></tr>`
    }).join('')
    put('bestList',table(['Current assumptions','Start at zero','Shortest length','First best start','Any start'],body))
    limit=ceil(steps.find(t=>align(t[1])>=q)[0])-h
    resize()
    show(active.start)
  }
  for(const id of ['policy','copies','stride'])bind(id,choose)
  bind('extent',()=>{const previous=+el('offset').value;resize();show(Math.min(span,previous))})
  bind('offset',render)
  bind('zero',()=>show(0),'click')
  bind('best',()=>show(active.start),'click')
  bind('worst',()=>show(active.worst[0]*h),'click')
  bind('surface',event=>{
    const r=el('surface').querySelector('svg').getBoundingClientRect()
    show(Math.min(span,span*((event.clientX-r.left)*880/r.width-83)/753))
  },'click')
  choose()
}
