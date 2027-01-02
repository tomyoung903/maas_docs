// Exact bounds for the finite set of whole-board cycle vectors.
export const modes={
  direct:[2032,2032,'none'],common:[2032,2032,'one'],input:[2032,2032,'each'],
  flex:[1800,2400,'one'],free:[1800,2400,'each']
}
const S=18288n
const check=t=>{if(!t)throw Error('Certificate mismatch')}
const max=(a,b)=>a>b?a:b
const min=(a,b)=>a<b?a:b
const toB=x=>{
  check(typeof x==='string'?/^-?[0-9]+$/.test(x):Number.isSafeInteger(x))
  return BigInt(x)
}
export const all=Array.from({length:126},(_,i)=>i)
export function index(i,j){
  if(i>j)return index(j,i)
  check(Number.isInteger(i)&&Number.isInteger(j)&&i>=0&&j<126)
  return i*(253-i)/2+j-i
}
export function records(a){
  check(a.length===126)
  return a.map(r=>{
    check(r.ticks.length===161&&[12,13].includes(r.trials.length))
    check(r.trials.every(x=>x.length===4&&x.slice(1).every(t=>Number.isSafeInteger(t)&&t>0)))
    const range=[1,2,3].map(p=>{
      const z=r.trials.map(x=>x[p])
      return [Math.min(...z),Math.max(...z)]
    })
    const ticks=r.ticks.map(v=>{
      check(v.length===3&&v.every(t=>Number.isInteger(t)&&t>0&&t<262144))
      return v.map(toB)
    })
    return {...r,range,ticks}
  })
}
export const ratio=([a,b])=>Number(a)/Number(b)
export const unpack=c=>Array.isArray(c)?c:[c.mix,c.prices,c.scale,c.value]
const sparse=(x,k,positive)=>{
  const used=new Set()
  return x.map(([i,w])=>{
    const b=toB(w)
    check(Number.isInteger(i)&&i>=0&&i<k&&!used.has(i)&&(positive?b>0n:b!==0n))
    used.add(i)
    return [i,b]
  })
}
// Signed p pays for a prediction that is early (positive) or late (negative).
// Its maximum total absolute mass is 2Q. S is the exact time denominator.
export function verify(a,mode,ids,c,omit=null,keep=null){
  const [low,high,delay]=modes[mode],sl=1000n*S/BigInt(low),fa=1000n*S/BigInt(high)
  check(sl*BigInt(low)===1000n*S&&fa*BigInt(high)===1000n*S)
  const [x,y,q,v]=unpack(c),[n,d]=v.map(toB),Q=toB(q)
  const weights=sparse(x,161,true),prices=sparse(y,ids.length*3,false)
  const w=weights.reduce((l,[,t])=>l+t,0n),W=w*S
  check(n>=0n&&d>0n&&Q>0n&&w>0n&&ids.length>0&&new Set(ids).size===ids.length)
  const cols=Array(161).fill(0n)
  const h=Array(3*ids.length).fill(0n)
  let mass=0n
  for(const [j,m]of prices){
    mass+=m<0n?-m:m;h[j]=m
    const r=a[ids[Math.floor(j/3)]],p=j%3
    const endpoint=BigInt(r.range[p][m>0n?0:1])*S,rate=m>0n?sl:fa
    for(let k=0;k<cols.length;k++)cols[k]+=m*(endpoint-r.ticks[k][p]*rate)
  }
  const minPrice=cols.reduce(min)
  check(mass<=2n*Q&&minPrice*d===n*2n*Q*S)
  const seen=[],groups=new Map()
  for(const [t,id]of ids.entries()){
    const item=a[id]
    const g=delay==='each'?id:0
    if(!groups.has(g))groups.set(g,{h:0n,items:[]})
    const group=groups.get(g)
    for(let p=0;p<3;p++){
      const k=t*3+p
      if((omit&&omit[0]===id&&omit[1]===p)||(keep&&!keep.has(id*3+p))){
        check(h[k]===0n);continue
      }
      const z=weights.reduce((l,[j,r])=>l+r*item.ticks[j][p],0n)
      const [lo,hi]=item.range[p]
      const field={id,p,lo,hi,z,early:BigInt(lo)*W-z*sl,late:z*fa-BigInt(hi)*W,h:h[k]}
      seen.push(field);group.items.push(field);group.h+=field.h
    }
  }
  let upper=0n
  for(const group of groups.values()){
    check(delay==='none'||group.h<=0n)
    if(!group.items.length)continue
    const A=group.items.map(z=>z.early).reduce(max)
    const B=group.items.map(z=>z.late).reduce(max)
    const off=delay==='none'?0n:max(0n,A-B)
    for(const r of group.items){
      r.offset=off
      r.gap=max(0n,max(2n*r.early-off,2n*r.late+off))
      upper=max(upper,r.gap)
      r.first=2n*r.z*fa+off
      r.last=2n*r.z*sl+off
    }
  }
  check(seen.length>0&&upper*d===n*2n*W)
  return {n,d,den:2n*W,seen,weights,w,prices,Q,tight:cols.flatMap((x,i)=>x===minPrice?[i]:[])}
}
export function essential(a,mode,test){
  const full=verify(a,mode,all,test.all)
  const same=t=>t.n*full.d===full.n*t.d
  const lower=t=>t.n*full.d<full.n*t.d
  const rows=new Set(test.rows.map(([i,j])=>3*i+j))
  check(rows.size===test.rows.length&&full.prices.length===rows.size)
  check(full.prices.every(([j])=>rows.has(j)))
  check(same(verify(a,mode,all,test.all,null,rows)))
  check(same(verify(a,mode,test.ids,test.reduced)))
  check(test.ids.length===test.omit.length&&test.ids.length===new Set(test.rows.map(r=>r[0])).size)
  check(test.rows.length===test.skip.length)
  test.ids.forEach((i,k)=>check(lower(verify(a,mode,all.filter(j=>j!==i),test.omit[k]))))
  test.rows.forEach((r,k)=>check(lower(verify(a,mode,all,test.skip[k],r))))
  return full
}
export const ok=(c,b)=>{const [n,d]=unpack(c)[3].map(toB);return n<=BigInt(b)*d}
export function classify(table,b){
  check(table.length===8001)
  const pass=all.map(i=>ok(table[index(i,i)],b))
  const ready=pass.filter(Boolean).length
  let compatible=0,conflict=0,largest=-1,pair=null
  const partners=all.map(()=>[])
  for(const i of all)for(let j=i+1;j<126;j++){
    const c=table[index(i,j)]
    if(ok(c,b)){compatible++;check(pass[i]&&pass[j])}
    else if(pass[i]&&pass[j]){
      conflict++;partners[i].push(j);partners[j].push(i)
      const v=ratio(c[3]);if(v>largest){largest=v;pair=[i,j]}
    }
  }
  check(compatible+conflict===ready*(ready-1)/2)
  return {ready,compatible,conflict,pass,partners,pair}
}
