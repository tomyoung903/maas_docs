// Board and record projection. All comparisons use integers. The largest
// denominator needed by the public controls fits in exact Number arithmetic.
function int(n){
  if (!Number.isSafeInteger(n)) throw new Error("Nonintegral bound or lost precision")
  return n
}
export function budget(w,e,q){
  if (w<=0 || e<0 || e>w || q<0) throw new RangeError('Check units and budget')
  return {w:int(w),e:int(e),q:int(q)}
}
export function optimal(data,b,mode){
  const row=data[b]['ticks-'+mode+'-pct']
  const [e,w]=row.minimum, [num,den]=row.rate
  return budget(w,e,num*int(w/den))
}
export function hull(rows){
  const [x,y,z]=rows
  return [int(2*x[0]-3*y[1]+z[0]),int(2*x[1]-3*y[0]+z[1])]
}
export function band(r,b,{w,e,q}){
  const boxes=r[b].map(([l,,h],i)=>[
    int(l*(w-e)-Math.max(...r.ticks[i])*q),
    int(h*(w+e)-Math.min(...r.ticks[i])*q)])
  const [left,right]=hull(boxes)
  const raw=hull(r[b].map(([l,,h])=>[l,h]))
  const model=hull(r.ticks.map(t=>[Math.min(...t),Math.max(...t)]))
  return {boxes,left,right,lo:left/w,hi:right/w,raw,model}
}
export function compare(data,b,set,names=Object.keys(data)){
  if(!names.length) throw new Error("Select a series")
  const rows=names.map(op=>({op,arity:data[op].arity,...band(data[op],b,set)}))
  const l=rows.reduce((v,r)=>v.left>=r.left?v:r),u=rows.reduce((v,r)=>v.right<=r.right?v:r)
  return {rows,lower:l,upper:u,gap:int(l.left-u.right)/set.w,fit:l.left<=u.right}
}
export function witness(row,g){
  if (g<row.left || g>row.right) throw new Error('Shared curvature is infeasible')
  const [[l,h],[m,n],[p,t]]=row.boxes
  let gap=int(g-row.left)
  const dx=Math.min(gap,2*(h-l));gap-=dx
  const dy=Math.min(gap,3*(n-m));gap-=dy
  const x=int(6*l+3*dx),y=int(6*n-2*dy),z=int(6*p+6*gap)
  if(z>6*t || int(2*x-3*y+z)!==6*g)throw new Error('Invalid witness')
  const a=int(2*x-y),b=int(y-x)
  if (x!==a+b || y!==a+2*b || z!==a+4*b+6*g) throw new Error('Line did not reproduce rows')
  return {a,b,values:[x,y,z]}
}
// Eliminate the remaining grid term between every ordered pair. q is
// allowed to range continuously from zero. Fractions are compared by
// big integer products, including at the exact, single-point threshold.
function less(a,b){return BigInt(a.n)*BigInt(b.d)<BigInt(b.n)*BigInt(a.d)}
export function clockWindow(result){
  let lo={n:0,d:1,from:[]},hi=null,bad=null
  for(const a of result.rows)for(const b of result.rows){
    const u=a.right, v=b.left, x=a.model[0],y=b.model[1]
    // At q=0, require v - q*y <= u - q*x. Products are in units per tick.
    if(y>x){
      const cut={n:int(v-u),d:y-x,from:[b.op,a.op]}
      if(less(lo,cut))lo=cut
    }else if(y<x){
      const cut={n:int(u-v),d:x-y,from:[b.op,a.op]}
      if(!hi || less(cut,hi))hi=cut
    }else if(v>u && !bad)bad=[b.op,a.op]
  }
  return {lo,hi,bad,ok:!bad && (!hi || !less(hi,lo))}
}
export function anyRate(data,b,w,e,names){
  return clockWindow(compare(data,b,budget(w,e,0),names))
}
