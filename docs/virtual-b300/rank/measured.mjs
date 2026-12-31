import {fmt,pc,us,signed,pair,widths,clocks} from './schedules.mjs'
const ok=q=>{if(!q)throw new Error('Top-k validation mismatch')}
const sum=a=>a.reduce((x,y)=>x+y,0)
const mean=a=>sum(a)/a.length
const close=(a,b)=>ok(Math.abs(a-b)<1e-11)
const loss=(a,y)=>Math.abs(a/y-1)
const modes=['stream0','streamR']
const names=['Waves','Refill']
function interval(p,n,gap){
  ok(p.n===n&&p.points.length===n&&p.lower===sum(p.points.map(x=>x[1]))&&p.upper===sum(p.points.map(x=>x[2])))
  close(p.middle,gap)
  ok(p.lower/(n*1e6)<=p.middle+1e-13&&p.middle<=p.upper/(n*1e6)+1e-13)
}
export function readings(data,report){
  ok(report.seal===data.seal&&report.archive===data.archive&&report.forecast===data.forecast)
  const s=report.bands[3].pieces
  ok(report.bands.length===4&&s.pieces===623&&s.unstable===0&&s.changes===1183432&&s.spread===977942)
  ok(Object.keys(report.boards).length>0)
  const out={}
  for(const [id,q]of Object.entries(report.boards)){
    ok(['A','B'].includes(id)&&q.rows.length===249&&q.trials===5229&&!q.excluded.length&&q.verified===3311552)
    const tbl=new Map(q.rows.map((r,i)=>[r.key,{...r,i}]))
    const rows=data.rows.map(r=>{
      const {samples,i}=tbl.get(r.key)
      ok(samples.length===21&&samples.every(t=>Number.isSafeInteger(t)&&t>0))
      const v=[...samples].sort((a,b)=>a-b)
      return {...r,samples,i,time:v[10],lo:v[0],hi:v[20]}
    })
    for(const [label,key,keep]of [['Both','all',r=>true],['Fresh','new',r=>r.fresh],['Familiar','archive',r=>!r.fresh]]){
      const u=rows.filter(keep),g=q.groups[key]
      for(const k of clocks){
        const v=g[k],e=u.map(r=>loss(r.ns[k],r.time))
        ok(v.n===u.length&&v.within10===u.filter(r=>Math.abs(r.ns[k]-r.time)*10<=r.time).length)
        ok(v.below===u.filter(r=>r.ns[k]<r.lo).length&&v.above===u.filter(r=>r.ns[k]>r.hi).length)
        close(mean(e),v.mape);close(Math.max(...e),v.worst)
      }
      const p=q.proof[label]
      interval(p,u.length,g.stream0.mape-g.streamR.mape)
      for(const [r,[i,l,h]]of u.sort((a,b)=>a.i-b.i).map((r,i)=>[r,p.points[i]])){
        ok(i===r.i)
        const diff=x=>loss(r.ns.stream0,x)-loss(r.ns.streamR,x)
        const ys=[r.lo,r.hi,...modes.map(k=>Math.min(r.hi,Math.max(r.lo,r.ns[k])))]
        const lo=Math.min(...ys.map(diff)),hi=Math.max(...ys.map(diff))
        ok(l-1e-7<=lo*1e6&&lo*1e6<l+1+1e-7&&h+1e-7>=hi*1e6&&hi*1e6>h-1-1e-7)
      }
    }
    const pts=widths.flatMap(d=>[148,296].map(t=>{
      const [x,y]=pair(rows,d,t)
      const b=[y.time/x.time,...modes.map(k=>y.ns[k]/x.ns[k])]
      const lo=y.lo/x.hi,hi=y.hi/x.lo
      const u=[y.time-x.time,...modes.map(k=>y.ns[k]-x.ns[k])]
      return {d,t,b,u,x,y,lo,hi,l:y.lo-x.hi,h:y.hi-x.lo}
    }))
    ok(q.delta.rows.length===24)
    for(const [i,r]of pts.entries()){
      const z=q.delta.rows[i],[y,a,b]=r.u
      const gap=t=>Math.abs(a-t)-Math.abs(b-t)
      ok(z.index===i&&z.t===r.t&&z.d===r.d&&z.a===a&&z.b===b&&z.q===y&&z.lo===r.l&&z.hi===r.h)
      ok(z.lower===Math.min(gap(r.l),gap(r.h))&&z.upper===Math.max(gap(r.l),gap(r.h))&&z.middle===gap(y))
      ok(z.waves===Math.abs(a-y)&&z.refill===Math.abs(b-y))
    }
    for(const t of [0,148,296]){
      const a=pts.filter(r=>!t||r.t===t),e=q.edge[t],z=q.delta.groups[t]
      const vs=q.delta.rows.filter(r=>!t||r.t===t)
      for(const k of ['lower','middle','upper','waves','refill'])ok(z[k]===sum(vs.map(r=>r[k])))
      ok(z.n===a.length&&z.preferWaves===vs.filter(r=>r.middle<0).length&&z.preferRefill===vs.filter(r=>r.middle>0).length)
      for(const k of clocks){
        close(mean(a.map(r=>loss(r.y.ns[k]/r.x.ns[k],r.b[0]))),e[k].ratioError)
        ok(e[k].clear===a.filter(r=>r.lo>1||r.hi<1).length)
      }
      const p=q.proof[t?'Edge'+t:'Edges']
      interval(p,a.length,e.stream0.ratioError-e.streamR.ratioError)
      for(const [j,r]of a.entries()){
        const [i,l,h]=p.points[j]
        const diff=y=>loss(r.b[1],y)-loss(r.b[2],y)
        const ys=[r.lo,r.hi,...r.b.slice(1).map(v=>Math.min(r.hi,Math.max(r.lo,v)))]
        const lo=Math.min(...ys.map(diff)),hi=Math.max(...ys.map(diff))
        ok(i===r.x.i&&l-1e-7<=lo*1e6&&lo*1e6<l+1+1e-7&&h+1e-7>=hi*1e6&&hi*1e6>h-1-1e-7)
      }
    }
    out[id]={...q,rows,pts,id}
  }
  return out
}
const result=(a,b,unit='')=>'<td class="purple">'+a+unit+'</td><td class="teal">'+b+unit+'</td>'
const nsv=(n,digits=1)=>n.toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' ns'
const signedNS=n=>(n>0?'+':'')+nsv(n,0)
const limits=(p,d)=>(Math.floor(100*p.lower/d)/100).toFixed(2)+' to '+(Math.ceil(100*p.upper/d)/100).toFixed(2)
export function boardSummary(q){
  const z=q.groups.all,x=q.groups.new,edge=q.edge[0],del=q.delta.groups[0],wins=q.proof.Edges.medianRefill
  const a=(title,n,b,href)=>'<a href="#'+href+'"><span>'+title+'</span><b class="blue">'+n+'</b><small>'+b+'</small></a>'
  const kpis=a('Whole waves · 48 new shapes',pc(x.stream0.mape),'Refill error '+pc(x.streamR.mape),'results')+
    a('Refill · timing ratio error',pc(edge.streamR.ratioError),'Waves error '+pc(edge.stream0.ratioError),'crossings')+
    a('Refill · error in extra time',nsv(del.refill/24,0),'Waves error '+nsv(del.waves/24,0),'crossings')
  const make=(title,n,u,v,p,raw=false)=>{
    const winner=u<v?0:u>v?1:-1
    const f=raw?nsv:pc
    return '<tr><th>'+title+'</th><td>'+n+'</td>'+result(f(u),f(v))+'<td>'+(winner<0?'Tie':names[winner])+'</td><td>'+limits(p,n*(raw?1:10000))+(raw?' ns':' pp')+'</td></tr>'
  }
  const table=[['New shapes','new','Fresh'],['Familiar shapes','archive','Familiar'],['All shapes','all','Both']].map(([s,k,h])=>{
    const g=q.groups[k];return make(s,g.stream0.n,g.stream0.mape,g.streamR.mape,q.proof[h])
  }).join('')+make('Time ratio',24,edge.stream0.ratioError,edge.streamR.ratioError,q.proof.Edges)+
    make('Extra time',24,del.waves/24,del.refill/24,del,true)
  const txt='On board '+q.id+', whole waves finished before the fastest observed time on <b>'+z.stream0.below+' of 249</b> shapes. Refill did so on <b>'+z.streamR.below+'</b>. Refill was closer on <b>'+wins+' of 24</b> ratios and <b>'+del.preferRefill+' of 24</b> differences in nanoseconds.'
  return {kpis,table,txt}
}
export function crossing(q,t,kind,d){
  const a=q.pts.filter(r=>r.t===t),raw=kind==='extra',p=q.proof['Edge'+t],e=q.edge[t],z=q.delta.groups[t]
  const u=raw?z.waves/12:e.stream0.ratioError,v=raw?z.refill/12:e.streamR.ratioError
  const f=raw?signedNS:n=>signed(n,1),g=raw?nsv:pc
  const lo=raw?-500:-.05,hi=raw?5000:1.05,pos=x=>100*(x-lo)/(hi-lo),units=raw?' ns':' pp'
  const marks=raw?[0,1000,2000,3000,4000,5000]:[0,.2,.4,.6,.8,1]
  const axis='<div class="rr-axis">'+marks.map(x=>'<span style="left:'+pos(x)+'%">'+(raw?fmt(x):pc(x,0))+'</span>').join('')+'</div>'
  const plot=axis+a.map(r=>{
    const values=raw?r.u:r.b.map(v=>v-1),mn=raw?r.l:r.lo-1,mx=raw?r.h:r.hi-1
    const label='Width '+fmt(r.d)+', measured '+f(values[0])+', waves '+f(values[1])+', refill '+f(values[2])
    const range='<i class="rr-range" style="left:'+pos(mn)+'%;width:'+(pos(mx)-pos(mn))+'%"></i>'
    const dots=values.map((v,k)=>'<i class="rr-dot rr-c'+k+'" style="left:'+pos(v)+'%"></i>').join('')
    return '<button type="button" data-width="'+r.d+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(r.d===d)+'"><strong>'+fmt(r.d)+'</strong><span class="rr-scale">'+range+dots+'</span><span>'+f(values[0])+'</span></button>'
  }).join('')
  const r=a.find(r=>r.d===d)
  const b=raw?r.u:r.b.map(v=>v-1)
  const detail='<b>'+fmt(d)+' scores per row</b> · '+us(r.x.time)+' → '+us(r.y.time)+'<br>Measured <b>'+f(b[0])+'</b> &nbsp; <span class="purple">Waves '+f(b[1])+'</span> &nbsp; <span class="teal">Refill '+f(b[2])+'</span>'
  const n=raw?z.preferRefill:p.medianRefill
  const note='<b>Refill is closer on '+n+' of 12 pairs.</b> Mean error is '+g(u)+' for waves and '+g(v)+' for refill. Across all recorded ranges the mean error difference is '+(raw?limits(z,12):limits(p,120000))+units+'.'
  return {plot,detail,note}
}
