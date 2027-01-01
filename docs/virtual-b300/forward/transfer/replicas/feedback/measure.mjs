// Whole and split may choose layouts independently. The frequency at each
// launch can be anywhere in the specified interval. Unknown overhead in ns
// is nonnegative, constant within each kernel and grid, and absent from
// the absolute predictions. This file only tests whether data reject a rule.
export const designs=[
 {index:7,name:'fmax',n:16192,pick:[1,2,5],pair:[1,2],high:52834,low:43010,two:43122},
 {index:14,name:'f16-addcmul',n:11777,pick:[2,3,12],pair:[3,12],high:45069,low:43602,two:43698}
]
const ok=(a,msg)=>{if(!a)throw Error(msg)}
const whole=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n
function clocks(low,high){
  ok(whole(low,10000)&&low>0&&whole(high,10000)&&high>=low,'Set increasing integer clock bounds from 1 to 10,000 MHz. Equal bounds are allowed.')
}
// Times and per-reading error budgets are integer picoseconds.
// All membership tests are exact. Only display conversions use decimals.
export function thresholds(k,low,high,E){
  const d=designs[k]
  clocks(low,high)
  ok(whole(E,100000000),'Use 0 through 100,000 ns, with at most three decimals.')
  function threshold(x){
    const h=d.high*low-x*high
    const gap=h*1000000
    const denom=4*low*high
    return {numerator:Math.max(gap,0),denominator:denom,
       ns:Math.max(0,gap/denom/1000),
       separated:BigInt(gap)>BigInt(E)*BigInt(denom),
       possible:h>0}
  }
  return {best:threshold(d.low),pair:threshold(d.two)}
}
export function score(items,low,high,E){
  clocks(low,high)
  ok(whole(E,100000000),'Invalid error budget.')
  ok(items.every(({time,cycles})=>whole(time,1000000000)&&time>0&&whole(cycles,20000000)&&cycles>0),
     'Supply positive durations up to 1,000,000 ns, with at most three decimals.')
  // Compare max(t - E - c/slow, 0) with min(t + E - c/fast).
  let lower=0,upper=null
  for(const {time,cycles}of items){
    const a=(time-E)*low-cycles*1000000
    const b=(time+E)*high-cycles*1000000
    lower=Math.max(lower,a)
    upper=upper===null?b:Math.min(upper,b)
  }
  const feasible=upper===null||BigInt(lower)*BigInt(high)<=BigInt(upper)*BigInt(low)
  return {feasible,low:lower/(1000*low),high:upper===null?null:upper/(1000*high)}
}
export function evaluate(job,pick,times,low,high,E){
  ok(pick.length===times.length&&pick.every(n=>whole(n,12)&&n>0),'Check launch numbers.')
  const use=[]
  for(let i=0;i<times.length;i++)if(times[i]!==null)use.push(i)
  const fits=job.ticks.map(r=>score(use.map(i=>({time:times[i],cycles:r[pick[i]-1]})),low,high,E))
  return {fits,whole:fits[0].feasible||fits[2].feasible,split:fits[1].feasible||fits[3].feasible,used:use.length}
}
export function ps(value){
  const t=String(value).trim()
  if(!t.length)return null
  ok(/^[0-9]{1,7}(?:[.][0-9]{1,3})?$/.test(t),'Use nanoseconds, with at most three decimals.')
  const [a,b='']=t.split('.')
  return Number(a)*1000+Number(b.padEnd(3,'0'))
}
