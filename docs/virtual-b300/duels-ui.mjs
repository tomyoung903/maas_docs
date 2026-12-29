import {families,variants,compare,strict,margin,checkExecution} from "./duels.mjs"
const el=k=>document.getElementById("duel"+k)
const put=(k,v)=>el(k).textContent=v
const n=x=>x.toLocaleString("en-US")
const winner=x=>x>0?"FlashInfer":x<0?"vLLM":"Tie"
const delta=x=>x>0?"+"+n(x):x<0?"−"+n(-x):"0"
function cell(tag,v){
  const e=document.createElement(tag)
  if(tag==="th")e.scope="row"
  e.textContent=v
  return e
}
function bar(x,lo,hi,scale){
  const box=cell("td","")
  const rail=document.createElement("div"),mark=document.createElement("i")
  rail.className="duel-rail"
  const px=t=>(50*t/scale+50)+"%"
  const position=(node,a,b)=>{node.style.left=px(a);node.style.width=(50*(b-a)/scale)+"%"}
  if(x.k==="obs"){
    const band=document.createElement("b")
    position(band,lo,hi);rail.append(band)
    box.title="All cross-round gaps range from "+n(lo)+" to "+n(hi)+" ns"
  }
  position(mark,Math.min(0,x.lead),Math.max(0,x.lead))
  mark.className=x.lead<0?"vllm":"fi"
  rail.append(mark);box.append(rail)
  return box
}
async function start(){
  const r=await fetch(new URL("./duels-results.json",import.meta.url))
  if(!r.ok)throw Error("measurements unavailable")
  const {pairs,scores}=await r.json()
  if(pairs.length!==95||!pairs.every(x=>x.samples.A.length===41&&x.samples.B.length===41))throw Error("incomplete measurements")
  const family=el("Family"),rows=el("Rows"),mode=el("Memory")
  for(const [k,label] of Object.entries(families))family.add(new Option(label,k))
  let worker=null,active=false,selected
  const cache=new Set()
  const key=()=>pairs.indexOf(selected)+"/"+mode.value
  function reset(){
    if(worker)worker.terminate()
    worker=null;active=false;put("Run","Run both programs")
  }
  function replay(){
    if(active){reset();put("RunStatus","Stopped locally");return}
    active=true;put("Run","Stop replay");put("RunStatus","Reading instructions")
    function fail(msg){reset();put("RunStatus",String(msg))}
    try{
      worker=new Worker(new URL("./duels-worker.mjs",import.meta.url),{type:"module"})
      worker.onerror=e=>fail(e.message||"Worker unavailable")
      const seen=new Set()
      worker.onmessage=({data:t})=>{
        try{
          if(t.error)throw Error(t.error)
          checkExecution(selected,mode.value,t.kind,t.offset,t.value)
          seen.add(t.kind+t.offset)
          put("RunStatus",seen.size+" of 6 schedules match")
          if(seen.size===6){
            cache.add(key());reset()
            put("RunStatus","All six schedules match Lean")
          }
        }catch(err){fail(err)}
      }
      worker.postMessage({index:pairs.indexOf(selected),stream:mode.value==="stream"})
    }catch(err){fail(err)}
  }
  function noise(){
    const d=Number(el("Allowance").value)
    const {count,smallest,remaining}=strict(pairs,d)
    const gap=margin(selected).gap-2*d
    put("Error","±"+n(d)+" ns")
    put("Safe",count+" of 95 pairs still strictly ordered")
    const describe=x=>x>0?n(x)+" ns of separation remain":x===0?"a tie becomes possible":"a reversal becomes possible by "+n(-x)+" ns"
    put("Noise","Across all sizes, "+describe(remaining)+". For "+families[selected.family]+" at "+n(selected.t)+" rows, "+describe(gap)+".")
    put("Worst","The smallest original gap is "+n(smallest.gap)+" ns at "+families[smallest.p.family]+" with "+n(smallest.p.t)+" rows.")
  }
  function render(){
    reset()
    const p=selected=pairs.find(x=>x.family===family.value&&x.t===Number(rows.value))
    const m=mode.value
    const {lines,lo,hi,scale}=compare(p,m)
    put("Status",families[p.family]+" · "+n(p.t)+" rows")
    put("RunStatus",cache.has(key())?"All six schedules match Lean":"Ready to replay on this device")
    const body=el("Times");body.replaceChildren()
    for(const x of lines){
      const tr=document.createElement("tr")
      tr.className="duel-"+x.k
      tr.append(cell("th",x.name),cell("td",n(x.a)),cell("td",n(x.b)),bar(x,lo,hi,scale),cell("td",delta(x.lead)),cell("td",winner(x.lead)))
      body.append(tr)
    }
    put("Call","Measured gaps ranged from "+n(lo)+" to "+n(hi)+" ns across all sample pairings. Using the medians, "+winner(lines[3].lead)+" was faster by "+n(Math.abs(lines[3].lead))+" ns.")
    const shift=lines[2].lead-lines[1].lead
    const first=winner(lines[1].lead),end=winner(lines[2].lead)
    put("Move",shift===0?"Slot reuse leaves the predicted gap unchanged.":"Reusing slots shifts the predicted gap by "+delta(shift)+" ns. "+(first!==end?"The prediction changes from "+first+" to "+end+".":end+" still leads."))
    const events=el("Counts");events.replaceChildren()
    for(const [index,x] of p.events[m].entries()){
      const tr=document.createElement("tr")
      const ns=lines[2][index?"b":"a"]-lines[1][index?"b":"a"]
      tr.append(cell("th",index?"FlashInfer":"vLLM"))
      for(const z of [x.ctas,x.reuses,x.next_issue||"—",x.initial_end,n(x.issues),delta(ns)])tr.append(cell("td",n(z)))
      events.append(tr)
    }
    const score=el("Scores");score.replaceChildren()
    for(const [k,name] of Object.entries(variants)){
      const tr=document.createElement("tr")
      tr.append(cell("th",name))
      for(const g of ["rope","rmsnorm","swiglu","all"]){
        const s=scores[g][k+"_"+m];tr.append(cell("td",s.exact+"/"+s.n))
      }
      tr.append(cell("td",scores.all[k+"_"+m].mape_pct.toFixed(2)+"%"))
      score.append(tr)
    }
    noise()
  }
  function choose(g,t){
    family.value=g;rows.replaceChildren()
    const filtered=pairs.filter(p=>p.family===g)
    for(const p of filtered)rows.add(new Option(n(p.t),p.t))
    rows.value=filtered.some(p=>p.t===t)?t:filtered[0].t
    render()
  }
  family.onchange=()=>choose(family.value,Number(rows.value))
  rows.onchange=mode.onchange=render
  el("Run").onclick=replay
  el("Allowance").oninput=noise
  for(const k of ["111","112"])el("N"+k).onclick=()=>{el("Allowance").value=k;noise()}
  for(const k of ["736","2064","2192"])el("T"+k).onclick=()=>{mode.value="stream";choose("rope",Number(k))}
  choose("rope",736)
  el("Ready").hidden=false
}
start().catch(err=>put("Status","Unable to open the comparison. "+err.message))
