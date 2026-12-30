export const widths=[9216,10240,12288,14336,16384,18432,20480,24576,32768],rows=[128,512,1024,2048,4096,6144,8192]
export const ops=['fi_mxmm','v_cutlass','v_blockmm'],clocks=['finite','slots','cold','stream'],modes=[...clocks,...ops]
export const names={fi_mxmm:'FlashInfer MX',v_cutlass:'vLLM axis',v_blockmm:'vLLM block',finite:'Finite cache',slots:'Unlimited cache',cold:'Flat placement',stream:'No reuse'}
export const check=(p,detail='Inconsistent width data')=>{if(!p)throw Error(detail)}
export const min=v=>Math.min(...v),max=v=>Math.max(...v),mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const natural=x=>Number.isSafeInteger(x)&&x>=0
const near=(x,y)=>check(Math.abs(x-y)<1e-7,'Computed score differs from record')
const sorted=v=>[...v].sort((a,b)=>a-b)
const mid=v=>{const a=sorted(v);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
export function choice(c,mode){
 check(c.length===3&&modes.includes(mode))
 const which=field=>c.reduce((a,b)=>field(b)<field(a)?b:a)
 const selected=ops.includes(mode)?c[ops.indexOf(mode)]:which(x=>x.ns[mode])
 const others=c.filter(x=>x!==selected),fastest=which(x=>x.mid)
 const best=min(others.map(x=>x.hi)),worst=min(others.map(x=>x.lo))
 const reg=(t,d)=>Math.max(0,100*(t-d)/d)
 return {selected,fastest,loss:reg(selected.mid,fastest.mid),
   lo:reg(selected.lo,best),hi:reg(selected.hi,worst),
   robust:pct=>100*selected.hi<=(100+pct)*worst,
   possible:pct=>100*selected.lo<=(100+pct)*best,
   hit:pct=>100*selected.mid<=(100+pct)*fastest.mid}
}
export function summarize(gs,mode){
 const q=gs.map(g=>choice(g.c,mode)),stat=(flag,pct)=>q.filter(a=>a[flag](pct)).length
 const stat3=pct=>['robust','hit','possible'].map(flag=>stat(flag,pct))
 const span=f=>['lo','loss','hi'].map(k=>f(q.map(z=>z[k])))
 const picks=Object.fromEntries(ops.map(k=>[k,q.filter(z=>z.selected.op===k).length]))
 return {mode,n:gs.length,exact:stat3(0),near:stat3(3),mean:span(mean),worst:span(max),picks}
}
export function timing(xs,mode){
 check(clocks.includes(mode))
 const e=xs.map(r=>(r.ns[mode]-r.mid)/r.mid),u=sorted(e.map(Math.abs))
 const win=c=>xs.filter(r=>100*Math.abs(r.ns[mode]-r.mid)<=c*r.mid).length
 return {mape:100*mean(u),median:100*mid(u),p90:100*u[Math.ceil(0.9*u.length)-1],worst:100*max(u),
   within10:win(10),within20:win(20),early:e.filter(t=>t<0).length,late:e.filter(t=>t>0).length,
   bias:100*mean(e),beforeMin:xs.filter(r=>r.ns[mode]<r.lo).length,afterMax:xs.filter(r=>r.ns[mode]>r.hi).length}
}
function board(data,b){
 const report=b.supplied.report
 check(b.samples.length===189&&report.board===b.id&&report.plan===data.plan&&['A','B'].includes(b.id))
 const xs=[],excluded=[]
 for(const r of data.predictions){
    const s=b.samples[r.index]
    if(!s){excluded.push(r.index);continue}
    check(s.length===21&&s.every(t=>natural(t)&&t>0))
    xs.push({...r,ts:s,mid:mid(s),lo:min(s),hi:max(s)})
 }
 check(excluded.length===report.excluded.length&&report.excluded.every(([i],j)=>excluded[j]===i))
 check(report.trials===xs.length*21)
 const sum=xs.reduce((s,r)=>s+r.m*r.n,0)
 check(natural(b.checked)&&sum<=b.checked&&(excluded.length||sum===b.checked))
 const gs=[]
 for(const m of rows)for(const k of widths){
   const c=ops.map(op=>xs.find(r=>r.m===m&&r.k===k&&r.op===op))
   if(c.every(Boolean))gs.push({m,k,n:k/2,c})
 }
 check(gs.length===report.choices.n&&gs.length>0)
 const checks=modes.map(mode=>summarize(gs,mode))
 for(const s of checks){
    const a=report.choices.results[s.mode],r=b.supplied.ranges[s.mode]
    check(s.exact[1]===a.exact&&s.near[1]===a.within3&&s.n===a.n)
    near(s.mean[1],a.meanLoss);near(s.worst[1],a.worstLoss)
    for(const k of ['exact','near','mean','worst']){
      near(s[k][0],r[k][0]);near(s[k][2],r[k][1]);check(s[k][0]<=s[k][1]&&s[k][1]<=s[k][2])
    }
    for(const op of ops)check(s.picks[op]===(a.picks[op]??0))
 }
 const changed=gs.filter(g=>choice(g.c,'finite').selected!==choice(g.c,'slots').selected)
 check(changed.length===report.choices.changedWinner)
 for(const [tag,set]of Object.entries(report.groups)){
    const match=r=>tag==='all'||r.op===tag||String(r.k)===tag||
      (tag==='refetch'&&r.extra>0)||(tag==='noRefetch'&&r.extra===0)||
      (tag==='same'&&r.ns.finite===r.ns.slots)||(tag==='changed'&&r.ns.finite!==r.ns.slots)
    const subset=xs.filter(match)
    check(set.n===subset.length)
    if(set.n===0)continue
    const counts={tie:0,improved:0,worse:0,crossed:0}
    for(const r of subset){
       const t=r.ns.finite-r.mid,u=r.ns.slots-r.mid
       counts[Math.abs(t)===Math.abs(u)?'tie':Math.abs(t)<Math.abs(u)?'improved':'worse']++
       if(t*u<0)counts.crossed++
    }
    for(const k of Object.keys(counts))check(counts[k]===(set.vsSlots[k]??0))
    for(const mode of clocks){
       const stats=timing(subset,mode)
       for(const [k,v]of Object.entries(stats))near(v,set.results[mode][k])
    }
 }
 if(b.id==='A'){
   check(xs.length===189&&sum===5272043520&&gs.length===63)
   for(const [i,code,m,k,field,value]of [[23,24,128,12288,'hi',30176],[47,37,128,12288,'hi',12096],[130,39,128,10240,'lo',35809],[134,39,128,9216,'lo',25824]]){
     const r=xs[i]
     check(r.code===code&&r.m===m&&r.k===k&&r[field]===value)
   }
   check(xs[130].requested===160440320&&xs[47].bytes===78668288)
 }
 return {id:b.id,xs,gs,checks,changed,sum,excluded,report}
}
export function ceiling(n){
 const bytes=n*(n*(8448+16416)+16384),work=195*n+656
 const tick=work+Math.floor(bytes*2032/7672320)
 return {bytes,work,tick,ns:Math.ceil(1000*tick/2032)}
}
export function proof(bp=348){
 check(natural(bp)&&bp<=10000)
 const a=30176*(1+bp/10000),b=12096*(1+bp/10000),z=35809*(1-bp/10000)
 const local=a*16256/56204,link=b*160440320/78668288
 return {a,b,z,local,link,limit:local+link+1,gap:z-local-link-1}
}
export function study(data){
 check(data.seal==='e849ab039301ece0d516f33f63a069d30da2e9b8b2c8a119a6039ee7b88a398d')
 check(data.plan==='e4173508869502a8561a3bfd13da5d8641674e343f5d221aa71685020206806b')
 check(data.published==='4d9c5fab4bf2281210ea8c688a5298a5c21b36e0')
 const q=data.predictions
 check(q.length===189&&new Set(q.map(r=>r.key)).size===189&&new Set(q.map(r=>[r.k,r.m,r.op].join(':'))).size===189)
 q.forEach((r,i)=>{
   check(r.index===i&&widths.includes(r.k)&&rows.includes(r.m)&&r.n*2===r.k&&ops.includes(r.op))
   check([r.bytes,r.extra,r.requested,r.workers,r.flat,r.evictions,r.code].every(natural))
   check(r.bytes>r.extra&&r.bytes<=r.requested&&r.workers>0&&r.workers<=r.flat&&r.flat<=148)
   check(clocks.every(k=>natural(r.ns[k])&&r.ns[k]>0)&&!!r.extra===(r.ns.finite!==r.ns.slots))
 })
 check(q.filter(r=>r.extra>0).length===91&&q.filter(r=>r.ns.finite<r.ns.slots).length===3)
 check(['A','AB'].includes(data.boards.map(b=>b.id).join('')))
 return data.boards.map(b=>board(data,b))
}
