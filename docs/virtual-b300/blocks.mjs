export const paths = [
  ["resident_test", "Resident · poll"],
  ["cold_test", "Cold · poll"],
  ["stream_test", "Streaming · poll"],
  ["resident_fast", "Resident · park"],
  ["cold_fast", "Cold · park"],
  ["stream_fast", "Streaming · park"],
]
export function difference(a,b) {
  const values=paths.map(([k,name])=>({name,k,a:a[k],b:b[k],delta:b[k]-a[k]}))
  if(!values.every(v=>Number.isSafeInteger(v.a)&&v.a>0&&Number.isSafeInteger(v.b)&&v.b>0)) throw new Error("missing forecast")
  if(![a.actual,b.actual].every(v=>Number.isSafeInteger(v)&&v>0)) throw new Error("missing observation")
  const lo=Math.min(...values.map(v=>v.delta)), hi=Math.max(...values.map(v=>v.delta))
  const actual=b.actual-a.actual, distance=Math.max(lo-actual,actual-hi,0)
  const sum=a.actual+b.actual, rejects=100*distance>3*sum
  const robust=rejects?Math.floor((100*distance-3*sum-1)/200):null
  return {values,lo,hi,actual,distance,sum,percent:100*distance/sum,rejects,robust}
}
