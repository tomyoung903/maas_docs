import {C,names,reference,unpack,replay} from './packets.mjs'
const $=k=>document.getElementById(k)
const text=(k,v)=>{$(k).textContent=v}
const html=(k,v)=>{$(k).innerHTML=v}
const fmt=(x,d=0)=>x.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const us=n=>fmt(n/1000,3)+' µs'
const signed=x=>(x<0?'−':x>0?'+':'')+fmt(Math.abs(x))
const line=(k,v)=>'<dt>'+k+'</dt><dd>'+v+'</dd>'
const card=(k,v,extra,tone)=>'<div>'+k+'<b class="'+tone+'">'+v+'</b>'+extra+'</div>'
const fetchOk=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Could not open '+url);return r}
const tape=async ()=>{
  const r=await fetchOk('packets.bin')
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return await unpack(new Uint8Array(data))
}

function draw(t,b){
  const sx=i=>46+500*i/(t.g-1)
  const sy=n=>204-180*n/C
  const points=[]
  for(let j=0;j<t.g;j+=37)points.push(sx(j).toFixed(2)+','+sy(b.usedByGrant[j]).toFixed(2))
  points.push('546,'+sy(b.used))
  const grid=[0,C/4,C/2,C*3/4,C].map(n=>'<path d="M46 '+sy(n)+' H546" stroke="#30363d"/><text x="40" y="'+(sy(n)+4)+'" text-anchor="end">'+fmt(n/1048576,n===C?1:0)+'</text>').join('')
  html('drawing','<svg role="img" aria-label="Occupied cache in MiB across memory grants. The reference reaches 126.5 MiB then runs at capacity." viewBox="0 0 560 232">'+
    '<text x="46" y="11">Occupied MiB · reference</text>'+grid+
    '<path class="shade" d="M46 204 L'+points.join(' ')+' L546 204Z"/><polyline class="outline" points="'+points.join(' ')+'"/>'+
    '<line id="selectedCap" class="target" x1="46" x2="546"/><line id="pin" y1="18" y2="204" stroke="#e6edf3"/><circle id="mark" r="4.2" stroke="#0d1117" stroke-width="1.5" fill="#e6edf3"/>'+
    '<text x="46" y="225">1</text><text x="296" text-anchor="middle" y="225">Memory grant</text><text x="546" text-anchor="end" y="225">37,601</text></svg>')
  return (g,cap)=>{
    const y=sy(b.usedByGrant[g]),x=sx(g)
    $('pin').setAttribute('x1',x);$('pin').setAttribute('x2',x)
    $('mark').setAttribute('cx',x);$('mark').setAttribute('cy',y)
    const c=$('selectedCap')
    c.setAttribute('y1',sy(cap));c.setAttribute('y2',sy(cap))
    c.style.display=cap>C?'none':''
  }
}
function start(t,b,records){
  let sample,cursor=0
  const move=draw(t,b),words=t.words
  const rows=Object.entries(records).sort(([a],[b])=>Number(a)-Number(b))
  if(!records[C]||records[C].head[0]!==t.ticks||records[C].head[1]!==t.ns)throw Error('Wrong rerun records')
  html('reruns',rows.map(([id,r])=>{
    const mismatch=r.first?fmt(r.first[0]):'None'
    return '<tr data-row="'+id+'"><td><button type="button" data-cap="'+id+'">'+fmt(+id)+'</button></td><td>'+fmt(r.cache[9])+'</td><td>'+fmt(r.cache[4])+'</td><td>'+mismatch+'</td><td>'+fmt(r.different)+'</td><td>'+fmt(r.head[0])+'</td><td>'+us(r.head[1])+'</td></tr>'
  }).join(''))
  function show(g){
    cursor=Math.max(0,Math.min(g,t.g-1))
    $('cursor').value=String(cursor+1)
    const pos=t.offsets[cursor],event=words[pos],start=t.starts[cursor],end=t.starts[cursor+1]
    const m=sample.change?.group===cursor,alt=sample.valid||cursor<sample.group||m
    move(cursor,sample.capacity)
    text('grantName','Memory grant '+fmt(cursor+1))
    const due=words[pos+3],tick=words[pos+1]
    html('grant',line('Instruction index',fmt(event))+line('Issue tick',fmt(tick))+line('Local service ends',fmt(words[pos+2]))+
       line('Reference finish',fmt(due))+line('Selected finish',m?'<b class="orange">'+fmt(sample.change.done)+'</b>':alt?fmt(due):'Unknown')+
       line('Packets here',fmt(end-start))+line('Resident bytes',fmt(b.usedByGrant[cursor]))+
       line('Reads to date',fmt(b.readsByGrant[cursor]))+line('Writes to date',fmt(b.writeByGrant[cursor]))+
       line('Evictions to date',fmt(b.evictByGrant[cursor])))
    const label=m?'This is the first changed completion.':sample.first?.group===cursor?'This is the first different eviction.':alt?'Both finish this instruction together.':'The replay has already stopped.'
    text('changeNote',label+' Totals show the reference.')
    let table=''
    for(let i=start;i<end;i++){
      const packet=words[pos+5+i-start],tag=packet&3,w=(packet>>>2)&255
      const changed=alt&&b.counts[i]!==sample.counts[i]
      const row=changed?' class="focus"':''
      table+='<tr'+row+'><td>'+fmt(i)+'</td><td>'+names[tag]+'</td><td>'+(w?'Write':'Read')+'</td><td>'+[512,64,256,512][tag]+'</td><td>'+b.counts[i]+'</td><td>'+(alt?sample.counts[i]:'—')+'</td></tr>'
    }
    html('packets',table)
    const tr=$('packets').querySelector('.focus')
    $('showPackets').scrollTop=tr?Math.max(0,tr.offsetTop-62):0
  }
  function pick(cap){
    const a=cap===C?b:replay(t,cap,b,true)
    const record=records[cap],v=a.first,m=a.change
    if(record&&JSON.stringify(record.first)!==JSON.stringify(m?[m.event,m.t,m.due,m.done]:null))throw Error('Disagreement with full rerun')
    if(a.valid!==(C<=cap&&cap<C+512)||!!v!==(cap<C||cap>=C+64))throw Error('Disagreement with all-capacity proof')
    $('budget').value=cap;sample=a
    for(const el of document.querySelectorAll('[data-cap]'))el.setAttribute('aria-pressed',String(Number(el.dataset.cap)===cap))
    for(const tr of document.querySelectorAll('[data-row]'))tr.classList.toggle('focus',Number(tr.dataset.row)===cap)
    const x=(cap-C+512)/1536
    $('needle').hidden=x<0||x>1
    $('needle').style.left=(Math.max(0,Math.min(1,x))*100)+'%'
    text('selection',fmt(cap)+' bytes · '+(cap===C?'Reference':signed(cap-C)+(Math.abs(cap-C)===1?' byte':' bytes')+' from reference')+(x<0||x>1?' · outside the zoom above':''))
    html('cards',card('First different eviction',v?'Packet '+fmt(v.k):'None',v?v.reference+' → '+v.actual+' victims':'All '+fmt(t.n)+' requests match',v?'blue':'teal')+
      card('First changed completion',m?'Index '+fmt(m.event):'None',m?fmt(m.due)+' → '+fmt(m.done)+' ticks':'All '+fmt(t.g)+' memory grants match',m?'orange':'teal')+
      card('Kernel finish',record?us(record.head[1]):a.valid?us(t.ns):'Unknown',record?'Complete Lean rerun':a.valid?'All completions agree':'Needs a full rerun',record||a.valid?'purple':'orange'))
    let words=a.valid?'All grants finish as in the reference. '+fmt(a.evictions)+' packets leave and '+fmt(a.write)+' dirty bytes are written back.':
     'The first '+fmt(a.group)+' memory grants agree. At instruction '+fmt(m.event)+', completion moves by '+signed(m.done-m.due)+' tick'+(Math.abs(m.done-m.due)===1?'':'s')+'.'
    if(record&&!a.valid)words+=record.head[0]===t.ticks?' The independent full rerun still finishes at tick '+fmt(t.ticks)+'.':' The complete rerun shifts the kernel end by '+signed(record.head[0]-t.ticks)+' ticks.'
    if(!record&&!a.valid)words+=' Later requests could change, so the replay stops here.'
    text('verdict',words)
    text('comment',v?'The first eviction difference involves a '+v.size+'-byte '+names[v.tag]+' packet at instruction '+fmt(v.event)+'. Select a jump below to inspect that grant.':'Every packet has the same victim count. The cache follows the same replacement order.')
    $('evict').disabled=!v;$('move').disabled=!m
    show(v?.group??cursor)
  }
  function choose(value){
    try{pick(value)}catch(e){$('live').hidden=true;$('inspect').hidden=true;$('loading').hidden=false;text('loading',e.message)}
  }
  for(const el of document.querySelectorAll('[data-cap]'))el.onclick=()=>choose(Number(el.dataset.cap))
  $('choose').onsubmit=e=>{e.preventDefault();choose($('budget').valueAsNumber)}
  $('cursor').oninput=()=>show($('cursor').valueAsNumber-1)
  $('evict').onclick=()=>show(sample.first.group)
  $('move').onclick=()=>show(sample.change.group)
  $('last').onclick=()=>show(t.g-1)
  const svg=$('drawing').firstElementChild
  function point(e){
    const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
    show(Math.round((x-46)/500*(t.g-1)))
  }
  svg.onpointerdown=e=>{if(e.button===0)point(e)}
  svg.onpointermove=e=>{if(e.buttons===1)point(e)}
  $('loading').hidden=true;$('live').hidden=false;$('inspect').hidden=false
  choose(C-1)
}
const links=[...document.querySelectorAll('.rail a[href^="#"]')]
function active(){
  const target=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=90).at(-1)||links[0]
  for(const a of links)if(a===target)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
window.addEventListener('scroll',active,{passive:true})
active()
Promise.all([tape(),fetchOk('margins.json').then(r=>r.json())]).then(async ([t,rr])=>start(t,await reference(t),rr)).catch(e=>text('loading','Unable to verify the replay. '+e.message))
