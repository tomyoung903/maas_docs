// A different reconstruction. Make every release constraint a weighted edge,
// topologically sort the graph, then compute both longest-path labels.
import {ok} from './decode.mjs'

export function graph(paths){
  const nodes=[],node=()=>{
    const x={head:0,tail:0,waiting:0,edges:[]}
    nodes.push(x)
    return x
  }
  const edge=(x,y,lag)=>{x.edges.push({y,lag});y.waiting++}
  const end=node(),gates=[]
  const warps=paths.map(ops=>{
    let prev=null,phase=0
    const pipe=Array(9),dep=Array.from({length:8},()=>[]),copies=[]
    const result=ops.map(o=>{
      const issue=node(),finish=node(),isStore=o.kind==='store'
      if(prev){
        edge(prev.issue,issue,prev.o.gap)
        if(prev.o.kind==='barrier')edge(gates[phase-1],issue,0)
      }
      // A later wait for the same group has a path through the first wait.
      // Removing the redundant edges changes neither longest path.
      for(let g=0;g<6;g++)if(o.wait&(1<<g)){
        for(const [s,t]of dep[g])edge(s,issue,t)
        dep[g].length=0
      }
      if(o.kind==='drain'){
        for(const s of copies)edge(s,issue,0)
        copies.length=0
      }
      if(o.kind==='copy')copies.push(finish)
      if(o.dst<6)dep[o.dst].push([finish,0])
      if(o.src<6)dep[o.src].push([issue,o.lag])
      if(pipe[o.slot])edge(pipe[o.slot].issue,issue,pipe[o.slot].o.lag)
      if(o.kind==='barrier'){
        if(!gates[phase])gates[phase]=node()
        edge(issue,gates[phase],1)
        phase++
      }
      const lag=Math.max(o.lag,o.count?(isStore?3:294):0)
      edge(issue,finish,lag)
      edge(finish,end,0)
      prev=pipe[o.slot]={o,issue,finish}
      return prev
    })
    ok(phase===gates.length,'barrier count')
    return result
  })
  const sorted=nodes.filter(n=>!n.waiting)
  for(let i=0;i<sorted.length;i++){
    const x=sorted[i]
    for(const {y,lag}of x.edges){
      y.head=Math.max(y.head,x.head+lag)
      if(--y.waiting===0)sorted.push(y)
    }
  }
  ok(sorted.length===nodes.length&&sorted.at(-1)===end,'constraint cycle')
  for(let i=sorted.length-1;i>=0;i--){
    const x=sorted[i]
    for(const {y,lag}of x.edges)x.tail=Math.max(x.tail,y.tail+lag)
    ok(x.head+x.tail<=end.head,'path maximum')
  }
  return {duration:end.head,paths:warps.map(w=>w.map(({o,issue,finish})=>({
    slot:o.slot,span:o.lag,issue:issue.head,tail:issue.tail,after:finish.tail,
    count:o.count,store:o.kind==='store'
  })))}
}
function profile(input,ids,memo){
  const warps=[],units=Array(37).fill(0),ports=Array(4).fill(0)
  let longest=0,total=0,barriers=0
  for(let k=0;k<ids.length;k+=input.per){
    const block=ids.slice(k,k+input.per),key=block.join(',')
    if(!memo.has(key))memo.set(key,graph(block.map(t=>input.code[t])))
    const g=memo.get(key)
    barriers+=input.per*input.code[block[0]].filter(x=>x.kind==='barrier').length
    longest=Math.max(longest,g.duration)
    for(const code of g.paths){
      const port=warps.length%4
      const accesses=[]
      total+=code.length;ports[port]+=code.length
      for(const x of code){
        const key=x.slot===7?32:x.slot===8?33+port:8*port+x.slot
        units[key]+=x.span
        if(x.count)accesses.push(x)
      }
      warps.push({port,code,accesses})
    }
  }
  return {warps,total,barriers,longest,port:Math.max(...ports),unit:Math.max(...units)}
}
function position(ticket,p){
  const [value,cpu,kind,slot,h,q,work,d]=ticket
  let vol=0
  for(const {port,code}of p.warps)for(const x of code){
    const i=kind===1?port:x.slot===7?32:x.slot===8?33+port:8*port+x.slot
    const length=kind===1?1:x.span
    if(i===slot&&x.issue>=h&&x.tail>=q+length)vol+=length
  }
  ok(cpu>=0&&d===1&&vol===work&&vol>0&&value===h+q+vol,'port or unit volume')
}
const same=(a,b,what)=>ok(a.length===b.length&&a.every((v,i)=>v===b[i]),what)
export function parse(txt){
  return txt.trim().split('\n').map(s=>{
    const [name,...x]=s.split(' '),nums=x.map(Number)
    ok(name==='wave'&&nums.length===37&&nums.every(t=>Number.isSafeInteger(t)&&t>=0),'wave')
    return nums
  })
}
export function checkWaves(z,rows){
  ok(z.waves.length===rows.length&&z.spanAll<=1036288&&z.data[10]+z.data[11]===z.data[12],'scope')
  const cache=new Map(),memo=new Map()
  let issues=0,reads=0,stores=0,ops=0,bars=0,minimum=0
  for(const [w,cores]of z.waves.entries()){
    const r=rows[w],tickets=[r.slice(13,21),r.slice(21,29),r.slice(29,37)]
    const [P,U,L]=tickets
    ok(P[2]===1&&U[2]===2&&P[1]<cores.length&&U[1]<cores.length)
    const [v,cpu,kind,lane,h,q,volume,d]=L
    const histogram=new Uint32Array(240)
    let inst=0,req=0,loads=0,writes=0,work=0,unit=0,port=0,path=0,barriers=0
    for(const [c,ids]of cores.entries()){
      const codes=ids.map(warp=>z.path[warp]),key=codes.join(',')
      if(!cache.has(key))cache.set(key,profile(z,codes,memo))
      const p=cache.get(key)
      if(P[1]===c)position(P,p)
      if(U[1]===c)position(U,p)
      inst+=p.total;barriers+=p.barriers;path=Math.max(path,p.longest)
      unit=Math.max(unit,p.unit);port=Math.max(port,p.port)
      for(let j=0;j<ids.length;j++){
        const warp=ids[j]
        let at=z.addr[warp]
        const line=p.warps[j].accesses
        req+=line.length
        for(const x of line){
          const raw=z.data[at++],sparse=raw>>>30&1,count=1+((raw>>>25)&31)
          ok(count===x.count&&Boolean(raw>>>31)===x.store,'path')
          if(!x.store){
            loads+=count;at+=sparse*(count-1)
            continue
          }
          writes+=count
          const selected=x.issue>=h&&x.after>=q,base=raw&33554431
          for(let m=0;m<count;m++){
            const id=sparse&&m?z.data[at++]:base+m
            let fold=0
            for(let t=id;t;t>>>=8)fold^=t
            const dst=fold%240
            histogram[dst]++
            if(dst===lane&&selected)work+=2032
          }
        }
        ok(at+1===z.addr[warp+1],'end of warp')
      }
    }
    if(writes){
      ok(kind===3&&cpu===0&&d===999&&lane<240&&work>0&&work===volume)
      ok(v===h+q+Math.ceil(work/999),'store volume')
    }else same(L,[0,0,0,0,0,0,0,1],'no stores')
    same(r.slice(0,13),[w,cores.length,inst,barriers,loads,writes,req,Math.ceil(inst/(4*cores.length)),port,unit,
      Math.ceil(writes*2032/239760),Math.ceil(Math.max(...histogram)*2032/999),path],'work and critical paths')
    const longest=Math.max(P[0],U[0],v)
    ok(longest>=path)
    minimum+=longest
    issues+=inst;reads+=loads;stores+=writes;ops+=req;bars+=barriers
  }
  same([issues,reads,stores,ops,bars],[z.issues,z.reads,z.writes,z.requests,z.barriers],'counts')
  return minimum
}
