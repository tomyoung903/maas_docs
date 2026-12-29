import {limit,lru,agree} from "./state.mjs"
const el=id=>document.getElementById(id)
const put=(id,s)=>el(id).textContent=s
const num=x=>x.toLocaleString("en-US")
const gcd=(a,b)=>b?gcd(b,a%b):a
const fraction=x=>{const g=gcd(x.n,x.d);return (x.n/g)+"/"+(x.d/g)}
const pct=x=>(x.n*100/x.d).toFixed(2)+"%"
const graph=b=>b?"vLLM":"FlashInfer"
function node(tag,cls,content){
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(content!==undefined)e.textContent=content
  return e
}
function stack(){
  const word=Array.from(el("stackWord").value,Number)
  const steps=lru(word,+el("stackCap").value)
  const host=el("stackPasses")
  host.replaceChildren()
  const head=node("div","stack-line stack-h")
  head.append(node("span","","Pass"),node("span","","Requests"),node("span","","Final order"))
  host.append(head)
  for(const [i,p]of steps.entries()){
    const line=node("div","stack-line"),marks=node("div","stack-marks")
    for(const [j,h]of p.hits.entries()){
      const tag=node("span",h?"hit":"miss",word[j])
      const label="Tag "+word[j]+(h?", hit":", miss")
      tag.title=label
      tag.setAttribute("aria-label",label)
      marks.append(tag)
    }
    line.append(node("b","",i+1),marks,node("code","",p.end.join(" ")||"empty"))
    host.append(line)
  }
}
function chart(host,x,l,h,k,max){
  const line=node("div","state-line")
  const what=[null,["Any history"],["After vLLM","After FlashInfer"],["Steady vLLM","Changed","Steady FlashInfer"]][k][x.state]
  const label=node("div","state-what",what)
  label.append(node("small","",num(x.l)+"–"+num(x.h)+" ns · "+x.samples.length))
  const dots=document.createElementNS("http://www.w3.org/2000/svg","svg")
  dots.setAttribute("viewBox","0 0 360 38")
  dots.setAttribute("preserveAspectRatio","none")
  dots.setAttribute("role","img")
  dots.setAttribute("aria-label",what+", "+x.samples.length+" observations, "+num(x.l)+" to "+num(x.h)+" nanoseconds")
  for(const [j,e]of x.samples.entries()){
    const dot=document.createElementNS(dots.namespaceURI,"circle")
    dot.setAttribute("cx",4+352*(e.t-l)/Math.max(h-l,1))
    dot.setAttribute("cy",5+((j*19)%29))
    dot.setAttribute("r","2.6")
    const title=document.createElementNS(dots.namespaceURI,"title")
    title.textContent="Round "+e.j+", launch "+e.l+" · "+num(e.t)+" ns"
    dot.append(title)
    dots.append(dot)
  }
  line.append(label,dots,node("b",agree(x.bound,max)?"state-widest":"",pct(x.bound)))
  host.append(line)
}
function controls(samples){
  const pick=el("stateRows"),buttons=Array.from(el("stateCount").querySelectorAll("button"))
  for(const s of samples)pick.add(new Option(num(s.t),s.t))
  let k=3
  function show(){
    const s=samples.find(t=>t.t===Number(pick.value)),r=limit(s,k)
    for(const e of buttons)e.setAttribute("aria-pressed",Number(e.dataset.k)===k?"true":"false")
    put("stateBadge",agree(r.exact,r.feasible)?"Rule is optimal":"Rule falls short")
    const host=el("stateBounds")
    host.replaceChildren()
    for(const [text,v]of [["Best possible worst error",r.exact],["Error with this partition",r.feasible]]){
      const box=node("div")
      box.append(node("span","",text),node("strong","",pct(v)),node("small","",fraction(v)))
      host.append(box)
    }
    const points=el("stateWitness")
    points.replaceChildren(...r.points.map(n=>node("span","",num(n)+" ns")))
    put("stateReason","These "+(k+1)+" "+graph(r.winner)+" times have only "+k+(k===1?" state":" states")+" to share. Below "+fraction(r.bound)+" (about "+pct(r.bound)+"), each would need a different estimate. "+(agree(r.exact,r.bound)?"That proves the lower bound directly.":"Consistent transitions between states force a larger error."))
    put("stateRule",["","Ignore all launch history. Give each graph one group.","Remember the previous graph. Split each graph into two groups.","Keep three states. Stay in the current graph’s state until a switch, spend one launch in the changed state, then settle on the repeated graph. Each burst contains six launches."][k])
    const rows=el("stateGrid")
    rows.replaceChildren()
    for(const b of [0,1]){
      const cells=r.cells.filter(e=>e.a===b)
      const l=Math.min(...cells.map(e=>e.l)),h=Math.max(...cells.map(e=>e.h))
      const header=node("div","state-graph")
      header.append(node("strong","",graph(b)),node("span","",num(l)+" to "+num(h)+" ns"))
      rows.append(header)
      for(const x of cells)chart(rows,x,l,h,k,r.feasible)
    }
    put("stateTight",num(r.count)+" of "+num(r.total)+" combinations of a transition table and a starting state reach the exact minimum on this recording. "+(agree(r.exact,r.feasible)?"The rule shown here is one of them.":"The rule shown here misses it."))
  }
  pick.onchange=show
  for(const b of buttons)b.onclick=()=>{k=Number(b.dataset.k);show()}
  const reset=()=>{pick.value="3808";k=3;show()}
  el("stateReset").onclick=reset
  reset()
  el("stateReady").hidden=false
}
stack()
el("stackWord").onchange=el("stackCap").onchange=stack
fetch(new URL("./schedule-results.json",import.meta.url)).then(r=>{
  if(!r.ok)throw Error("Unavailable records")
  return r.json()
}).then(data=>controls(data.samples)).catch(()=>put("stateBadge","Could not load observations"))
