// Finite order test. Choose inputs you want to retain, never a timing correction.
// If row i is no greater than row j on every chosen coordinate, a nondecreasing
// function can fit both only if (1-e) lo[i] <= (1+e) hi[j].
// The largest required e is sufficient by the lower-envelope proof in ClockOrder.
const DIM=18
export const full=(1<<DIM)-1
export function prepare(rows){
  const n=rows.length, bits=new Uint32Array(n*n)
  if(!n||!rows.every(r=>r.features.length===DIM&&r.features.every(Number.isSafeInteger)))throw Error('Expected 18 coordinates')
  for(let i=0,o=0;i<n;i++){
    const x=rows[i].features
    for(let j=0;j<n;j++,o++){
      const y=rows[j].features
      let mask=0
      for(let k=0;k<DIM;k++)if(x[k]>y[k])mask|=1<<k
      bits[o]=mask
    }
  }
  return {rows,n,bits}
}
function gcd(x,y){while(y){let z=x%y;x=y;y=z}return x}
export function limits(row,board,mid){
  const a=mid?1:0,b=mid?1:2
  if(board==='AB')return [Math.max(row.A[a],row.B[a]),Math.min(row.A[b],row.B[b])]
  return [row[board][a],row[board][b]]
}
export function inspect(data,mask,board='A',mid=false,err=3){
  const {rows,n,bits}=data
  if(!Number.isInteger(mask)||mask<0||mask>full||!['A','B','AB'].includes(board)||!Number.isInteger(err)||err<0||err>100)throw Error('Unknown order test')
  const bounds=rows.map(x=>limits(x,board,mid))
  let left=-1,right=-1,num=0,den=1,apart=0,over=0,total=0
  for(let i=0,p=0;i<n;i++){
    const low=bounds[i][0]
    for(let j=0;j<n;j++,p++){
      if(bits[p]&mask)continue
      total++
      const high=bounds[j][1]
      if(low<=high)continue
      apart++
      if((100-err)*low>(100+err)*high)over++
      const a=low-high,b=low+high
      if(a*den>num*b){num=a;den=b;left=i;right=j}
    }
  }
  const g=gcd(num,den)
  return {ratio:[num/g,den/g],percent:100*num/den,over,apart,total,
    witness:left<0?null:[bounds[left][0],bounds[right][1],left,right]}
}
export function distinctCount(n){
  let k=0
  while(n){k++;n&=n-1}
  return k
}
export function least(data,board='A',mid=false,err=3){
  // A violating pair forbids every choice contained in the complement of
  // its set of larger coordinates. Close the forbidden sets down by deletion.
  const {rows,n,bits}=data,bounds=rows.map(x=>limits(x,board,mid))
  const ok=new Uint8Array(full+1).fill(1)
  for(let i=0,p=0;i<n;i++){
    const lo=bounds[i][0]*(100-err)
    for(let j=0;j<n;j++,p++)if(lo>bounds[j][1]*(100+err))ok[full^bits[p]]=0
  }
  let total=0,necessary=full,minimum=Infinity
  const irreducible=[]
  for(let q=full;q>=0;q--){
    if(ok[q]){total++;necessary&=q;minimum=Math.min(minimum,distinctCount(q))}
    else for(let m=q;m;m&=m-1)ok[q^(m&-m)]=0
  }
  for(let q=0;q<=full;q++){
    if(!ok[q])continue
    let t=q
    while(t&&!ok[q^(t&-t)])t&=t-1
    if(!t)irreducible.push(q)
  }
  irreducible.sort((a,b)=>distinctCount(a)-distinctCount(b)||a-b)
  const solutions=irreducible.filter(q=>distinctCount(q)===minimum)
  return {total,necessary:total?necessary:null,minimum:total?minimum:null,solutions,irreducible,ok}
}
