// Virtual B300, browser edition. Integer clocks are picoseconds. Public inputs are
// names, dimensions and optional row labels. Measurements stay in a separate file.
const {min,max,ceil,floor,log,log1p,log2,exp,sqrt,abs}=Math
const cd=(n,d)=>ceil(n/d)
const prod=xs=>xs.reduce((a,b)=>a*b,1)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const clip=(x,l=0,h=1)=>min(h,max(l,x))
const ramp=(x,l,h)=>{const u=clip((x-l)/(h-l));return u*u*(3-2*u)}
const has=(names,op)=>names.split(' ').includes(op)
const roundUs=x=>Number(x.toFixed(6))
const ps=x=>max(0,ceil(x*1e6))
const dot=(a,x)=>sum(Object.entries(a).map(([k,y])=>y*(x[k]??0)))
const median=values=>{
  const x=values.slice().sort((a,b)=>a-b), i=floor(x.length/2)
  return x.length%2?x[i]:(x[i-1]+x[i])/2
}
const at=(table,t)=>{const i=table.findIndex(r=>r[0]>=t);return i<0?table.length:i}

export const WIDTHS=[2048,3072,4096,5120,7168,8192]
export const resources=['Memory','Vector','Special','Tensor','Barrier']
function splits(t,d){
  const keys=cd(t,128), blocks=cd(t,64)*(d/128), cap=296
  if(5*blocks>=4*cap)return 1
  const options=[]
  for(let k=1;k<=min(keys,cap,128);k++){
    if(k===1 || cd(keys,k)!==cd(keys,k-1))options.push([k,cd(blocks*k,cap)])
  }
  const [a,b]=options.reduce((x,y)=>x[0]*y[1]>=y[0]*x[1]?x:y)
  return options.find(([p,q])=>p*b*100>=a*q*85)[0]
}
function variant(op,t,d){
  switch(op){
    case 'v_cutlass':return t<=64?(d>=4096?'small_wide':'small'):t<=256?'medium':'large'
    case 'v_blockmm':return t<=64?'tiny':cd(t,64)*d/256<=148?'short':cd(t,128)*d/256<=148?'middle':'long'
    case 'v_swiglu':return t>128?'vector':'small'
    case 'v_swiglublock8':return t*d<=360448?'short':'long'
    case 'v_rms':return t<256?'small':'bulk'
    case 'at_sdpa':{
      const n=splits(t,d)
      return String(n<=2?n:n<=4?4:8)+(t%128?'x':'a')
    }
    case 'fi_softmax':return t<148&&d>=7168?'4':t<296&&d>=3072?'2':'1'
    default:return 'default'
  }
}
function grids(op,t,d,c){
  const sorted=(a,b)=>[[min(a,b),max(a,b),1]]
  switch(op){
    case 'v_cutlass':
      if(c==='small_wide')return [[4,d/512,1]]
      if(c==='small')return [[1,d/128,1]]
      if(c==='medium')return [[2*cd(t,128),d/256,1]]
      return sorted(cd(t,256)*2,d/256)
    case 'v_blockmm':
      if(c==='tiny')return [[cd(t,16),d/256,1]]
      if(c==='long')return t>d?[[d/128,cd(t,256),1]]:[[2*cd(t,256),d/256,1]]
      return sorted(cd(t,c==='short'?64:128),d/256)
    case 'fi_mxmm':return [[2,1,min(74,cd(t,256)*d/512)]]
    case 'v_mla':return [[d/64,1,1]]
    case 'at_sdpa':{
      const n=splits(t,d), h=d/128
      return n===1?[[cd(t,128),1,h]]:[[cd(t,64),n,h],[t*h/4,1,1]]
    }
    case 'v_swiglublock8':return c==='short'?[[t,d/128,1]]:[[cd(t*d,2048),1,1]]
    case 'fi_softmax':return [[t*Number(c),1,1]]
    default:return null
  }
}
function work(template,op,t){
  const a=[1,t,op==='fi_mxmm'?cd(t,128):op==='v_mla'?cd(t,256):t*t]
  const s={...template.constant}
  for(const [key,[coeff,den]] of Object.entries(template.variable)){
    s[key]=sum(coeff.map((v,i)=>v*a[i]))/den
    if(!Number.isSafeInteger(s[key]))throw Error('Non-integral work descriptor')
  }
  return s
}
export function describe(model,op,t,d){
  if(!Number.isInteger(t)||t%16||t<32||t>8192||!WIDTHS.includes(d)||!model.names.includes(op))
    throw RangeError('Choose a supported name, width and row count from 32 to 8192 in steps of 16.')
  const L=model.lib, pr=L.by_op[op][d], c=variant(op,t,d)
  const steps=pr.programs[c]??L.common[op][c]
  const blocks=grids(op,t,d,c)??steps.grid.map(q=>q.map(([a,b])=>b?cd(t*a,b):a))
  const nodes=steps.nodes.map((k,i)=>({...L.nodes[k],grid:blocks[i]}))
  const score=x=>(x.secondary?0:1e9)+x.regs*prod(x.block)
  const main=nodes.reduce((p,q)=>score(p)>=score(q)?p:q)
  return {s:work(pr.work,op,t),main,nodes,variant:c}
}
function shape(x,model){
  const {s,main:m}=x, H=model.hw, a=H.attributes
  const threads=prod(m.block), warps=cd(threads,H.warp)
  const shared=m.static+m.dynamic+a.reserved_shared_per_block, cluster=prod(m.cluster.map(z=>max(1,z)))
  const slots=min(a.sm_blocks,floor(a.sm_threads/(warps*H.warp)),floor(a.sm_shared/max(1,shared)),
                  floor(a.sm_regs/max(1,threads*m.regs)),m.occupancy||Infinity)
  let width=floor(H.sm/cluster)*cluster
  if(slots===1)width=min(width,model.cap[cluster]??width)
  const grid=prod(m.grid), jobs=s.precision==='mx8'?2*cd(s.t,256)*cd(s.n,256):grid
  return {grid,threads,warps,regs:m.regs,shared,cluster,slots,width,jobs,
          rounds:cd(jobs,width),waves:cd(jobs,width*slots),size:s.rd+s.wr,sid:m.sid}
}
function execute(H,x,g,trace){
  const {s}=x, th=g.threads<=128?128:g.threads<=256?256:512
  const p=ramp(g.size/H.knees[th],.81,1.20)
  const rate=H.copy_peaks[th]*(1-p)+p*H.stream_bytes_per_us
  const traffic=g.size/rate, k=g.width/g.jobs
  const raw=[s.alu/H.f32_ops_per_us,s.sfu/H.ex2_per_us,
    s.tc/(s.precision?H.prior_fp8_per_us:H.prior_bf16_per_us),
    s.red/max(1,s.d)*g.threads/H.barrier_threads_per_us]
  const other=raw.map(u=>ps(u*k)), issue=ps(g.warps/(4*H.clock_mhz)),wait=ps(.19+.025*log2(g.warps))
  const free=Array(g.slots).fill(0),end=[0,0,0,0,0],steps=[]
  let issued=0,retired=0
  for(let i=0;i<g.rounds;i++){
    const active=min(g.width,g.jobs-i*g.width), slot=i%g.slots
    const charge=[ps(traffic*active/g.jobs),...other]
    const ready=max(issued,free[slot])
    issued=ready+issue
    const start=trace?end.map(t=>max(t,issued)):null
    for(let j=0;j<5;j++)end[j]=max(issued,end[j])+charge[j]
    const done=max(...end)+wait
    if(trace)steps.push({active,slot,ready,issued,start,end:end.slice(),done})
    retired=max(done,retired)
    free[slot]=done
  }
  const launch=ps(max(0,H.launch_us-.25)),tail=ps((x.nodes.length-1)*H.launch_us)
  return {us:(launch+retired+tail)/1e6,retired,steps,launch,tail,critical:max(...raw)*k,traffic}
}

function features(x,g,H,bare){
  const {s,main:m}=x,{op,t,d}=s
  const r=g.jobs/g.width, f=g.threads/256, k=g.size/2**20, h=g.slots,n=g.jobs,w=g.waves
  const mem=g.size/H.l2_bytes_per_us, miss=ramp(g.size/H.knee_bytes,.81,1.18)
  const a={setup:1,clocks:bare.us,bytes:mem,spill:mem*miss,round:r,full_wave:w,
           front:min(1,r),tail:min(1,r/h),warp_issue:r*f,critical:bare.critical,
           depletion:max(0,r/h-1),slow_traffic:mem*ramp(k,80,128)}
  if(s.group==='matmul'){
    const z=cd(s.k,128)/32
    const b={setup:1,fill:z,wave:w,work:z*w,inflight:z*r,traffic:mem,fill_steps:min(r,1),
             rounds:r,stream:miss*mem,padded:z*max(0,w-1),clocks:bare.us}
    if(op==='v_cutlass')Object.assign(b,{small_m:g.cluster===4&&t<=64?z:0,large_tile:t>=257?z*w:0})
    if(op==='v_blockmm')Object.assign(b,{large_tile:g.cluster>1?z*w:0,large_traffic:g.cluster>1?r:0})
    return b
  }
  if(op==='at_sdpa'){
    const qb=cd(t,128), kb=cd(t,64), split=Number(x.nodes.length>1)
    const tail=min(qb,m.grid[0])*s.heads/g.width, rr=ceil(tail)
    const tiles=sum(seq(qb,j=>min(kb,2*(j+1))))*s.heads/g.width
    return {setup:1,warp:tail,full:rr,total:tiles,longest:kb,critical:kb*rr,split,
            split_groups:split*r,split_tiles:split*tiles,traffic:mem,odd:Number(t%128!==0)}
  }
  if(op==='v_mla'){
    const padded=cd(t,128)
    return {setup:1,longest:padded,kv:r*padded,batch:r,pages:s.pages,cache:padded*miss,
            stream:mem*miss,decode:bare.us}
  }
  if(has('at_argmax at_sum',op)){
    const R=g.rounds,c=cd(d*cd(t,n),g.threads)/128
    Object.assign(a,{serial:c,second:c*max(0,R-1),multi:c*max(0,R-2),excess:c*max(0,R-3),
                     rounds:R,warp_steps:c*R,late:c*max(0,R-1)*miss,first:min(1,r)})
  }
  if(op==='fi_topk')Object.assign(a,{bucket:cd(d,4096)*w,penalty:w*ramp(k,60,128),base_wave:w,tile:cd(d,4096)})
  if(has('at_softmax v_rmsdyn8 at_layernorm v_dynamic8 v_rms fi_rms v_dynamic_int8 v_swiglu',op)){
    const c=cd(t*d,n*g.threads)
    Object.assign(a,{serial:c/16,wave_steps:w*c/16,work_steps:r/h*c/16,wave_tail:c/16*(w-r/h),
                     reduction:log2(g.warps+1),packed:1/h,ramp_packed:ramp(k,56,98)*mem})
  }
  if(op==='v_route')return {setup:1,front:min(1,r),round:r,rounds:g.rounds,wave:w,maximum:max(0,r-1)}
  return a
}
function linear(points,t){
  const i=at(points,t)
  if(i<points.length&&points[i][0]===t)return points[i][1]
  const j=clip(i,1,points.length-1),a=points[j-1],b=points[j]
  return max(.2,a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]))
}
function baseModel(x,g,model,bare){
  const {op,t,d}=x.s, f=features(x,g,model.hw,bare)
  const tab=model.rates.model[op], pr=tab.width[d], shape=tab.shape[g.sid]
  const fit=w=>max(.3,dot(w,f))
  const global_fit=fit(tab.base),same=shape?fit(shape.fit):null,localFit=fit(pr.fit)
  let service=global_fit
  if(has('v_cutlass v_blockmm fi_mxmm v_mla at_sdpa v_route fi_topk',op)){
    if(same&&shape.n>=8)service=.78*same+.22*global_fit
  }else if(has('at_argmax at_sum at_softmax',op)){
    service=.5*(same&&shape.n>=8?same:global_fit)+.5*localFit
  }else service=same&&shape.n>=10?.7*localFit+.3*same:localFit
  service=clip(service,global_fit*.79,global_fit*1.23)
  const w=has('v_cutlass v_blockmm fi_mxmm v_mla at_sdpa at_argmax',op)?.84:.63
  const rate=(1-w)*global_fit+w*service
  let residual=rate
  if(pr.residual){
    let pts=pr.residual.filter(a=>a[1]===g.sid)
    if(!pts.length)pts=pr.residual
    const i=at(pts,t),l=pts[max(0,i-1)],r=pts[min(pts.length-1,i)]
    const u=l===r?0:(t-l[0])/(r[0]-l[0])
    const factor=l===r?exp(exp(-abs(log(t/l[0]))*2)*l[2]):exp((1-u)*l[2]+u*r[2])
    residual=rate*clip(factor,.78,1.28)
  }
  const suggestions=[]
  for(const [key,p]of Object.entries(tab.width)){
    const other=Number(key)
    if(other===d || has('v_cutlass v_blockmm fi_mxmm at_sdpa at_argmax at_sum at_layernorm v_rmsdyn8 at_softmax',op))continue
    const q=has('v_route v_mla fi_topk',op)?t:t*d/other
    if(q<p.line[0][0]||q>p.line.at(-1)[0])continue
    suggestions.push([abs(log(other/d)),linear(p.line,q)])
  }
  let rescale=rate
  if(suggestions.length){
    const near=suggestions.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,3)
    rescale=clip(sum(near.map(([l,v])=>v/(l+.08)))/sum(near.map(([l])=>1/(l+.08))),.74*rate,1.35*rate)
  }
  const local=clip(linear(pr.line,t),.75*rate,1.3*rate)
  const z={global_fit,service,rate,residual,rescale,local}
  z.forecast=dot(model.rates.blend[op].known,z)
  return Object.fromEntries(Object.entries(z).map(([key,val])=>[key,roundUs(val)]))
}

function motion([,r,R,W,b,,h]){
  const p=R-r
  return [1,r,R,W,min(1,r),min(1,r/h),min(2,r),p,exp(-r),p*exp(-r/3),
    min(1,r)*p,W-r/h,log1p(r),b*ramp(b,72,118),b*ramp(b,55,95),max(0,b-64),
    max(0,b-96),max(0,b-112),min(1,r/3)*r,sqrt(r),b*ramp(b,84,144)]
}
function dist([t,r,R,W,b,,h],k){
  return [t,r,r+.5*(R-r),r+.84*(R-r),r+.96*(R-r),r+.64*(W*h-r),r+.88*(W*h-r),
          r+.5*(R-r)+.16*(W*h-r),r+.86*(R-r)*min(1,3/max(r,.1)),b][k]
}
function cohort(c,base,z,pr){
  const [t,r,,,,sid]=c
  let pts=pr.table.filter(q=>q[0][5]===sid)
  if(pts.length<3)pts=pr.table
  const index=pts.findIndex(q=>q[0][0]>=t)
  const j=clip(index===-1?pts.length:index,1,pts.length-1)
  const [a,l,old]=pts[j-1],[b,h,old2]=pts[j]
  const u=k=>{
    const lo=dist(a,k),hi=dist(b,k)
    return hi<=lo+1e-6?(t-a[0])/(b[0]-a[0]):clip((dist(c,k)-lo)/(hi-lo),-1,2)
  }
  const best=base.rate, ans={...base}
  for(let i=0;i<9;i++)ans['l'+i]=l+(h-l)*u(i)
  const fit=q=>max(.5,dot(pr.service,motion(q)))
  ans.cohort=fit(c)
  for(const k of [0,3]){
    const f=clip(u(k))
    ans['r'+k]=best*exp((1-f)*log(l/old)+f*log(h/old2))
    ans['q'+k]=ans.cohort+(l-fit(a))*(1-f)+(h-fit(b))*f
  }
  for(const key of Object.keys(ans)){
    if((index===0||index===-1)&&/^[lq]/.test(key))ans[key]=.45*best+.55*ans[key]
    ans[key]=clip(ans[key],.68*best,1.45*best)
  }
  return roundUs(.65*dot(z.all,ans)+.35*dot(r<=5.1?z.front:z.bulk,ans))
}
function matching(op,[t,r,,,,sid],[u,z,,,,id]){
  if(sid!==id||r!==z)return false
  return op!=='at_sdpa'||cd(t,64)===cd(u,64)
}
function correct(op,c,pr,y){
  const [t,,,,b]=c
  const pts=pr.table
  if(has('v_cutlass v_blockmm fi_mxmm at_sdpa',op)){
    const group=pts.filter(q=>matching(op,c,q[0]))
    if(group.length){
      const near=group.reduce((x,z)=>abs(x[0][0]-t)<=abs(z[0][0]-t)?x:z)
      const ref=.5*(near[1]+median(group.map(x=>x[1])))
      return op==='at_sdpa'?.73*ref+.27*y:.92*ref+.08*y
    }
  }
  const memory='v_rms fi_rms v_fp8 v_dynamic8 v_dynamic_int8 v_block8 v_block_int8 v_swiglu v_swiglublock8 v_rmsdyn8 at_softmax at_add v_combine fi_merge fi_softmax v_rope at_layernorm at_embedding at_silu at_gelu'
  if(!has(memory,op)||b<=46||b>=160)return y
  const early=pts.filter(([q])=>12<=q[4]&&q[4]<=74)
  const rates=[]
  for(let i=0;i<early.length;i++){
    const [l,a]=early[i]
    for(const [h,v] of early.slice(i+1))if(h[4]-l[4]>=8)rates.push((v-a)/(h[4]-l[4]))
  }
  if(!rates.length)return y
  const all=pts.map(([q,v])=>[q[4],v]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const l=all.filter(z=>z[0]<b).at(-1),h=all.find(z=>z[0]>b)
  if(!l||!h||l[0]>=108||h[0]<=80||h[0]-l[0]<=8)return y
  const [a,v]=l,[d,w]=h,unit=x=>ramp(x,80,112)
  const k=unit(d)-unit(a), f=(b-a)/(d-a)
  if(k<.25)return y
  const gain=max(0,w-v-median(rates)*(d-a))
  const target=v+f*(w-v)+gain*((unit(b)-unit(a))/k-f)
  return y+.73*clip(target-y,-.15*y,.15*y)
}
export function simulate(model,op,t,d,trace=false){
  const x=describe(model,op,t,d), g=shape(x,model), raw=execute(model.hw,x,g,trace)
  return {predicted:raw.us,x,g,raw}
}

export function forecast(model,op,t,d,trace=false){
  const x=describe(model,op,t,d), g=shape(x,model), raw=execute(model.hw,x,g,trace)
  const base=baseModel(x,g,model,raw), z=model.cohort[op],pr=z?.profile?.[d]
  const c=[t,g.jobs/g.width,g.rounds,g.waves,g.size/2**20,g.sid,g.slots,g.threads]
  const predicted=pr?roundUs(correct(op,c,pr,cohort(c,base,z,pr))):base.forecast
  if(!Number.isFinite(predicted)||predicted<=0)throw Error('Invalid estimate')
  return {predicted,previous:base.forecast,x,g,raw}
}

// Two separate extensions. The rank model consumes the ordered work labels of
// individual rows. The traffic model uses the union of logical byte ranges.
export function top8(model,seq,d) {
  if (!Array.isArray(seq)||seq.length===0||!seq.every(q=>[1,2,3].includes(q))||
      !Number.isInteger(d)||d<2048||d>8192||d%16)throw RangeError('Unsupported top-8 input')
  const {slots:n,skew_ns:skew,spread,rates_ns:table}=model.rank
  const times=table[d]??table[2048].map((_,i)=>weighted(WIDTHS.map(k=>[k,table[k][i]]),d,v=>v[1]))
  const [base,...cost]=times
  const time=Array.from({length:n},(_,i)=>base-skew*(1-i/(n-1)))
  const used=Array(n).fill(false),events=[]
  for(const tag of seq){
    let i=0
    for(let j=1;j<n;j++)if(time[j]<time[i])i=j
    const start=time[i]
    time[i]+=cost[tag-1]*(used[i]?1-spread*(1-i/(n-1)):1)
    used[i]=true
    events.push({slot:i,tag,start,end:time[i]})
  }
  return {us:max(...time)/1000,events}
}
function weighted(pts,k,f){
  const i=at(pts,k)
  if(!i)return f(pts[0])
  if(i===pts.length)return f(pts[i-1])
  if(pts[i][0]===k)return f(pts[i])
  const a=pts[i-1],b=pts[i],u=(k-a[0])/(b[0]-a[0])
  return f(a)*(1-u)+f(b)*u
}
export function traffic(model,mem,op,t,sweeps){
  if(!Number.isInteger(t)||t%16||t<560||t>6048||!Object.hasOwn(mem.profiles,op))
    throw RangeError('Choose a supported kernel and row count from 560 to 6048 in steps of 16.')
  let end=0,m=0,total=0
  for(const [offset,size] of sweeps.slice().sort((a,b)=>a[0]-b[0])){
    if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(size)||offset<0||size<=0||
       !Number.isSafeInteger(offset+size))throw RangeError('Invalid memory range')
    m+=max(0,offset+size-max(offset,end))
    total+=size
    end=max(end,offset+size)
  }
  if(m>320)throw RangeError('The distinct footprint must be at most 320 MiB.')
  const extra=mem.extra[op]
  const f=extra?null:forecast(model,op,t,4096)
  const s=extra?work(extra,op,t):f.x.s,group=s.group
  const footprint=(s.rd+s.wr)/2**20
  const base=extra?linear(mem.warm[op],t):f.predicted
  const avg=fn=>weighted(mem.profiles[op],t,fn)
  const curve=(p,u)=>weighted(p[3],u,z=>z[1])
  const ref=avg(p=>p[2]),gap=base-ref
  const displaced=avg(p=>curve(p,max(0,m+.5*(footprint-p[1])*min(1,m/45))))
  let y
  if(['matmul','prefill'].includes(group))y=base*avg(p=>curve(p,m)/p[2])
  else if(group==='reduce')y=displaced+base-ref
  else{
    const start=['norm','dynamic_quant','combine'].includes(group)||abs(gap)>.08*base?.88:.38
    const final=group==='norm'?.75:['gate','scatter'].includes(group)&&footprint<32?.36:.05
    const a=min(1,m/60)
    y=max(.975*base,displaced+((1-a)*start+a*final)*gap)
  }
  return {us:roundUs(y),distinct:m,total,base}
}
