// Recompute the exclusions directly from all three 148-block histograms.
// The interactive proof uses precisely the edges in the Lean certificate.
export const ids = Array.from({length:32},(_,i)=>i)
export const key = (a,b) => 32*Math.min(a,b)+Math.max(a,b)
export function need(b,msg='inconsistent record'){
  if(!b)throw Error(msg)
}
export function stats(p,e){
  const rows=p.rows.map(r=>{
    const test=4*r.size-2*e
    const n=r.hist.reduce((v,[t,f])=>v+(t<test?f:0),0)
    return {...r,test,count:n}
  })
  const votes=rows.reduce((v,r)=>v+r.count,0)
  return {rows,votes,forbid:votes>0}
}
export function solve(rec,proof,e){
  const edges=new Set(), retained=new Set(), violation=new Set()
  for(const p of rec.pairs){
    const k=key(p.a,p.b)
    if(p.margin>2*e){
      edges.add(k)
      if(p.anchor)retained.add(k)
      if(proof.alternative[p.a]===proof.alternative[p.b])violation.add(k)
    }
  }
  return {edges,retained,violation}
}
export function basis(proof){
  let keys=[]
  for(let j=1;j<4;j++)for(let i=0;i<j;i++)keys.push(key(proof.seed[i],proof.seed[j]))
  for(const [x,...w] of proof.tree)for(const v of w)keys.push(key(x,v))
  return keys
}
export function movement(q){
  return q.swap?'Swap IDs '+q.a+' and '+q.b:'Move ID '+q.a+' to group '+q.b
}
export function check(rec){
  const pairs=new Map()
  let missed=0,all=0
  need(rec.pairs.length===496 && rec.proofs.length===2)
  for(const p of rec.pairs){
    const {a,b,rows}=p,k=key(a,b)
    need(a<b && ids.includes(a) && ids.includes(b) && !pairs.has(k))
    need(p.shared===(a%4===b%4) && p.anchor===(a<4&&!p.shared))
    need(p.unseen===!(b<4||a===b%4))
    need(rows.length===3)
    for(let i=0;i<3;i++){
      const r=rows[i]
      need(r.size===[64,192,320][i])
      need(r.hist.at(0)[0]===r.first && r.hist.at(-1)[0]===r.last)
      let n=0,last=0
      for(const [t,f] of r.hist){
        need(Number.isSafeInteger(f)&&f>0 && Number.isSafeInteger(t)&&t>last)
        n+=f;last=t
      }
      need(n===148)
      need(r.miss===(p.shared?n-r.vote:r.vote))
      need(r.first>=2*r.size*(p.shared?2:1))
    }
    need(p.margin===Math.max(...rows.map(r=>4*r.size-r.first)))
    need(p.miss===rows.reduce((n,r)=>n+r.miss,0))
    need((p.margin>0)===!p.shared)
    need(p.miss<222)
    missed+=p.miss
    all+=444
    pairs.set(k,p)
  }
  need(all===220224 && missed===rec.sets.pair_new.voteMiss+rec.sets.pair_seen.voteMiss)
  need(rec.pairs.filter(p=>p.unseen).length===462)
  need(rec.exclusion.anchorRadius===Math.min(...rec.pairs.filter(p=>p.anchor).map(p=>Math.floor((p.margin-1)/2))))
  need(rec.exclusion.fullRadius===Math.min(...rec.pairs.filter(p=>!p.shared).map(p=>Math.floor((p.margin-1)/2))))
  for(const [i,q] of rec.proofs.entries()){
    const r=q.radius
    need(q.swap===!!i && r>=0)
    const selected=basis(q), known=new Set(q.seed)
    need(q.seed.length===4 && q.seed.every((v,j)=>ids.includes(v)&&v%4===j))
    for(const [x,...others] of q.tree){
      need(!known.has(x) && ids.includes(x) && others.length===3 && others.every(y=>known.has(y)))
      need(new Set([x,...others].map(v=>v%4)).size===4)
      known.add(x)
    }
    if(q.swap){
      need(ids.includes(q.omit)&&!known.has(q.omit))
      known.add(q.omit)
    }
    need(known.size===32)
    need(selected.length===90-i*3 && new Set(selected).size===selected.length)
    const ok=solve(rec,q,r), next=solve(rec,q,r+1)
    need(selected.every(k=>ok.edges.has(k)))
    need(q.alternative.length===32 && q.alternative.every((c,i)=>c===(i===q.a?(q.swap?q.b%4:q.b):q.swap&&i===q.b?q.a%4:i%4)))
    if(q.swap)for(let c=0;c<4;c++)need(q.alternative.filter(v=>v===c).length===8)
    need(ok.violation.size>0&&next.violation.size===0)
  }
  need(Object.values(rec.sets).reduce((n,x)=>n+x.blocks,0)===990268)
  need(Object.values(rec.sets).reduce((n,x)=>n+x.grids,0)===6691)
  return pairs
}
