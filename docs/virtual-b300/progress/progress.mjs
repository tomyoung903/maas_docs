import {audit,combined,admitted,band,price,responses} from './rules.mjs'
const by=id=>document.getElementById(id)
const fmt=x=>typeof x==='number'?x.toLocaleString('en-US'):x
const put=(id,x)=>by(id).textContent=x
const options=(box,items)=>{
  box.replaceChildren()
  for(const [value,text]of items)box.add(new Option(text,value))
}
function el(tag,value,name){
  const h=document.createElement(tag)
  if(value!=null)h.textContent=value
  if(name)h.className=name
  return h
}
function metrics(id,rows){
  const host=by(id);host.replaceChildren()
  for(const [name,num,unit]of rows){
    const card=el('div')
    card.append(el('small',name),el('b',fmt(num)),el('small',unit))
    host.append(card)
  }
}
function svg(tag,attrs,text){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v)
  if(text!=null)el.textContent=text
  return el
}
function trajectory(r){
  const s=by('graph'),h=234
  const width=Math.round(Math.max(282,s.parentNode.clientWidth-4))
  const l=52,w=width-l-16,span=w-10,top=26,bottom=168
  s.setAttribute('viewBox',[0,0,width,h].join(' '))
  s.setAttribute('width',width);s.setAttribute('height',h)
  const sx=x=>l+x*span/r.t,sy=y=>bottom-y*(bottom-top)/r.m
  s.replaceChildren()
  for(let i=0;i<=4;i++){
    const v=Math.round(i*r.m/4),y=sy(v)
    s.append(svg('line',{x1:l,y1:y,x2:l+span,y2:y,stroke:'#303b48'}),
      svg('text',{x:l-8,y:y+4,'text-anchor':'end'},fmt(v)))
  }
  const max=w<450?2:4
  for(let i=0;i<=max;i++){
    const t=Math.round(i*r.t/max),x=sx(t)
    s.append(svg('text',{x,y:188,'text-anchor':i===0?'start':i===max?'end':'middle'},fmt(t)))
  }
  const x=sx(r.at),y=sx(r.at+r.pre)
  s.append(svg('rect',{x,y:top,width:Math.max(1,y-x),height:bottom-top,fill:'#efb950',opacity:0.15}))
  let pos='M '+l+' '+bottom,n=0
  for(const [time,inc]of r.bins){
    n+=inc
    pos+=' H '+sx(time).toFixed(2)+' V '+sy(n).toFixed(2)
  }
  s.append(svg('path',{d:pos,fill:'none',stroke:'#62b5ff','stroke-width':2.3}),
    svg('text',{x:l,y:14},'Starts recorded'),svg('text',{x:l+span/2,y:215,'text-anchor':'middle'},'Global timer units from the first start'))
  const line=by('overview-track')
  line.replaceChildren()
  const stops=[0,r.t,r.e,r.y]
  for(let j=1;j<stops.length;j++){
    const z=el('span',null,'seg'+j)
    z.style.width=100*(stops[j]-stops[j-1])/r.y+'%'
    line.append(z)
  }
  put('key-one',fmt(r.t));put('key-two',fmt(r.e-r.t));put('key-three',fmt(r.y-r.e))
  put('peak-delay','The widest pause within these '+fmt(r.m)+' starts was '+fmt(r.pre)+' units. The amber band runs from '+fmt(r.at)+' to '+fmt(r.at+r.pre)+'.')
}
function explorer(pool){
  const set=by('board'),budget=by('budget'),choice=by('rule'),launch=by('launch')
  let info,rows,focus,id,which
  options(set,Object.keys(pool).map(b=>[b,b==='AB'?'Both B300s':'B300 '+b]))
  if(pool.AB)set.value='AB'
  set.disabled=Object.keys(pool).length===1
  function redraw(){
    const i=Number(choice.value),j=Number(launch.value)
    id=i;which=j
    const r=rows[j],k=responses(i,r.x),m=148*k
    focus=r
    metrics('numbers',[
      ['Starts before first end',r.m,fmt(r.grid)+' total blocks'],
      ['Proposed slots',fmt(m),k+' blocks per SM'],
      ['Within first starts',r.pre,'largest gap'],
      ['Wait to first end',r.gap,'after start '+fmt(r.m)]
    ])
    const scenario=m===r.m?'Its proposed '+fmt(m)+' slots are occupied. This rule only needs to explain pauses inside the first '+fmt(r.m)+' starts.':
      'It allows '+fmt(m-r.m)+' more slots. The pause of '+fmt(r.gap)+' units before the first end also counts.'
    const threshold=info.models.find(v=>v.i===i).delay
    put('interpret','Rule '+i+' needs at least '+fmt(price(i,r))+' units for this launch. '+scenario+' Across the selected records it needs at least '+fmt(threshold)+'.')
    put('layout',fmt(32*r.x[0])+' threads · '+r.x[1]+' registers per thread · '+fmt(r.x[2])+' shared bytes · '+r.x[3]+' barrier'+(r.x[3]===1?'':'s')+'. The '+fmt(r.seen)+' observed SMs each recorded '+(r.low===r.high?fmt(r.low):fmt(r.low)+'–'+fmt(r.high))+' starts before the first end.')
    const [b,u,p,g,z,q,v]=info.models.find(o=>o.i===i).config
    put('params','Rule '+i+' allows '+b+' blocks, '+u+' warps, '+p+' register partitions, '+g+' registers per allocation unit per thread, '+fmt(z)+' reserved bytes, '+q+'-byte shared allocation units and '+fmt(v)+' barrier slots.')
    trajectory(r)
  }
  const go=(i,j)=>{choice.value=i;launch.value=j;redraw()}
  const select=x=>go(x.i,x.index)
  const noise=by('noise')
  function sensitivity(d){
    const good=noise.value!==''&&noise.validity.valid&&Number.isSafeInteger(Number(noise.value))
    if(!good){
      put('safe','—');put('robust','Enter a whole number from 0 through 1,000,000,000.');return
    }
    const q=Number(noise.value),z=band(info,q)
    const ok=z.width>0&&d>=z.low&&d<=z.high
    put('safe',z.width?fmt(z.low)+' – '+fmt(z.high):'No interval')
    let msg
    if(ok)msg='At the chosen bound of '+fmt(d)+', rule 967 remains the only answer for every allowed change to the markers.'
    else if(!z.width)msg='These inequalities give no answer for this allowance. A different argument might still separate the rules.'
    else if(d==null)msg='Enter a maximum wait to test the interval.'
    else msg='The chosen wait is outside the sufficient interval. '+(d<z.low?'Rule 967 might fail the progress test.':'The argument no longer excludes every rival.')
    put('robust',msg)
    by('robust').classList.toggle('certain',ok)
  }
  function recalc(){
    const valid=budget.value!==''&&budget.validity.valid&&Number.isSafeInteger(Number(budget.value))
    if(!valid){
      sensitivity(null);put('survive','—');put('verdict','Enter a nonnegative whole number.');return
    }
    const d=Number(budget.value),yes=admitted(info,d)
    sensitivity(d)
    put('survive',fmt(yes.length))
    let note
    if(!yes.length)note='This bound excludes every candidate that survived the overlap evidence.'
    else if(yes.length===1)note='Only rule '+yes[0].i+' meets the hypothetical progress requirement and the overlap evidence.'
    else if(yes.length===90)note='The progress bound adds no exclusions beyond the overlap records.'
    else note=(yes.length<=8?'Rules '+yes.map(x=>x.i).join(', ')+' remain. ':fmt(yes.length)+' remain. ')+'This bound permits more than one answer.'
    put('verdict',note)
    for(const [j,cell]of [...by('breakpoints').children].entries()){
      const t=info.thresholds[j]
      cell.classList.toggle('applies',t.delay<=d)
      cell.setAttribute('aria-pressed',String(d>=t.delay&&yes.length===t.total))
    }
  }
  function jump(x){budget.value=x.delay;recalc();select(x)}
  function configure(){
    info=pool[set.value];rows=info.rows
    put('max-noise',fmt(band(info,0).limit))
    const {first:a,other:b}=info
    put('band',a.delay<b.delay?fmt(a.delay)+' – '+fmt(b.delay-1):'No interval')
    put('room',a.delay<b.delay?fmt(b.delay-a.delay)+' integer choices isolate rule 967.':'A competing rule is already possible when rule 967 first becomes possible.')
    put('edge-a',fmt(a.delay));put('edge-b',fmt(b.delay))
    put('other-code',b.i)
    const base=by('breakpoints');base.replaceChildren()
    for(const t of info.thresholds){
      const h=el('button')
      h.append(el('small',fmt(t.delay)+' units'),el('b',fmt(t.total)),el('small',t.total===1?'rule possible':'rules possible'))
      h.addEventListener('click',()=>jump(info.ordered.find(x=>x.delay===t.delay)))
      base.append(h)
    }
    options(choice,info.ordered.map(x=>[x.i,'Rule '+x.i+' · needs '+fmt(x.delay)]))
    options(launch,rows.map((r,j)=>[j,r.board+' · '+(r.plan==='confirm'?'Confirmation':'Fixed')+' · launch '+(r.run+1)+' · setting '+(r.case+1)]))
    jump(a)
  }
  set.onchange=configure
  budget.oninput=noise.oninput=recalc
  by('margin').onclick=()=>{
    const q=band(info,0).limit
    noise.value=q;budget.value=band(info,q).low;recalc()
  }
  by('reset-noise').onclick=()=>{noise.value=0;recalc()}
  choice.onchange=()=>select(info.models.find(x=>x.i===Number(choice.value)))
  launch.onchange=redraw
  by('first').onclick=()=>jump(info.first)
  by('next').onclick=()=>jump(info.other)
  by('limiting').onclick=()=>select(info.models.find(x=>x.i===id))
  by('back').onclick=()=>go(id,Math.max(0,which-1))
  by('forward').onclick=()=>go(id,Math.min(rows.length-1,which+1))
  configure()
  const size=new ResizeObserver(()=>{if(focus)trajectory(focus)})
  size.observe(by('graph-area'))
}
async function boot(){
  async function get(p){
    const r=await fetch(p)
    if(!r.ok)throw Error(p+' · HTTP '+r.status)
    return r.json()
  }
  const names=by('board').dataset.boards
  const d=await get('../capacity/designs.json')
  const pool={}
  for(const b of names)pool[b]=audit(d,await get('Fill'+b+'.json'))
  if(names.length>1)pool.AB=combined(Object.values(pool),await get('FillAB.json'))
  by('controls').hidden=false
  explorer(pool)
  by('waiting').hidden=true
  const nav=[...document.querySelectorAll('.rail a[href^="#"]')]
  const sync=()=>{
    let pick=nav[0]
    for(const a of nav)if(by(a.hash.slice(1)).getBoundingClientRect().top<120)pick=a
    for(const a of nav)if(a===pick)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  }
  window.addEventListener('scroll',sync,{passive:true});sync()
}
boot().catch(e=>{by('waiting').hidden=false;put('waiting','Could not verify the records. '+e.message);by('waiting').classList.add('warning')})
