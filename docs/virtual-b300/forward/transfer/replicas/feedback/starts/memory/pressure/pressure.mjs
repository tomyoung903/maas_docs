// Inputs are whole ns and integer line counts. Costs use 1 / 71928 ns.
export const D=2997, unit=24*D
const abs=Math.abs,max=Math.max,min=Math.min
function need(t){if(!t)throw Error('Invalid pressure test input')}
export function norm(row,lines,sign=1){
  const [u,v,w,z]=row,d=50*lines*sign
  return max(6*abs(D*(2*v-u-w)-d),6*abs(D*(2*w-v-z)-d),
             4*abs(D*(3*v-2*u-z)-3*d),4*abs(D*(3*w-u-2*z)-3*d))
}
export function inspect(rows,table,error,order=1,votes=11){
  need(Number.isInteger(error)&&error>=0&&error<=100000&&[1,-1,0].includes(order))
  need(rows.length>0&&rows.length<=21&&votes>=1&&votes<=rows.length)
  need(rows.every(r=>r.length===4&&r.every(i=>Number.isInteger(i)&&i>=1&&i<=100000000)))
  const limit=error*unit,ok=new Set,entries=[]
  for(let c=0;c<=16;c++)for(let m=0;m<4;m++){
    const lines=table[m][c]
    const price=rows.map(row=>norm(row,lines,order))
    const n=price.filter(x=>x<=limit).length
    const sorted=price.slice().sort((a,b)=>a-b)
    const minimum=sorted[votes-1]
    if(n>=votes)ok.add(c)
    entries.push({c,m,lines,price,n,minimum})
  }
  const escapes=rows.map(r=>r.filter(x=>abs((x+16)%32-16)>1).length)
  return {limits:[...ok],escapes,entries}
}
export function example(mode,table){
  if(mode==='exception'||mode==='snap'){
    const z=mode==='snap'?72736:72730
    return Array.from({length:21},(_,i)=>i<10?[65536,72640,72640,65536]:
       i===10?[65568,72737,z,65537]:[65536,72768,72768,65536])
  }
  if(mode==='ambiguous')return Array.from({length:21},()=>[24000,38516,38516,24000])
  if(mode==='trend')return Array.from({length:21},(_,i)=>{
    const t=16384+32*i, slope=32*(i%7-3)
    const d=Math.round(50*table[2][8]/D/32)*32
    return [t,t+slope+d,t+2*slope+d,t+3*slope]
  })
  if(mode==='flat')return Array.from({length:21},()=>[12000,12096,11904,12000])
  throw Error('Unknown example')
}
const catalog=new Map
function options(step,width){
  const id=[step,width].join('/')
  if(catalog.has(id))return catalog.get(id)
  need([1,32].includes(step)&&Number.isInteger(width)&&width>=0&&width<=4)
  const period=2*step
  const best=new Map
  for(let i=-width;i<=width;i++)for(let j=-width;j<=width;j++)
    for(let k=-width;k<=width;k++)for(let l=-width;l<=width;l++)
      for(const t of [0,step]){
        const S=(period+t+j+k-i-l)%period
        const a=t+3*j-3*k-i+l
        const gap=abs(a-period*Math.round(a/period))
        if(gap<(best.get(S)??Infinity))best.set(S,gap)
      }
  const out=[...best].map(([s,b])=>[s*D,b*D])
  catalog.set(id,out)
  return out
}
// Exact nearest pair over two parity classes of the integer grid.
export function ambiguity(lines1,lines2,step=32,width=1){
  const delta=50*abs(lines1-lines2)
  if(!step)return 6*delta
  const z=50*(lines1+lines2),period=2*step*D
  let best=Infinity
  for(const [s,b]of options(step,width)){
    let t=abs(z-s)%period
    const x=delta+min(t,period-t)
    best=min(best,max(3*(x+b),6*x+2*b))
  }
  return best
}
export function closest(tables,step,width){
  need(tables.length>0)
  let cost=Infinity,pair
  for(let x=0;x<16;x++)for(let y=x+1;y<=16;y++)
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      let ceiling=0
      for(const t of tables){
        ceiling=max(ceiling,ambiguity(t[i][x],t[j][y],step,width))
        if(ceiling>=cost)break
      }
      if(ceiling<cost){cost=ceiling;pair=[x,y,i,j]}
    }
  return {cost,pair}
}
