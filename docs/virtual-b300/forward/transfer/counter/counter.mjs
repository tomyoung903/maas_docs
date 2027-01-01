/* Integer arithmetic on a CPU. All choices depend on instruction paths and
counter replies. No measured time or learned parameter is used. */
export const period=32512
export const labels=['Legacy','Rate','Pipe / Wait / Own','Merge','Slow pack','Scalar pack']
export const group=[0,0,1,1,1,2]
export const representatives=[0,4,5]
export const names=['Legacy or Rate','Packed group','Scalar pack']
const floor=Math.floor,ceil=Math.ceil
const check=(x,message)=>{if(!x)throw RangeError(message)}
const row=[0,1,2]
export function grid(p,n){
  check(Number.isInteger(n)&&1<=n&&n<=148,'Use an integer grid from 1 to 148 blocks.')
  const b=[4,12,8,8][p.pattern],d=[12,20,20,16][p.pattern]
  const w=3*n+Math.max(0,n-4*b)
  return Math.max(d+4+floor((n-1)/4),b+ceil((48719232+146050000*w)/1077046875))
}
export function question(paths,j,n){
  check(Number.isInteger(j)&&paths[j],'Choose a path.')
  const p=paths[j],g=grid(p,n)
  return {j,n,g,name:p.aliases[0],ticks:p.s.map(s=>s+g),knee:p.knee}
}
export function duration(q,law,p,o){
  check(Number.isInteger(law)&&law>=0&&law<6&&Number.isInteger(p)&&p>=0&&p<=140,'Invalid rule or read floor.')
  check(Number.isSafeInteger(o)&&o>=0&&o<=1e9,'Use a nonnegative integer offset, at most one billion.')
  const knee=law<2&&q.knee===9?0:q.knee
  return 500*(q.ticks[law]+p+Math.max(0,p-knee))+125*o
}
export function readings(x){return [floor(x/period),ceil(x/period)]}
export function observe(x,phase){
  check(Number.isInteger(phase)&&phase>=0&&phase<period,'Invalid phase.')
  return floor((x+phase)/period)
}
export function offsets(x,k){
  check(Number.isSafeInteger(k)&&Math.abs(k)<=1e8,'Enter an integer count.')
  return [floor((period*(k-1)-x)/125)+1,floor((period*(k+1)-1-x)/125)]
}
export function intersect(a,b){return [Math.max(a[0],b[0]),Math.min(a[1],b[1])]}
export function feasible(r){return r[0]<=r[1]}
export function infer(history){
  return labels.map((_,law)=>{
    const windows=[]
    const single=history.every(({q})=>q.knee===140)
    // With only single-wave tests all read floors reduce to p=0 by
    // absorbing 4*p into the shared offset. Return one witness per floor tried.
    for(let p=0;p<=(single?0:140);++p){
      let r=[0,Infinity]
      for(const {q,k} of history){
        r=intersect(r,offsets(duration(q,law,p,0),k))
        if(!feasible(r))break
      }
      if(feasible(r))windows.push({p,r})
    }
    return windows
  })
}
export function groups(windows){
  return [...new Set(windows.flatMap((a,i)=>a.length?[group[i]]:[]))]
}
const low=[392,400,408,416,750,433,441,449]
const pick=[14,15,16,17,10,11,12,13]
function score(i,k){return k-floor(500*low[i]/period)}
export function plan(codes,pair=false){
  if(!pair&&!codes.length)return 0
  const a=pair?codes:codes.slice(1)
  if(!a.length)return pick[0]
  let l=0,h=8,k=a[0]
  for(let j=1;j<=3;j++){
    const m=(l+h)/2
    if(j===a.length)return pick[m]
    if(score(l,k)<score(m,a[j]))h=m
    else{l=m;k=a[j]}
  }
  if(a.length>4)return null
  const t=period*k-500*750
  return [1,2,3,4,125*floor((t-4013)/125)>t-4060?6:5,7,8,9][l]
}
export function choose(game,paths,codes,pair=false){
  const index=plan(codes,pair)
  return index===null?null:question(paths,...game.menu[index])
}
export function contrast(q){return representatives.map(i=>4*(q.ticks[4]-q.ticks[i]))}
export const covers=(z,C)=>C.every((v,i)=>z[floor(i/3)]-z[i%3]<=v)
export const accepts=(ranges,B)=>B.every((v,i)=>ranges[floor(i/3)][0]-ranges[i%3][1]<=v)
function entered(prev,q,k){
  return representatives.map((a,i)=>{
    const r=offsets(500*q.ticks[a],k)
    return prev?intersect(prev.ranges[i],r):r
  })
}
// The matrices are read from the Lean certificate. Each new reply
// preserves a safe continuation, with the same offset for earlier probes.
export function counterplay(game,prev,q){
  const z=contrast(q),fits=c=>covers(z,game.sections[c])
  if(!prev){
    const [box]=game.starts.find(([,c])=>fits(c))
    for(let k=0;k<=500;k++){
      const ranges=entered(null,q,k)
      if(ranges.every(([l,h])=>l>=0&&h-l>=520)&&accepts(ranges,game.boxes[box]))
        return {k,box,ranges}
    }
    throw Error('No initial count.')
  }
  check(game.rules[prev.box],'The five-test challenge is complete.')
  const [,x,y]=game.rules[prev.box].find(([c])=>fits(c))
  let h=Infinity
  for(const i of row)for(const j of row)
    h=Math.min(h,prev.ranges[j][1]+game.boxes[y][3*i+j]-z[i])
  const k=floor((125*h+period-1+500*q.ticks[4])/period)
  const ranges=entered(prev,q,k)
  const box=accepts(ranges,game.boxes[y])?y:x
  check(k>=0&&accepts(ranges,game.boxes[box]),'Invalid continuation.')
  return {k,box,ranges}
}
export function witnesses(history){
  if(!history.length)return []
  const a=history.at(-1).result.ranges
  return a.flatMap((r,i)=>{
    if(!feasible(r))return []
    const law=representatives[i],o=r[0]
    const phases=history.map(({q,k})=>{
      const x=duration(q,law,0,o),p=Math.max(0,period*k-x)
      check(observe(x,p)===k,'Witness failed.')
      return p
    })
    return [{law,o,phases}]
  })
}
export function reply(game,prev,q){
  const result=counterplay(game,prev.at(-1)?.result,q)
  return {q,k:result.k,result}
}
export function challenge(game,paths,questions=[]){
  const history=[]
  for(let i=0;i<5;i++){
    const q=questions[i]??choose(game,paths,history.map(t=>t.k))
    history.push(reply(game,history,q))
  }
  return history
}
