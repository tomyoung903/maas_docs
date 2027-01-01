// Independent verification of the score sheet and all exact obstruction bounds.
// Imports no simulator, search routine or generated theorem.
const check=(x,msg)=>{if(!x)throw Error('Evidence check failed: '+msg)}
const same=(u,v)=>JSON.stringify(u)===JSON.stringify(v)
const unique=xs=>Array.from(new Set(xs)).sort()
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const test=(a,b)=>check(typeof a==='number'&&Math.abs(a-b)<1e-9,'score '+a+' vs '+b)
const positive=n=>Number.isSafeInteger(n)&&n>0
export const rules=['legacy','rate','wait','pipe','own','merge','slowpack','scalarpack']
export const groups=['all','unary','special','other']
export const match=(r,scope)=>scope==='all'||(scope==='special'&&r.special)||(scope==='other'&&!r.special)||(scope==='unary'&&r.arity===1)
export function rangeOf(r,board,bounds){
  const [l,m,h]=r[board]
  return bounds==='range'?[l,h]:bounds==='wide'?[l-32,h+32]:[m,m]
}
export function atlas(rows,key){
  const [board,bounds,scope,mode]=key.split('-')
  const selected=rows.filter(r=>match(r,scope))
  const ops=unique(selected.map(r=>r.op)),sizes=unique(selected.map(r=>r.size))
  check(sizes.length===16&&ops.length*sizes.length===selected.length,'panel')
  const data=selected.map(r=>{
    const [l,h]=rangeOf(r,board,bounds)
    return {row:r,i:ops.indexOf(r.op),j:ops.length+sizes.indexOf(r.size),l,h}
  })
  return {board,bounds,scope,free:mode==='free',data,n:ops.length+sizes.length}
}
const bi=n=>{check(Number.isSafeInteger(n),'integer');return BigInt(n)}
export function certify(rows,key,w){
  const {free,data,n}=atlas(rows,key)
  const [p,q]=w.error.map(bi)
  check(p*10n>q&&p<q&&q>0n,'fraction')
  const P=w.primal,x=P.potential.map(bi)
  const d=bi(P.scale),s=bi(P.clock),e=bi(P.error)
  check(d>0n&&e*q===d*p&&s>=0n&&(free||s===d)&&x.length===n,'point')
  const slack=[]
  for(const {row:r,i,j,l,h} of data){
    check(0<l&&l<=h&&0<r.fast&&r.fast<=r.slow,'ranges')
    const t=x[i]-x[j]
    const a=t+s*bi(r.slow)-(d-e)*bi(l)
    const b=(d+e)*bi(h)-t-s*bi(r.fast)
    check(a>=0n&&b>=0n,'primal for '+key+' '+r.name)
    slack.push(a,b)
  }
  const at=k=>{
    check(Number.isInteger(k)&&k>=0&&k<2*data.length,'edge')
    const {row:{fast,slow},i,j,l,h}=data[k>>1]
    return k%2?[j,i,bi(h),bi(h),-bi(fast)]:[i,j,-bi(l),bi(l),bi(slow)]
  }
  const mix=new Map()
  for(const {edges,weight} of w.decomposition){
    check(edges.length>=4&&positive(weight),'closed path')
    for(const [a,k] of edges.entries()){
      check(at(k)[1]===at(edges[(a+1)%edges.length])[0],'path step')
      mix.set(k,(mix.get(k)||0n)+bi(weight))
    }
  }
  const count=Array(n).fill(0n)
  let A=0n,B=0n,C=0n
  for(const [k,weight] of w.edges){
    const [i,j,a,b,c]=at(k),v=bi(weight)
    check(v>0n&&mix.get(k)===v&&slack[k]===0n,'dual weight')
    mix.delete(k)
    count[i]+=v;count[j]-=v
    A+=v*a;B+=v*b;C+=v*c
  }
  check(!mix.size&&count.every(x=>x===0n),'offsets cancel')
  check([A,B,C].every((t,i)=>t===bi(w.cut[i]))&&B>0n,'sums')
  if(free)check(C===0n,'clock cancels')
  check((A+(free?0n:C))*q+B*p===0n,'dual equals primal')
  return data.length
}
function scores(rows,times,board,group,report){
  const selected=rows.filter(r=>match(r,group)),n=selected.length
  check(report.valid===n&&report.planned===n&&!report.missing,'sample count')
  for(const k of rules){
    const v=report.rules[k],p=new Map(),rel=[]
    let b=0,t=0,a=0,c3=0,c10=0,max=-1,where=''
    for(const r of selected){
      const {path,ns}=times['prior/'+r.name]
      const m=r[board][1],z=ns[k]-m,d=Math.abs(z),e=d/m
      const old=Math.abs(ns.legacy-m)
      if(d<old)b++;else if(d===old)t++;else a++
      if(d*100<=m*3)c3++
      if(d*10<=m)c10++
      if(e>=max){max=e;where=r.name}
      if(!p.has(path))p.set(path,[])
      p.get(path).push(e)
      rel.push(z/m)
    }
    check(b===v.wins&&t===v.ties&&a===v.losses&&where===v.worst&&v.paths===p.size,'ranking')
    test(v.mape,100*mean(rel.map(Math.abs)));test(v.bias,100*mean(rel))
    test(v.equalPathMape,100*mean(Array.from(p.values(),mean)));test(v.maximum,100*max)
    for(const [stat,count] of [[v.within3,c3],[v.within10,c10]]){
      check(stat.count===count,'coverage');test(stat.planned,100*count/n);test(stat.valid,stat.planned)
    }
  }
}
export function verify({times,programs,workloads,references,samples,score,obstruction}){
  const {rows,by}=obstruction,names=rows.map(r=>r.name)
  check(rows.length===560&&same(names,unique(names))&&Object.keys(by).length===48,'panels')
  check(Object.keys(programs).length===104&&Object.keys(workloads).length===1516,'workloads')
  const covered=new Set(),labels=new Map()
  check(Object.keys(times).length===1694&&Object.keys(references).length===1694,'forecasts')
  const changes={prior:[0,0,0],forward:[0,0,0]}
  for(const [key,v] of Object.entries(times)){
    check(key===v.panel+'/'+v.label&&same(references[key],[v.sig,v.program]),'reference')
    const [path,tiles]=workloads[v.program],p=programs[path]
    check(path===v.path&&v.tiles===tiles&&v.special===p.path.some(x=>[4,5,6].includes(x[4])),'path')
    check(rules.every(k=>positive(v.ns[k]))&&Object.keys(v.ns).length===8,'eight forecasts')
    if(covered.has(v.program))check(same(labels.get(v.program),v.ns),'identical program')
    else{covered.add(v.program);labels.set(v.program,v.ns)}
    if(v.panel==='prior')check(names.includes(v.label),'known label')
    changes[v.panel][1+Math.sign(v.ns.pipe-v.ns.legacy)]++
  }
  check(covered.size===1516&&same(changes.prior,[45,347,168])&&same(changes.forward,[61,858,215]),'transfer')
  for(const r of rows){
    const v=times['prior/'+r.name],m=Object.values(v.ns),[a,b]=r.size.split('x').map(Number)
    check(r.name===r.op+'-'+r.size&&v.tiles===r.tiles&&a*b===1024*r.tiles&&
      r.arity===programs[v.path].arity&&r.special===v.special&&
      Math.min(...m)===r.fast&&Math.max(...m)===r.slow,'record '+r.name)
    for(const board of ['A','B']){
      const xs=samples[board][r.name].slice().sort((x,y)=>x-y)
      check(xs.length===21&&xs.every(positive)&&same(r[board],[xs[0],xs[10],xs[20]]),'samples')
      check(r.slow<xs[0],'underprediction')
    }
  }
  let inequalities=0
  for(const board of ['A','B']){
    const result=score[board]
    check(result.panel==='prior'&&!Object.keys(result.excluded).length&&same(names,Object.keys(samples[board]).sort()),'observations')
    for(const group of ['all','special','other'])scores(rows,times,board,group,result[group])
    for(const bounds of ['range','wide','median'])for(const group of groups)for(const mode of ['fixed','free']){
      const key=[board,bounds,group,mode].join('-')
      inequalities+=2*certify(rows,key,by[key])
    }
  }
  return {inequalities,changes,samples:2*rows.length*21,certificates:Object.keys(by).length}
}
