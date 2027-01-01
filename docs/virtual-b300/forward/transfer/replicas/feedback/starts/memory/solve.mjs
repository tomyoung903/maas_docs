// Exact subset solver for the fixed and variable clock MoE panel.
// All windows use thousandths of a cycle. State names are local to one run.
export function windows(data,ids,wide){
 const [lo,hi]=wide?[1800,2400]:[2032,2032]
 return ids.flatMap(i=>data.times[i].map(([l,m,h])=>[Math.max(0,l-32)*lo,(h+32)*hi]))
}
function pairs(d){
 const links=d.map(()=>[])
 for(let j=0;j<d.length;j++)for(let i=0;i<j;i++){
  for(let t=0;t<3-Math.max(i%3,j%3);t++){
   const [l,r]=d[i+t],[a,b]=d[j+t]
   if(a>r||l>b){links[i].push(j);links[j].push(i);break}
  }
 }
 return links
}
function clique(link){
 let best=[]
 function visit(chosen,vs){
  if(chosen.length>best.length)best=chosen
  if(chosen.length+vs.length<=best.length)return
  // Greedily color the remainder. A clique uses at most one of each color.
  const parts=[]
  for(const i of vs){
    let c=0
    while(parts[c]?.some(j=>link[i].includes(j)))c++
    ;(parts[c]??=[]).push(i)
  }
  const free=new Set(vs)
  while(parts.length&&parts.length+chosen.length>best.length){
   for(const v of parts.pop()){
    free.delete(v)
    visit([...chosen,v],link[v].filter(x=>free.has(x)))
   }
  }
 }
 visit([],link.map((_,i)=>i))
 return best
}
const bits=n=>{let c=0;while(n){n&=n-1;c++}return c}
const name=v=>31-Math.clz32(v)
function fit(d,edges,pins,k){
 const n=d.length,ds=new Int32Array(n).fill((1<<k)-1)
 pins.forEach((v,i)=>ds[v]=1<<i)
 function solve(a,top){
  let changed=true
  while(changed){
   changed=false
   const bound=new Int32Array(k).fill((1<<k)-1)
   for(let i=0;i<n;i++){
    const c=a[i]
    if(!c)return null
    if(c&(c-1))continue
    for(const j of edges[i])if(a[j]&c){
     changed=true
     if(!(a[j]&=~c))return null
    }
    if(i%3!==2&&!(bound[name(c)]&=a[i+1]))return null
   }
   for(let i=0;i<n;i++)if(i%3!==2){
    const m=a[i]
    if(!(m&(m-1))){
     if(a[i+1]&~bound[name(m)]){
      a[i+1]&=bound[name(m)];changed=true
      if(!a[i+1])return null
     }
    }else{
     for(let choices=m;choices;choices&=choices-1){
      const c=choices&-choices
      if(!(bound[name(c)]&a[i+1])){a[i]&=~c;changed=true}
     }
    }
   }
  }
  let best=Infinity,choice=-1
  for(let j=0;j<n;j++)if(a[j]&(a[j]-1)){
   const z=bits(a[j])*1000+(j%3)*100-edges[j].length
   if(z<best){best=z;choice=j}
  }
  if(choice<0)return Array.from(a,name)
  // Unused state labels are interchangeable.
  let opts=a[choice]&((1<<(top+1))-1)
  while(opts){
    const next=a.slice(),c=opts&-opts
    next[choice]=c
    const answer=solve(next,Math.max(top,1+name(c)))
    if(answer)return answer
    opts-=c
  }
  return null
 }
 return solve(ds,pins.length)
}
export function minimal(data,ids,wide){
 const d=windows(data,ids,wide)
 if(!d.length)return {k:0,visits:[],cost:[],step:[],core:[]}
 const edges=pairs(d),core=clique(edges)
 const threshold=wide?3:15
 for(let k=core.length;k<=threshold;k++){
  const visits=fit(d,edges,core,k)
  if(!visits)continue
  const cost=Array(k).fill(0),step=Array(k).fill(-1)
  for(const [i,s]of visits.entries()){
    cost[s]=Math.max(cost[s],d[i][0])
    if(i%3!==2){
     if(step[s]!==-1&&step[s]!==visits[i+1])throw Error('inconsistent successor')
     step[s]=visits[i+1]
    }
  }
  for(const [i,s]of visits.entries())if(!(s>=0&&s<k&&d[i][0]<=cost[s]&&cost[s]<=d[i][1]))throw Error('cost outside window')
  return {k,visits,cost,step:step.map(x=>x<0?0:x),core}
 }
 throw Error('Missing upper witness')
}
