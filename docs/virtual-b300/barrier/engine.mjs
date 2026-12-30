export function check(x,why='Invalid experiment record'){if(!x)throw Error(why)}
export const groups=['Thread ID','Arrival time']
export const arms=['Clock immediately','Another barrier','CTA memory fence','Read the peer’s word']
export const policies={hard:'Always wait',free:'Never wait',split:'Wait on extra instruction',read:'Wait on peer read'}
export const count=3072,blocks=148,record=36,stride=5+record*blocks
export const id=(g,v,i,j,l)=>(((g*4+v)*32+i)*32+j)*33+l
export const pair=(i,j)=>i*32+j
export const bytes=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',x))].map(n=>n.toString(16).padStart(2,'0')).join('')
export function predicts(spec,code){
  const [g,v,i,j,l]=spec
  const f=code[g][v],idle=l===32?0:f.lateMin-f.early,gap=f.toGate+f.afterGate
  check([0,1029].includes(idle)&&gap>0&&f.bodyMin===384)
  function result(wait){
    const delay=wait?idle:0
    const both=(i-j)%4===0&&delay===idle
    return [gap+delay,gap+delay+(both?767:384),gap+idle+(both?769:384)]
  }
  return {hard:result(true),free:result(false),split:result(v!==0),read:result(v===3)}
}
function stats(){
  return {n:0,early:0,before:0,wrong:0,max:0,forecast:Object.fromEntries(Object.keys(policies).map(k=>[k,[[0,0,0],[0,0,0],[0,0,0]]]))}
}
function score(s,f,y,before,end,r,wrong){
  s.n++;s.early+=end;s.before+=before;s.wrong+=wrong;s.max=Math.max(s.max,r)
  for(const k in f)for(let i=0;i<3;i++){
    const d=f[k][i]-y[i],m=s.forecast[k][i]
    m[0]+=Math.abs(d);m[1]+=d===0;m[2]+=d
  }
}
function agree(s,t){
  check(s.n===t.n&&s.early===t.flags.entirelyBefore&&s.before===t.flags.before&&s.max===t.stats.hardRadius[2]&&s.wrong===t.flags.splitMiss,'Clock counts differ')
  for(const k in s.forecast)for(let i=0;i<3;i++){
    const [abs,exact,signed]=s.forecast[k][i],e=t.errors[k][i]
    check(abs/s.n===e.mae&&e.exact===exact&&signed/s.n===e.bias,'Score mismatch')
  }
}
export function verify(raw,meta,code){
  const {bias,scores}=meta
  const dv=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  check(raw.byteLength===4+count*stride&&dv.getUint32(0,true)===0x31544147)
  const specs=[],keys=new Map(),tested=new Set(),locations=new Uint8Array(count*blocks)
  const panels=new Map(Object.keys(scores).map(k=>[k,stats()]))
  const regs=['open','close'].map(k=>bias[k].bySM)
  const maxUncorrected=[0,0]
  const get=(g,c)=>{check(Number.isInteger(g)&&g>=0&&g<count&&Number.isInteger(c)&&c>=0&&c<blocks)
    const h=9+g*stride+record*c
    return [0,4,8,12,16,20,24,28,32].map(off=>dv.getUint32(h+off,true))
  }
  for(let n=0;n<count;n++){
    const spec=[...raw.subarray(4+n*stride,9+n*stride)]
    const [g,v,i,j,l]=spec
    check(g<2&&v<4&&i<j&&j<32&&[1,4,12,15,17,20,28,31].includes(j-i)&&[i,j,32].includes(l))
    const k=id(...spec)
    check(!keys.has(k))
    keys.set(k,n);specs.push(spec);tested.add(pair(i,j))
    const f=predicts(spec,code),seen=new Uint8Array(blocks)
    const panel=[g,v,l===32?'tie':'delay'].join('/')
    const totals=panels.get(panel),subset=panels.get(panel+((i-j)%4?'/separate':'/shared'))
    for(let c=0;c<blocks;c++){
      const [sm,m,p,a,x,u,q,b,y]=get(n,c)
      check(sm<blocks&&!seen[sm]&&Math.min(m,p,a,x,u,q,b,y)===0&&a>=p&&b>=q&&x>=a+384&&y>=b+384)
      seen[sm]=1;locations[n*blocks+sm]=c
      const top=Math.max(p,q),low=Math.min(p,q),start=Math.min(a,b),end=Math.min(x,y)
      const val=[start-low,end-low,Math.max(x,y)-low]
      const bad=start<top,finish=end<top,miss=bad!==(v===0&&l!==32)
      const r=Math.max(0,Math.ceil((top-start)/2)),s=Math.max(0,Math.ceil((top-end)/2))
      score(totals,f,val,bad,finish,r,miss);score(subset,f,val,bad,finish,r,miss)
      maxUncorrected[0]=Math.max(maxUncorrected[0],r);maxUncorrected[1]=Math.max(maxUncorrected[1],s)
      for(let t=0;t<2;t++){
        const {h,radius:e}=regs[t][sm]
        check(p+h[i]<=(t?y:b)+h[j]+2*e && q+h[j]<=(t?x:a)+h[i]+2*e,'Offset test failed')
      }
    }
  }
  check(tested.size===128&&keys.size===count&&panels.size===48)
  for(const [k,s]of panels)agree(s,scores[k])
  for(const [t,k]of ['open','close'].entries()){
    const b=bias[k]
    check(b.unshifted===maxUncorrected[t]&&b.bySM.length===148&&b.radius===Math.max(...b.bySM.map(r=>r.radius))&&b.first>=0&&b.bySM[b.first].radius===b.radius)
    for(const [sm,r]of b.bySM.entries()){
      check(Number.isSafeInteger(r.radius)&&r.radius>=0&&r.h.length===32&&r.h.every(Number.isSafeInteger))
      let sum=0
      for(const [k,entry]of r.cycle.entries()){
        const [from,to,gap,grid,idx]=entry,x=get(grid,idx),[,,i,j]=specs[grid]
        check(x[0]===sm&&((i===from&&j===to)||(j===from&&i===to)))
        check(to===r.cycle[(k+1)%r.cycle.length][0])
        const lead=i===from?x[2]-x[7+t]:x[6]-x[3+t]
        check(lead===gap);sum+=lead
      }
      check(r.radius===(r.cycle.length?Math.ceil(sum/(r.cycle.length*2)):0),'Lower witness failed')
    }
  }
  const find=(spec,sm)=>{
    const grid=keys.get(id(...spec)),index=locations[grid*blocks+sm]
    return {grid,index,x:get(grid,index),spec:specs[grid]}
  }
  return {get,find,specs,pairs:[...tested].sort((a,b)=>a-b),panels}
}
export async function unpack(compressed,meta,code){
  check(await bytes(compressed)===meta.compressed,'Invalid compressed bytes')
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw=new Uint8Array(await new Response(stream).arrayBuffer())
  check(await bytes(raw)===meta.bias.raw,'Uncompressed data mismatch')
  return verify(raw,meta,code)
}
export function combine(meta,category){
  const cells=Object.entries(meta.scores).filter(([k])=>k.endsWith('/'+category)).map(([,v])=>v)
  const n=cells.reduce((a,v)=>a+v.n,0)
  return Object.keys(policies).map(k=>[policies[k],...[0,1,2].map(i=>cells.reduce((z,c)=>z+c.n*c.errors[k][i].mae,0)/n)])
}
