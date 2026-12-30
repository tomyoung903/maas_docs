// Quantify over delays. These functions never read any measured durations.
const guard=(x,msg)=>{if(!x) throw Error(msg)}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const ceil=(x,y)=>{
  guard(Number.isSafeInteger(x+y-1)&&x>=0&&y>0,'clock overflow')
  return Math.floor((x+y-1)/y)
}
function decode([pipe,kind,duration,bytes,c]){
  const external=kind==='load'||kind==='store'
  guard(['alu','load','store','exit'].includes(kind) && pipe<8 && pipe>=0 &&
    (bytes>0)===external && (c>>11)<64, 'ordinary instructions only')
  const write=(c>>5)&7
  guard(write!==6 && ((c>>8)&7)!==6,'reserved slot')
  return {kind,bytes,write,wait:c>>11,gap:Math.max(c&15,1),work:Math.max(duration,ceil(bytes,128))}
}
// Give each gate its earliest possible exposure to delayed data, then
// check every wait before the end of the last read. PCs are zero based.
function cut(paths) {
  let stop=0
  const first=Array(6).fill(Infinity)
  for(const path of paths)path.forEach((op,i)=>{
    if(op.kind!=='load')return
    stop=Math.max(stop,i+1)
    if(op.write<6)first[op.write]=Math.min(first[op.write],i+1)
  })
  for(const path of paths)path.slice(0,stop).forEach((op,i)=>{
    for(let k=0;k<6;k++)if(op.wait&(1<<k))guard(i<first[k],'dependent read round')
  })
  return {stop,first:first.map(x=>Math.min(stop,x))}
}
function bounds(chip,p){
  const [sms,khz,width,memory]=chip,rate=2*memory*Math.floor(width/8)
  const paths=p.paths.map(path=>path.map(decode)),round=cut(paths)
  const cost=b=>ceil(b*khz,rate)
  let blocks=0
  const waves=p.waves.map(gs=>{
    let before=Infinity,bytes=0,reads=0,count=0
    const bill=gs.map(()=>[0,0,0,0])
    gs.forEach(([copies,...ids],group)=>{
      guard(ids.length%p.warps===0 && copies>0,'bad SM group')
      blocks+=copies*ids.length/p.warps
      count+=copies
      ids.forEach((path,idx)=>{
        let prefix=0
        for(const j of paths[path]){
          const b=copies*j.bytes
          if(b)before=Math.min(before,prefix)
          prefix+=j.gap
          bytes+=b
          if(j.kind==='load')reads+=b
          const transfer=cost(b)
          bill.forEach((ports,g)=>{
            for(let i=0;i<4;i++){
              let debit=transfer
              if(g===group && b>0)debit=Math.max(debit,j.work)
              if(g===group && i===idx%4)debit=Math.max(debit,j.gap,j.work)
              ports[i]+=debit
            }
          })
        }
      })
    })
    guard(count<=sms && reads>0,'invalid wave')
    const full=before+cost(bytes),reply=before+cost(reads)
    return {bytes,reads,before,full,reply,cross:full-reply,bill,top:Math.max(...bill.flat())}
  })
  guard(p.grid===blocks,'CTA count mismatch')
  return {waves,round}
}
export function derive(code){
  guard(code.chip.join(',')==='148,2032000,7680,3996000','unexpected link or clock')
  const find=id=>code.programs.find(p=>p.id===id)
  const small=find(26),large=find(27)
  guard(small.paths.length===1 && JSON.stringify(small.paths)===JSON.stringify(large.paths),'different programs')
  const a=bounds(code.chip,small),b=bounds(code.chip,large)
  guard(a.waves.length===1 && b.waves.length>1,'wrong wave count')
  const top=a.waves[0].top
  const cross=b.waves.map(w=>w.cross).sort((x,y)=>x-y)
  // One positive-part term switches on per wave. Subtract the small
  // allowance once. The slope starts at -1 and increases at each break.
  const diff=L=>sum(b.waves.map(w=>Math.max(w.full,w.reply+L)))-top-L
  const minimum=diff(cross[0])
  guard(minimum>0 && diff(cross[1])===minimum,'plateau failure')
  return {instructions:small.paths[0].length,small:a,large:b,top,cross,minimum,diff,
    add:bounds(code.chip,find(9)),concat:bounds(code.chip,find(59))}
}
// Only the comparison consumes observations. Integers give exact floors,
// including the strict inequality for whole-nanosecond reporting.
export function compare(proof,records,all,rounded,percent){
  guard([0,3,5,10].includes(percent),'bad target')
  const times=id=>records.find(x=>x.case===id).samples
  const a=times(60),b=times(61)
  guard(a.length===31 && b.length===31 && [...a,...b].every(x=>Number.isSafeInteger(x)&&x>0),'invalid data')
  const median=l=>[...l].sort((x,y)=>x-y)[15]
  const u=all?Math.min(...a):median(a),v=all?Math.max(...b):median(b)
  const ticks=proof.minimum
  const D=rounded?1:254,N=rounded?Math.floor(ticks*125/254):ticks*125
  const gap=v-u, excess=N-gap*D,den=(u+v)*D
  const target=(100+percent)*v-(100-percent)*u
  const required=rounded?Math.floor((125*ticks-254*(Math.floor(target/100)+1))/125)+1:
    Math.ceil((12500*ticks-254*target)/12500)
  return {u,v,gap,model:N/D,D,N,excess,den,lower:100*excess/den,required:Math.max(required,0),
    count:all?a.length*b.length:1}
}
