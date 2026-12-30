import {keys,status,verifyLabels,comparePooled} from './label-engine.mjs'
const el=id=>document.getElementById(id)
const format=n=>n.toLocaleString('en-US')
function attach(data,records){
  for(const r of records){
    verifyLabels(data[r.board])
    comparePooled(data[r.board],r)
  }
  const select=el('smid'),input=el('tolerance'),plot=el('evidence')
  const options=(n,name)=>Array.from({length:n},(_,i)=>'<option value="'+i+'">'+name+i+'</option>').join('')
  select.innerHTML=options(148,'SM ')
  let group,arm,radii,weak,strong,items=[]
  const moveText=t=>t.changed.map(([x,y])=>'<b>'+x+'</b> → group '+y).join(' · ')
  function render(){
    const i=Number(select.value),e=Number(input.value)
    const record=group.labels[i],t=status(record,arm,e)
    const count=radii.reduce((n,r)=>n+(r>=e),0)
    el('smTicks').value=e+' ticks'
    el('smCount').textContent=count+' of 148 SMs still force one grouping'
    el('checkLine').style.bottom=(100*e/320)+'%'
    for(const [id,q]of items.entries()){
      q.className=radii[id]>=e?'pass':'open'
      q.tabIndex=id===i?0:-1
      q.setAttribute('aria-pressed',String(id===i))
    }
    el('individual').innerHTML='<b class="'+(t.unique?'teal':'orange')+'">SM '+i+' · '+(t.unique?'Unique':'Ambiguous')+'</b> · '+t.edges+' exclusions survive at '+e+' ticks. The last unique answer is at <b>'+t.radius+' ticks</b>.'
    el('alternate').innerHTML='One competing assignment at '+(t.radius+1)+' ticks changes '+(t.changed.length===1?'one ID':'these IDs')+'. '+moveText(t)+'. '+(t.violations?format(t.violations)+' of its pairs still conflict with the selected tolerance.':'It fits the selected tolerance.')
    el('goFirst').textContent='Weakest · '+radii[weak]
    el('goLast').textContent='Strongest · '+radii[strong]
    el('useLimit').textContent='SM '+i+' limit · '+t.radius
    el('relax').textContent='One more tick · '+(t.radius+1)
    for(const [id,j,k] of [['goFirst',weak,radii[weak]],['goLast',strong,radii[strong]],['useLimit',i,t.radius],['relax',i,t.radius+1]]){
      el(id).onclick=()=>{select.value=j;input.value=k;render()}
    }
  }
  function pick(j){select.value=j;render()}
  function reset(){
    const board=el('smBoard').value
    group=data[board];arm=keys[Number(el('smSize').value)]
    radii=group.labels.map(x=>x[arm].radius)
    weak=radii.indexOf(Math.min(...radii))
    strong=radii.indexOf(Math.max(...radii))
    plot.replaceChildren()
    items=radii.map((r,j)=>{
      const b=document.createElement('button')
      b.style.setProperty('--v',r*100/320+'%')
      b.type='button';b.title='SM '+j+' · last unique radius '+r+' ticks';b.setAttribute('aria-label',b.title)
      b.onclick=()=>pick(j)
      b.onkeydown=ev=>{
        const next={ArrowLeft:j-1,ArrowRight:j+1,Home:0,End:147}[ev.key]
        if(next===undefined)return
        ev.preventDefault()
        const n=Math.max(0,Math.min(next,147));pick(n);items[n].focus({preventScroll:true})
      }
      plot.append(b);return b
    })
    input.value=radii[weak];pick(weak)
  }
  for(const id of ['smBoard','smSize'])el(id).onchange=reset
  select.onchange=render;input.oninput=render
  reset()
  el('singleLoading').hidden=true;el('smDemo').hidden=false
}
async function json(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('HTTP '+r.status)
  return r.json()
}
Promise.all([json('labels.json'),json('../scheduling/warps.json')]).then(v=>attach(...v)).catch(e=>{
  el('singleLoading').textContent='Could not verify the per-SM results. '+e.message+'. Download the replay below.'
})
