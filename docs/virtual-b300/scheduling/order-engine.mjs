// Reservation uses a measured roster. No observations or timer data enter forecast().
const check=(b,m)=>{if(!b)throw Error(m)}
export const presets=[[128,98304,2],[128,0,16],[128,13312,16],[192,0,10],[320,0,6],[640,0,3]]
export const probes=[108,236,404]
export const candidates=[[5,6,8],[6,6,8],[6,7,7]]
export function forecast(groups,n,u=6,v=8,d=7){
  check(Number.isInteger(n)&&n>0&&n<=2368,'Grid size out of range')
  check([u,v,d].every(z=>Number.isInteger(z)&&z>=0&&z<=8)&&u<=v+d,'Invalid insertion rule')
  let r=n%148
  const levels=Array(Math.floor(n/148)).fill(groups)
  if(r){
    const tail=groups.map(()=>[])
    for(let offset=0;offset<20&&r;offset+=2){
      for(let i=0;i<groups.length&&r;i++){
        const pair=groups[i].slice(offset,offset+Math.min(2,r))
        tail[i].push(...pair)
        r-=pair.length
      }
    }
    check(!r,'Incomplete last level')
    levels.push(tail)
  }
  const wave=new Uint8Array(n),order=new Uint8Array(n),long=[]
  let k=0
  for(const level of levels){
    for(let i=0;i<level.length;i++){
      const a=level[i]
      if(!a.length)continue
      wave.set(a,k);k+=a.length
      if(i>=3)long.push(a)
    }
  }
  let at=0,out=0
  const write=a=>{order.set(a,out);out+=a.length}
  for(let j=0;j<levels.length;j++){
    const cut=j?(n>=148*(j+1)?u:v)+(j-1)*d:0
    check(cut>=at&&cut<=long.length,'Invalid cut')
    while(at<cut)write(long[at++])
    for(let i=0;i<3;i++)write(levels[j][i])
  }
  while(at<long.length)write(long[at++])
  check(k===n&&out===n,'Wrong reservation count')
  return {wave,order}
}
export function identify(groups,readings){
  const family=[]
  for(let u=0;u<=8;u++)for(let v=0;v<=8;v++)for(let d=0;d<=8;d++){
    if(u>v+d)continue
    const {order}=forecast(groups,445,u,v,d)
    const answers=probes.map(i=>order[i])
    family.push({key:[u,v,d],answers,order,mask:answers.reduce((a,x,j)=>a|((x===readings[j]?1:0)<<j),0)})
  }
  return family
}
export function difference(observed,prediction){
  check(observed.length===prediction.length,'Wrong vector length')
  let count=0
  for(let i=0;i<observed.length;i++)count+=observed[i]!==prediction[i]
  return count
}
export async function unpack(input,summary){
  const b=new Uint8Array(input),view=new DataView(b.buffer)
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',b))
  const h=Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
  check(h===summary.wire,'Record checksum mismatch')
  check(view.getUint32(0)===0x4f524431,'Unknown record signature')
  let pos=4,blocks=0,common=0,changes=0
  const rows=[],sizes=new Set(),keys=new Set()
  while(pos<b.length){
    const config=b[pos],repeat=b[pos+1],n=view.getUint16(pos+2,true)
    const begin=view.getUint32(pos+4,true),end=view.getUint32(pos+8,true)
    pos+=12
    const key=[config,n,repeat].join('/')
    check(!keys.has(key)&&config<presets.length&&n>0&&n<=presets[config][2]*148&&pos+2*n<=b.length,'Invalid panel entry')
    keys.add(key)
    const observed=b.subarray(pos,pos+n),last=b.subarray(pos+n,pos+2*n)
    let delta=0
    for(let i=0;i<n;i++){
      check(observed[i]<148&&last[i]<148,'Invalid SM')
      delta+=observed[i]!==last[i]
    }
    changes+=delta
    common+=+(end>begin&&!delta)
    pos+=2*n;blocks+=n
    if(config===1)sizes.add(n)
    rows.push({index:rows.length,config,repeat,n,observed,last,margin:end-begin,changes:delta})
  }
  const all=summary.stats.all
  check(pos===b.length&&sizes.size===2368&&rows.length===2692&&blocks===3070767,'Incomplete panel')
  check(changes===all.changed&&common===all.stableCommon,'Endpoint audit failed')
  return rows
}
export async function inflate(bytes,summary){
  const s=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return unpack(await new Response(s).arrayBuffer(),summary)
}
