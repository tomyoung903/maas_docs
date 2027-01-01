/* Pure functions. One class, common integer read floor and one nonnegative
offset per transcript. Neither selection nor inference has access to timings. */
export const laws=['legacy','rate','pipe','merge','slowpack','scalarpack']
export const settings=['legacy','rate','pipe','wait','own','merge','slowpack','scalarpack']
export const names=['Legacy','Rate','Pipe · Wait · Own','Merge','Slow pack','Scalar pack']
export const options=['pair','exact','adaptive3','adaptive4','fixed4','fixed5']
export const asNS=q=>q*125/1016
export const encode=q=>Math.ceil(asNS(q))
export const center=([l,h])=>Math.floor((l+h)/2)
const ok=(test,why)=>{if(!test)throw RangeError(why)}
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b
export function decode(v,unit){
  ok(integer(v,0,1e9),'Enter a whole reading from 0 to 1,000,000,000')
  ok(unit==='q'||unit==='ns','Select quarter ticks or integer nanoseconds')
  return unit==='q'?[v,v]:[Math.floor(1016*(v-1)/125)+1,Math.floor(1016*v/125)]
}
export function schedule(pool){
  ok(pool==='prospect'||pool==='combined','Unknown pool')
  if(pool==='prospect')return {pair:['mishH','slope'],s:'angle',d:'geluB',next:'tanhH',other:'ceilH',two:4,three:17,max:18}
  return {pair:['atanH','logS'],s:'heavy',d:'geluH',next:'asinhB',other:'archCeil',two:8,three:18,max:21}
}
export function limit(pool,style,n){
  ok(integer(n,0,1000)&&['fixed','adaptive'].includes(style),'Unknown budget')
  const p=schedule(pool)
  if(n<2)return 0
  if(n===2||n===3&&style==='fixed')return p.two
  if(n===3||n===4&&style==='fixed')return p.three
  return p.max
}
export function design(pool,mode,first=[]){
  const p=schedule(pool)
  ok(options.includes(mode),'Unknown strategy')
  if(mode==='pair')return p.pair
  if(mode==='exact')return [...p.pair,'curve']
  const base=[p.s,p.d]
  if(mode==='fixed4')return [...base,'curve',p.next]
  if(mode==='fixed5')return [...base,'curve',p.next,p.other]
  if(first.length<2)return base
  const top=first[1]-first[0]<4000
  base.push(top?'curve':p.next)
  if(mode==='adaptive4')base.push(top?'curve':p.other)
  return base
}
export function gridTerm(path,n){
  ok(integer(n,1,148)&&integer(path.pattern,0,3),'Use 1 through 148 blocks')
  const b=[4,12,8,8][path.pattern],d=[12,20,20,16][path.pattern]
  const end=d+4+Math.floor((n-1)/4)
  const traffic=3*n+Math.max(0,n-4*b)
  const hbm=b+Math.ceil((48719232+146050000*traffic)/1077046875)
  return 4*Math.max(end,hbm)
}
export function base(path,law,p){
  ok(integer(law,0,5)&&integer(p,0,140),'Choose a rule and a read floor in 294 to 434 ticks')
  const k=law<2&&path.knee===9?0:path.knee
  return 4*(path.s[law]+p+Math.max(0,p-k))
}
export function observation(path,n,v,unit){
  const grid=gridTerm(path,n)
  const interval=decode(v,unit).map(x=>x-grid)
  return {path,n,v,unit,grid,interval,z:center(interval)}
}
export function infer(obs,e){
  ok(Array.isArray(obs)&&obs.length>0&&integer(e,0,1e6),'Check observations and allowed error')
  const rows=[]
  for(let law=0;law<6;++law){
    const lag=[]
    for(let p=0;p<=140;++p){
      let low=0,high=Infinity
      for(const {path,interval} of obs){
        const value=base(path,law,p)
        low=Math.max(low,interval[0]-value-e)
        high=Math.min(high,interval[1]-value+e)
        if(low>high)break
      }
      if(low<=high)lag.push({p,low,high})
    }
    if(lag.length)rows.push({law,lag,count:lag.reduce((v,t)=>v+t.high-t.low+1,0)})
  }
  return rows
}
export function simulateDesign(list,{pool,mode,n,law,p,offset,e,unit,custom=[],errors=[]}){
  ok(integer(offset,0,1e7)&&integer(e,0,1e6),'Check common offset and noise budget')
  const index=new Map(list.map(x=>[x.id,x]))
  const rows=[],norm=[]
  let ids=design(pool,mode)
  for(let i=0;i<ids.length;i++){
    const path=index.get(ids[i])
    ok(path&&(pool==='combined'||path.group==='forward'),'Probe unavailable')
    const delta=errors[i]??0
    ok(integer(delta,-e,e),'Signed error exceeds the selected budget')
    const b=Array.isArray(n)?n[i]:n
    const raw=base(path,law,p)+offset+gridTerm(path,b)+delta
    const expected=unit==='q'?raw:encode(raw)
    const value=custom[i]??expected
    const r=observation(path,b,value,unit)
    rows.push({...r,delta,expected})
    norm.push(r.z)
    if(i===1)ids=design(pool,mode,norm)
  }
  const remain=infer(rows,e)
  const critical=limit(pool,mode.startsWith('adaptive')?'adaptive':'fixed',rows.length)
  return {rows,remain,critical,covered:e+(unit==='ns'?4:0)<critical,
    count:remain.reduce((v,t)=>v+t.count,0)}
}
/* Two globally compatible worlds from the lower bound in NoSeparation. */
export function permanent(pool){
  const p=schedule(pool),s=pool==='prospect'?-16:-15
  return {e:p.max,worlds:[{law:2,p:75,offset:20000-300},{law:3,p:83,offset:20000+2*s-332}]}
}
export function replies(paths,pool){
  const {e,worlds}=permanent(pool)
  return paths.filter(x=>pool==='combined'||x.group==='forward').map(path=>{
    const pair=worlds.map(w=>base(path,w.law,w.p)+w.offset)
    const value=Math.max(...pair)-e
    ok(Math.abs(pair[0]-pair[1])<=2*e,'No common reply')
    return {path,pair,value}
  })
}
/* Retrospective diagnostics only. Compute the smallest signed allowance
for which one nonnegative additive term can work on the chosen rows. */
export function windowNS(row,board,mode,tol){
  ok(['A','B'].includes(board)&&['median','range','padding'].includes(mode)&&[0,3].includes(tol),'Unknown timing comparison')
  let [a,m,b]=row[board]
  if(mode==='median')a=b=m
  if(mode==='padding'){a-=32;b+=32}
  return [Math.ceil((100-tol)*a/100),Math.floor((100+tol)*b/100)]
}
export function band(row,law,board,mode,tol){
  const [a,b]=windowNS(row,board,mode,tol)
  const t=4*row.ticks[law]
  return [decode(a,'ns')[0]-t,decode(b,'ns')[1]-t]
}
export function diagnose(rows,indices,key){
  const [b,w,t]=key.split('-')
  ok(indices.length>0&&indices.every(k=>integer(k,0,rows.length-1)),'Pick at least one archive row')
  const claims=laws.map((_,j)=>{
    let lo=-Infinity,hi=Infinity,l,h
    for(const i of indices){
      const [a,c]=band(rows[i],j,b,w,+t)
      if(a>lo){lo=a;l=i}
      if(c<hi){hi=c;h=i}
    }
    const bound=Math.max(0,-hi,Math.ceil((lo-hi)/2))
    return {l,h,lo,hi,bound}
  })
  return {claims,minimum:Math.min(...claims.map(c=>c.bound))}
}
