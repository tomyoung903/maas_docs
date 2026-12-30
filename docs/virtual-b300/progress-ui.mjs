import {admit,graph,execute} from './progress.mjs'
const el=id=>document.getElementById('pg'+id)
const num=n=>n.toLocaleString('en-US')
const put=(id,s)=>{el(id).textContent=s}
const make=(kind,cls,txt='')=>{const e=document.createElement(kind);e.className=cls;e.textContent=txt;return e}
const n=id=>Number(el(id).value)
let source,seed=1001
function render(){
  if(!source)return
  const k=n('K')
  const select=el('Hold')
  if(n('Hold')>=k)select.value=k-1
  for(const item of select.options)item.hidden=item.disabled=Number(item.value)>=k
  const hold=n('Hold'),p=source.rows.find(x=>x.k===k)
  const q=execute(graph(p,hold),el('Order').value,seed)
  const last=k-1
  put('State',q.missing?'Stalled':'Complete')
  el('State').classList.toggle('pg-stop',q.missing>0)
  const chain=el('Chain')
  chain.replaceChildren()
  chain.classList.toggle('pg-stop',hold>=0)
  for(const label of (hold>=0?['Deliver '+last+' → '+hold,'Publish at '+hold,'Resume at '+hold,'Deliver '+last+' → '+hold]:['Deliver packets','Publish result','Resume work'])){
    if(chain.firstChild)chain.append(make('b','','→'))
    chain.append(make('span','',label))
  }
  put('Done',num(q.moves)+' / '+num(p.events));put('Left',num(q.missing))
  const rows=el('Rows')
  rows.replaceChildren()
  for(let i=0;i<k;i++){
    const line=make('div','pg-row')
    const bar=make('div','pg-stripe'),fill=make('div','pg-fill')
    fill.style.width=(100*q.issued[i]/q.total[i])+'%'
    bar.append(fill)
    line.append(make('span','','Block '+i),bar,make('span','',num(q.issued[i])+' / '+num(q.total[i])))
    rows.append(line)
  }
  let text
  if(hold<0)text='All '+num(p.issues)+' instructions, '+k*k+' packets, '+k+' local releases, '+k+' publications and one cluster join complete.'
  else{
    const left=q.total[hold]-q.issued[hold]
    text='Block '+hold+' cannot resume. Its '+num(left)+' remaining instructions, one packet and one publication are all waiting.'
  }
  if(el('Order').value==='random')text+=' Order '+seed+'.'
  put('Note',text)
}
function place(){
  const m=n('Groups'),k=n('Width')
  el('Slots').max=m*k
  const c=n('Slots'),need=m*(k-1)+1
  put('C',c)
  const gallery=el('Gallery')
  gallery.replaceChildren()
  for(const spread of [false,true]){
    const q=admit(m,k,c,spread)
    const panel=make('div','pg-pool'+(q.finish?'':' pg-stop'))
    panel.append(make('strong','',spread?'Spread out':'Fill one first'))
    for(const count of q.snapshot){
      const row=make('div','pg-slots')
      row.setAttribute('aria-label',count+' of '+k+' slots occupied')
      for(let j=0;j<k;j++)row.append(make('span',j<count?'pg-occupied':''))
      panel.append(row)
    }
    panel.append(make('b','',q.finish?'All finish':'Stalled'))
    gallery.append(panel)
  }
  put('Space',c<k?'Even a single cluster needs '+k+' slots. Both orders stall.':c<need?'Filling one cluster first works. Spreading the same '+c+' slots across the clusters stalls. Every order works at '+need+' slots.':'All admission orders are safe, starting at '+need+' slots.')
}
const click=(id,f)=>el(id).addEventListener('click',f)
const hold=i=>{el('Hold').value=i;render()}
const set=x=>{el('Slots').value=x;place()}
click('Min',()=>set(n('Width')))
click('Good',()=>set(n('Groups')*(n('Width')-1)+1))
click('Bad',()=>set(n('Groups')*(n('Width')-1)))
click('Free',()=>hold(-1))
click('First',()=>hold(0))
click('Tail',()=>hold(n('K')-1))
click('Next',()=>{seed++;el('Order').value='random';render()})
for(const id of ['K','Hold','Order'])el(id).addEventListener('change',render)
for(const id of ['Groups','Width','Slots'])el(id).addEventListener('input',place)
place()
try{
  const r=await fetch(new URL('./progress-cluster.json',import.meta.url))
  if(!r.ok)throw Error()
  source=await r.json()
  render()
}catch{
  put('State','Replay unavailable')
  put('Note','The cluster paths could not be verified. The offline replay includes the same experiment.')
}
