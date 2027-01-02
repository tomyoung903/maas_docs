export const labels=['First available','Cap at 167','Even split']
export const desc=[
  'A freed slot receives the next block until the grid is exhausted. This run has one SM with 168 blocks.',
  'An SM that has already accepted 167 blocks receives no more. Earlier assignments stay unchanged until the cap matters.',
  'The first eight SMs receive 167 blocks each. The other 140 receive 166. Each follows the same warp and memory rules as the reference.'
]
export const colors=['#7a8da3','#649fe7','#51d4bd','#f5b865']
export const bound=(delay,credits)=>(credits?50533:50501)+delay
export const gap=(ticks,base)=>100*(ticks-base)/base
export const threshold=(ticks,credits)=>Math.max(0,Math.floor(100*ticks/101)+1-bound(0,credits))
export function required(freq,min=29504){return Math.ceil((min-32)*freq/1000)}
export const us=(ticks,freq)=>ticks/freq
export const fmt=x=>x.toLocaleString('en-US')
export const micro=v=>v.toFixed(3)+' µs'
export const share=(d,n)=>100*d/n
export function inspect(s,t){
  return s.lanes.map(row=>({
    issue:row.find(([a])=>t===a),
    holds:row.filter(([a,d,r])=>(r===0||r===5)&&a<=t&&t<a+d)
  }))
}
export function findEnd(v){return v.cores.reduce((a,b)=>a.end>=b.end?a:b)}
export function bins(v){
  const totals=[0,0,0,0]
  for(const q of v.cores)totals[q.blocks-165]++
  return totals
}
export function ticksFor(row,u,end){
  const occupied=new Uint8Array(640)
  for(const [tick,d,res] of row){
    if(res!==u)continue
    for(let i=Math.max(0,tick-end+640);i<tick-end+640+d;i++){
      if(i>=640||occupied[i])throw Error('bad resource reservation')
      occupied[i]=1
    }
  }
  return occupied
}
