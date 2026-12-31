// Demand is in bytes. Time is the elapsed clock delta, excluding the endpoint allowance.
const demand=(v,why)=>{if(!v)throw Error(why)}
const nat=x=>Number.isSafeInteger(x)&&x>=0
export const headings=['Matrix alone','Transfers alone','Both']
export function forecast(m,c){
  demand(nat(m)&&nat(c)&&m<=1024&&c<=2048&&m+c>0,'Invalid loop counts')
  const op=8*m*128*128*16*2
  const mma=8*m*71
  const mbytes=8*m*(128+128)*16*2
  const cbytes=c*8*4*4*32*16
  const port=(cbytes+mbytes)/128
  return {operations:op,client:c*8*4*4,matrix:8*m,mbytes,cbytes,port,separate:Math.max(mma,cbytes/128),
    common:Math.max(port,mma),serial:mma+cbytes/128}
}
export function allowance(port,elapsed,error){
  demand([port,elapsed,error].every(x=>nat(x)&&x<=1000000000),'Enter whole numbers between 0 and 1,000,000,000.')
  const span=elapsed+1
  const capacity=span+2*error
  const gap=Math.max(port-capacity,0)
  return {capacity,gap,missing:128*gap,minError:Math.max(0,Math.ceil((port-span)/2))}
}
export function check(data){
  demand(data.seal==='5f22a69cc68cd25ca92d87a5a2da931ae69444a43327acd0e1fcd1b7c4386a69'&&data.tests.length===180&&data.cases.length===180,'Protocol mismatch')
  const seen=new Set()
  data.tests.forEach(([phase,k,m,c],i)=>{
    demand(nat(phase)&&phase<4&&nat(k)&&k<3&&[4,16,64,256,1024].includes(m)&&[m/2,m,m*2].includes(c),'Bad launch')
    seen.add([phase,k,m,c].join('/'))
    for(let arm=0;arm<3;arm++){
      const p=forecast(arm===1?0:m,arm===0?0:c)
      for(const [name,x]of Object.entries(p))demand(data.cases[i][arm][name]===x,'Archived forecast mismatch at case '+i)
    }
  })
  demand(seen.size===180&&data.tests[data.primary].join(',')==='3,0,1024,1024','Primary input changed')
  return data
}
