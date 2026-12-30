import {grants,limits} from './issue-clock.mjs'
const q=id=>document.getElementById('sl'+id)
function strip(label,result){
  const {issued,finish}=result
  const start=q('Window').value==='begin'?0:Math.max(0,finish-15)
  const title=q(label+'Head')
  title.textContent=finish.toLocaleString('en-US')+' ticks'
  const target=q(label),items=[]
  const list=new Map(issued.map(x=>[x.t,x]))
  const desc=[]
  for(let t=start;t<start+16;t++){
    const item=list.get(t)
    const el=document.createElement('span')
    const tick=document.createElement('small')
    tick.textContent=String(t)
    let text='Idle'
    if(item){
      const {op,id,pc}=item
      const warp=id?'B':'A'
      el.className=op==='mul'?'sl-'+warp:'sl-clock'
      el.textContent=op==='mul'?warp:op==='open'?'↑':'↓'
      text='Warp '+warp+' · '+(op==='mul'?'multiply '+(pc+1):op==='open'?'opening clock':'first closing clock')
    }else el.textContent='·'
    el.title='Tick '+t+' · '+text
    desc.push(el.title)
    el.append(tick)
    items.push(el)
  }
  target.replaceChildren(...items)
  target.setAttribute('aria-label',desc.join('. '))
}
function drawBands(){
  const owners=Number(q('Owner').value),r=Number(q('Noise').value)
  const {bands,intersection}=limits(owners,r)
  q('Radius').textContent='±'+r+' ticks'
  for(const [j,x]of bands.entries()){
    const a=q('Bar'+j)
    a.style.left=100*x.lo/1536+'%'
    a.style.width=100*(x.hi-x.lo)/1536+'%'
    q('Limits'+j).textContent=x.lo===x.hi?x.lo+' ticks':x.lo.toLocaleString('en-US')+'–'+x.hi.toLocaleString('en-US')+' ticks'
  }
  q('Result').textContent=owners===1?
    'Both predict an increase of 512 ticks. One warp cannot distinguish the rules, even with exact clock reads.':
    !intersection?'The intervals are disjoint. A reading can agree with at most one rule. It may also reject both.':
    intersection===1?'The intervals touch at 768 ticks. Both rules can explain that reading.':
    'The intervals overlap from '+bands[1].lo+' to '+bands[0].hi+' ticks. A difference in this range cannot settle the question.'
}
function draw(){
  const owners=Number(q('Owner').value),length=Number(q('N').value)
  const a=grants(length,owners,1),b=grants(length,owners,2)
  strip('First',a);strip('Second',b)
  q('Summary').textContent=(owners===1?'One warp waits two ticks between multiplies, so both rules produce the same schedule.':
    'Warp B can fill the gap between two multiplies from A only under the one-tick rule.')+
    ' The first closing reads are '+(b.finish-a.finish).toLocaleString('en-US')+' ticks apart.'
  drawBands()
}
for(const id of ['Owner','N','Window'])q(id).addEventListener('change',draw)
q('Noise').addEventListener('input',drawBands)
for(const button of q('Cases').querySelectorAll('button')){
  button.addEventListener('click',()=>{
    if(button.dataset.ticks!=='0')q('Owner').value='2'
    q('Noise').value=button.dataset.ticks
    draw()
  })
}
draw()
