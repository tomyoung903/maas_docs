// Integer arithmetic only. The simulator reads no observed clock values.
export const digest='8cdb3be110a0412ce98525fa9f5825836740958c05a6c89c467668e373c7def1'

// A feasible clock exists iff both terms are <= the measured block time.
// n is the stage count, d the buffer depth, c the service and f the gap.
export function earliest(n,d,c,f){
  if(![n,d,c,f].every(Number.isSafeInteger)||n<1||d<1||c<1||f<0||Math.max(n,d,c,f)>1000000)throw Error('Use positive integer inputs and a nonnegative delay')
  const q=Math.floor((n-1)/d)
  const bulk=n*c+f
  const reuse=(1+(n-1)%d+q)*c+(1+q)*f
  return {bulk,reuse,end:Math.max(bulk,reuse)}
}

export function trace(n,d,c,f){
  const done=[],slots=Array(d).fill(0)
  let at=0
  for(let i=0;i<n;i++){
    const slot=i%d,from=slots[slot]
    const first=from+f
    const start=Math.max(at,first)
    at=start+c
    done.push({i,slot,from,first,start,end:at})
    slots[slot]=at
  }
  if(at!==earliest(n,d,c,f).end)throw Error('Inconsistent schedule')
  return done
}

function unpack(seq,N){
  const t=new Uint32Array(N)
  let at=0,x=0,canRepeat=false
  for(const k of seq){
    if(!Number.isSafeInteger(k)||!k||at>=N)throw Error('Invalid clock stream')
    if(k>0){
      x+=k
      if(x>=2**32)throw Error('Time out of range')
      t[at++]=x
    }else{
      if(!canRepeat||at-k>N)throw Error('Bad run')
      t.fill(x,at,at-k)
      at-=k
    }
    canRepeat=k>0
  }
  if(at!==N)throw Error('Incomplete clock stream')
  return t
}

export function expand(data){
  let total=0
  const ids=new Set()
  const result=data.records.map(({board,n,d,arm,best,count,words})=>{
    const id=[board,n,d,arm].join('/')
    if(ids.has(id)||![24,70,96].includes(n)||![1,2,4,8].includes(d)||![0,1].includes(arm)||!['A','B'].includes(board))throw Error('Invalid group')
    ids.add(id)
    const values=unpack(words,count)
    if(best[8]!==values[0]||!values[0]||[best[0],best[3],best[6],best[7]].join('/')!==id)throw Error('Minimum disagrees')
    total+=count
    return {board,n,d,arm,best,count,values,id}
  })
  if(total!==707200||ids.size!==48)throw Error('Missing observations')
  return result
}
export function select(rows,board='AB',arm='both'){
  const chosen=rows.filter(r=>board.includes(r.board)&&(arm==='both'||String(r.arm)===arm))
  if(!chosen.length)throw Error('Select a board and a call')
  return chosen
}

// How many observations would finish strictly too early?
export function below(x,key){
  let lo=0,hi=x.length
  while(lo<hi){
    const p=(lo+hi)>>>1
    if(x[p]<key)lo=p+1
    else hi=p
  }
  return lo
}

export function cap(rows,c,e=0){
  let limit=Infinity
  for(const r of rows){
    const t=r.values[0]+e
    const q=Math.floor((r.n-1)/r.d)
    limit=Math.min(limit,t-r.n*c,Math.floor((t-(1+(r.n-1)%r.d+q)*c)/(q+1)))
  }
  return Math.max(-1,limit)
}
export function maxCost(rows,f,e=0){
  let limit=Infinity
  for(const r of rows){
    const t=r.values[0]+e
    const q=Math.floor((r.n-1)/r.d)
    limit=Math.min(limit,Math.floor((t-f)/r.n),Math.floor((t-(q+1)*f)/(1+(r.n-1)%r.d+q)))
  }
  return Math.max(0,limit)
}

export function inspect(rows,c,f,e=0){
  const outcomes=rows.map(r=>{
    const {bulk,reuse,end}=earliest(r.n,r.d,c,f)
    const min=r.values[0],short=end-min
    return {r,bulk,reuse,end,min,short,count:below(r.values,end-e)}
  }).sort((a,b)=>b.short-a.short||b.count-a.count||a.r.id.localeCompare(b.r.id))
  return {outcomes,limit:cap(rows,c,e),service:maxCost(rows,f,e),
    needed:Math.max(0,outcomes[0].short),critical:outcomes[0],
    count:outcomes.reduce((n,r)=>n+r.count,0),total:rows.reduce((n,r)=>n+r.count,0)}
}

// Fixed service order for two differently sized copies. This is a
// separate hypothesis test, not a conclusion of the unordered theorem.
export function ordered(n,d,rule,style,point,aLag,bLag){
  const gate=(a,reply,part)=>Math.min(
    Math.max(a+part.direct,reply+part[point][0]),
    Math.max(a+part.again,reply+part[point][1]))
  let port=0,last=0
  const replies=[]
  function issue(when,lag,c){
    const release=when+lag
    const start=Math.max(when,port)
    if(style==='before')port=Math.max(start,release)+c
    else if(style==='last')port=Math.max(start+c,release+1)
    else if(style==='hidden')port=start+c
    else throw Error('Invalid model')
    return Math.max(port,release)
  }
  for(let i=0;i<n;i++){
    const start=i===0?rule.first:i<d?last+rule.next:gate(last+rule.toTest,replies[i-d],rule.reuse)+rule.post
    last=start+rule.ab
    const a=issue(start,aLag,64)
    const b=issue(last,bLag,128)
    replies.push(Math.max(a,b))
  }
  let at=last+rule.last
  for(let i=n-d;i<n;i++){
    at=gate(at,replies[i],rule.drain)
    at+=i===n-1?rule.finish:rule.more
  }
  return at
}

export function alternate(rows,rules,style,mode,point,f){
  const raw=(r,a,b)=>ordered(r.n,r.d,rules[r.d][mode],style,point,a,b)
  const limits=['A','B','both'].map(which=>{
    let low=-1,high=200000
    while(low+1<high){
      const mid=(low+high)>>1
      if(rows.every(r=>raw(r,which==='B'?0:mid,which==='A'?0:mid)<=r.values[0]))low=mid
      else high=mid
    }
    return low
  })
  const count=rows.reduce((n,r)=>n+below(r.values,raw(r,f,f)),0)
  return {limits,count}
}

export function slowCap(n,available,x,h){
  if(![0,10,50].includes(x)||![0,294].includes(h))throw Error('Invalid line rule')
  const slack=available-n*(192+h)
  if(slack<0)return -1
  if(h===294)return Math.min(192*n,52*n+slack,(116-2*x)*n+2*slack)
  return Math.min(192*n,192*Math.floor(slack/434)+Math.max(0,slack%434-242))
}
