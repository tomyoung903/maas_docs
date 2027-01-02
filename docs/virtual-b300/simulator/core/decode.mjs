// Pure JavaScript. The three inputs are the uncompressed launch description,
// the original warp route and an unsigned little-endian sector stream.
export function ok(x,m='check'){if(!x)throw Error(String(m))}
const names='fp sfu exchange integer conversion uniform control memory tensor'.split(' ')
const roles='alu load store copy shared exit drain barrier'.split(' ')
const lines=s=>s.trim().split(/\r?\n/).map(a=>a.trim().split(/\s+/))
const nat=v=>{ok(/^\d+$/.test(v)&&Number.isSafeInteger(+v),'integer');return +v}
export function decode(launch,route,raw){
  const l=lines(launch),r=lines(route)
  let n=0
  const line=(key,count=0)=>{
    const a=l[n++];ok(a[0]===key&&(!count||a.length===count+1),key)
    return a.slice(1).map(nat)
  }
  const [sms,clock,bus,mem]=line('B',4)
  ok([1,148].includes(sms)&&clock===2032000&&bus===7680&&mem===3996000,'machine')
  const [per,blocks,np,nw]=line('K',4),code=[]
  ok(per>0&&per<=32&&blocks&&np&&nw)
  for(let p=0;p<np;p++){
    const [size]=line('P',1),path=[]
    for(let j=0;j<size;j++){
      const [name,kind,h,b,f]=l[n++],slot=names.indexOf(name),k=roles.indexOf(kind)
      const busy=nat(h),bytes=nat(b),word=nat(f)
      ok(k>=0&&slot>=0&&busy>0&&busy<=8&&bytes%32===0&&bytes<=4096&&word<131072,'op')
      ok((slot===7)===(k>=1&&k<=4)&&(slot===7)===(bytes!==0||kind==='copy'))
      const dst=word>>5&7,src=word>>8&7
      ok(dst!==6&&src!==6)
      path.push({slot,kind,count:kind==='shared'?0:bytes/32,lag:Math.max(busy,Math.ceil(bytes/128)),
        dst,src,gap:Math.max(1,word&15),wait:word>>11})
    }
    ok(path.at(-1)?.kind==='exit')
    code.push(path)
  }
  const [mark,key,w,w1,num]=r[0],size=per*blocks
  ok(mark==='M'&&nat(num)===np&&size===nat(w)&&nat(w1)===size&&r.length===np+(np>1?2:1))
  // O indexes distinct (control path, lane packet) pairs. The first
  // number after T names the control path, which several rows can share.
  const dictionary=new Set()
  for(let i=0;i<np;i++){
    const [name,origin,...access]=r[i+1]
    ok(name==='T'&&nat(origin)<np,'source path')
    dictionary.add(r[i+1].join(' '))
    const loads=[]
    for(const word of access){
      const packet=word.split('/').map(nat)
      const [mask,sectors,depth]=packet
      ok(packet.length===3&&mask<=0xffffffff&&sectors<=32&&depth<=32,'packet')
      if(sectors){ok(mask!==0,'empty request');loads.push(sectors)}
    }
    const widths=code[i].filter(a=>a.count>0).map(a=>a.count)
    ok(widths.join(',')===loads.join(','),'sector widths')
  }
  ok(dictionary.size===np,'distinct template rows')
  const path=np>1?r.at(-1).slice(1).map(nat):Array(size).fill(0)
  ok(path.length===size&&path.every(x=>x<np)&&(np===1||r.at(-1)[0]==='O'))
  const data=raw instanceof Uint32Array?raw:new Uint32Array(raw)
  const [magic,input,warps,threads,extent,requests,scattered,widest,reads,writes,readSet,writeSet,union,words]=data
  ok(magic===0x31525453&&nat(key)===input&&warps===size&&per===threads&&extent%4===0&&extent>0&&extent<=33554432,'header')
  ok(words===data.length-14)
  let pos=14,req=0,spr=0,slots=0,rq=0,wq=0,issues=0,barriers=0,left=0
  let sr=0,sw=0,tot=0
  const flags=new Uint8Array(extent),addr=[]
  for(const id of path){
    left=data[pos++];addr.push(pos)
    issues+=code[id].length
    for(const a of code[id]){
      if(a.kind==='barrier')barriers++
      if(!a.count)continue
      const wd=data[pos++],mask=wd>>>30&1,len=(wd>>>25&31)+1,store=wd>>>31
      ok(left>0&&len===a.count&&!!store===(a.kind==='store'),'access')
      left--;req++;spr+=mask;slots=Math.max(slots,len)
      if(store)wq+=len;else rq+=len
      const base=wd&33554431
      for(let i=0;i<len;i++){
        const k=i&&mask?data[pos++]:base+i
        ok(k<extent,'sector')
        const tag=store?2:1
        if(!flags[k])tot++
        if(!(flags[k]&tag)){if(store)sw++;else sr++}
        flags[k]|=tag
      }
    }
    ok(!left)
  }
  addr.push(pos+1)
  ok(pos===data.length&&req===requests&&scattered===spr&&slots===widest&&rq===reads&&wq===writes)
  ok(sr===readSet&&sw===writeSet&&tot===union,'distinct')
  const waves=[]
  let origin=0
  for(let i=0;i<nw;i++){
    const [groups]=line('W',1),desc=[]
    let count=0
    for(let j=0;j<groups;j++){
      const [repeat,...keys]=line('G')
      ok(repeat>0&&keys.length&&keys.length%per===0&&keys.length<=64)
      count+=repeat*keys.length/per
      desc.push({repeat,keys})
    }
    const active=Math.min(sms,count),buckets=new Map()
    for(let x=0;x<active;x++){
      const ids=[]
      for(let b=x;b<count;b+=active)
        for(let j=0;j<per;j++)ids.push((origin+b)*per+j)
      const key=ids.map(z=>path[z]).join(',')
      if(!buckets.has(key))buckets.set(key,[])
      buckets.get(key).push(ids)
    }
    const cores=[]
    for(const group of desc){
      const k=group.keys.join(','),g=buckets.get(k)
      ok(g?.length===group.repeat,'assignment')
      cores.push(...g);buckets.delete(k)
    }
    ok(buckets.size===0&&cores.length===active)
    waves.push(cores)
    origin+=count
  }
  ok(origin===blocks&&n===l.length)
  let spanRead=0,spanAll=0
  for(let j=0;j<extent;j+=4){
    const bits=flags[j]|flags[j+1]|flags[j+2]|flags[j+3]
    spanRead+=bits&1;spanAll+=bits!==0
  }
  return {input,per,blocks,waves,path,code,addr,data,extent,reads,writes,requests,issues,barriers,spanRead,spanAll}
}
