export const check=(x,why='Unexpected paired predictions or trials')=>{if(!x)throw Error(why)}
export const B=[4,12,44,68,72,74],K=[128,256,384,1024,2048]
export const median=xs=>{
 const a=xs.slice().sort((a,b)=>a-b),n=a.length
 check(n>0)
 return (a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2
}
const near=(a,b)=>check(Math.abs(a-b)<1e-9,'Inconsistent statistics')
export function test(data,observed){
 const rows=data.draws
 check(data.n===90&&data.arms===2&&rows.length===90&&data.seal==='d650d980ad520b96b00694568e6e11eb0956db0d50d4bf0dad620c19ae1523a9')
 check(observed.seal===data.seal)
 const index=new Map()
 for(const x of rows){
  check(B.includes(x.b)&&K.includes(x.boundary)&&Math.abs(x.boundary-x.t)<=1)
  check([x.ns,x.ticks,x.charged,x.dirty].every(v=>v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=0)))
  check(x.ns.every((n,i)=>n>0&&Math.ceil(x.ticks[i]*1000/2032)===n))
  check(x.work===x.b*35651584*Math.ceil(x.t/128))
  index.set(x.b+','+x.t,x)
 }
 check(index.size===90&&new Set(rows.map(x=>x.key)).size===90)
 const triples=rows.filter(r=>r.t===r.boundary)
 const row=(b,t)=>index.get(b+','+t)
 const same=triples.filter(x=>x.ns[0]===row(x.b,x.t-1).ns[0]).length
 const jumps=triples.filter(x=>x.ns[0]<row(x.b,x.t+1).ns[0]).length
 const ties=rows.filter(x=>x.ns[1]===x.ns[0]).length
 const less=rows.filter(x=>x.charged[1]<x.charged[0]).length
 check(same===30&&jumps===30&&ties===90&&less===81)
 const cards=Object.keys(observed.boards)
 check(['A','AB'].includes(cards.join('')))
 for(const name of cards){
  const board=observed.boards[name]
  check(Date.parse(board.start)>Date.parse(data.utc)&&board.rows.length===90)
  const all=[]
  for(const [j,x]of rows.entries()){
   const r=board.rows[j]
   check(r.key===x.key&&r.samples.length===2)
   for(let i=0;i<2;i++){
    const v=r.samples[i]
    check(v.length===21&&v.every(n=>Number.isSafeInteger(n)&&n>0))
    all.push({x,i,actual:median(v),min:Math.min(...v),max:Math.max(...v),pred:x.ns[i]})
   }
  }
  const lookup=new Map(all.map(r=>[[r.x.b,r.x.t,r.i].join(),r]))
  const get=(b,t,i)=>lookup.get([b,t,i].join())
  for(const [id,i]of [['all',null],['first',0],['repeat',1]]){
   const s=board.times[id],a=all.filter(y=>i===null||y.i===i)
   check(s.n===a.length&&s.samples===21*s.n)
   const err=a.map(y=>100*(y.pred/y.actual-1))
   const ab=err.map(Math.abs),sum=x=>x.reduce((a,b)=>a+b,0)
   near(s.mape,sum(ab)/s.n);near(s.medianAPE,median(ab));near(s.worst,Math.max(...ab))
   near(s.wape,100*sum(a.map(y=>Math.abs(y.pred-y.actual)))/sum(a.map(y=>y.actual)))
   near(s.signed,sum(err)/s.n)
   check(s.early===a.filter(y=>y.pred<y.min).length&&s.late===a.filter(y=>y.pred>y.max).length)
   for(const t of [10,20])check(s['within'+t]===a.filter(y=>100*Math.abs(y.pred-y.actual)<=t*y.actual).length)
  }
  function compare(k,pairs){
   const c=board.changes[k]
   const signs=pairs.map(([l,r])=>[Math.sign(r.pred-l.pred),Math.sign(r.actual-l.actual),r.min>l.max?1:r.max<l.min?-1:0])
   const count=f=>signs.filter(x=>f(...x)).length
   check(c.n===pairs.length&&c.faster===count((p,a)=>a<0)&&c.slower===count((p,a)=>a>0))
   check(c.clear===count((p,a,s)=>s)&&c.strictCorrect===count((p,a,s)=>s&&s===p)&&c.correct===count((p,a)=>a===p))
   check(c.strictWrong===count((p,a,s)=>s&&s!==p)&&c.ties===count(p=>!p)&&c.tiedButSeparated===count((p,a,s)=>!p&&s))
   const err=pairs.map(([l,r])=>100*Math.abs((r.pred*l.actual)/(l.pred*r.actual)-1))
   near(c.ratioMAPE,err.reduce((a,b)=>a+b,0)/err.length)
   near(c.ratioMedianAPE,median(err))
   near(c.forecastChange,median(pairs.map(([l,r])=>100*(r.pred/l.pred-1))))
   near(c.actualChange,median(pairs.map(([l,r])=>100*(r.actual/l.actual-1))))
  }
  for(const [id,i]of [['first',0],['repeat',1]]){
   for(const [suffix,d]of [['_within',-1],['_cross',0]])compare(id+suffix,triples.map(({b,t})=>[get(b,t+d,i),get(b,t+d+1,i)]))
  }
  compare('reuse',rows.map(({b,t})=>[get(b,t,0),get(b,t,1)]))
  for(const [id,key]of Object.entries({
   scalar:(x,i)=>x.ticks[i],time:(x,i)=>x.ns[i],history:x=>[x.b,x.t].join(),batch:(x,i)=>[x.ticks[i],x.t,i].join()
  })){
   const groups=new Map()
   for(const a of all){
    const k=key(a.x,a.i)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(a)
   }
   const f=board.floors[id]
   check(f.groups===groups.size)
   let over=0,hard=0,gap=0
   for(const g of groups.values()){
    const lo=Math.min(...g.map(x=>x.actual)),hi=Math.max(...g.map(x=>x.actual))
    const l=Math.min(...g.map(x=>x.max)),h=Math.max(...g.map(x=>x.min))
    if(10*(hi-lo)>hi+lo)over++
    hard=Math.max(hard,(hi-lo)/(hi+lo));gap=Math.max(gap,(h-l)/(h+l))
   }
   check(over===f.over10)
   near(hard,f.ratio[0]/f.ratio[1]);near(gap,f.rangeFloor[0]/f.rangeFloor[1])
   const witness=v=>{const r=get(v[1],v[2],v[3]);check(v[0]===r.actual&&v[4]===r.min&&v[5]===r.max);return key(r.x,r.i)}
   check(witness(f.low)===witness(f.high))
   near(hard,(f.high[0]-f.low[0])/(f.high[0]+f.low[0]))
  }
 }
 return {rows,row,cards}
}
