// Every launch descriptor and packet is untimed. The caller compares durations separately.
export {parseMachine} from './return-machine.mjs'
const check=(v,m)=>{if(!v)throw Error('Invalid sector program · '+m)}
export function selection(bytes,i){
  const p=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),count=p.getUint32(4,true)
  check(p.getUint32(0,false)===0x42334c31 && count===98 && i>=0 && i<count,'catalog')
  let pos=8+4*count
  for(let k=0;k<i;k++)pos+=p.getUint32(8+4*k,true)
  const end=pos+p.getUint32(8+4*i,true)
  check(end<=bytes.length,'missing map')
  return bytes.subarray(pos,end)
}
export function decode(data){
  let pos=0
  function next(){
    let z=0,t=1
    while(pos<data.length && t<=2**28){
      const x=data[pos++]
      z+=(x&127)*t
      if(x<128)return z
      t*=128
    }
    throw Error('Truncated address map')
  }
  const lanes=next(),labels=next(),events=next(),reads=next(),writes=next(),aliased=next(),unique=next(),footprint=next()
  check(lanes===30 && footprint<=132644864 && labels<=unique && unique+aliased<=reads,'descriptor')
  const table=[],home=new Uint8Array(labels)
  for(let i=0;i<events;i++){
    const w=next(),g=next(),u=next(),pc=next(),n=next()
    check(n>0&&n<=lanes,'lane count')
    const block=((table[w]??=[])[g]??=[])
    const warp=(block[u]??=[])
    check(!warp[pc],'duplicate grant')
    const packets=[]
    let total=0
    for(let j=0;j<n;j++){
      const lane=next(),fixed=next(),fresh=next(),size=next()
      check(lane<lanes&&size<=labels,'lane')
      const all=new Uint32Array(size*2)
      let mass=fixed+fresh,tag=0
      for(let k=0;k<size;k++){
        const delta=next(),count=next()
        tag+=delta
        check((!k||delta>0)&&tag<labels&&count>0&&(!home[tag]||home[tag]===lane+1),'moved tag')
        home[tag]=lane+1
        all[k*2]=tag
        all[k*2+1]=count
        mass+=count
      }
      packets.push({lane,fixed,fresh,mass,all})
      total+=mass
    }
    warp[pc]={packets,total}
  }
  check(pos===data.length,'trailing bytes')
  return {table,labels,lanes,reads,writes,aliased,unique,events,footprint}
}

// Service must cover the entire bundle in one lane before any new tag from it is available.
// A pooled bundle collects all virtual lanes at the same instant and reserves only once.
function memory(input,map,striped,policy){
  const lanes=striped?map.lanes:1
  const rate=input.rate/(lanes*32)
  const credit=new Float64Array(lanes),due=new Float64Array(map.labels)
  const stats={sent:0,same:0,joining:0,hits:0,packets:0}
  function deliver(w,g,v,pc,t,need,store,stream){
    const {packets,total}=map.table[w][g][v][pc]
    check(total*32===need,'grant width')
    stats.packets++
    const at=t*rate
    let ready=0,n=0,newTags=[]
    function charge(lane){
      if(n>0){
        const start=Math.max(credit[lane],at)
        const stop=start+n*input.clock
        check(Number.isSafeInteger(stop),'inexact service')
        credit[lane]=stop
        stats.sent+=n
        for(const tag of newTags)due[tag]=stop
        ready=Math.max(ready,stop)
        stream.push([start/rate,stop/rate,lane,store,n])
        newTags=[]
        n=0
      }
    }
    for(const p of packets){
      if(policy==='all')n+=p.mass
      else if(policy==='warm'){n+=p.fixed;stats.hits+=p.mass-p.fixed}
      else{
        n+=p.fixed+p.fresh
        for(let i=0;i<p.all.length;i+=2){
          const tag=p.all[i],count=p.all[i+1],old=due[tag]
          if(old>at){ready=Math.max(ready,old);stats.joining+=count}
          else if(policy==='keep'&&old!==0)stats.hits+=count
          else{n++;newTags.push(tag);stats.same+=count-1}
        }
      }
      if(striped)charge(p.lane)
    }
    if(!striped)charge(0)
    return Math.ceil(ready/rate)
  }
  return {stats,deliver,lanes}
}

export function execute(input,map,policy='all',striped=false,script=null){
  check(!input.cluster&&['all','pending','keep','warm'].includes(policy),'mode')
  const {sms,clock,programs,w,waves}=input
  const {deliver,stats,lanes}=memory(input,map,striped,policy)
  let issues=0,bytes=0,ticks=0,tail=0,changed=0,idle=0
  const series=[],log=[],stream=[]
  for(const wave of waves){
    const wi=series.length
    let left=0,expected=0
    const groups=wave.map(({copies,ids},index)=>{
      const warps=ids.map((k,i)=>{
        const path=programs[k]
        left+=path.length
        expected+=path.length*copies
        return {path,i,pc:0,ready:0,age:0,port:i%4,block:Math.floor(i/w),blocked:false,slots:[0,0,0,0,0,0]}
      })
      const blank=()=>Array(ids.length/w).fill(0)
      return {warps,index,copies,ports:[0,0,0,0],units:Array(37).fill(0),copiesDue:blank(),arrivals:blank(),posted:[blank(),blank()]}
    })
    let last=0,drain=0,visits=0,firstStore=null
    while(left--){
      const forced=script?.[log.length]
      let g=null,v=null,t=Infinity,age=Infinity,unit=0,target=null
      for(const a of groups)for(const b of a.warps){
        if(b.blocked||b.pc===b.path.length)continue
        const j=b.path[b.pc],res=j.bytes?32:j.p===8?33+b.port:b.port*8+j.p
        let tick=Math.max(last,b.ready,a.ports[b.port],a.units[res])
        if(j.op==='drain')tick=Math.max(tick,a.copiesDue[b.block])
        if(j.wait>=0){
          const ready=a.posted[j.wait][b.block]
          if(!ready)continue
          tick=Math.max(tick,ready)
        }
        if(forced&&a.index===forced[1]&&b.i===forced[2])target=[a,b,tick,res]
        if(tick<t||tick===t&&b.age<age){g=a;v=b;t=tick;age=b.age;unit=res}
      }
      check(v,'deadlock')
      if(script){
        check(target&&forced[0]===wi&&target[1].pc===forced[3]&&target[2]>=t,'illegal order')
        if(target[1]!==v)changed++
        idle+=target[2]-t
        ;[g,v,t,unit]=target
      }
      log.push([wi,g.index,v.i,v.pc,ticks+t])
      const pc=v.pc++,j=v.path[pc],done=t+j.work,b=j.external?j.bytes*g.copies:0
      let end=done
      if(b){
        const store=j.op==='store'
        if(store&&firstStore===null)firstStore=t
        end=Math.max(end,deliver(wi,g.index,v.i,pc,ticks+t,b,store,stream)-ticks)
      }
      if(j.write<6)v.slots[j.write]=Math.max(v.slots[j.write],end)
      if(j.read<6)v.slots[j.read]=Math.max(v.slots[j.read],done)
      v.ready=t+j.gap
      const next=v.path[v.pc]
      if(next)for(let k=0;k<6;k++)if((next.mask>>k)&1)v.ready=Math.max(v.ready,v.slots[k])
      v.age=t+1
      g.ports[v.port]=t+1
      g.units[unit]=done
      if(j.op==='copy')g.copiesDue[v.block]=Math.max(g.copiesDue[v.block],end)
      if(j.send>=0){
        check(g.copiesDue[v.block]&&!g.posted[j.send][v.block],'copy publication')
        g.posted[j.send][v.block]=Math.max(t+1,g.copiesDue[v.block])
      }
      if(j.op==='barrier'){
        v.blocked=true
        if(++g.arrivals[v.block]===w){
          g.arrivals[v.block]=0
          for(const x of g.warps)if(x.block===v.block){
            x.blocked=false
            x.ready=Math.max(x.ready,t+1)
          }
        }
      }
      last=t
      drain=Math.max(drain,end)
      visits+=g.copies
      bytes+=b
    }
    const duration=Math.max(last+1,drain)
    check(expected===visits&&visits<=4*sms*(last+1)&&groups.every(g=>g.arrivals.every(v=>v===0)),'capacity')
    series.push({start:ticks,duration,visits,firstStore,last})
    issues+=visits
    ticks+=duration
    tail+=duration-last-1
  }
  if(script)check(log.length===script.length,'script remainder')
  check(bytes===(map.reads+map.writes)*32&&map.events===stats.packets,'totals')
  check(bytes===(stats.sent+stats.same+stats.joining+stats.hits)*32,'accounting')
  check(stats.sent*32*clock<=ticks*input.rate,'peak service')
  return {policy,striped,lanes,ns:Math.ceil(ticks*1e6/clock),ticks,grants:issues,logical:bytes,tail,
    series,log,stream,changed,idle,...stats}
}

export function differences(a,b){
  let first=null,count=0,warps=0
  check(a.log.length===b.log.length,'trace size')
  for(let i=0;i<a.log.length;i++){
    const x=a.log[i],y=b.log[i]
    if(x[1]!==y[1]||x[2]!==y[2])warps++
    if(x[0]!==y[0]||x[1]!==y[1]||x[2]!==y[2]||x[3]!==y[3]){
      if(!first)first=[i,x,y]
      count++
    }
  }
  return {count,warps,first}
}
