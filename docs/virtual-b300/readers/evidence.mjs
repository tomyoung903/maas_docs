export function requireOK(v){if(!v)throw Error('Reader evidence check failed')}
const ok=requireOK,almost=(x,y)=>ok(Number.isFinite(y)&&Math.abs(x-y)<1e-10)
export const fmt=v=>v.toLocaleString('en-US'), pr=(e,n=3)=>(100*e).toFixed(n)+'%',tid=i=>'0x'+i.toString(16).padStart(3,'0')
export const warps=m=>Array.from({length:12},(_,i)=>i).filter(i=>m>>i&1)
export function layout(m){
  ok(Number.isInteger(m)&&m>0&&m<4096)
  const ids=warps(m),counts=[0,0,0,0]
  for(const i of ids)counts[i%4]++
  const peak=Math.max(...counts)
  return {m,ids,counts,peak,unit:peak*16384,shared:ids.length*4096}
}
export function bench(d,m){
  const v=layout(m),[lo,y,hi]=d.spans[m-1].slice().sort((a,b)=>a-b)
  return {...v,lo,y,hi,err:Math.abs(v.unit/y-1),err2:Math.abs(v.shared/y-1)}
}
export const lengths=[256,1024,4096,16384,65536]
export function verifyLine(line){
  const {w,m,k,ticks,frac,integer,active}=line
  ok([8,16,32,64,128].includes(w))
  const {peak}=layout(m)
  ok(k===(peak===1&&[16,64,128].includes(w)?74:64*peak))
  ok(ticks.length===5&&ticks.every(z=>z.length===2&&z.every(x=>Number.isInteger(x)&&x>0&&x<20000000)&&z[0]<=z[1]))
  const offset=ticks.map(([a,b],i)=>[a-lengths[i]*k,b-lengths[i]*k])
  const lo=Math.max(...offset.map(a=>a[0])),hi=Math.min(...offset.map(a=>a[1]))
  const gap=Math.max(0,Math.ceil((lo-hi)/2))
  ok(gap===integer)
  const end=lengths[4]-lengths[0]
  ok((k-1)*end<ticks[4][0]-ticks[0][1]-2*gap&&(k+1)*end>ticks[4][1]-ticks[0][0]+2*gap)
  const edges=[]
  for(let a=0;a<4;a++)for(let b=a+1;b<5;b++){
    edges.push({a:lengths[a],b:lengths[b],d:lengths[b]-lengths[a],min:ticks[b][0]-ticks[a][1],max:ticks[b][1]-ticks[a][0]})
  }
  let best=0,wit=false
  for(const l of edges)for(const h of edges){
    const b=(l.min*h.d-h.max*l.d)/(2*(l.d+h.d))
    best=Math.max(best,b)
    if([l.a,l.b,h.a,h.b].every((v,i)=>v===active[i])&&Math.max(0,b)===frac[0]/frac[1])wit=true
  }
  ok(wit&&active.length===4&&frac.length===2&&frac.every(Number.isSafeInteger)&&frac[1]>0&&best===frac[0]/frac[1])
  return {...line,offset,best,lo,hi}
}
function summarize(d,top,low){
  const a=top.map(m=>bench(d,m)),n=a.length
  ok(n===d.scores[low].n)
  for(const key of ['unit','shared']){
    const q=d.scores[low][key],errs=a.map(t=>Math.abs(t[key]/t.y-1)).sort((a,b)=>a-b)
    const mean=errs.reduce((x,y)=>x+y)/n
    almost(mean,q.error);almost((errs[(n-1)>>1]+errs[n>>1])/2,q.middle);almost(errs.at(-1),q.worst);almost(errs[Math.ceil(n*.9)-1],q.p90)
    ok(q.within===errs.filter(y=>y<=.01).length)
    if(!d.robust.robust[low])continue
    let lo=0,hi=0,peak=0
    for(const v of a){
      const x=v[key],e=Math.abs(x/v.lo-1),f=Math.abs(x/v.hi-1)
      lo+=v.lo<=x&&x<=v.hi?0:Math.min(e,f)
      hi+=Math.max(e,f);peak=Math.max(peak,e,f)
    }
    const t=d.robust.robust[low][key]
    almost(lo/n,t.bounds[0]);almost(hi/n,t.bounds[1]);almost(peak,t.peak);almost(mean,t.mean)
    if(low==='all'&&key==='unit')ok(Math.ceil(1e6*peak)===d.ppm)
  }
  return a
}
function checkBoard(d){
  ok(['stable','total','overlap','same'].every(x=>d.counts[x]===18573))
  ok(d.spans.length===4095&&d.spans.every(x=>x.length===3&&x.every(y=>Number.isInteger(y)&&y>0&&y<1000000)))
  const ids=d.spans.map((_,j)=>j+1)
  summarize(d,ids,'all');summarize(d,ids.slice(255),'third');summarize(d,ids.slice(0,255),'familiar')
  for(let p=1;p<=3;p++){
    const t=summarize(d,ids.filter(i=>layout(i).peak===p),['','single','pair','triple'][p]),r=d.rank[p]
    ok(t.length===r.n&&r.n===[0,255,2145,1695][p])
    ok(r.lo===Math.min(...t.map(s=>s.lo))&&r.hi===Math.max(...t.map(s=>s.hi)))
  }
  for(const k of ['4','12']){
    const c=d.certificates[k],b=c.masks.map(m=>d.spans[m-1]),vol=2*254*16384
    ok(b.length===(k==='4'?6:9)&&b.every((x,i)=>x[0]===c.first[i]))
    const lim=t=>Math.floor((vol-1)/Math.max(...t))
    ok(c.rate===lim(c.first)&&c.robust===lim(b.flat())&&c.fastest===lim(b.map(x=>Math.min(...x))))
  }
  const lines=d.affine.map(verifyLine)
  ok(lines.length===205&&new Set(lines.map(r=>r.w+'-'+r.m)).size===205&&new Set(lines.map(r=>r.m)).size===41)
  ok(lines.filter(s=>s.integer===0).length===d.robust.periods.expected)
  ok(lines.filter(s=>s.integer>0).length===d.robust.periods.empty)
  return {...d,lines}
}
export function decodeLoop(raw){
  const {words,pc,span}=raw
  ok(words.length===20&&words.every(s=>/^[0-9a-f]{32}$/.test(s))&&Number.isInteger(pc))
  const text=words.map(x=>BigInt('0x'+x)),loads=text.filter(x=>(x&65535n)===0x79een)
  ok(loads.length===16&&loads.every(x=>((x>>83n)&7n)===3n))
  const ids=loads.map(x=>Number((x>>110n)&7n)),waits=loads.map(x=>Number((x>>116n)&63n))
  const edges=ids.map((id,j)=>{
    const i=waits.findIndex(mask=>mask&(1<<id))
    ok(id<6&&i>=0&&i<=j&&waits.slice(j+1).every(m=>!(m&(1<<id))))
    return {i,j,n:(j-i+1)*4}
  })
  ok(span===Math.max(...edges.map(x=>x.n)))
  return {ids,waits,span,words,pc,text,edge:edges.find(e=>e.n===span)}
}
export const pairs=[[106,2],[1,2],[115,116],[123,124]]
export function bitProof(raw){
  ok(raw.archive==='8654d3d29ab8cbeae22dbcc1d49784a450f474b9c9bdb7f17fd03f44b069e44e'&&raw.seal==='bb71380913282222d43c56d171c2b1250aea3b9168b985eac2bc8ba746a0864e')
  const m=Object.fromEntries(Object.entries(raw.items).map(([k,r])=>[k,decodeLoop(r)]))
  return pairs.map(([a,b],j)=>{
    const u=m[a],v=m[b]
    ok(u.pc===v.pc&&u.pc===[3344,3344,3376,3440][j])
    let flips=0
    for(let i=0;i<20;i++){
      const mask=u.text[i]^v.text[i],expected=j===0&&i===17?1:j===1&&(i===16||i===17)?7:0
      ok(mask===BigInt(expected)<<110n)
      flips+=expected===1?1:expected===7?3:0
    }
    return {a,b,u,v,flips}
  })
}
export function checked(data,raw){
  ok(data.seal==='15e6af50b183723ca0fbb340cb7e5225f7f6d86e0664c1107db9807f98e47a33'&&data.prior==='ba5709a3b253a91ed1d5409b594609bda9e7c5ec41e6592d56e9e9d9b6cd63b4')
  ok(['AB','B'].includes(Object.keys(data.boards).sort().join('')))
  const boards=Object.fromEntries(Object.entries(data.boards).map(([id,r])=>[id,checkBoard(r)]))
  ok(bench(boards.B,7).y===16356&&bench(boards.B,273).y===49080)
  return {boards,assays:bitProof(raw)}
}
