import {D,d,calculate,limits,charge,up,bands} from './burst.mjs'
const el=id=>document.getElementById(id),val=id=>el(id).value
const say=(id,s)=>el(id).textContent=s,put=(id,s)=>el(id).innerHTML=s
const fmt=x=>x.toLocaleString('en-US')
const card=(name,result,caption,lead=false)=>`<div${lead?' class="primaryresult"':''}>${name}<b>${result}</b>${caption}</div>`
const list=a=>a.join(''),rng=n=>Array.from({length:n},(_,i)=>i)
const color={warm:'#fac173',teal:'#64d7c9',blue:'#70b2fc',white:'#d5e5f7',purple:'#c5a2ff',grid:'#293443'}

const box=(w,h,name,s)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`
const rect=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const line=(x,y,r,t,c=color.grid,size=1,dash='')=>`<line x1="${x}" x2="${r}" y1="${y}" y2="${t}" stroke="${c}" stroke-width="${size}" stroke-dasharray="${dash}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const txt=(x,y,v,anchor='start',c='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" style="fill:${c||'#aab8ca'}">${v}</text>`

const read=id=>val(id).trim().replace(/[, ]/g,'')
const phrase=(n,s='tick')=>fmt(n)+' '+s+(n===1n?'':'s')
const shade=(n)=>n>0n?color.warm:color.teal
const cls=n=>n>0n?'no':'yes'
const frac=x=>{
 const f=(x*100000n+D/2n)/D
 return fmt(f/100000n)+'.'+(f%100000n).toString().padStart(5,'0')
}
const abr=n=>n<100000n?fmt(n):n.toString().length<=8?fmt(n):'…'+n.toString().slice(-6)
let chosen,span=[]
function ruler(z){
 const {x,k,startDelay,credit,lost,ideal,finish}=z
 const over=startDelay>credit+D
 const px=400-337*Number(credit)/Number(D),py=over?762:400+337*Number(startDelay-credit)/Number(D)
 let drawing=rect(px,45,400-px,85,'#394452',2)
 for(const [i,m] of ['One tick earlier','Ideal finish','One tick later'].entries()){
    drawing+=txt([21,400,779][i],25,m,['start','middle','end'][i],i===1?color.white:'')+
      line(63+337*i,36,63+337*i,142,i===1?'#7d93b2':'#485565',i===1?1.8:1,'5 3')
 }
 drawing+=line(28,69,771,69,'#364351')+line(28,115,771,115,'#364351')+
   line(px,69,px,115,color.blue,1.8)+line(px,115,py,115,shade(lost),3)+
   dot(px,69,6,color.blue)+dot(py,115,6,shade(lost))
 if(over)drawing+=txt(782,121,'→','middle',color.warm)
 drawing+=dot(29,170,5,color.blue)+txt(43,175,'Without slot limit')+
   dot(260,170,5,shade(lost))+txt(274,175,'With selected slots')+
   rect(513,163,15,15,'#47586b',3)+txt(540,175,'Available rounding room')
 put('ruler',box(800,199,'Completion before rounding relative to the ideal tick',drawing))
 put('caption',`<b class="${cls(lost)}">${lost?'The burst loses '+phrase(lost)+'.':'The two finishes tie.'}</b> Service falls behind by ${fmt(startDelay)}/14,985 of a tick. The ideal finish has room for ${fmt(credit)}/14,985.${over?' The second marker is beyond the chart.':''} <br> Last service starts at ${fmt(x)}/14,985 ticks. Round up and add 994 to obtain <b>${phrase(finish)}</b>.`)
 const full=finish.toString().length
 el('out').classList.toggle('long',full>13)
 put('out',card('Earliest finish',phrase(finish),fmt(k)+' total slots',true)+
    card('Unlimited slots',phrase(ideal),phrase(z.N,'read'))+
    card('Extra time',phrase(lost),z.trials.length+' arithmetic '+(z.trials.length===1?'candidate':'candidates')))
}
function changes(k){
  const p=limits(k)
  if(p===null){
    put('cutoffs',`<p><b class="yes">Every burst ties at ${fmt(k)} slots.</b> The link can remain busy from the first packet onward.</p>`)
    return
  }
  const c=(label,n)=>`<button data-pair="${k},${n}">${label} <b>${fmt(n)} reads</b></button>`
  put('cutoffs',`<p><b>${fmt(k)} total slots</b></p><div class="picks">${c('First delay',p.bubble)}${c('First lost tick',p.first)}${c('Last tie',p.last)}</div>`)
}
function map(at){
  const xi=i=>134+16*i
  const y=span[at]
  let art=txt(17,30,'Reads')+txt(17,67,'Service lag')+txt(17,105,'Tick penalty')+
      rect(xi(at)-8,41,16,74,'#94a7ba',4)
  span.forEach(({N,startDelay,lost},i)=>{
    if(i%5===0)art+=txt(xi(i),30,abr(N),'middle',i===at?color.white:'')
    art+=rect(xi(i)-6,49,12,26,startDelay?'#de9947':'#307e79',2)+
      rect(xi(i)-6,85,12,23,lost?'#ecb468':'#429e93',2)+
      txt(xi(i),102,lost?'+':'·','middle',lost?'#482b07':'#cceae6')
  })
  art+=dot(21,143,5,color.teal)+txt(33,148,'On time')+
   dot(132,143,5,color.warm)+txt(145,148,'Behind')+
   txt(774,148,'The outline marks the selected length','end')
  put('map',box(814,166,'Delay and penalty over forty-one neighboring lengths',art))
  el('map').querySelector('svg').onclick=e=>{
    const r=e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-r.left)*814/r.width
    if(x>=126&&x<782)select(Math.round((x-134)/16))
  }
  put('here',`<b>${phrase(y.N,'read')}</b> · delay ${frac(y.startDelay)} ticks · <span class="${cls(y.lost)}">${y.lost?phrase(y.lost)+' lost':'same finish'}</span>`)
  const start=Math.max(0,Math.min(34,at-3))
  put('detail',list(span.slice(start,start+7).map(a=>`<tr class="${a===y?'picked':''}"><th>${fmt(a.N)}</th><td>${frac(a.startDelay)}</td><td>${frac(a.credit)}</td><td>${fmt(a.ideal)}</td><td>${fmt(a.finish)}</td><td class="${cls(a.lost)}">${fmt(a.lost)}</td></tr>`)))
}
function moves(z){
  const {best,trials,N,k,n,ideal,x}=z
  say('path',`${phrase(N,'read')} · ${phrase(k,'slot')} · ${phrase(best.j,'jump')} plus ${phrase(best.tail,'single advance')}.`)
  let rows=best.groups.map(([b,c])=>`<tr><th>${fmt(b)}</th><td>${fmt(c)}</td><td>${fmt(k+b)}</td><td>${phrase(charge(b))}</td></tr>`)
  if(best.tail)rows.push(`<tr><th>Link</th><td>${fmt(best.tail)}</td><td>1</td><td>2,032 / 14,985 tick</td></tr>`)
  if(!rows.length)rows.push('<tr><th>First read</th><td>1</td><td>0</td><td>0 ticks</td></tr>')
  put('moves',list(rows))
  put('sum',`This path advances exactly ${fmt(n)} positions from packet zero. It requires at least <b>${fmt(x)} service units</b>. The optimal calendar attains this bound.`)
  put('sample',list(trials.map(t=>`<tr class="${best===t?'picked':''}"><th>${t.band<0?'Link':fmt(bands[t.band][0])}</th><td>${fmt(t.j)}</td>${t.groups?`<td>${fmt(up(t.x)+d-ideal)}</td><td>${fmt(x-t.x)}</td>`:'<td colspan="2">Exceeds length</td>'}</tr>`)))
}
function select(at){
  const z=span[at];chosen=z
  el('k').value=String(z.k);el('amount').value=String(z.N)
  el('look').value=at
  el('less').disabled=z.N===1n;el('prev').disabled=span[0].N===1n
  say('error','')
  document.querySelectorAll('.presets button').forEach(q=>q.setAttribute('aria-pressed',q.dataset.pair===z.k+','+z.N))
  ruler(z);map(at);changes(z.k);moves(z)
}
function start(k,N){
  try{
    const a=calculate(k,N),base=a.N<=21n?1n:a.N-20n
    span=rng(41).map(i=>calculate(a.k,base+BigInt(i)))
    select(Number(a.N-base))
  }catch(e){say('error',e.message+' The last valid result is shown below.')}
}
document.addEventListener('click',e=>{
 const q=e.target.closest('button[data-pair]')
 if(q)start(...q.dataset.pair.split(','))
})
el('inputs').onsubmit=e=>{e.preventDefault();start(read('k'),read('amount'))}
el('look').oninput=()=>select(+val('look'))
el('prev').onclick=()=>start(chosen.k,chosen.N>41n?chosen.N-41n:1n)
el('next').onclick=()=>start(chosen.k,chosen.N+41n)
el('more').onclick=()=>start(chosen.k,chosen.N+1n)
el('less').onclick=()=>start(chosen.k,chosen.N-1n)
el('extra').onclick=()=>start(chosen.k+1n,chosen.N)
start(7337,7368)
