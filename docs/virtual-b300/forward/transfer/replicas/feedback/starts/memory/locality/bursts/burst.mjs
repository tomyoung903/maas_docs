// Integer evaluation of the clocked FIFO burst. Packets are indexed from 0.
// The public lengths count packets, so the last packet has index length - 1.
export const D=14985n,H=2032n,d=994n
export const raw=[0n,1n,8n,15n,37n,59n,1910n,3761n]
export const whole=[0n,1n,15n,59n,3761n]
export const bands=[[0n,1n,1,994n],[1n,15n,7,6964n],[15n,59n,22,7296n],
                    [59n,3761n,1,7337n],[3761n,0n,1,7337n]]
const upgrades=[[1n,1n,12953n],[7n,2n,761n],[22n,2n,251n],[1851n,2n,3n]]
const min=(a,b)=>a<b?a:b
const positive=(v)=>{
  if(typeof v==='bigint'&&v>0n)return v
  if(Number.isSafeInteger(v)&&v>0)return BigInt(v)
  if(typeof v==='string'&&/^[0-9]+$/.test(v)&&BigInt(v)>0n)return BigInt(v)
  throw Error('Use a positive whole number.')
}
export const up=x=>(x+D-1n)/D
export const charge=b=>d+up(b*H)
// Solve for a fixed number j of jumps by promoting offsets in order.
// The residual length u is in packets, not in ticks.
export function allocation(k,n,j){
  let u=n-j*k
  if(u<0n)return null
  let b=0n,w=0n
  for(const [h,s,c]of upgrades){
    const use=min(j*s,u/h)
    u-=h*use;w+=c*use
    if(use<j*s){
      const atEnd=s===1n?use:use/2n
      const inMiddle=s===1n?0n:use%2n
      const groups=[[b,j-atEnd-inMiddle],[b+h,inMiddle],[b+s*h,atEnd]].filter(x=>x[1])
      return {j,groups,tail:u,reward:w}
    }
    b+=s*h
  }
  return {j,groups:j?[[b,j]]:[],tail:u,reward:w}
}
export function calculate(slots,length){
  const k=positive(slots),N=positive(length),n=N-1n
  const trials=[]
  const tryOne=(j,band)=>{
    const u=n-j*k
    if(u<0n){trials.push({j,band,x:0n});return}
    const p=allocation(k,n,j)
    trials.push({...p,band,x:j*(d*D)+u*H+p.reward})
  }
  if(k>=7338n)tryOne(0n,-1)
  else for(const [r,[a,b,num,t]]of bands.entries()){
    for(let i=0n;i<num;i++){
      const j=k<=t?n/(k+a)-i:n/(k+b)+1n+i
      tryOne(j<0n?0n:j,r)
    }
  }
  const best=trials.reduce((a,b)=>!a.groups||b.x>a.x?b:a)
  const {groups,tail,x}=best
  if(groups.reduce((v,[b,c])=>v+(k+b)*c,tail)!==n||
     groups.reduce((v,[b,c])=>v+charge(b)*D*c,tail*H)!==x)throw Error('Invalid path')
  const finish=d+up(x),ideal=d+up(n*H),lost=finish-ideal
  const startDelay=x-n*H,credit=up(n*H)*D-n*H
  if(startDelay<0n||lost<0n||trials.length>32)throw Error('Invalid timing')
  return {k,N,n,trials,best,x,ideal,finish,lost,startDelay,credit}
}
const exceptional=[[7332,7338],[7333,14661],[7334,14662],[7335,14668],
  [7336,21954],[7337,22072],[7345,36821],[7367,88708]]
export function limits(slots){
  const k=positive(slots)
  if(k>=7338n)return null
  const bubble=k+(k<7331n?0n:k<7337n?1n:8n)
  const [first,last]=k<=7322n?[k,k-1n]:k<=7329n?[k+1n,k]:exceptional[Number(k-7330n)].map(BigInt)
  return {bubble:bubble+1n,first:first+1n,last:last+1n}
}
