import {local,calendar,D,H,L,ceil} from './dual.mjs'

export function schedules(path){
  const table=new Map()
  for(const d of [294,434])for(const slots of [21,22])for(const blocks of [15,16]){
    table.set(d*1000+slots*20+blocks,local(path,blocks,slots,d,d,true))
  }
  return table
}
export function apply(table,n,slots,d,cold=d===434,record=false){
  if(![2367,2368].includes(n)||![294,434].includes(d)||slots.length!==148||
    !slots.every(x=>x===21||x===22)||cold&&d!==434)throw Error('Invalid schedule')
  const commands=[]
  let drain=0,latest=0,grants=0
  for(let s=0;s<148;s++){
    const offset=s>>2,b=(s===147&&n===2367)?15:16
    const a=table.get(d*1000+slots[s]*20+b)
    if(a.window!==slots[s]||a.blocks!==b||a.ready!==d)throw Error('Invalid local replay')
    drain=Math.max(drain,offset+a.drain)
    latest=Math.max(latest,offset+a.lastGrant)
    grants+=a.grants
    for(const [t,age,w,op]of a.memory)commands.push([t+offset,age+offset,s,w,op])
  }
  const z=calendar(commands,n,{ready:d,retention:d,window:null},cold,grants,drain,latest,false)
  if(!(d===434?z.robust:z.hitCertified))throw Error('Path was not certified at the assumed delay')
  if(record)z.commands=commands
  return z
}

export function pathRows(z){
  let r=4*z.n,w=r,wp=[0],ap=[0]
  const series=[]
  for(const [t,nr,nw]of z.rows){
    const a=t*D+L+(r+w)*H,u=w?t*D+L+w*H:0
    if(a>ap[0])ap=[a,t,w,r]
    if(u>wp[0])wp=[u,t,w,r]
    series.push([t,ceil(u),ceil(a),w,r])
    r-=nr;w-=nw
  }
  if(r||w||wp[0]!==ap[0]||ceil(wp[0])!==z.ticks||wp[0]!==z.hbm)throw Error('Insufficient tail bound')
  return {wp,ap,series}
}
export function wheels(count,label){
  if(!(Number.isInteger(count)&&0<=count&&count<=148))throw Error('Count out of range')
  if(!['first','last','even'].includes(label))throw Error('Unknown allocation')
  return Array.from({length:148},(_,i)=>21+Number(label==='first'?i<count:label==='last'?i>=148-count:
     Math.floor((i+1)*count/148)>Math.floor(i*count/148)))
}
export function expand(groups){
  let result=[]
  if(groups.length!==37&&groups.length!==38)throw Error('Incorrect number of phases')
  for(let i=0;i<groups.length;i++){
    const n=groups.length===38&&i===36?3:i===37?1:4
    if(!Number.isInteger(groups[i])||groups[i]<0||groups[i]>n)throw Error('Invalid per-phase count')
    for(let j=0;j<n;j++)result.push(j<groups[i]?22:21)
  }
  return result
}
