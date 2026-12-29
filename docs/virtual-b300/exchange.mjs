// One local arrival per block. Each source sends 64 bytes per destination.
// There is no kernel name, measurement or expected completion time here.
import {simulate} from './chip.mjs?v=72'
export const delays=[0,1,8,64,512,4096]
function valid(h){if(!h)throw Error('Invalid cluster transition')}
export function exchange(p,mode,delay=0,trace=null){
  const k=p.cluster,w=p.w
  valid(w===8&&[2,4].includes(k)&&p.waves.length===1&&Number.isSafeInteger(delay)&&delay>=0)
  const gs=p.waves[0],n=gs.length
  valid(n%k===0)
  const banks=Array.from({length:n},()=>[0,0])
  const owners=gs.map((g,i)=>{
    const a=gs[i-i%k]
    valid(a.ids.length===g.ids.length&&a.copies===g.copies)
    return Array.from({length:g.ids.length/w},()=>({initialized:0,expected:0,arrival:0,parts:new Set(),done:0,joined:new Set()}))
  })
  let bytes=0,remote=0,missed=0,checked=0,resumed=0,arrived=0
  function post(g,slot,x){
    if(x.arrival&&x.parts.size===k)g.posted[1][slot]=Math.max(x.arrival,x.done)
  }
  function step(groups,g,v,j,t){
    const i=groups.indexOf(g),b=v.block,rank=i%k,root=i-rank,h=owners[i][b]
    const cnt=g.copies,warp=v.i%w,phase=g.posted[1][b]
    let end=0
    switch(j.action){
      case 'plain':case 'sleep':break
      case 'init':
        valid(!warp&&!h.initialized)
        h.initialized=t+1
        break
      case 'expect':
        valid(!warp&&!h.expected&&h.initialized&&h.initialized<=t)
        h.expected=t+1
        break
      case 'enroll':{
        valid(warp||(h.expected&&h.expected<=t))
        const votes=owners[root][b].joined
        const id=w*rank+warp
        valid(!votes.has(id))
        votes.add(id)
        if(votes.size===w*k)for(let a=root;a<root+k;a++)groups[a].posted[0][b]=t+1
        break
      }
      case 'joined':
        valid(g.posted[0][b]&&g.posted[0][b]<=t)
        break
      case 'send0':case 'send1':{
        const first=j.action==='send1'?2:0
        valid(!warp&&first+2<=k&&g.posted[0][b]&&g.posted[0][b]<=t)
        for(let a=root+first;a<root+first+2;a++){
          const other=owners[a][b]
          valid(other.expected&&other.expected<=t&&!other.parts.has(rank))
          const ready=Math.max(t+(i===a?0:delay),banks[a][rank%2])+1
          banks[a][rank%2]=ready
          other.parts.add(rank)
          other.done=Math.max(other.done,ready)
          end=Math.max(end,ready)
          bytes+=cnt*64
          if(i!==a)remote+=cnt*64
          post(groups[a],b,other)
        }
        break
      }
      case 'arrive':
        valid(!warp&&!h.arrival&&h.expected&&h.expected<=t)
        h.arrival=t+1
        arrived+=cnt
        post(g,b,h)
        break
      case 'wait':
        checked+=cnt
        if(!phase||phase>t)missed+=cnt
        break
      case 'resume':
        valid(phase&&phase<=t&&h.parts.size===k&&h.arrival>0&&phase===Math.max(h.done,h.arrival))
        resumed+=cnt
        break
      default:throw Error('Unexpected exchange label')
    }
    if(trace)trace([t,i,v.i,v.pc-1,v.ready,g.posted[1][b]])
    return end
  }
  const hook={step}
  const result=simulate(p,mode,null,hook)
  valid(arrived===p.grid&&resumed===p.grid*w&&checked===resumed&&bytes===64*k*p.grid&&remote===64*(k-1)*p.grid)
  return {...result,credit:hook.credit,grid:p.grid,w,peers:k,missed,checked,delivered:bytes,remote}
}
export function vary(p,mode){
  const base=exchange(p,mode)
  const sweep=delays.map(delay=>{
    const {ns,ticks,missed,checked}=delay===0?base:exchange(p,mode,delay)
    return {delay,ns,ticks,missed,checked}
  })
  return {...base,sweep}
}
