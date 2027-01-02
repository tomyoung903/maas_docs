// Exact discrete lower bounds for a threshold-only history encoder.
// Inputs are recorded comparisons. No value is returned as a forecast.
export const policies={wide:[4096,0],both:[8192,0],reads:[4096,1]}
export const readings={range:([a,b,c])=>[a,c],pad:([a,b,c])=>[a-32,c+32],median:([a,b,c])=>[b,b]}
const n=12,layouts=1<<(n-1),pow=2**(n-1),size=new Uint8Array(layouts)
for(let a=1;a<layouts;a++)size[a]=size[a>>1]+(a&1)
const require=ok=>{if(!ok)throw Error('Inconsistent checkpoint')}
export const lt=([a,b],[c,d])=>a*d<b*c
export const eq=([a,b],[c,d])=>a*d===b*c
function ratio(a,b){
  if(a<=0)return [0,1]
  let l=a,h=b
  while(h)[l,h]=[h,l%h]
  return [a/l,b/l]
}
export function marks(row,mode){
  return row.actual.map(readings[mode])
}
function spans(input,u,v){
  // Precompute the optimum of every contiguous block of tied histories.
  // Distances to a band are zero inside the band. A median of the 2n
  // endpoints minimizes their sum. At fixed tolerance the count optimum
  // is a maximum overlap of admissible prediction intervals.
  const costs=new Uint32Array(n*n)
  const wrong=new Uint8Array(n*n)
  const worst=Array(n*n)
  for(let i=0;i<n;i++){
    let high=Infinity,low=0
    const endpoints=[],samples=[]
    for(let j=i;j<n;j++){
      const [a,b]=input[j],t=i*n+j
      require(a>0&&a<=b&&b<1000000&&Number.isSafeInteger(a)&&Number.isSafeInteger(b))
      high=Math.min(high,b);low=Math.max(low,a)
      worst[t]=ratio(low-high,low+high)
      endpoints.push(a,b)
      samples.push([(v-u)*a,(v+u)*b])
      if(low<=high)continue
      endpoints.sort((a,b)=>a-b)
      const y=endpoints[j-i]
      let cost=0
      for(let s=i;s<=j;s++)cost+=Math.max(input[s][0]-y,y-input[s][1],0)
      costs[t]=cost
      if((v-u)*low<=(v+u)*high)continue
      let best=0
      for(const [left] of samples){
        let kept=0
        for(const [l,h]of samples)kept+=Number(l<=left&&left<=h)
        if(kept>best)best=kept
      }
      wrong[t]=j-i+1-best
    }
  }
  return {costs,wrong,worst}
}
// Each candidate site separates an interval of adjacent boundaries.
// A union of these bit masks determines the whole partition.
function dividers(x,width){
  const borders=new Uint16Array(layouts)
  for(let p=0;p<n-1;p++){
    let m=0
    const c=2*x[p]+1
    for(let i=0;i<=p;i++)if(c<2*(x[i+1]+width))m|=1<<i
    const bit=1<<p
    for(let k=0;k<bit;k++)borders[k|bit]=borders[k]|m
  }
  return borders
}
function summarize(a,b,c,d,k){
  const best={absolute:Infinity,shapes:Infinity,cases:Infinity,need:[1,1]}
  for(let h=0;h<layouts;h++)if(size[h]===k){
    if(a[h]<best.absolute){best.absolute=a[h];best.absoluteMask=h}
    if(b[h]<best.shapes){best.shapes=b[h];best.shapesMask=h}
    if(c[h]<best.cases){best.cases=c[h];best.casesMask=h}
    if(lt(d[h],best.need)){best.need=d[h];best.mask=h}
  }
  return best
}
export function analyze(mib,rows,policy,mode,u=3,v=100){
  require(rows.length>0&&rows.length<=456&&mib.length===n&&u>=0&&v>=u&&v<=100000&&v>0&&Number.isInteger(u)&&Number.isInteger(v))
  const [rate,idx]=policies[policy]
  const x=mib.map(q=>q*rate)
  const cuts=new Map()
  const absolute=new Float64Array(layouts),shapes=new Uint32Array(layouts),cases=new Uint32Array(layouts)
  const worst=Array(layouts).fill([0,1])
  for(const row of rows){
    const width=row.w[idx]
    if(!cuts.has(width))cuts.set(width,dividers(x,width))
    const split=cuts.get(width)
    const block=spans(marks(row,mode),u,v)
    for(let h=0;h<layouts;h++){
      let errors=0,total=0,pos=0,w=worst[h],mask=split[h]|pow
      do{
        const last=31-Math.clz32(mask&-mask),p=n*pos+last
        errors+=block.wrong[p]
        total+=block.costs[p]
        const r=block.worst[p]
        if(w[0]*r[1]<r[0]*w[1])w=r
        pos=last+1
        mask&=mask-1
      }while(mask)
      absolute[h]+=total
      shapes[h]+=Number(errors>0)
      cases[h]+=errors
      worst[h]=w
    }
  }
  const curve=Array.from({length:n},(_,k)=>summarize(absolute,shapes,cases,worst,k))
  for(let k=1;k<n;k++){
    require(!lt(curve[k-1].need,curve[k].need))
    for(const field of ['absolute','cases','shapes'])require(curve[k-1][field]>=curve[k][field])
  }
  const z=curve[n-1]
  require(!z.need[0]&&!z.absolute&&!z.shapes&&!z.cases)
  return {x,curve,absolute,shapes,cases,worst}
}
export function witness(rows,x,policy,mode,need,k){
  // Every budget below the optimum needs a location inside each window.
  if(!need[0])return []
  const which=policies[policy][1],pairs=[]
  for(const row of rows){
    const width=row.w[which],obs=marks(row,mode)
    for(let i=0;i<11;i++)for(let j=i+1;j<n;j++){
      const l=Math.max(obs[i][0],obs[j][0]),h=Math.min(obs[i][1],obs[j][1])
      if((l-h)*need[1]>=(l+h)*need[0])
        pairs.push({row,i,j,start:x[i],end:x[j]+width,need:ratio(l-h,l+h),obs})
    }
  }
  pairs.sort((a,b)=>a.end-b.end||a.start-b.start||a.row.id-b.row.id)
  const chosen=[]
  let end=0
  for(const p of pairs){
    if(p.start<end)continue
    chosen.push(p);end=p.end
    if(chosen.length===k+1)break
  }
  require(chosen.length===k+1&&chosen.some(t=>eq(t.need,need)))
  return chosen
}
