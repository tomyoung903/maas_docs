import {bound,intervals,median,summary,worst,unpaid} from "./schedule.mjs"
const el=id=>document.getElementById(id)
const put=(id,s)=>el(id).textContent=s
const num=n=>n.toLocaleString("en-US",{maximumFractionDigits:2})
const pct=x=>(x*100).toFixed(2)+"%"
function node(tag,cls,content){
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(content!==undefined)e.textContent=content
  return e
}
function select(id,sizes,initial,fn){
  const menu=el(id)
  for(const t of sizes)menu.add(new Option(num(t),String(t)))
  menu.onchange=()=>fn(+menu.value)
  const set=t=>{menu.value=String(t);fn(t)}
  set(initial)
  return set
}
function schedule(data){
  let worker=null,current
  const reports=new Map()
  function stop(){
    worker?.terminate();worker=null
    put("optRun","Verify all grants")
  }
  function fail(msg){stop();put("optOutcome",msg)}
  function run(){
    if(worker){stop();put("optOutcome","Replay stopped.");return}
    const n=current
    try{
      const w=new Worker(new URL("./schedule-worker.mjs",import.meta.url),{type:"module"})
      worker=w
      w.onmessage=({data:r})=>{
        if(worker!==w)return
        if(r.error){fail(r.error);return}
        const x=r.result, [finish,reuse]=data.proof[n],z=bound(n)
        if(r.n!==n||x.first!==103||x.end!==finish||finish!==z.ticks||x.volume!==z.bytes||x.issued!==z.grants||x.reused!==reuse||x.exits!==n){
          fail("The replay differs from the saved certificate.");return
        }
        const line="Verified "+num(x.issued)+" grants and "+num(reuse)+" block replacements. The link stayed busy from tick 103 to tick "+num(x.end)+"."
        reports.set(n,line);stop()
        put("optStatus","Verified locally");put("optOutcome",line)
      }
      w.onerror=e=>{if(w===worker)fail(e.message||"Replay unavailable")}
      put("optRun","Stop replay")
      put("optOutcome","Expanding the proposal across 148 SMs…")
      w.postMessage(n)
    }catch(err){fail(err.message)}
  }
  function show(n){
    stop();current=n
    const z=bound(n),s=data.grid.find(v=>v[0]==="swiglu"&&v[1]===n)
    if(!s||s[5]!==z.ticks||s[2]!==z.issue||s[6]!==z.issue-z.ticks)throw Error("Incomplete schedule")
    put("optStatus",reports.has(n)?"Verified locally":"Recorded schedule")
    const saved=s[4]-z.ticks,max=Math.max(s[4],z.issue)
    const bars=el("optBars")
    bars.replaceChildren()
    for(const [name,value,cls]of [["FlashInfer by age",s[4],"age"],["vLLM lower bound",z.issue,"cost"],["FlashInfer optimum",z.ticks,"hit"]]){
      const line=node("div","opt-line "+cls),rail=node("div","opt-rail")
      const bar=node("i"),mark=node("b")
      bar.style.width=(100*value/max)+"%";mark.style.left=(100*z.ticks/max)+"%"
      rail.append(bar,mark);line.append(node("span",null,name),rail,node("strong",null,num(value)));bars.append(line)
    }
    put("optLead","Changing grant order saves "+num(saved)+" ticks ("+pct(saved/s[4])+"). The new schedule finishes "+num(s[6])+" ticks before the vLLM lower bound.")
    put("optWork",num(z.grants)+" grants · "+num(z.bytes)+" bytes")
    put("optOutcome",reports.get(n)||"Verify the proposal on your CPU. The checker reads the instructions and grant times only.")
  }
  const choose=select("optRows",data.samples.map(x=>x.t),736,show)
  el("optBig").onclick=()=>choose(8080)
  el("optClosest").onclick=()=>choose(736)
  el("optRun").onclick=run
  el("optReady").hidden=false
}
function graph(s,j){
  const {same,other}=intervals(s)
  const peak=s.t*24576*1000/7672320
  const values=[...same.flat(),...other.flat(),peak]
  const min=Math.min(...values),max=Math.max(...values)
  const size=max-min||100
  const step=[1,2,2.5,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000].find(a=>a*5>=size)||10000
  const lo=Math.max(0,Math.floor((min-size*.06)/step)*step),hi=Math.ceil((max+size*.06)/step)*step
  const x=i=>75+i*109,y=v=>244-211*(v-lo)/(hi-lo)
  const chart=el("seqPlot")
  chart.replaceChildren()
  function add(tag,attrs,label){
    const e=document.createElementNS(chart.namespaceURI,tag)
    for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v))
    if(label!=null)e.textContent=label
    chart.append(e)
    return e
  }
  add("rect",{x:x(j)-18,y:24,width:36,height:220,fill:"#e9eeeb",rx:4})
  add("text",{x:61,y:15,"text-anchor":"end"},"ns")
  for(let t=lo;t<=hi;t+=step){
    add("line",{x1:69,x2:640,y1:y(t),y2:y(t),stroke:"#d4ded8"})
    add("text",{x:61,y:y(t)+5,"text-anchor":"end"},num(t))
  }
  for(let k=0;k<6;k++)add("text",{x:x(k),y:268,"text-anchor":"middle","font-weight":k===j?700:400},k+1)
  add("line",{x1:69,x2:640,y1:y(peak),y2:y(peak),stroke:"#405554","stroke-dasharray":"6 4","stroke-width":1.5})
  for(const [list,color]of [[other,"#ac531b"],[same,"#006a62"]]){
    const line=(v,thin)=>add("polyline",{points:v.map((t,i)=>x(i)+","+y(t)).join(" "),stroke:color,opacity:thin ? 0.24 : 1,"stroke-width":thin?1:2.8,fill:"none","stroke-linejoin":"round"})
    for(const v of list)line(v,true)
    const med=[0,1,2,3,4,5].map(k=>median(list.map(q=>q[k])))
    line(med,false)
    for(const [i,t]of med.entries())add("circle",{cx:x(i),cy:y(t),r:i===j?5:3.4,fill:color,stroke:"#fffefa","stroke-width":1})
  }
}
function histories(data){
  let s,j=0,current
  const menu=el("seqPick"),slider=el("seqPoint")
  function pressure(){
    const u=unpaid(s,el("seqGenerous").checked)
    put("seqDebt",num(u.below)+" of 41 runs beat this transfer budget. "+(u.remaining?"Even the longest run ("+num(u.longest)+" ns) leaves at least "+num(u.remaining)+" bytes unexplained.":"The longest run ("+num(u.longest)+" ns) allows enough time for every byte."))
  }
  function move(v){
    const error=worst(v,current.lo,current.hi)
    put("seqValue",num(v)+" ns")
    put("seqMiss","Worst error at this estimate is "+pct(error)+".")
  }
  function best(){
    slider.value=String(current.best)
    move(current.best)
  }
  function show(index){
    j=index;current=summary(s,j)
    const {a,b,best:mid,error,lo,hi}=current
    put("seqStatus",num(a.n+b.n)+" matched rounds")
    Array.from(menu.children).forEach((e,i)=>e.setAttribute("aria-pressed",String(i===j)))
    graph(s,j)
    const bands=el("seqRanges")
    bands.replaceChildren()
    for(const [key,z]of [["FlashInfer",a],["vLLM",b]]){
      const v=node("div")
      v.append(node("span",null,"After "+key+" · "+z.n+" rounds"),node("b",null,num(z.lo)+"–"+num(z.hi)+" ns"),node("span",null,"Median "+num(z.med)+" ns"))
      bands.append(v)
    }
    slider.min=String(Math.floor(.88*lo));slider.max=String(Math.ceil(1.12*hi))
    slider.step="any"
    slider.value=String(lo);move(lo)
    put("seqFloor","Best possible at launch "+(j+1)+" is "+pct(error)+" across "+(a.n+b.n)+" observations, at "+num(mid)+" ns.")
    pressure()
  }
  for(let i=0;i<6;i++){
    const b=node("button",null,String(i+1))
    b.onclick=()=>show(i);menu.append(b)
  }
  slider.oninput=()=>move(+slider.value)
  el("seqBest").onclick=best
  el("seqGenerous").onchange=pressure
  const choose=select("seqRows",data.samples.map(x=>x.t),2832,n=>{s=data.samples.find(r=>r.t===n);show(j)})
  el("seqSmall").onclick=()=>choose(304)
  el("seqDefault").onclick=()=>{j=0;choose(2832)}
  el("seqBig").onclick=()=>choose(8080)
  el("seqReady").hidden=false
}
async function init(){
  const r=await fetch(new URL("./schedule-results.json",import.meta.url))
  if(!r.ok)throw Error("Unable to read evidence")
  const data=await r.json()
  if(data.samples.length!==31||data.grid.length!==95)throw Error("Missing evidence")
  schedule(data);histories(data)
}
init().catch(err=>{
  if(el("seqReady").hidden)put("seqStatus",err.message)
  if(el("optReady").hidden)put("optStatus",err.message)
})
