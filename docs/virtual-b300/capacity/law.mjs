// Integer model. All resource costs and test descriptors are visible here.
export const fields=['Blocks per SM','Warps per SM','Register partitions','Register unit','Reserved bytes','Shared byte unit','Barrier slots']
export const labels=['Blocks','Warps','Registers','Shared memory','Named barriers','Virtual resources']
export const limits=[[1,1024],[0,255],[0,232448],[0,16],[0,128]]
export const testCases=[
  [32,1,0,1,0,33],[128,8,0,1,0,17],[32,81,0,1,0,21],
  [32,1,115713,1,0,2],[32,1,0,3,0,22],[32,1,0,1,5,26]]
const up=(a,b)=>Math.ceil(a/b),div=(a,b)=>Math.floor(a/b)
export function fit(values,n){
  if(!Array.isArray(values)||values.length!==5||
    values.some((v,i)=>!Number.isInteger(v)||v<limits[i][0]||v>limits[i][1])||
    !Number.isInteger(n)||n<1||n>33)throw RangeError('Resource value outside the declared domain.')
  const [threads,r,s,b,v]=values,w=up(threads,32),warp=up(r,8)*256,alloc=1024+up(s,128)*128
  const busy=up(w*n,4)
  const needed=[n,n*w,warp*busy,n*alloc,n*b,n*v],available=[32,64,16384,233472,64,128]
  const bound=[32,div(64,w),warp?div(4*div(16384,warp),w):null,div(233472,alloc),b?div(64,b):null,v?div(128,v):null]
  const maximum=Math.min(...bound.filter(x=>x!==null))
  const failed=needed.map((x,i)=>x>available[i])
  const budget=[32,div(64,n),Math.min(255,8*div(64,busy)),128*(div(1824,n)-8),
    Math.min(16,div(64,n)),Math.min(128,div(128,n))]
  const partitions=Array.from({length:4},(_,i)=>div(n*w+3-i,4))
  return {w,warp,alloc,needed,available,bound,maximum,failed,budget,partitions}
}
export function laws(controls){
  return controls.reduce((rows,axis)=>rows.flatMap(row=>axis.map(v=>[...row,v])),[[]])
}
export function answer(m,input){
  const [c,u,p,g,z,q,k]=m,[w,r,s,b]=input
  const reg=up(r,g)*g,bytes=up(s+z,q)*q
  const costs=[c,div(u,w)]
  if(reg)costs.push(div(p*div(2048,p*reg),w))
  if(bytes)costs.push(div(233472,bytes))
  if(b)costs.push(div(k,b))
  return Math.min(...costs)
}
export function adaptive(answers){
  const length=answers.length
  if(length<4)return [[1,22,0,1],[4,22,0,1],[1,22,0,8],[1,170,0,1]][length]
  const a=answers[3],zero=answers[5]>=16
  if(length===4)return a===12?[1,136,0,1]:a===8?[2,84,0,1]:[2,68,0,1]
  if(length===5)return [1,22,13569,1]
  if(length===6)return [1,22,zero?15361:14337,1]
  if(length===7&&answers[6]!==14)return [1,22,zero?15489:14465,1]
  return null
}
export function probe(data,models,mode,hidden,override=[]){
  const all=models.map((_,i)=>i),truth=models[hidden],log=[],answers=[]
  if(!truth)throw RangeError('Choose a rule from 0 through 971.')
  let exact=all,atLeast=all
  for(let i=0;i<10;i++){
    const input=mode==='adaptive'?adaptive(answers):(mode==='fixed'?data.tests:data.four)[i]
    if(!input)break
    const reply=override[i]??answer(truth,input)
    if(!Number.isInteger(reply)||reply<0||reply>32)throw RangeError('A reply must be a whole number from 0 through 32.')
    answers.push(reply)
    exact=exact.filter(j=>answer(models[j],input)===reply)
    atLeast=atLeast.filter(j=>answer(models[j],input)>=reply)
    log.push({input,reply,exact,atLeast})
    if(!exact.length)break
  }
  return log
}
export function surviving(models,remain){
  return fields.map((_,j)=>[...new Set(remain.map(i=>models[i][j]))].sort((a,b)=>a-b))
}
export function sum(a){return a.reduce((v,w)=>v+w,0)}
export function validate(data,models){
  const need=(v,why)=>{if(!v)throw Error('Design verification failed for '+why)}
  need(models.length===972&&String(models[967])===String(data.target),'model order')
  const fixed=new Set(),routes=[0,0]
  for(const m of models){
    fixed.add(data.tests.map(t=>answer(m,t)).join('/'))
    const seq=[];for(;;){
      const t=adaptive(seq)
      if(!t)break
      if(seq.length>8)throw Error('Adaptive loop')
      seq.push(answer(m,t))
    }
    routes[seq.length-7]++
  }
  need(fixed.size===972&&routes[0]===324&&routes[1]===648,'strategy paths')
  for(const [mode,expected]of [['fixed',data.limits],['confirm',data.fourLimits]]){
    const log=probe(data,models,mode,967)
    need(String(log.map(z=>z.reply))===String(expected)&&String(log.at(-1).exact)==='967','answers')
    need(log.at(-1).atLeast.length===90,'overlap limit')
  }
  for(const rows of Object.values(data.inputs))for(const [,w,r,s,b,n]of rows){
    need(fit([w*32,r,s,b,0],n).maximum===n,'new descriptor')
  }
  need(data.archive.length===93&&sum(data.archive.map(x=>x[6]))===6086,'archived descriptors')
  for(const [t,r,s,d,k,p]of data.archive)need(k===p&&fit([t,r,s+d,1,0],1).maximum===k,'driver comparison')
  for(const [i,c]of testCases.entries()){
    const q=fit(c.slice(0,5),c[5])
    need(q.failed[i]&&q.failed.filter(Boolean).length===1,'individual witness')
  }
  for(const k of ['ordinary','mixed'])need(sum(data[k].counts)===data[k].n,'calculator census')
}
