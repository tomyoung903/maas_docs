import {rules,solve,span} from "./four.mjs"
const el=k=>document.getElementById("four"+k)
const story={
  now:"At tick 14, C has waited longer. Its two-tick access holds the memory port through tick 15. D waits until 16, starts its final access at 19 and exits at 22.",
  switch:"At tick 14, give D the port for one tick. C starts its two-tick access at 15 and D starts its own at 17. D exits at 20. Admission and earlier grants stay unchanged.",
  hold:"C takes the free slot at 9 and issues at 10. It has no claim on the port at 11, so D can start immediately. Both finish by tick 21.",
  wave:"The first slot is free at tick 9, but C waits until B finishes at 11. The second wave repeats the first, ending at tick 22."
}
function render(kind){
  const {path,ticks}=solve(kind)
  const x=t=>84+27*t
  const header="At "+ticks+" ticks, "+(ticks===21?"this schedule is optimal.":"this schedule is "+(ticks-21)+" tick"+(ticks===22?"":"s")+" above the minimum.")
  el("Status").textContent=ticks+" ticks"
  el("Read").textContent=header+" "+story[kind]
  for(const b of el("Controls").querySelectorAll("button"))b.setAttribute("aria-pressed",b.value===kind?"true":"false")
  let html='<rect x="'+x(14)+'" y="1" width="27" height="164" fill="#f6e1bd"/>'
  for(let t=0;t<=23;t++){
    html+='<path stroke="var(--line)" d="M'+x(t)+' 25v138"/>'
    if(t<23)html+='<text x="'+(x(t)+13.5)+'" y="17" text-anchor="middle">'+t+'</text>'
  }
  path.forEach((row,i)=>{
    const y=30+34*i
    html+='<text x="4" y="'+(y+17)+'">Block '+("ABCD"[i])+'</text>'
    row.forEach((t,k)=>{
      const text=k===3?"X":String(k+1),bg=k===3?"var(--dark)":k===2?"var(--ochre)":"var(--teal)"
      const width=27*span[k]-2,title=(k===3?"Exit":"Memory "+text)+" at tick "+t
      html+='<g><title>'+title+'</title><rect x="'+(x(t)+1)+'" y="'+y+'" width="'+width+'" height="25" rx="3" fill="'+bg+'"/><text x="'+(x(t)+1+width/2)+'" y="'+(y+17)+'" text-anchor="middle" class="four-white">'+text+'</text></g>'
    })
  })
  html+='<path stroke="var(--ink)" stroke-width="1.7" d="M'+x(ticks)+' 24v143"/>'
  html+='<text y="189" x="'+x(ticks)+'" text-anchor="end">Finished at '+ticks+'</text>'
  el("Diagram").innerHTML=html
  el("Diagram").setAttribute("aria-label",rules[kind]+". Start ticks for the three memory accesses and exit. "+path.map((r,i)=>"Block "+"ABCD"[i]+" at "+r.join(", ")).join(". ")+". Finished at "+ticks+".")
}
for(const [value,name] of Object.entries(rules)){
  const b=document.createElement("button")
  b.value=value;b.textContent=name;b.type="button";b.onclick=()=>render(value)
  el("Controls").append(b)
}
render("now")
