// Exact upper and lower bounds for the entire set of forecast columns.
// No model search occurs in this reader. The witnesses come from the ZIP.
const S=18288n, ZERO=0n, max=(x,y)=>x>y?x:y, abs=x=>x<0n?-x:x
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a}
const sum=a=>a.reduce((u,v)=>u+v,ZERO)
const check=(b,msg)=>{if(!b)throw Error('Timing proof: '+msg)}
export const config={
 direct:[2032,2032,'none'],common:[2032,2032,'one'],flex:[1800,2400,'one'],
 input:[2032,2032,'each'],free:[1800,2400,'each']
}
export const archiveKeys=(archive,scope)=>Object.keys(archive).sort().filter(k=>
 scope==='all'||(scope==='primary')===archive[k].name.startsWith('at_'))
export const big=s=>JSON.parse(s.replace(/"(?:[^"\\]|\\.)*"|-?\d+/g,x=>x[0]==='"'?x:'"'+x+'"'))
export function quotient(a,b){
 check(b>0n,'positive denominator')
 return Number(a*1000000000000n/b)/1e12
}
export const number=c=>quotient(...c.value.map(BigInt))
function med(x){
 const a=x.slice().sort((i,j)=>i-j)
 return (a[a.length>>1]+a[(a.length-1)>>1])/2
}
function row(w,k,pos,m,ticks){
 const obs=w.trials.map(v=>m==='contrast'?v[2]-v[3]:v[1+pos])
 const pairs=m==='range'?[Math.min(...obs),Math.max(...obs)]:[med(obs),med(obs)]
 const counts=ticks[k].map(v=>BigInt(m==='contrast'?v[1]-v[2]:v[pos]))
 check(counts.length===65&&counts.every(t=>m==='contrast'||t>0n),'tick data')
 const [lo,hi]=pairs.map(n=>BigInt(n*2)*(S/2n))
 return {k,pos,lo,hi,counts}
}
function dense(entries,n,positive=false){
 const z=Array(n).fill(0n)
 for(const [i,v]of entries){
   const j=Number(i),val=BigInt(v)
   check(z[j]===0n&&val!==0n&&(!positive||val>0n),'sparse vector')
   z[j]=val
 }
 return z
}
export function test(archive,ticks,keys,m,profile,cert){
 check(new Set(keys).size===keys.length&&keys.length,'input selection')
 const [slow,fast,shift]=config[profile],each=shift==='each'
 const l=S*1000n/BigInt(fast),r=S*1000n/BigInt(slow)
 const contrast=m==='contrast',frac=m==='mape',worst=m==='range'||m==='center'
 check(worst||frac||contrast&&profile==='direct','metric and clock')
 const rows=keys.flatMap(k=>(contrast?[0]:[0,1,2]).map(p=>row(archive[k],k,p,m,ticks)))
 const n=rows.length,groups=each?keys.length:1
 const w=dense(cert.mix,65,true),mass=sum(w),h=dense(cert.prices,n)
 const mix=w.flatMap((v,i)=>v?[{i,v}]:[])
 const offsets=cert.offsets.map(BigInt),q=BigInt(cert.scale)
 check(mass>0n&&q>0n&&offsets.length===groups,'scale')
 check(offsets.every(v=>v>=0n&&(shift!=='none'||v===0n)),'shift')
 if(worst)check(sum(h.map(abs))<=q*2n,'weighted maximum')
 const common=frac?rows.reduce((a,{lo})=>a/gcd(a,lo)*lo,1n):1n
 const factor=frac?100n:1n
 const unit=worst?2n*S:BigInt(n)*(frac?common:S)
 const gaps=Array(65).fill(0n),balance=Array(groups).fill(0n)
 let upper=0n
 for(let i=0;i<n;i++){
    const a=rows[i],g=each?Math.floor(i/3):0,c=offsets[g]
    const wt=frac?common/a.lo:1n
    let z=0n
    for(const {i:j,v}of mix)z+=a.counts[j]*v
    const lo=z*l,hi=z*r
    const dist=max(max(2n*(a.lo*mass-hi)-c,2n*(lo-a.hi*mass)+c),0n)
    upper=worst?max(upper,dist):upper+dist*wt
    a.lower=quotient(2n*lo+c,2n*S*mass)
    a.upper=quotient(2n*hi+c,2n*S*mass)
    a.error=quotient(dist,2n*S*mass)
    a.early=h[i]>0n
    a.price=h[i]
    if(!worst)check(abs(h[i])<=q*wt,'loss weight')
    if(!h[i])continue
    balance[g]+=h[i]
    for(let j=0;j<65;j++){
      const t=a.counts[j]
      gaps[j]+=h[i]*(h[i]>0n?a.lo-r*t:a.hi-l*t)
    }
 }
 if(shift!=='none')check(balance.every(v=>v<=0n),'common shift cancellation')
 const lower=gaps.reduce((a,b)=>a<b?a:b)
 check(lower>=0n&&lower*mass*(worst?1n:2n)===upper*q,'bounds disagree')
 const [num,den]=cert.value.map(BigInt)
 check(den>0n&&num>=0n&&gcd(num,den)===1n&&num*unit*q===factor*lower*den,'reported fraction')
 check(mix.every(({i})=>gaps[i]===lower),'support')
 return {source:cert,rows,mass,mix,offsets:offsets.map(v=>quotient(v,2n*S*mass)),
         value:quotient(num,den),num,den,prices:h.filter(v=>v!==0n).length,
         tight:gaps.filter(v=>v===lower).length}
}
export function select(input,g,m,p,only='all'){
 const {archive,ticks,db}=input,r=db.joint[g][m][p]
 let keys=archiveKeys(archive,g),cert=r.all
 if(only!=='all'){
   const ref={input:'common',free:'flex'}[p]||p
   keys=keys.filter(k=>{const [a,b]=db.single[k][m][ref].value.map(BigInt);return a<=32n*b})
   check(keys.length===Number(r.passed),'individual tests')
   cert=r.together
   if(only==='pair'){
      check(r.witness.keys.every(k=>keys.includes(k)),'pair membership')
      keys=r.witness.keys;cert=r.witness.cert
   }
 }
 return test(archive,ticks,keys,m,p,cert)
}
export function examine(input,update=()=>{}){
 const {archive,ticks,db}=input
 const keys=archiveKeys(archive,'all')
 check(keys.length===126&&Object.keys(ticks).length===126,'input count')
 let n=0
 for(const k of keys)for(const m of ['range','center'])for(const p of ['direct','common','flex']){
   test(archive,ticks,[k],m,p,db.single[k][m][p]);update(++n)
 }
 for(const g of ['all','primary','diagnostic'])for(const m of ['range','center','mape','contrast']){
    for(const p of m==='contrast'?['direct']:Object.keys(config)){
        const rec=db.joint[g][m][p]
        select(input,g,m,p);update(++n)
        if(rec.together){select(input,g,m,p,'together');update(++n)}
        if(rec.witness){select(input,g,m,p,'pair');update(++n)}
    }
 }
 check(n===861&&n===Number(db.count),'endpoint count')
 return n
}
// Positive numerator means the two permitted offsets are separated.
// One unit of these signed integers is one seventy-second of a nanosecond.
export function two(x,y,ns=32){
 check([x,y,ns].every(Number.isSafeInteger)&&x>=0&&y>=0&&x<=100000&&y<=10000&&ns>=0&&ns<=10000,'two-input domain')
 const intervals=[[72*29504-40*x,72*29920-30*x],[72*1888-40*y,72*1920-30*y]]
 const left=Math.max(...intervals.map(a=>a[0])),right=Math.min(...intervals.map(a=>a[1]))
 const floor=Math.max(0,-right,(left-right)/2)
 const lower=Math.max(0,left-72*ns),upper=right+72*ns
 const minimum=Math.max(0,Math.ceil((1986048-144*ns+30*y)/40))
 return {intervals,left,right,floor,lower,upper,minimum,ok:lower<=upper}
}
