// Independent arithmetic in the browser and Node, without solving any optimization problem.
export function need(q,name='invalid record'){if(!q)throw new Error(name)}
export const S=18288, tri=[0,1,2], pairs=[[0,1],[1,2],[0,2]]
const sum=a=>a.reduce((x,y)=>x+y,0),span=a=>Math.max(...a)-Math.min(...a)
const plus=a=>a.reduce((x,y)=>x+y,0n),times=(x,y)=>plus(x.map((v,i)=>v*y[i]))
const med=a=>{
  const t=[...a].sort((p,q)=>p-q)
  return (t[t.length>>1]+t[(t.length-1)>>1])/2
}
export function readings(src){
  const times=src.trials.map(t=>t.slice(1))
  need([12,13].includes(times.length)&&times.every(t=>t.length===3&&t.every(x=>Number.isSafeInteger(x)&&x>0)))
  const columns=tri.map(i=>times.map(t=>t[i]))
  return {times,positions:columns.map(y=>[Math.min(...y),med(y),Math.max(...y)]),
    paired:pairs.map(([i,j])=>med(times.map(t=>t[i]-t[j])))}
}
export function parseExact(text){
  return JSON.parse(text,(k,x,t)=>typeof x==='number'?BigInt(t.source):x)
}
function speeds(f){
  need(f==='fixed'||f==='wide')
  return f==='fixed'?[9000,9000]:[7620,10160]
}
export function panel(data,which){
  const obs=readings(data)
  return obs.positions.map(([l,x,h],i)=>{
    const v=which==='center'?x:which==='full'?null:obs.times[which][i]
    return v===null?[l,h]:[v,v]
  })
}
export function verify(options,f,range,proof){
  const [fast,slow]=speeds(f).map(BigInt)
  const [u,d,eps,...w]=proof.c.upper,[v,z,...h]=proof.c.lower,[top,bottom]=proof.e
  need(u>0n&&v>0n&&w.length===32&&options.length===32&&h.length===6&&bottom>0n)
  need([...w,d,eps,z,...h].every(x=>x>=0n)&&plus(w)===u&&plus(h)<=v)
  need(plus(h.slice(0,3))<=plus(h.slice(3)))
  need(eps*v===z*u&&top*v*BigInt(S)===bottom*z,'certificate gap')
  const l=range.map(r=>BigInt(r[0]*S)),b=range.map(r=>BigInt(r[1]*S))
  const q=options.map(t=>t.map(BigInt))
  for(const i of tri){
    const moment=times(w,q.map(r=>r[i]))
    need(moment*slow+d+eps>=l[i]*u&&moment*fast+d-eps<=b[i]*u,'primal')
  }
  for(const t of q){
    let total=0n
    for(const i of tri)total+=h[i]*(l[i]-slow*t[i])+h[3+i]*(fast*t[i]-b[i])
    need(total>=z,'dual')
  }
  return {floor:Number(top)/Number(bottom),blocked:top>32n*bottom,
    support:w.flatMap((x,i)=>x?[i]:[]),shift:Number(d)/Number(u)/S}
}
export function separate(ticks,range,f){
  const [fast,slow]=speeds(f)
  let l=-Infinity,u=Infinity
  for(const i of tri){
    l=Math.max(l,S*range[i][0]-slow*ticks[i])
    u=Math.min(u,S*range[i][1]-fast*ticks[i])
  }
  return Math.max(0,-u,(l-u)/2)/S
}
export function estimate(obs,ticks){
  const prediction=ticks.map(x=>x*9000/S)
  const bias=tri.map(i=>prediction[i]-obs.positions[i][1])
  const hit=tri.map(i=>+(Math.abs(9000*ticks[i]-S*obs.positions[i][1])*10<=S*obs.positions[i][1]))
  const percent=tri.map(i=>100*Math.abs(bias[i])/obs.positions[i][1])
  const drops=pairs.map(([i,j])=>(ticks[i]-ticks[j])*9000/S)
  const side=tri.map(i=>9000*ticks[i]<S*obs.positions[i][0]?-1:9000*ticks[i]>S*obs.positions[i][2]?1:0)
  const r=obs.positions.map(([l,m,h])=>[l,h]),m=obs.positions.map(a=>[a[1],a[1]])
  const test=f=>({median:separate(ticks,m,f),range:separate(ticks,r,f)})
  return {estimate:prediction,bias,absolute:bias.map(Math.abs),percent,drops,hit,side,
          fixed:test('fixed'),wide:test('wide')}
}
export function predictions(ref,raw,seed=-1){
  const o=readings(ref)
  need(raw.ticks.length===8)
  const changes=[]
  const clocks=raw.ticks.map((v,j)=>{
    need(v.length===4&&v.every(x=>x.length===3&&x[0]===v[0][0]&&(j!==0||x[0]===ref.old[0])&&x.every(n=>Number.isSafeInteger(n)&&n>0)))
    changes.push(span(v.map(x=>x[1]-x[2]))*9000/S)
    return seed<0?tri.map(i=>sum(v.map(x=>x[i]))/4):v[seed]
  })
  const rules=[...(seed===-1?[ref.old]:[]),...clocks].map(t=>estimate(o,t))
  return {...o,rules,changes}
}
export function group(cases,index){
  const count=cases.length,rs=cases.map(row=>row.rules[index]),mean=a=>sum(a)/a.length
  const col=k=>rs.flatMap(r=>r[k])
  function diff(i){
    const signed=cases.map((o,k)=>rs[k].drops[i]-o.paired[i])
    const mae=mean(signed.map(Math.abs)),zero=mean(cases.map(o=>Math.abs(o.paired[i])))
    return {mae,bias:mean(signed),zero,reduction:zero-mae,nonzero:rs.filter(r=>r.drops[i]!==0).length}
  }
  const counts=f=>rs.filter(r=>r[f].range>32).length
  return {mape:mean(col('percent')),bias:mean(col('bias')),mae:mean(col('absolute')),within:sum(col('hit')),
    n:count*3,early:col('side').filter(x=>x<0).length,fixed:counts('fixed'),wide:counts('wide'),pairs:tri.map(diff)}
}
