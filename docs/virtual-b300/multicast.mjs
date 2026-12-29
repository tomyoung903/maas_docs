// A and B each issue two local transfers and two multicasts, in that order.
// Inputs refer to the senders. L and R are *destination* ports.
const require=ok=>{if(!ok)throw Error('Invalid two-receiver schedule')}
export function orders(a=4,b=4){
  if(!a&&!b)return ['']
  const words=[]
  if(a)for(const s of orders(a-1,b))words.push('A'+s)
  if(b)for(const s of orders(a,b-1))words.push('B'+s)
  return words
}
export function schedule(order){
  require(typeof order==='string'&&/^[AB]{8}$/.test(order))
  const count=[0,0],free=[0,0],packets=[],waits=[]
  for(const tag of order){
    const owner=Number(tag==='B'),k=count[owner]++
    require(k<4)
    const both=k>=2,ports=both?[0,1]:[owner],bytes=both?2048:8192
    const start=both?Math.max(...free):free[owner],end=start+bytes/128
    for(const port of ports){
      if(free[port]<start)waits.push({port,start:free[port],end:start})
      free[port]=end
    }
    packets.push({owner,k,tag:tag+(k+1),ports,start,end,bytes,both})
  }
  const duration=Math.max(...free),idle=waits.reduce((s,v)=>s+v.end-v.start,0)
  require(free[0]===free[1]&&2*duration===384+idle)
  return {order,packets,waits,duration,idle,early:packets.findIndex(p=>p.both)}
}
export function reconstruct(witness){
  const names=[]
  for(const key of ['stream','cold']){
    const {bounds,core}=witness[key]
    require(core.length===8)
    const s=schedule(core.map(p=>p.warp===2?'A':'B').join(''))
    const t=bounds[0]
    for(const [j,p] of s.packets.entries()){
      const a=core[j]
      require(a.warp===2+16*p.owner&&a.bytes===p.bytes&&a.port===(p.both?'S':'LR'[p.owner]))
      require(t>=a.scheduled&&a.start===t+p.start&&a.end===t+p.end&&a.complete===a.end)
    }
    require(bounds[1]===t+s.duration)
    names.push(s.order)
  }
  return names
}
