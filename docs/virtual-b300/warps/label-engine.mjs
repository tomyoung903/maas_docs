// No data from a neighboring SM may enter a label's set of exclusions.
export const keys=['free','balanced']
export const pairs=Array.from({length:32},(_,a)=>Array.from({length:31-a},(_,j)=>[a,j+a+1])).flat()
const need=(x,msg='Bad SM certificate')=>{if(!x)throw Error(msg)}
const nat=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
const valid=(v,n)=>Array.isArray(v)&&v.length===n
function matrix(gaps){
  need(valid(gaps,496))
  const m=Array.from({length:32},()=>Array(32).fill(0))
  pairs.forEach(([i,j],x)=>{
    const g=gaps[x]
    need(nat(g,641)&&(!(i%4===j%4)||g===0))
    m[i][j]=m[j][i]=g
  })
  return m
}
// Visit every canonical partial coloring. All existing classes are tried,
// plus a new class if there are fewer than four. Resource names are immaterial.
export function certify(m,z,balanced){
  const {nodes,radius:r,witness:w}=z
  need(nat(r,320)&&Array.isArray(nodes)&&nodes.length>=33&&nodes.length<4096)
  need(valid(w,32)&&w.every(k=>nat(k,4)))
  if(balanced)for(let c=0;c<4;c++)need(w.filter(x=>x===c).length===8)
  const parts=[[],[],[],[]],colors=Array(32).fill(-1)
  let index=0,answers=0
  function visit(depth,used){
    const x=nodes[index++]
    if(depth===32){
      need(x===32)
      for(const [i,j] of pairs)need((colors[i]===colors[j])===(i%4===j%4))
      answers++;return
    }
    need(nat(x,32)&&colors[x]===-1)
    for(let c=0;c<Math.min(4,used+1);c++){
      const s=parts[c]
      if((balanced&&s.length>=8)||s.some(y=>m[x][y]>2*r))continue
      colors[x]=c;s.push(x)
      visit(depth+1,Math.max(used,c+1))
      s.pop();colors[x]=-1
    }
  }
  visit(0,0)
  need(answers===1&&index===nodes.length)
  need(pairs.some(([i,j])=>(i%4===j%4)!==(w[i]===w[j])))
  let cost=0
  for(const [i,j]of pairs)if(w[i]===w[j])cost=Math.max(cost,m[i][j])
  need(cost>2*r&&cost<=2*r+2)
  return cost
}
export function verifyLabels(board){
  need(valid(board.labels,148)&&valid(board.cuts,2))
  for(const t of board.labels){
    const m=matrix(t.gap)
    for(const k of keys)certify(m,t[k],k==='balanced')
    need(t.free.radius<=t.balanced.radius&&/^[0-9a-f]{64}$/.test(t.proof))
  }
  for(const [j,item] of board.cuts.entries()){
    need(item.e===160*j)
    for(const k of keys){
      need(valid(item[k],3))
      const [n,i,h]=item[k]
      need(nat(n,220225)&&n>0&&nat(i,32)&&nat(h,k==='free'?4:32)&&h%4!==i%4)
    }
  }
}
// Compare the separate graphs to the original all-SM histograms on that board.
export function comparePooled(board,r){
  const strengths=new Map(r.pairs.map(t=>[32*t.a+t.b,t]))
  for(const [z,[i,j]]of pairs.entries()){
    const peak=Math.max(...board.labels.map(t=>t.gap[z]))
    need(peak===Math.max(0,strengths.get(32*i+j).margin))
  }
  need(r.labels.full===board.labels.filter(v=>v.gap.filter(g=>g>0).length===384).length)
  for(const cut of board.cuts){
    const m=Array.from({length:32},()=>Array(32).fill(0))
    for(const p of r.pairs){
      let n=0
      for(const row of p.rows)for(const [span,count] of row.hist)if(span+2*cut.e<4*row.size)n+=count
      m[p.a][p.b]=m[p.b][p.a]=n
    }
    const w=m.map(row=>[0,1,2,3].map(c=>row.reduce((v,x,i)=>v+(i%4===c?x:0),0)))
    const one=(i,c)=>w[i][c]
    const swap=(i,j)=>one(i,j%4)+one(j,i%4)-2*m[i][j]
    const pos=pairs.filter(([i,j])=>i%4!==j%4)
    const free=pos.flatMap(([i,j])=>[one(i,j%4),one(j,i%4)])
    const balanced=pos.map(([i,j])=>swap(i,j))
    const sorted=pos.map(([i,j])=>m[i][j]).sort((a,b)=>a-b)
    for(const [k,cost,candidate,limit]of [['free',one,free,14],['balanced',swap,balanced,21]]){
      const [n,x,y]=cut[k]
      need(n===cost(x,y)&&n===Math.min(...candidate))
      need(sorted.slice(0,limit).reduce((a,b)=>a+b,0)>=n)
    }
  }
}
export function status(t,k,e){
  const q=t[k],alt=q.witness,r=q.radius
  let edges=0,violations=0
  for(let n=0;n<496;n++){
    const [a,b]=pairs[n]
    if(t.gap[n]>2*e){
      edges++
      if(alt[a]===alt[b])violations++
    }
  }
  need((violations>0)===(e<=r))
  const changed=alt.flatMap((v,i)=>v===i%4?[]:[[i,v]])
  return {edges,violations,changed,unique:e<=r,radius:r}
}
