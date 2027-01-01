import {ok} from './decode.mjs'
import {modes} from './bridge.mjs'
import {pressure} from './layer.mjs'

const index=Array.from({length:23},(_,i)=>i)
const sum=a=>a.reduce((a,b)=>a+b,0)
const mid=a=>a.slice().sort((a,b)=>a-b)[6]
const triple=a=>[Math.min(...a),mid(a),Math.max(...a)]
const eq=(a,b)=>ok(JSON.stringify(a)===JSON.stringify(b),'Inconsistent values '+JSON.stringify([a,b]))
export function replayRecords(row,raw){
  const all=raw.map(trial=>{
    const a=trial.slice().sort((a,b)=>a[0]-b[0])
    eq(a.map(v=>v[0]),index)
    for(const v of a){
      ok(v.length===5&&v.every(Number.isSafeInteger))
      const [j,p,q,h,y]=v
      ok(Math.min(p,q,y)>0&&h>=0&&Boolean(h)===Boolean(j))
    }
    return a
  })
  eq(all.length,14)
  const keep=all.slice(1)
  for(const j of index){
    eq(triple(keep.map(y=>y[j][4])),row.actual[j])
    eq(triple(keep.map(y=>y[j][4]-y[0][4])),row.paired[j])
    eq(triple(keep.map(y=>y[j][4]-y[j][2])),row.ownPrime[j])
  }
  return keep
}
export function auditClock(row,conditions){
  eq([row.op,row.d],['at_layernorm',4096])
  const t=row.t,ur=256*t+512
  for(const mode of modes){
    const z=row.detail[mode],cap='DM'.includes(mode[2])?690858:1036288
    const span=64*t+128+('AD'.includes(mode[2])?64*t+2*Math.ceil(t/32):0)
    eq(z.pressure,conditions.map(v=>pressure(mode,v.union)))
    eq(z.route,z.pressure.map(v=>v+span<=cap?0:v))
    eq(z.cold.miss,ur)
    if(span<=cap)eq(z.again.miss,0)
    for(const v of [z.cold,z.again,...Object.values(z.arms)]){
      eq([v.issues,v.barriers,v.bytes,v.calls,v.writes,v.cap,v.span,v.invalidated],
         [t*5150,t*20,t*90176,t*354,t*258,cap,span,0])
      eq(v.ns,Math.ceil(v.ticks*125/254))
      eq(v.sectors,v.miss+v.writes)
      eq(v.ready+v.pending+v.miss,2560*t)
      ok(v.miss<=ur&&v.ticks>=v.serviceFloor)
      eq(v.lanes,mode[0]==='R'?240:1)
      eq(v.floors,+mode[1])
    }
    for(const j of index){
      const a=z.arms[z.route[j]]
      eq([a.ns,a.ticks,a.miss],[row.ns[mode][j],row.ticks[mode][j],row.miss[mode][j]])
    }
    eq(z.arms[cap].ticks,z.cold.ticks)
  }
}
export function score(rows,key){
  const out={mae:0,delta:0,deltaBias:0,paired:0,within:0,inside:0,bias:0,n:0,k:0,mape:0,better:0,worse:0,opposite:0,changed:0,decrease:0}
  const pct=[]
  for(const r of rows)for(const j of index){
    const [l,m,h]=r.actual[j],v=r.ns[key]
    const a=m-r.actual[0][1],p=v[j]-v[0],e=Math.abs(v[j]-m)
    ok(v.length===23&&Number.isSafeInteger(v[j])&&v[j]>0)
    out.n++;out.mae+=e;out.bias+=v[j]-m;out.within+=+(10*e<=m);out.inside+=+(l<=v[j]&&v[j]<=h)
    pct.push(e/m)
    if(!j)continue
    const u=Math.abs(p-a)
    out.k++;out.delta+=u;out.deltaBias+=p-a;out.paired+=Math.abs(p-r.paired[j][1])
    out.better+=+(u<Math.abs(a));out.worse+=+(u>Math.abs(a))
    out.changed+=+(p!==0);out.decrease+=+(p<0);out.opposite+=+(p*a<0)
  }
  out.mape=sum(pct)*100/out.n
  return out
}
// Independent interval audit. Iterate over every integer reference in
// the sample interval, independently of the proof's partition.
export function exhaustive(row,key){
  const y=row.actual,a=row.ns[key],b=row.ns.R1A
  let lo=Infinity,hi=-Infinity,center=0
  const [l0,x,h0]=y[0]
  for(let ref=l0;ref<=h0;ref++){
    let floor=0,ceil=0
    for(let i=1;i<23;i++){
      const u=ref+a[i]-a[0],v=ref+b[i]-b[0]
      const [l,m,h]=y[i]
      const one=Math.abs(l-u)-Math.abs(l-v),two=Math.abs(h-u)-Math.abs(h-v)
      floor+=Math.min(one,two);ceil+=Math.max(one,two)
      if(ref===x)center+=Math.abs(m-u)-Math.abs(m-v)
    }
    lo=Math.min(lo,floor);hi=Math.max(hi,ceil)
  }
  return [lo,center,hi]
}
export function audit(study,raw){
  const {rows,total,sizes,conditions}=study
  eq([rows.length,conditions.length,new Set(rows.map(r=>r.t)).size],[12,23,12])
  const panels=rows.map(r=>[sizes[r.t],[r]])
  panels.push([total,rows])
  for(const r of rows){
    auditClock(r,conditions)
    if(raw)replayRecords(r,raw[r.key])
  }
  for(const [panel,set]of panels){
    for(const [m,t]of Object.entries(panel.methods)){
      const v=score(set,m)
      for(const k of Object.keys(v))ok(Math.abs(v[k]-t[k])<1e-8,m+' '+k)
    }
    for(const [m,z]of Object.entries(panel.vs)){
      eq(z.gain,panel.methods[m].delta-panel.methods.R1A.delta)
      const p=set.map(r=>exhaustive(r,m))
      eq([z.min,z.gain,z.max],[0,1,2].map(j=>sum(p.map(a=>a[j]))))
    }
  }
  return {sizes:rows.length,changes:rows.length*22,durations:rows.length*23,records:raw?rows.length*23*14:0,
    counters:rows.reduce((n,r)=>n+sum(modes.map(m=>(2+Object.keys(r.detail[m].arms).length)*26)),0)}
}
