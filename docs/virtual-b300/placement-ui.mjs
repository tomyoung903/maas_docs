import {infer,arrangement,capacity,candidates,possible,firstPass,verifyPass} from './placement.mjs'
const el=s=>document.getElementById('place'+s)
const fmt=n=>n.toLocaleString('en-US')
function add(p,tag,content,style){
  const n=document.createElement(tag)
  if(content!=null)n.textContent=content
  if(style)n.className=style
  p.append(n)
  return n
}
async function read(file){
  const u=new URL('./placement-'+file+'.json',import.meta.url)
  const r=await fetch(u)
  if(!r.ok)throw new Error('HTTP '+r.status)
  return r.json()
}
async function start(){
  const input=infer(await read('input'))
  const bank=candidates(input)
  const chosen=new Set()
  const buttons=new Map()
  let groups,offers,w,plain,tests,tiles=[]
  const slider=el('Step')
  function focus(){
    const j=Number(slider.value)-1
    const a=offers[j]
    for(const [k,btn]of tiles.entries()){
      btn.classList.toggle('after',k>j)
      btn.setAttribute('aria-pressed',String(k===j))
    }
    el('Now').textContent=(j+1)+' of '+offers.length
    el('Back').disabled=j===0
    el('Next').disabled=j+1===offers.length
    el('What').textContent='Group '+(a.group+1)+' assigns '+(w===1?'SM ':'SMs ')+a.sm.join(', ')+'. '+
      (plain?'Ordinary launch hypothesis. Fill each group before moving on.':'After this grant, try the next group with enough free SMs.')
  }
  function mark(j){slider.value=String(j+1);focus()}
  slider.addEventListener('input',focus)
  el('Back').onclick=()=>mark(Number(slider.value)-2)
  el('Next').onclick=()=>mark(Number(slider.value))
  function draw(){
    const map=el('Map')
    map.replaceChildren()
    map.style.setProperty('--slots',Math.max(...groups.map(g=>g.length)))
    tiles=[]
    for(const [i,g]of groups.entries()){
      const row=add(map,'div',null,'place-row')
      const label=add(row,'span','G'+(i+1),'place-label')
      label.title='Group '+(i+1)+' · '+g.length+' SMs'
      const track=add(row,'div',null,'place-track')
      const grants=offers.filter(q=>q.group===i)
      for(const {index:j,sm}of grants){
        const btn=add(track,'button',null,'place-grant')
        btn.type='button'
        btn.style.gridColumn='span '+w
        btn.setAttribute('aria-label','Cluster '+(j+1)+' in group '+(i+1)+', SM '+sm.join(', '))
        btn.title='Cluster '+(j+1)+' · '+sm.join(', ')
        for(const n of sm)add(btn,'span',n)
        btn.onclick=()=>mark(j)
        tiles[j]=btn
      }
      for(const n of g.slice(grants.length*w)){
        const rest=add(track,'span',null,'place-free')
        add(rest,'span',n)
        rest.title='Spare SM '+n
        rest.setAttribute('aria-label','Spare SM '+n)
      }
    }
    slider.max=String(offers.length)
    mark(offers.length-1)
  }
  function probe(){
    const v=possible(bank,groups,[1,2,4,8,...chosen])
    for(const [k,b]of buttons){
      b.setAttribute('aria-pressed',String(chosen.has(k)))
      b.textContent='Width '+k+' → '+capacity(groups,k)
    }
    el('Count').textContent=v.n+' possible '+(v.n===1?'partition':'partitions')+' · '+v.profiles+
      (v.profiles===1?' size profile.':' size profiles.')+
      (v.profiles===1?(v.n===1?' Every group is identified under the assumptions.':' These readings still leave multiple assignments of SMs.'):' Add a reading to narrow the list.')
  }
  for(const k of [3,5,6,7]){
    const btn=add(el('Queries'),'button','Width '+k)
    btn.type='button'
    btn.onclick=()=>{if(chosen.has(k))chosen.delete(k);else chosen.add(k);probe()}
    buttons.set(k,btn)
  }
  function validate(){
    if(!tests)return
    const t=verifyPass(offers,w,plain,tests)
    el('Actual').textContent=plain?'N/A':t.reported??({3:45,5:26,6:22,7:15})[w]??'Untested'
    if(!t.n){
      el('Match').textContent='CUDA reported capacity for this width. No blocks were launched at this width.'
      return
    }
    el('Match').textContent='On '+t.n+(plain?' ordinary':' explicit-cluster')+' launches, '+fmt(t.correct)+' of '+fmt(t.initial)+
      ' initial '+(w===1?'SM assignments':'cluster assignments')+' match. Repeating the pass matches '+fmt(t.repeats)+' of '+fmt(t.tail)+' later assignments.'
  }
  function rebuild(){
    groups=arrangement(input,el('Model').value)
    const code=Number(el('Width').value)
    plain=code===0
    w=code||1
    offers=firstPass(groups,w,!plain)
    el('Pass').textContent=offers.length
    el('Spare').textContent=148-offers.length*w
    el('Status').textContent=groups.length+' groups · 148 SMs'
    draw();probe();validate()
  }
  el('Model').onchange=rebuild
  el('Width').onchange=rebuild
  rebuild()
  el('Body').hidden=false
  el('Actual').textContent='Loading…'
  try{tests=await read('checks');validate()}
  catch(err){
    el('Actual').textContent='Unavailable'
    el('Match').textContent='Placement loaded, but the validation file could not be read. Reload to retry.'
  }
}
start().catch(error=>{el('Status').textContent='Placement unavailable. Reload to retry.';console.error(error)})
