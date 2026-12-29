// Integer translation of step/Scalar, Count, BlockStore and Block.
// This worker-side interpreter never reads any timestamp, trace or benchmark output.
import {unpack,simulate} from './chip.mjs?v=57'
const need=(ok,why)=>{if(!ok)throw Error('Replay rejected · '+why)}
const U=4294967296,M=U-1,F=8388608,B=416,full=0xffffffff
const unsigned=x=>x>>>0
const pop=x=>{x-=x>>>1&0x55555555;x=(x&0x33333333)+(x>>>2&0x33333333);return ((x+(x>>>4)&0xf0f0f0f)*0x1010101)>>>24}
const io=new Set(['sl','ss','windows','gs','ll','ls','incShared','addShared'])
const comb=new Set(['elect','up','idx','ballot','any','sum','broadcast'])
const trim=x=>x>=2147483648?x-U:x
function read(r,k,i){
  const d=Math.floor(i/4),v=d>=512?d-512:r[k+d]
  if(v===-1)return -1
  switch(i&3){case 1:return -v>>>0;case 2:return ~v>>>0;case 3:return +(v===0);default:return v}
}
function high(a,b){
  const x=a>>>16,y=b>>>16,l=a&65535,m=b&65535
  return (x*y+Math.floor((x*m+y*l+Math.floor(l*m/65536))/65536))>>>0
}
function lut(a,b,c,m){
  const u=(mask,x,y)=>((mask&x)|(~mask&y))>>>0
  const z=i=>-(m>>i&1)
  return u(a,u(b,u(c,z(7),z(6)),u(c,z(5),z(4))),u(b,u(c,z(3),z(2)),u(c,z(1),z(0))))
}
function shf(x,s,y,right,hi,sgn,wide){
  s=Math.min(s,wide?64:32)
  if(right&&hi)return s>=32?sgn&&y>=U/2?M:0:(sgn?y>>s:y>>>s)>>>0
  if(!right&&!hi)return s>=32?0:x<<s>>>0
  if(s===0)return right?x:y
  if(s>=32)return s===64?0:right?y>>>(s-32):(x<<(s-32))>>>0
  return (right?(x>>>s)|(y<<(32-s)):(y<<s)|(x>>>(32-s)))>>>0
}
function permute(a,ctrl,b){
  let out=0
  for(let j=0;j<4;j++){
    const d=ctrl>>>(4*j)&15,v=d&4?b:a
    if(v<0)return -1
    const x=v>>>(8*(d&3))&255
    out|=(d<8?x:x<128?0:255)<<(8*j)
  }
  return out>>>0
}
function scalar(inst,r,k,tmp){
  const {op,out,args}=inst
  for(let j=0;j<args.length;j++)tmp[j]=read(r,k,args[j])
  const a=tmp[0],b=tmp[1],c=tmp[2],d=tmp[3],e=tmp[4],f=tmp[5],g=tmp[6],h=tmp[7]
  let lo=-1,hi=-1,z=-1
  switch(op){
    case 'move':
      for(let u=0;u<out.length;u++)if(out[u]<400)r[k+out[u]]=tmp[u]
      return
    case 'sel':lo=c<0?a===b?a:-1:c?a:b;break
    case 'oneIndex':need(a===b,'cluster size');lo=c;break
    case 'countbits':
    case 'i2rp':
      need(a>=0&&a<=4096,'integer conversion')
      lo=a?((127+31-Math.clz32(a))*F+(a-2**(31-Math.clz32(a)))*F/2**(31-Math.clz32(a))):0
      break
    case 'oneMul':need(b===0x3f800000,'cluster multiplier');lo=a;break
    case 'rcp':need(a>F&&a%F===0&&a/F<253,'reciprocal');lo=(254-a/F)*F+b-2;break
    case 'trunc':
    case 'clampU32':{
      const exp=a>>>23
      need(a>=0&&exp<(op==='trunc'?159:255),'truncation')
      lo=exp<127?0:exp>=159?M:Math.floor((F+a%F)*2**(exp-150));break
    }
    case 'msb':lo=a?31-Math.clz32(a):M;break
    case 'popc':lo=pop(a);break
    case 'mad':
    case 'wide':
    case 'hi':{
      const zero=a===0||b===0
      if(!zero&&(a<0||b<0)||c<0||f<0)break
      const x=(Math.imul(a,b)>>>0)+c+f
      lo=x>>>0
      if(op!=='mad'&&d>=0){
        hi=(high(a,b)+d+Math.floor(x/U)-(e&&a>=U/2?b:0)-(e&&b>=U/2?a:0))>>>0
        if(op==='hi')lo=hi
      }else if(op==='hi')lo=-1
      break
    }
    case 'add':{
      if(Math.min(a,b,c,d,e)<0)break
      const x=a+b+d,y=(x>>>0)+c+e
      lo=y>>>0;hi=Math.floor(x/U);z=Math.floor(y/U);break
    }
    case 'lea':{
      if(Math.min(a,b,d,g)<0||e&&!f&&c<0)break
      const x=shf(a,d%32,f?(a>=U/2?M:0):c,0,e,0,0)+b+g
      lo=x>>>0;hi=Math.floor(x/U);break
    }
    case 'shf':if(a>=0&&b>=0&&c>=0)lo=shf(a,b,c,d,e,f,g);break
    case 'prmt':lo=permute(a,b,c);break
    case 'minmax':
    case 'addmin':{
      if(a<0||b<0||c<0||d<0)break
      const x=op==='minmax'?a:(a+b)>>>0,y=op==='minmax'?b:c
      const small=op==='minmax'?c:d,u=op==='minmax'?d:e
      lo=+(u?x<y:trim(x)<trim(y))===small?x:y
      break
    }
    case 'cmp':{
      if(c===0){lo=hi=0;if(!f)break}
      if(c===1&&f){lo=hi=1;break}
      if(a<0||b<0||c<0){lo=hi=-1;break}
      const x=e?a:trim(a),y=e?b:trim(b)
      const test=g&&x===y?h:+(d===0?x===y:d===1?x!==y:d===2?x<y:d===3?x<=y:d===4?x>y:x>=y)
      if(test>=0){lo=test;hi=1-test}
      break
    }
    case 'lut':if(a>=0&&b>=0&&c>=0){lo=lut(a,b,c,d);hi=+(lo!==0||e===1)}break
    case 'plut':if(a>=0&&b>=0&&c>=0){const j=4*a+2*b+c;lo=d>>j&1;hi=e>>j&1}break
    case 'skip':return
    default:throw Error('Unsupported live instruction '+op)
  }
  if(out[0]<400)r[k+out[0]]=lo
  if(out[1]<400)r[k+out[1]]=hi
  if(out[2]<400)r[k+out[2]]=z
}
export function compile(isa,t,width,salt=0,rcp=2){
  need(t>0&&width>0&&width<=8192&&width%32===0,'shape')
  const fields={width,rows:t,resident:4096*Math.ceil(width/4096)}
  const table=isa.program.map(v=>v.slice())
  for(const [pc,i,x]of isa.parameters)table[pc][i]=(512+fields[x])*4
  if(salt)for(const [pc,i,x]of isa.alternate)table[pc][i]=x
  return table.map(([op,g,n,...a],pc)=>{
    const [pipe,work,ctrl]=isa.costs[pc]
    if(op==='rcp')a[a.length-1]=(512+rcp)*4
    return {pc,op,g,out:a.slice(0,n),args:a.slice(n),pipe,work,ctrl,cache:new Map()}
  })
}


function variants(s,memoryOff,kind,demand,unit='memory'){
  const tag=memoryOff?'off':kind+'.'+demand
  let v=s.cache.get(tag)
  if(!v){
    const parts=memoryOff?['control','alu',1,0,s.ctrl]:[unit,kind,unit==='memory'?1:s.work,demand,s.ctrl]
    v=unpack(parts)
    s.cache.set(tag,v)
  }
  return v
}
function collect(inst,r,k,enabled){
  const {args,out,op}=inst
  const results=[]
  let first=-1,vote=0,sum=0
  for(let l=0;l<32;l++){
    if(!(enabled>>>l&1))continue
    const loc=k+B*l
    if(op==='elect'){r[loc+out[0]]=+(first===-1);first=l;continue}
    const v=read(r,loc,args[0])
    need(v>=0,'collective operand')
    if(op==='idx'||op==='up'){
      const d=read(r,loc,args[1])
      const valid=op==='idx'||l>=d
      const j=op==='idx'?d:valid?l-d:l
      need(d>=0&&d<32&&(enabled>>>j&1),'shuffle mask')
      results.push([loc,valid,read(r,k+B*j,args[0])])
    }else{
      if(op==='broadcast')need(first===-1||first===v,'mixed broadcast')
      first=v;sum=(sum+v)>>>0
      if(v)vote=(vote|1<<l)>>>0
    }
  }
  for(const [p,a,b]of results){
    need(b>=0,'shuffle')
    if(out[0]<400)r[p+out[0]]=+a
    r[p+out[1]]=b
  }
  if(first!==-1&&op!=='elect'){
    const v=op==='broadcast'?first:op==='ballot'?vote:op==='any'?+(vote!==0):sum
    for(let l=0;l<32;l++){
      if(out[0]<400)r[k+B*l+out[0]]=v
      if(out[1]<400)r[k+B*l+out[1]]=+(vote!==0)
    }
  }
}
function words(r,k,args,values){
  for(let j=0;j<args.length;j++){
    const u=read(r,k,args[j])
    need(u!==-1,'unavailable operand')
    values[j]=u
  }
  return values
}
const getFlag=(v,x)=>v>>>x&1
function memory(S,w,inst,g){
  const {r,bank,pointers,values,shared,output,stack,seen}=S
  const {args,out,op}=inst
  const load=op==='sl'||op==='ll'||op==='windows'
  const atomic=op==='incShared'||op==='addShared'
  const n=load?out.length:args.length-3
  let e=0,h=0,size=0,local=0,internal=0,atoms=0
  const stamp=++S.stamp
  bank.fill(0)
  for(let l=0;l<32;l++){
    if(!getFlag(g,l))continue
    const tid=32*w+l,loc=B*tid
    const v=words(r,loc,args,values)
    if(op==='gs'){
      const m=args.length-2,addr=v[0]+U*v[1]
      const delta=addr-pointers[m]-S.cta*32*m
      need((m===1||m===2)&&delta>=0&&delta<32*m&&delta%(4*m)===0,'global store')
      const first=(m===1?0:8)+delta/4
      for(let z=0;z<m;z++){
        need(output[first+z]===-1,'duplicate output')
        output[first+z]=v[2+z]
      }
      const sec=first>>>3
      if(seen[sec]!==stamp){e++;seen[sec]=stamp}
      size+=4*m
      continue
    }
    const a=(v[0]+v[1]+v[2])>>>0
    need(n>0&&a%(n*4)===0,'alignment')
    if(op==='ls'||op==='ll'){
      need(a+4*n<=32,'stack bounds')
      for(let j=0;j<n;j++){
        const i=tid*8+a/4+j,sector=(a/4+j)*4+(l>>>3)
        if(seen[sector]!==stamp){local++;seen[sector]=stamp}
        if(load){need(stack[i]>=0,'stack initialized');r[loc+out[j]]=stack[i]}else stack[i]=v[3+j]
      }
      continue
    }
    need(a>=1024&&a+4*n<=shared.length*4,'shared bound')
    if(op==='windows')need(v[3]===0x4321,'alias')
    if(op==='ss'&&n===2&&v[3]===0x1ffffe&&v[4]===0x7ffff800)S.phase.set(a,0)
    internal+=4*n
    for(let j=0;j<n;j++){
      const id=a/4+j,old=shared[id]
      if(load||atomic){
        need(old>=0,'shared initialized')
        if(out[j]<400)r[loc+out[j]]=old
      }
      if(atomic){atoms++;shared[id]=(old+v[3+j])>>>0}
      else if(!load){need(seen[id]!==stamp,'colliding store');shared[id]=v[3+j]}
      if(seen[id]!==stamp||op==='addShared'){
        seen[id]=stamp
        h=Math.max(h,++bank[id&31])
      }
    }
  }
  return [e,h,size,local,internal,atoms]
}
function initial(row,pointers,cta){
  const r=new Float64Array(B*512).fill(-1)
  for(let tid=0;tid<512;tid++){
    const l=tid%32
    r.set([tid,0,0,cta,0,0,l,2**l-1],B*tid+400)
  }
  return {r,row,pointers,cta,phase:new Map(),posts:[],stack:new Float64Array(4096).fill(-1),
    output:new Float64Array(24).fill(-1),shared:new Float64Array(row.length>4096?10640:6544).fill(-1),
    values:new Float64Array(12),seen:new Uint32Array(10640),bank:new Int32Array(32),
    stamp:0,pending:null,loads:0,stores:0}
}
function phaseStep(S,w,s,wp,g){
  const {row,pointers,cta,shared,values,r}=S
  const {op,args,out}=s
  const first=31-Math.clz32(g&-g)
  const k=w*32*B
  words(r,k+first*B,args,values)
  for(let l=first+1;l<32;l++)if(getFlag(g,l)){
    for(let j=0;j<args.length;j++)need(read(r,k+l*B,args[j])===values[j],'phase divergence')
  }
  if(op==='bulk'){
    const dest=values[0],b=values[1],src=values[2]+U*values[3],n=16*values[4]
    const offset=src-pointers[0]-cta*row.length*4
    need(!S.pending&&S.phase.has(b)&&n>0&&n%32===0&&src%32===0&&dest%16===0&&dest>=1024&&
      dest+n<=shared.length*4&&offset>=0&&offset+n<=row.length*4,'copy extent')
    S.pending={dest,b,offset,n}
    return ['copy',n]
  }
  const b=(values[0]+values[1]+values[2])>>>0,v=values[3]
  need(S.phase.has(b),'unknown phase')
  if(op==='arrive'){
    const cp=S.pending
    need(w===0&&pop(g)===1&&cp&&cp.b===b&&cp.n===v&&!S.posts.includes(b),'publish')
    for(let i=0;i<cp.n/4;i++)shared[i+cp.dest/4]=row[i+cp.offset/4]
    S.loads+=cp.n;S.pending=null
    S.phase.set(b,S.phase.get(b)+1)
    S.posts.push(b)
    return [S.posts.length===1?'publish':'publish1',0]
  }
  need(v%2147483648===0&&g===full,'phase token')
  if(S.phase.get(b)%2===v/2147483648)return null
  need(S.posts[wp.waits]===b,'transfer order')
  for(let l=0;l<32;l++)r[k+l*B+out[0]]=1
  return [wp.waits++===0?'phase':'phase1',0]
}

function markStep(S,w,s,wp,pc,m,g){
  const {r}=S,k=32*w*B
  const slot=read(r,k,s.args[0]),old=wp.marks[slot]
  need(slot>=0&&slot<8,'mark slot')
  if(s.op==='gather'||s.op==='loop'){
    const to=read(r,k,s.args[1])
    need(!old&&to>pc&&g===m,'join target')
    wp.marks[slot]={to,m}
    return
  }
  need(old,'join state')
  if(s.op==='brk'){
    let take=0
    for(let l=0;l<32;l++)if(getFlag(g,l)){
      const p=read(r,k+l*B,s.args[1])
      need(p>=0,'loop exit')
      if(p)take=(take|1<<l)>>>0
    }
    if(!take)return
    need(take===old.m,'partial loop exit')
  }else need(old.m===m&&m===g&&old.to===pc+1,'reconvergence')
  wp.marks[slot]=null
}
const marks=new Set(['gather','join','loop','endLoop','brk'])
function advance(S,w,wp,pc,code,stats,log){
  const {pcs}=wp
  const s=code[pc]
  const {op,args}=s
  const {r,values}=S
  const k=w*32*B
  let m=0,g=0
  for(let l=0;l<32;l++)if(pcs[l]===pc){
    m=(m|1<<l)>>>0
    const p=read(r,k+B*l,s.g)
    need(p===0||p===1,'unknown guard')
    if(p)g=(g|1<<l)>>>0
  }
  let e=0,h=0,size=0,local=0,sh=0,atoms=0,post=0,barrier=0
  let kind='alu',unit=s.pipe,demand=0
  if(io.has(op)){
    ;[e,h,size,local,sh,atoms]=memory(S,w,s,g)
    if(e){kind='store';demand=e*32;S.stores+=size}
    else if(h){kind='shared';demand=h*128}
    else if(local){kind=op==='ll'?'load':'store';demand=local*32}
  }else if(op==='bar'||op==='sync'){
    need(!g||g===full,'barrier divergence')
    if(op==='bar'&&g){
      wp.bar=pc;kind='barrier';unit='control';barrier=32
    }
  }else if(marks.has(op)){
    markStep(S,w,s,wp,pc,m,g)
  }else if(comb.has(op)){
    collect(s,r,k,g)
  }else if(op==='bulk'||op==='arrive'||op==='await'){
    if(g){
      const result=phaseStep(S,w,s,wp,g)
      if(!result)return false
      kind=result[0];demand=result[1]
      unit=demand?'memory':'control'
      if(op==='arrive')post=1
      if(op==='bulk'){e=demand/32;size=demand;sh=demand}
    }
  }else if(op!=='jump'&&op!=='jumpAny'&&op!=='exit'&&op!=='skip'){
    for(let l=0;l<32;l++)if(getFlag(g,l))scalar(s,r,k+B*l,values)
  }
  for(let l=0;l<32;l++)if(getFlag(m,l)){
    let to=pc+1
    if(op==='jumpAny'&&g)to=read(r,k,args[0])
    else if(op==='jump'&&getFlag(g,l)){
      const condition=read(r,k+B*l,args[1])
      need(condition>=0,'branch predicate')
      if(condition)to=read(r,k+B*l,args[0])
    }else if(op==='exit'&&getFlag(g,l)){
      need(g===full&&!args.length,'early exit')
      kind='exit';to=code.length+1
    }
    need(to>=0&&(to>pc||m===full),'backedge')
    pcs[l]=to
  }
  if(log)log(w,pc,m,g,e,h,size,local,sh,atoms,post,barrier)
  stats.issues++;stats.active+=pop(g);stats.bank+=h;stats.stack+=local;stats.sectors+=e;stats.atoms+=atoms
  if(post)stats.copies++
  const off=!g&&(io.has(op)||op==='bar'||op==='exit'||op==='bulk'||op==='await'||op==='arrive')
  wp.path.push(variants(s,off,kind,demand,unit))
  return true
}

function rank(v){return v<U/2?U/2+v:U-v}
function certify(row,out){
  const ids=new Set()
  let floor=U
  need(row.every(x=>(x%2147483648)<0x7f800000),'nonfinite input')
  for(let i=0;i<8;i++){
    const j=out[8+2*i]
    need(j>=0&&j<row.length&&!ids.has(j)&&!out[9+2*i]&&row[j]===out[i],'output pair')
    ids.add(j);floor=Math.min(floor,rank(out[i]))
  }
  for(let j=0;j<row.length;j++)need(ids.has(j)||rank(row[j])<=floor,'skipped winner')
  return [...ids]
}
export function block(code,pointers,row,cta=0,reverse=false,log=null){
  const S=initial(row,pointers,cta)
  const warps=Array.from({length:16},()=>({pcs:new Int32Array(32),marks:Array(8).fill(null),path:[],waits:0,bar:-1}))
  const stats={issues:0,barriers:0,bank:0,active:0,atoms:0,copies:0,sectors:0,stack:0}
  for(let round=0;round<30000;round++){
    let progress=false,done=0,waiting=0,slot=-1
    for(let i=0;i<16;i++){
      const w=reverse?15-i:i,wp=warps[w]
      if(wp.bar>=0){
        need(slot<0||slot===wp.bar,'barrier mismatch')
        slot=wp.bar;waiting++;continue
      }
      let pc=code.length+1
      for(let l=0;l<32;l++)pc=Math.min(pc,wp.pcs[l])
      if(pc===code.length+1){
        need(!wp.marks.some(Boolean),'unfinished reconvergence')
        done++;continue
      }
      need(pc<code.length,'invalid PC')
      try{if(advance(S,w,wp,pc,code,stats,log))progress=true}
      catch(e){throw Error('warp '+w+' · PC '+pc+' · '+e.message)}
    }
    if(done===16){
      need(!S.pending&&S.loads===4*row.length&&S.stores===96&&warps.every(w=>w.waits===S.posts.length),'memory coverage')
      return {stats,round,ids:certify(row,S.output),words:[...S.output],programs:warps.map(w=>w.path)}
    }
    if(waiting===16){stats.barriers++;for(const wp of warps)wp.bar=-1}
    else need(progress,'deadlock')
  }
  throw Error('step budget')
}

const DEVICE={sms:148,clock:2032000,bus:7680,mem:3996000,rate:3996000*2*960,w:16}
const indexes=n=>Array.from({length:n},(_,i)=>i)
export function trial(isa,inputs,t,width,bit,salt=0){
  need((t===148||t===1184)&&inputs.bits[width]&&Number.isInteger(bit)&&bit>=3&&bit<=32,'experiment')
  const {ninth,words}=inputs.bits[width],row=words.slice()
  const pivot=0x3fffffff
  row[ninth]=pivot^(1<<(32-bit))
  const result=block(compile(isa,t,width,salt),inputs.pointers[salt],row)
  const groups=[{copies:148,ids:indexes(16)}]
  const machine={...DEVICE,grid:t,programs:result.programs,waves:indexes(t/148).map(()=>groups)}
  return {stats:result.stats,ids:result.ids,pivot,ninth:row[ninth],stream:simulate(machine,'stream'),local:simulate(machine,'local')}
}
export function normal(isa,inputs,salt=0,reverse=false){
  const code=compile(isa,32,4096,salt)
  const programs=[],groups=[],rows=[]
  for(let i=0;i<32;i++){
    const a=block(code,inputs.pointers[salt],inputs.primary[i],i,reverse)
    const ids=a.programs.map(path=>programs.push(path)-1)
    groups.push({copies:1,ids})
    rows.push({stats:a.stats,ids:a.ids})
  }
  return {machine:{...DEVICE,grid:32,programs,waves:[groups]},rows}
}
export async function getRadix(){
  return Promise.all(['isa','words'].map(async name=>{
    const response=await fetch('./radix-'+name+'.json')
    if(!response.ok)throw Error('Missing instruction or input file.')
    return response.json()
  }))
}

// Shared instruction primitives for the asynchronous tensor simulator.
export {scalar,collect,pop,read,markStep,need,marks,comb,B,U,full}
