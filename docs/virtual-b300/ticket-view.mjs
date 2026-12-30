// Independent of measurements. Combinadic indices use a zero-based rank in
// colexicographic order. Only the requests vary in this diagnostic.
const id=name=>document.getElementById('ticket'+name)
const fmt=n=>n.toLocaleString('en-US')
const need=(test,msg)=>{if(!test)throw Error(msg)}
export function choose(n,k){
  if(k<0||n<k)return 0
  let b=1
  for(let j=1;j<=k;j++){
    b=b*(n-j+1)/j
    need(Number.isSafeInteger(b),'Subset count overflow')
  }
  return b
}
export function subset(eligible,index){
  need(Number.isInteger(index)&&index>=0&&index<choose(eligible.length,6),'Subset index')
  const result=[]
  let n=eligible.length-1
  for(let k=6;k>0;k--){
    while(choose(n,k)>index)n--
    result.push(eligible[n]);index-=choose(n,k);n--
  }
  return result.reverse()
}
export function race(run,delta,index=0){
  const {claims,grid:n,tiles}=run
  need(n===74&&tiles===80&&claims.length===tiles&&[0,1].includes(delta),'Unexpected cluster topology')
  const first=Array(n)
  for(const [worker,tick]of claims)if(first[worker]===undefined)first[worker]=tick
  need(first.filter(Number.isSafeInteger).length===n,'Unobserved worker')
  const ids=first.map((_,i)=>i)
  const order=times=>ids.slice().sort((i,j)=>times[i]-times[j]||i-j).slice(0,6)
  const base=order(first)
  need(base.every((j,i)=>j===claims[i][0]),'Unexpected grant order')
  // Test each worker with its earliest request and all others latest.
  const eligible=ids.filter(j=>order(first.map((t,i)=>t+(i===j?-delta:delta))).includes(j))
  const total=choose(eligible.length,6)
  const winners=subset(eligible,index)
  const shifted=first.map((t,i)=>t+(winners.includes(i)?-delta:delta))
  const actual=order(shifted)
  need(winners.every(j=>actual.includes(j)),'No witness for this subset')
  return {eligible,first,base,total,winners,shifted,actual}
}
function draw({first,winners,eligible,shifted}){
  const a=Math.min(...first,...shifted),b=Math.max(...first,...shifted)
  const x=j=>54+590*j/73,y=t=>149-122*(t-a)/Math.max(1,b-a)
  let svg='<title id="ticketGraphTitle">First requests by cluster. The six winners are '+winners.join(', ')+'.</title>'
  for(let t=a;t<=b;t++){
    if(b-a>=8&&(t-a)%2&&t!==b)continue
    svg+='<path d="M46 '+y(t)+' H654"/><text x="38" y="'+(y(t)+4)+'" text-anchor="end">'+fmt(t)+'</text>'
  }
  for(const j of [0,10,20,30,40,50,60,73])svg+='<text x="'+x(j)+'" y="173" text-anchor="middle">'+j+'</text>'
  for(const [j,t]of first.entries()){
    const on=winners.includes(j)
    svg+='<g><title>Cluster '+j+' · tick '+t+(t===shifted[j]?'':' → '+shifted[j])+(on?' · winner':'')+'</title>'
    if(t!==shifted[j])svg+='<line x1="'+x(j)+'" x2="'+x(j)+'" y1="'+y(t)+'" y2="'+y(shifted[j])+'"/><circle class="prior" cx="'+x(j)+'" cy="'+y(t)+'" r="2"/>'
    svg+='<circle class="'+(on?'win':eligible.includes(j)?'can':'ordinary')+'" cx="'+x(j)+'" cy="'+y(shifted[j])+'" r="'+(on?3.8:3.1)+'"/></g>'
  }
  id('Graph').innerHTML=svg
}
export function ticketView(request){
  const modes=[...id('Modes').querySelectorAll('button')]
  const shifts=[...id('Shift').querySelectorAll('button')]
  const cache=new Map()
  let mode='stream',delta=0,index=0,loaded=false,manual=false
  const active=(btns,j)=>btns.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)))
  function show(){
    active(modes,mode==='stream'?0:1);active(shifts,delta)
    const r=cache.get(mode)
    id('Figures').hidden=!r
    if(!r){
      id('Status').textContent='Replaying the grid…'
      request(mode)
      return
    }
    const a=race(r,delta,index)
    id('Status').textContent='Original run · '+fmt(r.ticks)+' ticks'
    id('Eligible').textContent=fmt(a.eligible.length)+' of 74'
    id('Count').textContent=fmt(a.total)
    id('Winners').textContent=a.actual.join(', ')
    id('Index').max=String(a.total)
    id('Index').value=String(index+1)
    id('Index').disabled=!delta
    id('Prev').disabled=!index
    id('Next').disabled=index===a.total-1
    id('Last').disabled=index===a.total-1
    id('Base').textContent=(mode==='stream'?'Streaming':'Local')+' · The first six requests arrive at tick '+fmt(Math.min(...a.first))+'. The original winners are '+a.base.join(', ')+'.'
    id('Explanation').textContent=delta?'This example advances the chosen six requests by one tick and delays all the others by one. Ties still go to the lower cluster ID. The predicted kernel time is unchanged on this page because this check stops at assignment.':
      'The request times come from the running model. Turn on ±1 tick to see which other groups can win all six tiles.'
    draw(a)
  }
  function change(i){index=i;show()}
  modes.forEach((b,i)=>{b.disabled=false;b.onclick=()=>{manual=true;mode=i?'local':'stream';change(0)}})
  shifts.forEach((b,i)=>{b.disabled=false;b.onclick=()=>{delta=i;change(0)}})
  id('Index').onchange=e=>change(Math.min(+id('Index').max,Math.max(1,Math.floor(Number(e.target.value)||1)))-1)
  id('Prev').onclick=()=>change(Math.max(0,index-1))
  id('Next').onclick=()=>change(Math.min(index+1,+id('Index').max-1))
  id('Last').onclick=()=>change(+id('Index').max-1)
  return {
    receive(data,primary=false){
      const [r]=data.filter(a=>a.claims&&a.tiles>a.grid)
      need(r,'Missing dynamic grid')
      cache.set(r.mode,r)
      if(primary&&!manual&&mode!==r.mode){mode=r.mode;index=0}
      if(r.mode===mode||!loaded){loaded=true;show()}
    },
    failed(e){id('Status').textContent=String(e)}
  }
}
