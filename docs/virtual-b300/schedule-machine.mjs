// The worker sees only program words and proposed grant ticks.
// It checks each physical warp independently. Times are integer SM ticks.
const clock=2032, rate=3996*1920
function require(b,why){if(!b)throw Error(why)}
export function proposals({code,entries},raw,n){
  require(Number.isInteger(n)&&n>0&&n<10000&&Array.isArray(entries[n]),"Unknown size")
  const [begin,end]=entries[n],rows=Math.ceil(n/148)
  require(raw instanceof Uint8Array&&begin>=0&&begin<end&&end<=raw.length,"Missing bytes")
  require(code.length===213,"Path length")
  const events=new Float64Array(rows*8*213)
  let ptr=begin,k=0
  for(let i=0;i<rows*8;i++){
    let tick=0
    for(let pc=0;pc<213;pc++){
      let d=raw[ptr++]
      if(d===255){d=raw[ptr]+raw[ptr+1]*256;ptr+=2}
      require(ptr<=end&&(!pc||d>0),"Invalid grant sequence")
      tick+=d
      require(tick<1000000,"Grant out of range")
      events[k++]=(tick*1024+i)*256+pc
    }
  }
  require(ptr===end,"Extra grant data")
  return events.sort()
}
export function validate(program,raw,n){
  const events=proposals(program,raw,n),words=program.code
  const rows=Math.ceil(n/148),width=Math.floor(n/rows),wide=n%rows
  const slots=148*8,warps=slots*8
  const ports=new Uint32Array(148*4),resource=new Uint32Array(148*33)
  const owner=new Int32Array(slots).fill(-1),left=new Uint8Array(slots),drain=new Uint32Array(slots)
  const pc=new Uint8Array(warps),eligible=new Uint32Array(warps),gate=new Uint32Array(warps*6)
  let frontier=0,first=0,volume=0,end=0,exits=0,reused=0,count=0,issued=0
  for(const k of events){
    const index=(k&255),id=(Math.floor(k/256)&1023),t=Math.floor(k/262144)
    const row=id>>3,slot=row&7,lane=id&7,p=lane&3
    const extent=width+(row<wide?1:0)
    const [unit,kind,duration,bytes,control]=words[index]
    const work=Math.max(duration,Math.ceil(bytes/128))
    const wr=(control>>5)&7,rd=(control>>8)&7,mask=control>>11
    require(unit>=0&&unit<8&&work>0&&extent>0&&extent<=148,"Resource")
    require(bytes===0 ? kind==="alu"||kind==="exit" : (kind==="load"||kind==="store")&&unit===7&&bytes===512,"Operation")
    require((index===212)===(kind==="exit"),"Wrong exit")
    const after=t+work
    for(let sm=0;sm<extent;sm++){
      const b=sm*8+slot,w=b*8+lane,port=sm*4+p,f=sm*33+(bytes?32:8*p+unit)
      if(owner[b]!==row){
        require(owner[b]===(row<8?-1:row-8)&&!left[b]&&drain[b]<=t,"Early block admission")
        if(owner[b]!==-1){
          reused++
          pc.fill(0,b*8,b*8+8)
          eligible.fill(0,b*8,b*8+8)
          gate.fill(0,b*48,b*48+48)
        }
        owner[b]=row;left[b]=8;count++
      }
      require(pc[w]===index&&left[b]>0&&eligible[w]<=t,"Warp not ready")
      require(ports[port]<=t&&resource[f]<=t,"Port or pipe occupied")
      for(let r=mask;r;r&=r-1)require(gate[w*6+31-Math.clz32(r&-r)]<=t,"Scoreboard wait")
      ports[port]=t+1;resource[f]=after
      let done=after
      if(bytes){
        if(!frontier)first=t
        else require(t*rate<=frontier,"Idle link after first request")
        frontier=Math.max(frontier,t*rate)+clock*bytes
        done=Math.max(after,Math.ceil(frontier/rate))
        volume+=bytes
      }
      const g=w*6
      if(wr<6)gate[g+wr]=Math.max(gate[g+wr],done)
      if(rd<6)gate[g+rd]=Math.max(gate[g+rd],after)
      pc[w]++;eligible[w]=t+Math.max(1,control&15);drain[b]=Math.max(drain[b],done)
      if(index===212&&!--left[b])exits++
      end=Math.max(end,done);issued++
    }
  }
  require(first===103&&exits===n&&count===n&&volume===n*24576&&issued===n*8*213,"Work totals")
  require(frontier<Number.MAX_SAFE_INTEGER&&Math.ceil(frontier/rate)===end,"Completion")
  require(end===103+Math.ceil(n*32512/4995),"Schedule misses the lower bound")
  return {first,end,volume,issued,exits,reused}
}
