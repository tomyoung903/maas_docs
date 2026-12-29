// Four CTAs, each one warp. Each gets its slot's own issue port. They
// share one local memory resource. The first three opcodes use it for
// 1, 1 and 2 ticks. An exit uses only the private issue port for 1 tick.
export const span=[1,1,2,1]
export const rules={
  now:"Immediate reuse", switch:"Change tick 14",hold:"Delay C one tick", wave:"Serial waves"
}
export function solve(kind){
  if(!Object.hasOwn(rules,kind))throw Error("unknown order")
  let next=0,occupiedUntil=0
  const path=[[],[],[],[]],lanes=[null,null],begins=[]
  for(let t=0;t<40;t++){
    for(let p=0;p<2;p++)if(lanes[p]?.pc===4)lanes[p]=null
    const empty=lanes.every(x=>!x)
    if(empty&&next===4)return {path,ticks:t,begins}
    if(kind!=="wave"||empty){
      for(let p=0;p<2&&next<4;p++)if(!lanes[p]){
        const id=next++
        begins.push(t)
        lanes[p]={id,pc:0,p,ready:t+Number(id===2&&kind==="hold"),age:t}
      }
    }
    const warps=lanes.filter(x=>x&&x.ready<=t).sort((x,y)=>x.age-y.age||x.p-y.p)
    if(kind==="switch"&&t===14){
      if(warps.length!==2||warps[0].id!==2||warps[1].id!==3)throw Error("no conflict")
      warps.reverse()
    }
    for(const x of warps){
      if(x.pc!==3){
        if(t<occupiedUntil)continue
        occupiedUntil=t+span[x.pc]
      }
      path[x.id].push(t)
      x.ready=t+[2,3,3,1][x.pc++]
      x.age=t+1
    }
  }
  throw Error("unfinished tiny program")
}
