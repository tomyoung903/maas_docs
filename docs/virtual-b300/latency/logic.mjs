// Retrospective comparisons only. The worker imports no part of this module.
export const percent=(x,n=2)=>Number(x).toFixed(n)+'%'
export const micro=x=>(x/1000).toFixed(3)
export const mid=xs=>[...xs].sort((x,y)=>x-y)[(xs.length-1)/2]
export const allow=(row,bp)=>row.minimum[0]*10000<=row.minimum[1]*bp
export const floor=row=>100*row.minimum[0]/row.minimum[1]
export const ordered=xs=>Array.from(new Set(xs)).sort((a,b)=>a-b)
export const isInt=x=>Number.isSafeInteger(x)&&x>0
const valid=(x,what)=>{if(!x)throw Error('Comparison check failed at '+what)}
export function describe(s){
  const [i,l,h,c]=[...s].map(Number)
  return [
    ['Input reads pay for queue service only','Input hits wait at least 294 ticks and misses wait at least 434','All input reads wait at least 294 ticks','All input reads wait at least 434 ticks','Miss latency starts after the input request reaches service'][i],
    ['Stack accesses use the same queues','Stack hits and misses use 294 and 434 ticks','Private stack reads take at least 47 ticks'][l],
    h?'Shared reads wait at least 29 ticks':'Shared reads pay for service only',
    c?'Eight output words share one sector write':'Each output word is charged separately'
  ].join('. ')+'.'
}
export function review(p,m){
  const positions=new Map(p.rules.map((k,i)=>[k,i]))
  valid(positions.size===30&&p.rules.join()===m.rules.join(),'rule list')
  const rows=Object.values(p.proof)
  const batches=ordered(rows.map(q=>Number(q.shape.split('-')[0])))
  const lengths=ordered(rows.map(q=>Number(q.shape.split('-')[1])))
  valid(rows.length===180&&batches.length===6&&lengths.length===15,'size')
  valid(Object.keys(p.times).length===90&&Object.keys(p.clocks).length===48,'programs')
  let lowest=Infinity,highest=0,tally=0,largest='',smallest=''
  const counters=Array.from(positions,()=>({n:0,correct:0,first:0,repeat:0,errors:0,inRange:0,drop:[]}))
  for(const b of batches)for(const t of lengths)for(const device of ['A','B']){
    const id=[b,t,device].join('-'),q=p.proof[id]
    valid(q&&q.shape===b+'-'+t&&q.device===device&&q.source===b+'-'+Math.ceil(t/128),id)
    const [x,y]=p.times[q.shape][device]
    valid(x.length===21&&y.length===21&&x.every(isInt)&&y.every(isInt),'samples')
    const minX=Math.min(...x),maxY=Math.max(...y),dx=mid(x),dy=mid(y)
    valid(minX>maxY&&q.observed[0]===minX&&q.observed[1]===maxY,'separation')
    const variants=p.clocks[q.source]
    valid(variants.length===30&&positions.has(q.rule),'rules')
    const [f,r]=q.extreme
    const seat=variants[positions.get(q.rule)]
    const start=q.units==='clocks'?2:0
    valid(f===seat[start]&&r===seat[start+1]&&r<=f,'attained ratio')
    for(let i=0;i<variants.length;i++){
      const [u,v,j,k]=variants[i]
      valid([u,v,j,k].every(isInt)&&u===Math.ceil(j*1000/2032)&&v===Math.ceil(k*1000/2032),'clock')
      valid(v*f>=u*r&&k*f>=r*j,'lower bound')
      const c=counters[i]
      c.n++;c.correct+=Number(v<u)
      c.first+=Math.abs(u/dx-1);c.repeat+=Math.abs(v/dy-1)
      c.errors+=Math.abs(v/u-dy/dx);c.drop.push(100*(1-v/u))
      c.inRange+=Number(v*minX<=u*maxY&&v*Math.max(...x)>=u*Math.min(...y))
    }
    const a=BigInt(r)*BigInt(minX),z=BigInt(f)*BigInt(maxY)
    valid(a>z&&BigInt(q.minimum[0])*(a+z)===BigInt(q.minimum[1])*(a-z),'exact floor')
    valid(q.lower[0]*f===q.lower[1]*r&&q.upper[0]*minX===q.upper[1]*maxY,'ratios')
    valid(BigInt(q.scale[0])*(a+z)===2n*BigInt(minX)*BigInt(maxY)*BigInt(q.scale[1]),'scale')
    valid(BigInt(q.gap[0])*BigInt(f)*BigInt(minX)===BigInt(q.gap[1])*(a-z),'gap')
    valid(Number.isSafeInteger(q.minimum[0]*10000)&&Number.isSafeInteger(q.minimum[1]*800),'precision')
    if(!largest||floor(q)>floor(p.proof[largest]))largest=id
    if(!smallest||floor(q)<floor(p.proof[smallest]))smallest=id
    lowest=Math.min(lowest,r/f);highest=Math.max(highest,maxY/minX)
    tally+=Number(!allow(q,300))
  }
  for(const [rule,i] of positions){
    const c=counters[i],s=m.score[rule].both
    valid(c.n===180&&c.inRange===0&&s.ratioInRange===0&&c.correct===s.sameDirection,'counts '+rule)
    const close=(a,b)=>Math.abs(a-b)<1e-8
    c.drop.sort((a,b)=>a-b)
    valid(close((c.drop[89]+c.drop[90])/2,s.predReduction)&&
      close(c.first/1.8,s.first.mape)&&close(c.repeat/1.8,s.repeat.mape)&&close(c.errors/1.8,s.ratioMAEPoints),'score '+rule)
  }
  valid(lowest>highest&&tally===146&&largest==='74-383-A'&&smallest==='44-2049-A','endpoints')
  return {batches,lengths,positions,largest,smallest}
}
