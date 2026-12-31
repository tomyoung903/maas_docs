// Finite register dependencies. All delays and tick counts are nonnegative integers.
// No device reading, operator tag or label contributes to the decision.
export const names=['Other','FFMA','BF16 pack','FP16 pack','EX2','Reciprocal','Inverse square root']
export const defaults=()=>({cap:[Infinity,4,4,4,40,27,Infinity],drop:[Infinity,Infinity,Infinity,Infinity,22,10,Infinity]})
const check=(v,m)=>{if(!v)throw Error(m)}
const tuple=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
const has=(code,s,u)=>s<u&&code[s][2]<6&&Boolean(code[u][3]&(1<<code[s][2]))
const inRange=(n,a,b)=>Number.isSafeInteger(n)&&a<=n&&n<=b
function best(path,i,j){
  const {code,base}=path,k=code[i][1],gap=base[j]-base[i]
  let best=[0,0,0,-1]
  for(let s=i;s<j;s++)if(code[s][1]===k&&code[s][2]<6){
    for(let u=s+1;u<=j;u++)if(has(code,s,u)){
      const val=[Number(s===i),gap-base[u]+base[s],s,u]
      const d=val.findIndex((x,k)=>x!==best[k])
      if(d>=0&&val[d]>best[d])best=val
    }
  }
  const [own,slack,w,t]=best
  return [i,j,w,Math.max(0,t),k,gap,slack]
}
export function audit(data){
  const list=[],totals=[0,0,0,0,0,0,0],direct=totals.slice()
  let n=0,extra=0,gap=0,indirect=0
  for(const [sig,p] of Object.entries(data.programs)){
    const {code,roles,name,edges}=p
    check(/^[0-9a-f]{24}$/.test(sig)&&['prior','forward'].includes(name[0])&&/^[A-Za-z0-9_.-]+$/.test(name[1]),'identifier')
    p.sig=sig;p.title=(name[0]==='prior'?'bf16-':'')+name[1]
    p.panel=name[0]==='prior'?'Earlier':'Forward'
    p.base=[0];n+=code.length
    check(code.length===roles.length&&code.length>0,'length')
    let next=0
    const sources=new Map()
    for(let j=0;j<code.length;j++){
      const [step,k,tag,mask]=code[j]
      check(inRange(step,1,15)&&inRange(k,0,6)&&inRange(tag,0,7)&&tag!==6&&inRange(mask,0,63),'descriptor')
      p.base.push(p.base[j]+step)
      const [src,dst,condition]=roles[j]
      const earlier=Array.from(new Set(src.flatMap(r=>sources.get(r)||[]))).sort((a,b)=>a-b)
      for(const i of earlier){
        const e=edges[next++]
        check(e&&tuple(best(p,i,j),e),'register certificate')
        const kind=e[4]
        totals[kind]++
        if(!e[3])gap++
        else if(e[0]===e[2])direct[kind]++
        else indirect++
      }
      for(const r of dst){
        if(!condition||!sources.has(r))sources.set(r,[])
        if(k)sources.get(r).push(j)
      }
    }
    check(next===edges.length,'unmatched dependency')
    extra+=p.extra.length
    list.push(p)
  }
  check(n===15692&&list.length===116&&gap===5237&&indirect===7&&extra===96,'counts')
  check(tuple(totals,[0,4658,247,332,217,138,145])&&tuple(direct,[0,0,0,0,213,135,145]),'per-class counts')
  list.sort((a,b)=>a.title.localeCompare(b.title,'en'))
  return list
}
export function reason([i,j,s,u,k,g,m],q){
  if(s===i&&u>i)return 'own'
  if(q.cap[k]<=g)return 'gap'
  if(s>i&&u>s&&q.drop[k]<=m)return 'later'
  return 'unsafe'
}
export function region(q){
  const c=q.cap,d=q.drop
  return c[1]<=4&&c[2]<=4&&c[3]<=4&&(c[4]<=40||d[4]<=22)&&(c[5]<=27||d[5]<=10)
}
export function evaluate(list,q){
  const stats={gap:0,later:0,own:0,unsafe:0},bad=[],fails=Array(7).fill(0)
  for(const p of list){
    for(let index=0;index<p.edges.length;index++){
      const e=p.edges[index],w=reason(e,q)
      stats[w]++
      if(w==='unsafe'){bad.push([p,index]);fails[e[4]]++}
    }
  }
  check((bad.length===0)===region(q),'region disagreement')
  return {stats,bad,fails}
}
export function construct(path,edge,q){
  check(reason(edge,q)==='unsafe','already protected')
  const {base,code}=path,[i,j,s,u,k,g]=edge,D=g+1
  const remaining=Math.max(0,D-q.drop[k])
  const cost=code.map((v,a)=>a===i?D:a>i&&v[1]===k?remaining:0)
  const issue=code.map((v,a)=>base[a]+Math.max(0,a-j)*D)
  const latest=Array(6).fill(0),past=Array(7).fill(0)
  for(let a=0;a<code.length;a++){
    const [step,tag,w,mask]=code[a],t=issue[a],d=cost[a]
    check(d<=q.cap[tag]&&past[tag]<=d+q.drop[tag],'delay limits')
    check(a+1===code.length||t+step<=issue[a+1],'issue gaps')
    for(let r=0;r<6;r++)if((mask>>r)&1)check(t>=latest[r],'gate')
    if(w<6)latest[w]=Math.max(latest[w],t+d)
    past[tag]=Math.max(past[tag],d)
  }
  check(issue[i]+D===issue[j]+1,'failure')
  return {cost,issue,D,remaining}
}
