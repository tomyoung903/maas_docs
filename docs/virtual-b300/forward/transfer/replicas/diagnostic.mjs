// All comparisons use integers. Convert to Number only for display.
const table=[[1,493,493],[8191,10040,10040],[16192,19161,35211],[16193,35213,35213]]
export const inputs=table.map(r=>r[0])
export const presets=[[2032,2032],[2000,2400],[1800,2400],[1600,2400]]
function requireValue(q,s){if(!q)throw new Error(s)}
function unit(x){
  const s=String(x).trim()
  requireValue(/^\d{1,9}(?:\.\d{1,3})?$/.test(s),'Use nonnegative ns with up to three decimal places.')
  const [a,b='']=s.split('.')
  return BigInt(a)*1000n+BigInt(b.padEnd(3,'0'))
}
function hz(x){
  requireValue(/^\d{1,5}$/.test(String(x))&&Number(x)>0,'Use positive whole MHz.')
  return BigInt(x)
}
function design(rows,W,L,err,D,measurements){
  const [a,b,c]=rows.map(r=>r[0])
  const sign=a===1?-1:1
  const m=[c-b,a-c,b-a].map(x=>BigInt(x*sign))
  const total=2n*BigInt(c-a),norm=total/2n
  const scale=Number(norm*D)*1000
  let known=true,value=0n
  for(const [i,row] of rows.entries()){
    const x=measurements[row[0]]
    if(x==null||String(x).trim()===''){known=false;continue}
    const n=unit(x);requireValue(n>0n,'Supply positive durations.')
    value+=m[i]*n*D
  }
  function bands(index){
    let low=0n,high=0n
    for(let j=0;j<3;j++){
      const q=m[j]*BigInt(rows[j][index])
      low+=q*(q>0n?L:L+W);high+=q*(q>0n?L+W:L)
    }
    return [low-total*err,high+total*err]
  }
  const b0=bands(1),b1=bands(2)
  const gap=b0[0]-b1[1],cut=gap+2n*total*err
  const describe=x=>({bounds:x.map(q=>Number(q)/scale),
    accepts:known?x[0]<=value&&value<=x[1]:null})
  const radius=cut>0n?Number(cut)/(4*scale):0
  return {n:[a,b,c],coef:m.map(Number),norm:Number(norm),gap:Number(gap)/scale,
    threshold:radius,positive:cut>0n,separated:gap>0n,complete:known,
    exactRadius:[String(cut>0n?cut:0n),String(2n*total*D*1000n)],
    contrast:known?Number(value)/scale:null,d:describe(b0),copies:describe(b1)}
}
export function assess(slow,fast,error,measurements={}){
  const lo=hz(slow),hi=hz(fast)
  requireValue(hi>=lo,'The fastest clock must be at least the slowest.')
  const D=lo*hi,L=1000000n*lo,W=1000000n*(hi-lo)
  const err=unit(error)*D
  const near=design(table.slice(1),W,L,err,D,measurements)
  const far=design(table.slice(0,3),W,L,err,D,measurements)
  const useFar=556957379n*W>128432100n*L
  return {slow:Number(lo),fast:Number(hi),spread:Number(W)/Number(L),near,far,
    useFar,chosen:useFar?far:near,ambiguousAtZero:2086500n*L<=5133821n*W}
}
