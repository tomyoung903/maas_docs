import {difference} from "./blocks.mjs"
const $=id=>document.getElementById(id), n=x=>x.toLocaleString("en-US")
const signed=x=>x<0?"−"+n(-x):x>0?"+"+n(x):"0"
const text=(k,x)=>{$(k).textContent=x}
function cell(tag,value) {
  const node=document.createElement(tag)
  node.textContent=value
  if(tag==="th")node.scope="row"
  return node
}
async function boot() {
  const r=await fetch(new URL("./blocks-results.json",import.meta.url))
  if(!r.ok)throw new Error("results unavailable")
  const {table,config}=await r.json()
  if(table.length!==9)throw new Error("missing cases")
  const first=$("gapFirst"),last=$("gapLast")
  for(const input of [first,last])for(const row of table)input.add(new Option(n(row.rows),row.rows))
  const pick=x=>table.find(y=>y.rows===Number(x.value))
  function render() {
    const a=pick(first),b=pick(last),result=difference(a,b)
    const {values,lo,hi,actual,distance,percent,robust,rejects}=result
    const describe=x=>n(x.rows)+" rows use "+config[x.rows].work[0]+" blocks of "+config[x.rows].shape[0]+" × 128"
    text("gapLaunch",describe(a)+". "+describe(b)+".")
    text("gapA",n(a.rows));text("gapB",n(b.rows))
    const box=$("gapBody");box.replaceChildren()
    for(const v of [...values,{name:"B300 median",k:"measured",a:a.actual,b:b.actual,delta:actual}]) {
      const row=document.createElement("tr")
      row.append(cell("th",v.name),cell("td",n(v.a)),cell("td",n(v.b)),cell("td",signed(v.delta)))
      if(v.k==="measured")row.className="gap-board"
      else if((actual<lo&&v.delta===lo)||(actual>hi&&v.delta===hi))row.className="gap-edge"
      box.append(row)
    }
    if(a.rows===b.rows) {
      text("gapRange","The same launch is selected twice. Choose two different row counts to test the rule.")
      text("gapFinding","");text("gapStatus","Same rows")
    } else {
      text("gapRange","Allowed change for one common rule, in ns, ranges from "+signed(lo)+" to "+signed(hi)+". The measured change is "+signed(actual)+" ns.")
      text("gapFinding",distance===0?
        "The measured change is inside that range. This comparison alone cannot establish a timing error.":
        "The gap is "+n(distance)+" ns. At least one relative error must reach "+(Math.floor(percent*100)/100).toFixed(2)+"%."+
        (rejects?" Even with independent shifts of up to "+n(robust)+" ns in each median, the two errors cannot both be at most 3%.":" This bound alone does not rule out a 3% target."))
      text("gapStatus",rejects?"3% ruled out":"3% unresolved")
    }
    $("gapStatus").classList.toggle("gap-no",rejects)
  }
  function set(a,b){first.value=a;last.value=b;render()}
  first.onchange=last.onchange=render
  $("gapExample").onclick=()=>set(304,736)
  $("gapSwap").onclick=()=>set(last.value,first.value)
  $("gapOther").onclick=()=>set(736,1120)
  set(304,736)
  $("gapBodyReady").hidden=false
}
boot().catch(e=>{text("gapStatus","Results unavailable. Download the CPU replay below.");console.error(e)})
