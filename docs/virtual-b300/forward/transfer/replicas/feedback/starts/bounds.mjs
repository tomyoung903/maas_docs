// All checks use integer MHz and nonnegative, half-integer or integer ns.
// Cycle endpoints are kept in 1/1000 cycle units for the comparisons.
const sort=a=>a.slice().sort((a,b)=>a-b)
export function median(a){
 const s=sort(a),m=s.length
 if(!m)throw Error('Missing trials')
 return (s[(m-1)>>1]+s[m>>1])/2
}
export function basic(rows){
 const columns=[0,1,2].map(i=>rows.map(r=>r[i]))
 const ranges=columns.map(c=>[Math.min(...c),median(c),Math.max(...c)])
 const delta=[[0,1],[1,2],[0,2]].map(([i,j])=>median(rows.map(r=>r[i]-r[j])))
 return {columns,ranges,delta}
}
const clash=(a,b)=>a[0]>b[1]||b[0]>a[1]
export function inspect(ranges,opt){
 const {slow,fast,ns,mode}=opt
 if(![slow,fast,ns].every(Number.isInteger)||slow<1||fast<slow||fast>10000||ns<0||ns>1e6||
  !['ranges','medians'].includes(mode))throw Error('Use a valid clock interval and timing margin.')
 const raw=ranges.map(([a,m,b])=>mode==='medians'?[m,m]:[a,b])
 const intervals=raw.map(([a,b])=>[slow*Math.max(0,a-ns),fast*(b+ns)])
 const [a,b,c]=intervals
 const same12=!clash(a,b),same13=!clash(a,c),same23=!clash(b,c)
 const one=same12&&same13&&same23
 const count=one?1:(same13||same23?2:3)
 const path=one?'A → A → A':same23?'A → B → B':same13?'A → B → A':'A → B → C'
 const diff=(a,b)=>Math.max(0,slow*Math.max(a[0],b[0])-fast*Math.min(a[1],b[1]))
 const e12=diff(raw[0],raw[1]),e13=diff(raw[0],raw[2]),e23=diff(raw[1],raw[2])
 const lower=Math.max(0,Math.ceil((b[0]-c[1])/1000))
 return {intervals,count,path,same12,same13,same23,lower,
     flat:e23/(slow+fast),two:Math.min(e13,e23)/(slow+fast),one:Math.max(e12,e13,e23)/(slow+fast)}
}
export function matching(columns,ns,p){
 const x=sort(columns[1]),y=sort(columns[2])
 let i=0,j=0,k=0
 while(i<x.length&&j<y.length){
    const l=x[i],r=y[j]
    if(100*Math.abs(l-r)<=200*ns+p*(l+r)){i++;j++;k++}
    else if(l<r)i++
    else j++
 }
 let q=0
 for(let i=0;i<x.length;i++)q=Math.max(q,(Math.abs(x[i]-y[i])-2*ns)/(x[i]+y[i]))
 return {matched:k,required:100*q}
}
export function classify(all,opt){
 const tally=[0,0,0,0],data=[]
 for(const [key,record] of Object.entries(all)){
   const r=inspect(record.ranges,opt)
   tally[r.count]++
   data.push({key,r})
 }
 data.sort((a,b)=>b.r.count-a.r.count||b.r.two-a.r.two||b.r.one-a.r.one||a.key.localeCompare(b.key))
 return {tally,data}
}
export function timings(ticks,readings){
 const ns=ticks.map(t=>1000*t/2032)
 const delta=[ns[0]-ns[1],ns[1]-ns[2],ns[0]-ns[2]]
 const errors=ns.map((v,i)=>v-readings.ranges[i][1])
 const mape=errors.reduce((s,v,i)=>s+100*Math.abs(v)/readings.ranges[i][1],0)/3
 return {ns,delta,errors,mape}
}
