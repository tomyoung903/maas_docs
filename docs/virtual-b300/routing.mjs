// Executable steps for the five barrier-free launches. No GPU results here.
function must(b, note) { if (!b) throw new Error(note) }
function ceil(x, y) {
  must(Number.isSafeInteger(x+y-1) && y>0, 'unsafe link arithmetic')
  return Math.floor((x+y-1)/y)
}
function decode([pipe,kind,d,b,c,tag]) {
  const ext=kind==='load'||kind==='store'
  must((['alu','exit'].includes(kind)||ext) && (b>0)===ext, 'unsupported instruction')
  const read=(c>>8)&7, write=(c>>5)&7
  must(write!==6 && read!==6 && pipe>=0 && pipe<=8,'invalid instruction')
  const rule=['mem','s2r','shfl','bar'].includes(tag)?0:['fp','imad'].includes(tag)?1:['mufu','cvt'].includes(tag)?2:-1
  return {pipe,kind,ext,b,read,write,wait:c>>11,gap:Math.max(c&15,1),
          work:Math.max(d,ceil(b,128)),rule}
}
function key(j,k) {
  return j.b?32:j.pipe===8?33+k:k*8+j.pipe
}
function aux(j,k) {
  return j.rule<0?-1:j.rule===0?0:1+4*(j.rule-1)+k
}
// Sum gaps only to the first external request. Check the two extra
// cases from Chain.separation for consecutive instructions in one warp.
export function prefix(path) {
  let gaps=0, unit=0, waits=0
  for(let i=0;i<path.length;i++){
    const j=path[i], y=path[i+1]
    if(j.ext) return {pc:i,gaps,unit,waits,total:gaps+unit+waits}
    if(!y)break
    gaps+=j.gap
    const extra=Math.max(j.work-j.gap,0)
    if(j.pipe<8 && j.pipe===y.pipe && !j.b && !y.b) unit+=extra
    else if(j.read===7 && j.write<6 && (y.wait&(1<<j.write))) waits+=extra
  }
  return null
}
function lower(paths,wave,khz,rate) {
  let bytes=0, work=0, first=null, ceiling=0
  const cost=paths.map(p=>({bytes:p.reduce((s,j)=>s+j.b,0),start:prefix(p)}))
  for(const [copies,...ids] of wave) for(const i of ids){
    const c=cost[i]
    for(const j of paths[i])ceiling+=Math.max(j.gap,j.work,ceil(j.b*copies*khz,rate))
    bytes+=copies*c.bytes; work+=copies*paths[i].length
    if(c.start && (!first||c.start.total<first.total))first=c.start
  }
  must(bytes>0 && first,'unpriced wave')
  const wire=ceil(bytes*khz,rate)
  return {bytes,work,first,wire,ceiling,ticks:wire+first.total}
}
export const policies=['oldest','prefer','advance','both','lead']
function earlier(a,b,prefer,advance) {
  if(!b)return true
  if(prefer && a.busy!==b.busy) return a.busy<b.busy
  if(advance && a.pc!==b.pc)return a.pc>b.pc
  return a.age<b.age || (a.age===b.age && a.id<b.id)
}
function fill(paths,wave,khz,rate,policy,emit) {
  const bound=lower(paths,wave,khz,rate)
  const lead=policy==='lead', prefer=policy==='prefer'||policy==='both'
  const advance=lead||policy==='both'||policy==='advance'
  let slack=0,target=0,events=0,issues=0,bytes=0,first=-1,last=0,drain=0,link=0,requests=0
  const warps=[],groups=wave.map(([copies,...ids],sm)=>{
    if(copies>wave[target][0])target=sm
    const group={copies,port:[0,0,0,0],free:Array(37).fill(0),extra:Array(9).fill(0)}
    ids.forEach((path,i)=>{
      warps.push({id:warps.length,i,sm,k:i%4,pc:0,age:0,ready:0,busy:0,gates:Array(6).fill(0),ops:paths[path],group})
    })
    return group
  })
  const moves=warps.reduce((t,w)=>t+w.ops.length,0)
  let changes=0,skipped=0,withheld=0
  for(let t=0;events<moves;t++){
    must(t<100000,'no progress')
    const hold=lead && !requests
    for(;;){
      let selected=null,base=null
      for(const w of warps){
        const g=w.group,j=w.ops[w.pc]
        if(!j || w.ready>t || g.port[w.k]>t || g.free[key(j,w.k)]>t)continue
        const q=aux(j,w.k)
        w.busy=Number(q>=0 && g.extra[q]>t)
        if(earlier(w,base,false,false))base=w
        if(hold && w.sm===target && w.k===0 && w.i>0)continue
        if(earlier(w,selected,prefer,advance))selected=w
      }
      if(!selected){if(base)skipped++;break}
      const w=selected,k=w.k,g=w.group,j=w.ops[w.pc]
      if(w!==base)changes++
      if(hold && base.sm===target && base.k===0 && base.i>0)withheld++
      if(emit)emit(w.sm,w.i,t,w.age)
      const local=t+j.work
      g.port[k]=t+1; g.free[key(j,k)]=local
      const q=aux(j,k)
      if(q>=0)g.extra[q]=Math.max(g.extra[q],t+(j.rule===0?1:j.work))
      let stop=local
      if(j.ext){
        if(requests++===0)first=t
        const b=j.b*g.copies
        bytes+=b
        if(requests>1)slack+=Math.max(t*rate-link,0)
        link=Math.max(link,t*rate)+b*khz
        stop=Math.max(local,ceil(link,rate))
      }
      if(j.write<6)w.gates[j.write]=Math.max(w.gates[j.write],stop)
      if(j.read<6)w.gates[j.read]=Math.max(w.gates[j.read],local)
      w.pc++; w.age=t+1; w.ready=t+j.gap
      const next=w.ops[w.pc]
      if(next)for(let m=0;m<6;m++)if(next.wait&(1<<m))w.ready=Math.max(w.ready,w.gates[m])
      last=t; drain=Math.max(drain,stop); events++; issues+=g.copies
    }
  }
  const ticks=Math.max(last+1,drain), tail=ceil(link,rate)
  must(Number.isSafeInteger(first*rate+bytes*khz+slack) && first*rate+bytes*khz+slack===link,'link identity')
  const extraStart=first-bound.first.total, extraWire=tail-first-bound.wire, extraEnd=ticks-tail
  must(Math.min(extraStart,extraWire,extraEnd)>=0 && bytes===bound.bytes && issues===bound.work,'inconsistent run')
  return {ticks,events,issues,bytes,first,requests,tail,slack,changes,skipped,withheld,bound,extraStart,extraWire,extraEnd}
}
export function run(chip,p,policy,emit) {
  must(policies.includes(policy),'invalid rule')
  const [sms,khz,width,mem]=chip,rate=mem*2*Math.floor(width/8)
  const paths=p.paths.map(path=>path.map(decode))
  let blocks=0
  const waves=p.waves.map((gs,i)=>{
    let active=0
    for(const [n,...ids] of gs){
      active+=n
      must(n>0&&ids.length%p.warps===0,'invalid group')
      blocks+=n*ids.length/p.warps
    }
    must(active<=sms,'too many SMs')
    return fill(paths,gs,khz,rate,policy,emit && ((...xs)=>emit(i,...xs)))
  })
  must(blocks===p.grid,'grid mismatch')
  const sum=f=>waves.reduce((s,w)=>s+f(w),0)
  const ticks=sum(w=>w.ticks),limit=sum(w=>w.bound.ticks)
  const ns=t=>ceil(t*1000000,khz)
  const ceiling=sum(w=>w.bound.ceiling)
  return {waves,ticks,limit,ceiling,maxNs:ns(ceiling),ns:ns(ticks),minNs:ns(limit),events:sum(w=>w.events),
          issues:sum(w=>w.issues),changes:sum(w=>w.changes),skipped:sum(w=>w.skipped),
          extraStart:sum(w=>w.extraStart), extraWire:sum(w=>w.extraWire),extraEnd:sum(w=>w.extraEnd)}
}
