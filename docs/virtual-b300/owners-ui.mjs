import {load,test,certificate} from './warp-owners.mjs'
const el=k=>document.getElementById('wo'+k)
const put=(k,v)=>{el(k).textContent=v}
const make=(tag,c='',txt='')=>{
  const n=document.createElement(tag);n.className=c;n.textContent=txt;return n
}
const plural=(n,s)=>n+' '+s+(n===1?'':'s')
const tag=r=>r.length+' multiplies · round '+(r.row-3)
const core=([a,b])=>a+' + '+b
const svgNS='http://www.w3.org/2000/svg'
function graph({live,counts},focus){
  const lines=el('Graph')
  lines.replaceChildren()
  function draw(t,attrs,txt){
    const v=document.createElementNS(svgNS,t)
    for(const key in attrs)v.setAttribute(key,attrs[key])
    if(txt!=null)v.textContent=txt
    lines.appendChild(v)
    return v
  }
  const x=k=>43+77*k
  let forced=[]
  for(const solid of [false,true])for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
    const count=counts[i][j]
    if(!count||(count===live.length)!==solid)continue
    const a=x(i),b=x(j),v=151-22*(j-i)
    const curve='M '+a+' 166 C '+a+' '+v+' '+b+' '+v+' '+b+' 166'
    const chosen=focus?.some(([a,b])=>a===i&&b===j)
    draw('path',{d:curve,fill:'none',stroke:solid?'#006a62':'#b36a35',
      'stroke-width':solid?3.8:chosen?3.1:1.5,'stroke-opacity':solid||chosen?1:.37})
    if(solid)forced.push(core([i,j]))
  }
  for(let k=0;k<8;k++){
    const yes=live.length>0&&counts[k].includes(live.length)
    draw('circle',{cx:x(k),cy:166,r:18,fill:yes?'#104743':'#ffeddd',stroke:yes?'#104743':'#ac531b'})
    draw('text',{x:x(k),y:172,fill:yes?'#fffefa':'#5a310d','font-size':17,'font-weight':600,'text-anchor':'middle'},k)
  }
  const label=(forced.length?'Every assignment pairs '+forced.join('  ·  ')+'.':'No pair is forced.')+
    (live.length>1?' Amber lines mark alternatives.':'')
  lines.setAttribute('aria-label',label)
  put('Pairing',label)
}
async function main(){
  const req=await fetch(new URL('./warp-clocks.json',import.meta.url))
  if(!req.ok)throw Error('clock file unavailable')
  const rows=load(await req.json()),choices=[]
  const pick=el('Evidence'),range=el('Radius')
  function paint(){
    const mode=pick.value,e=Number(range.value)
    const set=mode==='all'?rows:mode==='five'?certificate.filter((_,j)=>choices[j].checked).map(i=>rows[i]):
      mode==='single'?[rows[7]]:rows.filter(r=>r.length===Number(mode))
    const h=test(set,e)
    el('Five').hidden=mode!=='five'
    put('HowMany',h.live.length)
    put('Cases',set.length+(set.length===1?' launch':' launches'))
    put('Bound','±'+plural(e,'tick'))
    for(const b of el('Presets').children)b.setAttribute('aria-pressed',String(Number(b.dataset.e)===e))
    const c=Number(el('Candidate').value||0)
    const which=el('Candidate')
    which.replaceChildren()
    h.live.forEach((m,k)=>{const v=make('option','',m.map(core).join('    /    '));v.value=k;which.add(v)})
    which.value=String(Math.min(c,h.live.length-1))
    el('Strip').hidden=h.live.length<2
    which.onchange=()=>graph(h,h.live[Number(which.value)])
    which.onchange()
    const warning=mode==='five'&&!set.length?'Select a launch to constrain the pairs.':
      set.length===123&&e===16?'Six assignments fit, even with every launch.':
      !e&&mode==='single'?'This one launch rules out every other pairing with exact clock readings.':
      h.live.length===1?'Only one assignment passes the capacity test.':
      'The selected clocks leave several assignments possible.'
    put('Status',warning)
  }
  for(const i of certificate){
    const r=rows[i]
    const n=make('label'),b=make('input')
    b.type='checkbox';b.checked=true
    n.append(b,make('span','','Round '+(r.row-3)+' · '+r.length))
    el('Five').append(n);choices.push(b)
    b.addEventListener('change',paint)
  }
  pick.onchange=()=>{if(pick.value==='five')for(const b of choices)b.checked=true;paint()}
  range.oninput=paint
  for(const b of el('Presets').children)b.onclick=()=>{range.value=b.dataset.e;paint()}
  const f=el('Row')
  for(const [j,r]of rows.entries()){
    const op=make('option','',tag(r));op.value=j;f.add(op)
  }
  f.value='7'
  function draw(){
    const r=rows[Number(f.value)],d=Math.max(...r.close),lo=Math.min(...r.close)
    const root=el('Bars');root.replaceChildren()
    for(let i=0;i<8;i++){
      const row=make('div','wo-block'+(r.close[i]===lo?' wo-win':''))
      const track=make('div','wo-track'),bar=make('i')
      bar.style.left=(100*r.open[i]/d)+'%';bar.style.width=(100*(r.close[i]-r.open[i])/d)+'%'
      track.append(bar)
      row.append(make('span','','Warp '+i),track,make('span','',r.open[i]+' – '+r.close[i]),make('b','',r.close[i]-r.open[i]))
      root.append(row)
    }
    const a=r.close.indexOf(lo),b=r.close.indexOf(d)
    put('Detail','Warp '+a+' finishes first at tick '+lo+'. Warp '+b+' finishes last at '+d+
       '. The two forecasts for the first finish were '+(2*r.length+2)+' and '+(4*r.length-1)+' ticks.')
  }
  f.onchange=draw
  el('Prev').onclick=()=>{f.value=String((Number(f.value)+rows.length-1)%rows.length);draw()}
  el('Next').onclick=()=>{f.value=String((Number(f.value)+1)%rows.length);draw()}
  draw();paint();el('Body').hidden=false;put('Info','One B300 · SM 142')
}
main().catch(error=>{put('Info','Unable to load the clocks. Reload to retry.');console.error(error)})
