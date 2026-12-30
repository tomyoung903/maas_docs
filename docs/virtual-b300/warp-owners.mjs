// A capacity bound. The algorithm never reads elapsed kernel time.
export function enumerate(ids=[0,1,2,3,4,5,6,7]){
  if(!ids.length)return [[]]
  const [x,...rest]=ids
  return rest.flatMap(y=>enumerate(rest.filter(i=>i!==y)).map(m=>[[x,y],...m]))
}
export const families=enumerate()
export const certificate=[22,36,23,42,17]
export const striped=[[0,4],[1,5],[2,6],[3,7]]
export function deficit(r,i,j){
  return 4*r.length+Math.min(r.open[i],r.open[j])-Math.max(r.close[i],r.close[j])
}
export function test(rows,radius){
  if(!Number.isSafeInteger(radius)||radius<0)throw new Error('invalid radius')
  const edges=Array.from({length:8},()=>Array(8).fill(0))
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
    let d=0
    for(const r of rows)d=Math.max(d,deficit(r,i,j))
    edges[i][j]=edges[j][i]=d
  }
  const live=families.filter(m=>m.every(([i,j])=>edges[i][j]<=2*radius))
  const counts=Array.from({length:8},()=>Array(8).fill(0))
  for(const m of live)for(const [i,j] of m){counts[i][j]++;counts[j][i]++}
  return {live,counts,edges}
}
export function load(data){
  const rows=data.raw.filter(r=>r.warps===8&&!r.warm)
  if(rows.length!==123||!rows.every(r=>[64,192,320].includes(r.length)&&
      r.open.length===8&&r.close.length===8&&Math.min(...r.open)===0&&
      Math.max(...r.open)<Math.min(...r.close)&&Math.min(...r.close)===r.span))
    throw Error('clock data')
  if(test(certificate.map(i=>rows[i]),15).live.length!==1||test(rows,16).live.length!==6)
    throw Error('unexpected certificate')
  return rows
}
