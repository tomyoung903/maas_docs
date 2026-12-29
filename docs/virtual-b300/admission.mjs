// Validation only. Nothing here provides inputs to a timing forecast.
function requireThat(ok,why){ if(!ok) throw Error(why) }

export function intervals(grid){
  requireThat(grid.blocks===grid.rows.length,'Wrong number of rows')
  const rows=grid.rows.map(([sm,a,b,c],j)=>{
    requireThat([sm,a,b,c].every(Number.isSafeInteger)&&sm>=0&&sm<148&&a>=0&&a<b&&a%32===0&&b%32===0&&c>0,'Bad mark')
    return {j,sm,a,b,c}
  }).sort((x,y)=>x.a-y.a||x.b-y.b||x.j-y.j)
  requireThat(rows[0].a===0&&Math.max(...rows.map(r=>r.b))===grid.span,'Bad time origin or span')
  return rows
}

// Under independent errors ≤ q, [a+q,b-q) is necessarily occupied.
// All tested intervals have b-a>2q. A connected component cannot split.
// If every component fits, those shortened intervals give an explicit schedule.
export function pack(rows,q,collect=false){
  requireThat(Number.isSafeInteger(q)&&q>=0,'Expected a nonnegative whole number of ns')
  let end=-1,big=0,count=0,first=0,n=0,last=0,beg=0
  const sizes=[]
  for(let i=0;i<rows.length;i++){
    const x=rows[i],l=x.a+q,r=x.b-q
    requireThat(l<r,'The test would erase an interval')
    if(l>=end){
      if(collect&&n)sizes.push(n)
      count++;n=0;beg=i
    }
    end=Math.max(end,r);n++
    if(n>big){big=n;first=beg;last=i}
  }
  if(collect)sizes.push(n)
  return {big,first,last,count,sizes,ok:big<=148}
}

export function minimum(rows){
  let low=-1,high=Math.min(...rows.map(x=>Math.floor((x.b-x.a-1)/2)))
  requireThat(pack(rows,high).ok,'No constructive bound in the positive-interval range')
  while(high-low>1){
    const q=(high+low)>>1
    if(pack(rows,q).ok)high=q
    else low=q
  }
  return high
}

export function columns(rows){
  const grouped=Array.from({length:148},()=>[])
  for(const r of rows)grouped[r.sm].push(r)
  const k=Math.min(...grouped.map(t=>t.length))-1
  requireThat(k>=0,'Not every SM reported')
  const info=grouped.map((seq,sm)=>{
    let body=0,sum=0,lo=Infinity,hi=-1
    for(let j=1;j<seq.length;j++){
      const p=seq[j-1],x=seq[j],gap=x.a-p.b
      requireThat(gap>=0,'Overlapping SM tags')
      if(j<=k){
        sum+=gap;body+=p.b-p.a
        lo=Math.min(lo,gap);hi=Math.max(hi,gap)
      }
    }
    const period=seq[k].a-seq[0].a
    requireThat(body+sum===period,'Interval sum disagrees')
    return {sm,seq,n:seq.length,k,body,sum,period,lo,hi}
  })
  const sorted=info.slice().sort((a,b)=>a.sum-b.sum||a.sm-b.sm)
  let cut=0,sep=0
  for(let i=1;i<sorted.length;i++){
    const jump=sorted[i].sum-sorted[i-1].sum
    if(jump>sep){cut=i;sep=jump}
  }
  const short=sorted.slice(0,cut),long=sorted.slice(cut)
  return {info,k,sep,short,long}
}

export function check(data){
  requireThat(data.SMs===148&&data.shared===184320&&data.occupancy===1&&String(data.block)==='128,1,1','Unexpected launch')
  requireThat(String(data.grids.map(x=>x.blocks))==='148,149,296,297,1184,2368,4736','Unexpected grids')
  let ids,subsequent=0
  const result=new Map()
  for(const g of data.grids){
    const rows=intervals(g),t=minimum(rows),c=columns(rows)
    const cycles={64:4628,128:9172,256:18260}[g.depth]
    for(const r of c.info)for(const x of r.seq.slice(1)){
      requireThat(x.c===cycles,'Subsequent clock mismatch')
      subsequent++
    }
    if(g.blocks>=1184){
      const current=c.short.map(x=>x.sm).sort((a,b)=>a-b).join()
      requireThat(c.short.length===76&&c.long.length===72&&(!ids||ids===current),'Grouping changed')
      ids=current
    }
    const expected={297:80,1184:400,2368:960,4736:720}[g.blocks]||0
    requireThat(t===expected,'Threshold disagrees with the replay')
    result.set(g.blocks,{g,rows,t,c})
  }
  requireThat(subsequent===8142,'Subsequent count mismatch')
  return result
}
