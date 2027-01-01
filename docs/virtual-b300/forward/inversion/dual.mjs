// A direct simulator of one fully resident program. All times are whole
// local cycles except for the L2 and HBM counters in numerator units.
export const D=1077046875, L=48719232, H=146050000
export const ceil=x=>Math.floor((x+D-1)/D)
export const ns=t=>Math.floor((125*t+253)/254)
const valid=(x,s)=>{if(!x)throw Error(s)}
const int=(v,low,high)=>Number.isInteger(v)&&v>=low&&v<=high
export const scenarios=[
  [21,294,294],[21,294,434],[21,434,294],[21,434,434],[64,294,294],[64,434,434]
]

export function local(program,blocks,window,ready,retention,trace=false){
  valid(int(blocks,1,16)&&int(window,1,64),'Choose 1 to 16 blocks and 1 to 64 positions per SM.')
  valid(int(ready,4,1024)&&int(retention,4,1024),'Choose read delays from 4 to 1,024 cycles.')
  valid(program.length===151&&program[12][1]===1&&program[149][1]===2&&program[150][1]===3,'Expected the 151-instruction full path.')
  const n=4*blocks
  const ages=new Int32Array(n),due=new Int32Array(n),next=new Int32Array(n)
  const clocks=new Int32Array(37),gates=new Int32Array(6*n)
  const code=program.map(([u,k,d,c])=>({u,k,d,gap:Math.max(1,c%16),wr:(c>>5)&7,rd:(c>>8)&7,dep:c>>11}))
  for(let i=0;i<n;i++)ages[i]=due[i]=37*(i>>2)+(i&3)
  let now=0,drain=0,returned=0,peak=0
  const loads=[],stores=[],memory=[],record=[]
  const grants=n*code.length
  for(let j=0;j<grants;j++){
    let start=1e9,id=n,age=1e9
    const free=loads.length>=window?loads[loads.length-window]+retention:0
    for(let i=0;i<n;i++){
      const instruction=code[next[i]]
      if(!instruction)continue
      const port=i&3,unit=instruction.u===8?36:4+8*port+instruction.u
      const bound=Math.max(due[i],now,clocks[port],clocks[unit],instruction.k===1?free:0)
      if(bound<start||bound===start&&ages[i]<age){
        start=bound;id=i;age=ages[i]
      }
    }
    valid(id<n,'No grant before all warps finished.')
    now=start
    while(returned<loads.length&&loads[returned]+retention<=now)returned++
    const idx=next[id]++,ins=code[idx],port=id&3
    const end=now+ins.d,finish=ins.k===1?now+ready:end,offset=id*6
    if(trace)record.push([now,age,id,idx,due[id],finish,loads.length-returned])
    clocks[port]=now+1;clocks[ins.u===8?36:4+8*port+ins.u]=end
    if(ins.k===1)loads.push(now)
    if(ins.k===2)stores.push(now)
    if(ins.k===1||ins.k===2)memory.push([now,age,id,idx,finish])
    if(ins.wr<6)gates[offset+ins.wr]=Math.max(gates[offset+ins.wr],finish)
    if(ins.rd<6)gates[offset+ins.rd]=Math.max(gates[offset+ins.rd],end)
    due[id]=now+ins.gap;ages[id]=now+1
    if(idx+1<code.length){
      const mask=code[idx+1].dep
      for(let i=0;i<6;i++)if(mask&(1<<i))due[id]=Math.max(due[id],gates[offset+i])
    }
    peak=Math.max(peak,loads.length-returned)
    drain=Math.max(drain,finish)
  }
  valid(peak<=window&&loads.length===n&&stores.length===n&&drain>now,'The warp count or outstanding-read limit failed.')
  return {blocks,window,ready,retention,record,loads,stores,memory,grants,lastGrant:now,drain,peak}
}

export function combine(parts,n,miss=false){
  valid(int(n,1,2368),'Only grids of 1 to 2,368 fully resident blocks are supported.')
  let drain=0,grants=0,latest=0
  const commands=[]
  const ref=parts.get(Math.ceil(n/148))
  for(let s=0;s<Math.min(n,148);s++){
    const shift=s>>2,z=parts.get(1+Math.floor((n-1-s)/148))
    valid(z&&z.ready===ref.ready&&z.retention===ref.retention&&z.window===ref.window,'Missing local schedule.')
    grants+=z.grants
    drain=Math.max(drain,z.drain+shift)
    latest=Math.max(latest,z.lastGrant+shift)
    for(const [t,age,w,pc]of z.memory)commands.push([t+shift,age+shift,s,w,pc])
  }
  return calendar(commands,n,ref,miss,grants,drain,latest,false)
}
export function calendar(commands,n,ref,miss,grants,drain,latest,feedback){
  valid(commands.length===8*n&&grants===604*n,'Incomplete schedule.')
  if(!feedback)commands.sort((x,y)=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||x[3]-y[3])
  const rows=[],bounds=[]
  let h=0,l=0,hi=L,lo=0,r=0,w=0,delay=0,maxAll=0,peakL=0,peakH=0,origin=null
  let firstWrite=Infinity,lastRead=0
  for(let j=0;j<commands.length;){
    const t=commands[j][0],at=t*D
    let nr=0,nw=0
    do{
      const [,,sm,id,pc]=commands[j++],read=pc===12
      l=Math.max(l,at)+L
      if(!read||miss){
        if(l>=h)origin=[t,l,w,r,sm,id,pc]
        h=Math.max(l,h)+H
      }
      if(read){
        nr++;r++;lastRead=t;delay=Math.max(delay,ceil(miss?h:l)-t)
      }else{nw++;w++;firstWrite=Math.min(firstWrite,t)}
    }while(j<commands.length&&commands[j][0]===t)
    hi=Math.max(hi,at+L)+(nr+nw)*H
    if(nw)lo=Math.max(lo,at+L)+nw*H
    if(nr){
      maxAll=Math.max(maxAll,ceil(miss?h:l)-t)
      peakL=Math.max(peakL,ceil(l)-t);peakH=Math.max(peakH,ceil(hi)-t)
    }
    valid(lo<=h&&h<=hi&&l+L<=hi,'The two link bounds crossed.')
    rows.push([t,nr,nw,l,h]);bounds.push([lo,hi])
  }
  const suffix=w-origin[2]+(miss?r-origin[3]:0)
  valid(r===4*n&&w===4*n&&h===origin[1]+suffix*H&&Number.isSafeInteger(hi+D),'Invalid link arithmetic.')
  const limit=Math.min(ref.ready,ref.retention)
  const validTime=delay<=limit
  const ticks=validTime||feedback?Math.max(ceil(h),drain):null
  const lower=Math.max(ceil(lo),drain),upper=Math.max(ceil(hi),drain)
  const hitCertified=!feedback&&peakL<=limit&&lower===upper
  const robust=!feedback&&peakH<=limit&&lower===upper
  return {n,ready:ref.ready,retention:ref.retention,window:ref.window,miss,grants,drain,latest,ticks,feedback,limit,hitCertified,
    rows,bounds,hbm:h,l2:l,origin,suffix,delay,maxAll,peakL,peakH,lower,upper,robust,firstWrite,lastRead}
}

export function simulate(program,n,k,d,c,miss=false){
  valid(int(n,1,2368),'Choose a positive, fully resident grid.')
  const sizes=new Set([Math.ceil(n/148),Math.floor(n/148)])
  const parts=new Map()
  for(const b of sizes)if(b)parts.set(b,local(program,b,k,d,c))
  return combine(parts,n,miss)
}
