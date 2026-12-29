import {check,pack} from './admission.mjs'
const item=k=>document.getElementById('adm'+k)
const fmt=n=>n.toLocaleString('en-US')
const put=(k,s)=>item(k).textContent=s
function paint(rows,g,t,q){
  const n=g.blocks,k=({297:296,1184:1036,2368:2220,4736:1924})[n]
  const shown=n===4736?[1776,1851,1855,1923,1924]:[k-148,k-1,k]
  const selected=shown.map(j=>rows.find(x=>x.j===j))
  const from=Math.min(...selected.map(x=>x.a)),to=Math.max(...selected.map(x=>x.b))
  const pct=x=>(x*100/(to-from)).toFixed(4)+'%'
  const blocks=selected.map(({j,sm,a,b})=>{
    const bar=(x,y)=>'left:'+pct(x-from)+';width:'+pct(y-x)
    return '<div class="adm-row"><span>Block '+fmt(j)+'</span><div class="adm-track" title="SM '+sm+' · '+fmt(a)+' to '+fmt(b)+' ns"><i style="'+bar(a,b)+'"></i><b style="'+bar(a+q,b-q)+'"></b></div></div>'
  }).join('')
  const el=item('Intervals')
  el.innerHTML=blocks+'<div class="adm-row"><span></span><div class="adm-scale"><span>'+fmt(from)+' ns</span><span>'+fmt(to)+' ns</span></div></div>'
  el.setAttribute('aria-label',selected.map(x=>'Block '+x.j+' runs at least from '+(x.a+q)+' to '+(x.b-q)+' ns').join('. '))
  const u=selected.at(-2),v=selected.at(-1),diff=u.b-v.a-2*q
  if(u.b-v.a!==2*t)throw Error('Boundary witness mismatch')
  const end=diff>0?'still overlap by '+fmt(diff)+' ns.':diff===0?'now meet at exactly '+fmt(u.b-q)+' ns.':'can be separated by '+fmt(-diff)+' ns.'
  put('Explain','Blocks '+fmt(u.j)+' and '+fmt(v.j)+' '+end+' The plot shows '+shown.length+' blocks from the 149 in the proof.')
  const anchors=shown.slice(1,-1)
  put('Witness','Lean checks records '+fmt(k-148)+' through '+fmt(k)+' inclusive. '+(anchors.length===1?
    'At any smaller allowance than '+fmt(t)+' ns, block '+fmt(k-1)+' must overlap each of the other 148 blocks.':
    'At any smaller allowance than '+fmt(t)+' ns, blocks '+anchors.map(fmt).join(', ')+' form an unbroken chain. Every other listed interval must overlap at least one of those three.'))
}
function smMap(c){
  const el=item('Map')
  const ids=new Set(c.short.map(x=>x.sm))
  const bars=c.info.map(({n,sm,sum})=>{
    const short=ids.has(sm),high=182-160*sum/10000
    return '<rect x="'+(43+4.7*sm).toFixed(1)+'" y="'+high.toFixed(1)+'" width="3.65" height="'+(182-high).toFixed(1)+'" fill="var(--'+(short?'teal':'ochre')+')"><title>SM '+sm+' · '+fmt(sum)+' ns · '+n+' blocks</title></rect>'
  }).join('')
  const labels=[0,4000,8000].map(v=>'<text x="36" y="'+(186-.016*v)+'" text-anchor="end">'+fmt(v)+'</text><line x1="42" x2="740" y1="'+(182-.016*v)+'" y2="'+(182-.016*v)+'"/>').join('')
  el.innerHTML='<svg viewBox="0 0 746 215" aria-hidden="true">'+labels+bars+'<text x="43" y="202">SM 0</text><text x="388" y="202" text-anchor="middle">Reported SM ID</text><text x="738" y="202" text-anchor="end">147</text></svg>'
  const label=t=>fmt(Math.min(...t.map(x=>x.sum)))+'–'+fmt(Math.max(...t.map(x=>x.sum)))+' ns'
  put('MapNote','The same 76 IDs have shorter totals on all three large grids. Here their totals are '+label(c.short)+'. The other 72 range from '+label(c.long)+'. Hover over a bar for its SM ID and block count.')
}
async function init(){
  try{
    const resp=await fetch('admission-data.json')
    if(!resp.ok)throw Error('Marker archive unavailable')
    const data=check(await resp.json())
    smMap(data.get(4736).c)
    let current=2368
    const range=item('Tolerance')
    const draw=()=>{
      const {g,rows,t}=data.get(current),q=Number(range.value)
      const p=pack(rows,q,true)
      put('Budget',fmt(q)+' ns')
      range.setAttribute('aria-valuetext',fmt(q)+' nanoseconds')
      put('Size',fmt(p.big))
      put('Bound',fmt(t)+' ns')
      put('Status',p.ok?'Waves can fit':'Waves ruled out')
      item('Body').classList.toggle('separate',p.ok)
      put('Result',p.ok?'The shortened intervals fit in '+fmt(p.count)+' successive waves. The largest contains '+p.big+' blocks.':
        fmt(p.big)+' blocks must share one wave. That is '+fmt(p.big-148)+' more than the chip can hold in this probe.')
      paint(rows,g,t,q)
      for(const [label,value] of [['Measured',0],['Default',32],['Below',t-1],['Fit',t]]){
        item(label).setAttribute('aria-pressed',String(q===value))
        item(label).onclick=()=>{range.value=value;draw()}
      }
    }
    range.oninput=draw
    const buttons=document.querySelectorAll('button[data-adm]')
    for(const b of buttons)b.onclick=()=>{
      current=Number(b.dataset.adm)
      for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn===b))
      draw()
    }
    draw()
    item('Body').hidden=false
  }catch(e){
    put('Status','Could not verify this data')
    item('Body').hidden=true
    put('Map','The raw records and CPU checks are available below.')
    console.error(e)
  }
}
if('IntersectionObserver' in window){
  const obs=new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)){obs.disconnect();init()}
  },{rootMargin:'700px'})
  obs.observe(document.getElementById('admission'))
}else init()
