import {readFileSync} from 'node:fs'
import {check,basis,solve,stats,need,key} from '../../docs/virtual-b300/warps/exclusions.mjs'
const rows=JSON.parse(readFileSync(new URL('../../docs/virtual-b300/scheduling/warps.json',import.meta.url)))
for(const rec of rows){
  const pairs=check(rec)
  for(const q of rec.proofs){
    const set=basis(q)
    let last=Infinity
    for(let i=0;i<=325;i++){
      const {edges,retained,violation}=solve(rec,q,i)
      need(edges.size<=last)
      last=edges.size
      need((violation.size===0)===(i>q.radius))
      need(set.every(u=>edges.has(u))===(i<=q.radius))
      need((retained.size===90)===(i<=rec.exclusion.anchorRadius))
      need((edges.size===384)===(i<=rec.exclusion.fullRadius))
      for(const [u,p] of pairs)need(stats(p,i).forbid===edges.has(u))
    }
    console.log('Board',rec.board,'swap',q.swap,'sharp',q.radius,'certificate',set.length,'exclusions',solve(rec,q,q.radius).edges.size)
  }
  const p=rec.pairs[0]
  for(const fn of [r=>r.pairs[0].rows[0].first++,r=>r.proofs[1].tree[0][1]=33,r=>r.proofs[0].radius++,r=>r.proofs[1].alternative[0]=12]){
    const copy=structuredClone(rec)
    fn(copy)
    let refused=false
    try{check(copy)}catch{refused=true}
    need(refused)
  }
  console.log('All radii checked for both size assumptions and all pairs. Four corruptions rejected.')
}
