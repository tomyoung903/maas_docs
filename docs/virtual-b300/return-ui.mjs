import {readPair,evaluatePair} from './return-pair.mjs'
const el=id=>document.getElementById(id)
function make(p,tag,value,cls){
  const n=document.createElement(tag)
  if(value!=null)n.textContent=value
  if(cls)n.className=cls
  p.append(n)
  return n
}
const num=n=>n.toLocaleString('en-US'),us=ns=>(ns/1000).toFixed(3)+' µs'
const pc=x=>(x*100).toFixed(7)+'%'
function showTimeline(dest,r,i,max){
  const caption=make(dest,'div',null,'return-caption')
  const label=i?'1,024 rows':'64 rows'
  make(caption,'span',label+' · '+(i?'3 waves':'1 wave'))
  make(caption,'b',us(r.ns)+' · '+num(r.ticks)+' ticks')
  const time=make(dest,'div',null,'return-track')
  time.setAttribute('role','img')
  const details=[]
  for(const [z,w] of r.waves.entries()){
    const line=make(time,'div')
    line.style.left=pc(w.start/max)
    line.style.width=pc(w.ticks/max)
    for(const b of w.bars){
      const part=make(line,'i',null,'ret-'+b.kind)
      part.style.left=pc(b.open/w.ticks)
      part.style.width=pc((b.close-b.open)/w.ticks)
    }
    const at=make(line,'i',null,'ret-ready')
    at.style.left=pc(w.availability/w.ticks)
    const label='Wave '+(z+1)+' takes '+num(w.ticks)+' ticks. Last read available at tick '+num(w.start+w.availability)+'. First write issued at tick '+num(w.start+w.firstStore)+'.'
    line.title=label
    details.push(label)
  }
  time.setAttribute('aria-label',label+'. '+details.join(' '))
  const foot=make(dest,'div',null,'return-foot')
  make(foot,'span',i?r.waves.map(x=>num(x.ticks)).join(' + ')+' ticks':'Last read available at tick '+num(r.waves[0].availability))
  make(foot,'span',num(r.waves.reduce((sum,w)=>sum+w.bytes,0)/1048576)+' MiB transferred')
}
async function read(url){
  const res=await fetch('./'+url)
  if(!res.ok)throw Error('Unable to load '+url)
  return res.text()
}
function median(row){
  const values=[...row.samples].sort((a,b)=>a-b)
  if(values.length!==31||!values.every(Number.isSafeInteger))throw Error('Missing measurements')
  return values[15]
}
async function init(){
  const body=el('returnBody'),status=el('returnStatus'),fail=el('returnFail')
  const buttons=[...el('returnControls').querySelectorAll('[data-lag]')]
  function warn(e){
    body.hidden=true
    status.textContent='Replay unavailable'
    fail.hidden=false
    fail.textContent=e.message+' The offline replay below also works on a CPU.'
  }
  try{
    const pair=readPair(await read('multiply.txt'))
    const zero=evaluatePair(pair,0)
    const data=JSON.parse(await read('multiply-observations.json'))
    const measured=median(data[1])-median(data[0])
    function draw(delay){
      try{
        const result=delay?evaluatePair(pair,delay):zero
        const [small,large]=result
        const dest=el('returnChart')
        dest.replaceChildren()
        const scale=Math.max(small.ticks,large.ticks)
        result.forEach((r,i)=>showTimeline(dest,r,i,scale))
        const rise=large.ns-small.ns
        el('returnDelta').textContent=us(rise)
        el('returnMeasured').textContent=us(measured)
        el('returnExcess').textContent=us(rise-measured)
        const change=large.waves.map((w,j)=>w.ticks-zero[1].waves[j].ticks)
        const delta=small.ticks-zero[0].ticks
        const text=delay===0?'With no extra delay, the two full waves take the same time. The third has just 544 blocks, so it finishes earlier.':
          'Compared with the original schedule, the short input takes '+num(delta)+' more ticks. The three waves of the long input add '+change.map(num).join(', ')+' ticks, respectively.'
        el('returnFinding').textContent=text
        status.textContent=delay?num(delay)+' extra ticks per read':'No extra read delay'
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.lag)===delay)))
        fail.hidden=true
        body.hidden=false
      }catch(e){warn(e)}
    }
    for(const b of buttons){
      b.disabled=false
      b.addEventListener('click',()=>draw(Number(b.dataset.lag)))
    }
    draw(0)
  }catch(e){warn(e)}
}
if('IntersectionObserver'in window){
  const obs=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){obs.disconnect();init()}
  },{rootMargin:'700px'})
  obs.observe(el('returnTitle'))
}else init()
