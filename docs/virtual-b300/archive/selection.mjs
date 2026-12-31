// A prefix of rows from an untimed, data-dependent top-k execution.
// The replacement scores that determined these paths differ from the
// archived payload. Keep those inputs separate from the main timing score.
import {schedule} from './compressed.mjs'
function check(b){if(!b)throw Error('Invalid selection program or resource count')}
const columns=n=>new Int32Array(n)
export function rankSource(grid,bundle){
  check(Number.isInteger(grid)&&grid>0&&grid<=8192)
  const lines=['R '+JSON.stringify([148,2032000,7680,3996000,grid])]
  for(let start=0;start<grid;start+=148){
    const x=bundle[Math.min(start+148,grid)]
    check(typeof x==='string'&&x.length>0)
    lines.push(x)
  }
  return lines.join('\n')+'\n'
}
export function decodeWave(data,expected){
  const reader=new DataView(data.buffer,data.byteOffset,data.byteLength)
  let i=0
  function u16(){const x=reader.getUint16(i,true);i+=2;return x}
  const grid=u16(),n=u16()
  check(grid===expected&&grid>0&&grid<=148&&n>0&&n<=255)
  const unit=columns(n),kind=columns(n),work=columns(n),volume=columns(n),gap=columns(n),ctrl=columns(n)
  for(let j=0;j<n;j++){
    const u=data[i++],k=data[i++],d=data[i++],s=u16(),g=data[i++],wr=data[i++],rd=data[i++],mask=data[i++]
    check(u<=8&&k<=11&&d>0&&d<=128&&s<=16384&&s<=128*d&&g>=1&&g<=15&&wr<=7&&rd<=7&&wr!==6&&rd!==6&&mask<64)
    check((u===7)===(s!==0)&&(u===7)===(k>=1&&k<=4)&&s%32===0)
    unit[j]=u;kind[j]=k;work[j]=d;volume[j]=k>=1&&k<=3?s:0
    gap[j]=g;ctrl[j]=g|(wr<<5)|(rd<<8)|(mask<<11)
  }
  const lengths=Array.from({length:grid*16},u16)
  const wave=[],code=[]
  let issues=0
  for(let block=0;block<grid;block++){
    const ids=[]
    for(let w=0;w<16;w++){
      const length=lengths[code.length]
      check(length&&i+length<=data.length)
      const path=data.subarray(i,i+length)
      i+=length;issues+=length
      for(let j=0;j<length;j++)check(path[j]<n&&(kind[path[j]]===7)===(j+1===length))
      ids.push(code.length);code.push(path)
    }
    wave.push([1,ids])
  }
  check(i===data.length&&issues<=15000000)
  return {grid,w:16,unit,kind,work,volume,ctrl,gap,wave,code,issues}
}
async function expand(s){
  const a=Uint8Array.from(atob(s),v=>v.charCodeAt(0))
  return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
}
export async function selectTime(source,start=null,progress=null,cache=new Map(),inflate=expand){
  const [intro,...rows]=source.trim().split('\n')
  check(intro.startsWith('R '))
  const head=JSON.parse(intro.slice(2)),grid=head[4]
  check(head.slice(0,4).join(',')==='148,2032000,7680,3996000'&&head.length===5)
  check(Number.isInteger(grid)&&grid>0&&grid<=8192&&rows.length===Math.ceil(grid/148))
  let ticks=0,localTicks=0,issues=0,bytes=0,barriers=0
  const stages=[]
  for(let i=0;i<rows.length;i++){
    const n=Math.min(148,grid-i*148)
    const encoded=rows[i]
    let stage=cache.get(encoded)
    if(!stage){
      const job=decodeWave(await inflate(encoded),n)
      const run=start?start(job):(wave,stream)=>schedule(job,wave,stream,null)
      stage={blocks:n,stream:run(job.wave,true),local:run(job.wave,false)}
      check(stage.stream.issues===job.issues&&stage.local.issues===job.issues)
      check(stage.stream.bytes===stage.local.bytes&&stage.stream.barriers===stage.local.barriers)
      cache.set(encoded,stage)
    }
    check(n===stage.blocks)
    ticks+=stage.stream.ticks;localTicks+=stage.local.ticks;issues+=stage.stream.issues
    bytes+=stage.stream.bytes;barriers+=stage.stream.barriers;stages.push(stage)
    if(progress)progress(i+1,rows.length)
  }
  const ns=t=>Math.ceil(t*1000/2032)
  return {stream:ns(ticks),local:ns(localTicks),ticks,localTicks,issues,steps:issues,bytes,barriers,waves:rows.length,blocks:grid,stages}
}
