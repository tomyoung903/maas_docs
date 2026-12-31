// Minimum admission rate from a window anchored at the first end marker.
export const files={
 'fronts.json':'adcff34e7dfab2765d08166f8eca91f2b16a580156af86bffcfe4559847f935c',
 'recheck.json':'e75145310a50a84bedbbb9a6927c8b536dd8b309fe2d6e0bee3c7a6989dff5b7',
 'windows.json':'f320cacd60d12230365b2f72148faeadd12ca6bf243dd77c29dc6861929f78d8'
}
export function check(v,key){if(!v)throw Error('Mismatch in '+key)}
function gcd(x,y){while(y){[x,y]=[y,x%y]}return x}
export function cumulative(row){
  let n=0,last=-1,before=0,curve=[]
  const cap=148*row.slots
  for(const [tick,count] of row.starts){
    check(Number.isSafeInteger(tick)&&tick>last&&Number.isInteger(count)&&count>0,row.id)
    last=tick;n+=count
    if(tick<row.first)before+=count
    if(n>cap)curve.push({dt:tick-row.first,required:n-cap,total:n,tick})
  }
  check(n===row.grid&&row.starts[0][0]===0&&row.first>0&&before<=cap,row.id)
  check(curve.length&&curve[0].dt>0&&row.slots>0&&row.slots<=32,row.id)
  return {curve,before,cap}
}
// All comparisons use integer cross-products. Ratios are for display only.
export function test(row,jitter=32,mhz=2032){
  check(Number.isInteger(jitter)&&jitter>=0&&jitter<=1024&&Number.isInteger(mhz)&&mhz>0&&mhz<=5000,'parameters')
  const {curve,before,cap}=cumulative(row)
  let best=null,late=null
  for(const {dt,required,total,tick} of curve){
    if(required<=1)continue
    const time=dt+2*jitter
    const lhs=1000*(required-1),rhs=mhz*time
    const excess=2*lhs-rhs
    if(!best||lhs*best.rhs>best.lhs*rhs)best={lhs,rhs,dt,time,required,total,tick,excess}
    if(!late||excess>=late.excess)late={dt,required,total,tick,excess}
  }
  check(best&&Number.isSafeInteger(best.lhs*best.rhs),'integer range')
  const {lhs,rhs,dt,time,required,total,tick,excess}=best
  const f=gcd(lhs,rhs)
  const minimumError=Math.max(0,Math.ceil((2000*(late.required-1)-mhz*late.dt)/(2*mhz)))
  const limit=1+Math.floor(rhs/2000)
  check((required>limit)===(excess>0)&&(excess>0)===(late.excess>0)&&
    (minimumError>jitter)===(excess>0),'bound')
  return {id:row.id,curve,cap,before,late,dt,time,required,total,tick,excess,
          rate:[lhs/f,rhs/f],ratio:lhs/rhs,limit,minimumError,
          floorMHz:Math.ceil(2*lhs/time),burst:Math.max(1,required-limit+1),
          slots:Math.max(0,Math.ceil((total-limit)/148))}
}
export function totals(rows,err,mhz){
  const result={}
  for(const r of rows){
    const z=test(r,err,mhz),key=r.group+r.board
    const a=result[key]??={n:0,best:null,reject:[]}
    a.n++
    if(z.excess>0)a.reject.push(z.id)
    if(!a.best||z.rate[0]*a.best.rate[1]>a.best.rate[0]*z.rate[1]||
       (z.rate.join()===a.best.rate.join()&&r.id>a.best.id))a.best=z
  }
  return result
}
export function verify(raw,book,cert){
  const {rows}=raw
  check(rows.length===884&&new Set(rows.map(x=>x.id)).size===884,'launch count')
  check(rows.reduce((a,b)=>a+b.grid,0)===2664296,'number of blocks')
  const byId=new Map(rows.map(x=>[x.id,x]))
  const checks=new Map()
  check(book.tests.length===28&&new Set(book.tests.map(x=>x.key+'-'+x.noise)).size===28,'case count')
  for(const v of book.tests){
    if(!checks.has(v.noise))checks.set(v.noise,totals(rows,v.noise,2032))
    const found=checks.get(v.noise)[v.key]
    check(found.n===v.n&&v.n===v.usable&&found.best.id===v.best&&
      found.best.rate.join()===v.rate.join()&&found.reject.join()===v.fail.join(),v.key+'-'+v.noise)
  }
  check(cert.rows.length===4,'Lean receipt count')
  for(const g of cert.rows){
    const id='a'+g.board+g.run,r=byId.get(id),x=test(r)
    check(r.first===g.fromNs&&x.tick===g.untilNs&&x.total===g.by&&x.required===g.required&&
      x.late.tick===g.last&&x.late.total===g.late&&x.late.required===g.lateRequired&&
      x.rate.join()===g.rate.join()&&x.minimumError===g.jitter&&x.floorMHz===g.mhz&&
      x.burst===g.burst&&x.slots===g.slots&&x.before===2368,id)
  }
  return {byId,checks}
}
