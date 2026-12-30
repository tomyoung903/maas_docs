// Inference and prediction are pure functions of the two early vectors.
export function infer(flat,explicit){
  for(const v of [flat,explicit]){
    if(v.length!==148 || new Set(v).size!==148 || v.some(x=>!Number.isInteger(x)||x<0||x>147)) throw Error('Invalid SM roster')
  }
  const pivot=flat[1], cut=explicit.indexOf(pivot), starts=explicit.slice(0,cut), q=[]
  for(const id of flat){
    if(starts.includes(id)) q.push([])
    if(!q.length) throw Error('Missing starting label')
    q.at(-1).push(id)
  }
  if(!q.length || q.some(g=>g.length%2) || rotation(q,1).some((x,i)=>x!==explicit[i])) throw Error('Inconsistent input vectors')
  return q
}
export function rotation(groups,k){
  if(!Number.isInteger(k)||k<=0)throw Error('Invalid width')
  const result=[]
  for(let start=0;start<Math.max(...groups.map(g=>g.length));start+=k){
    for(const group of groups)if(group.length>=start+k)result.push(...group.slice(start,start+k))
  }
  return result
}
export function predict(q,k,n,rule='pairs'){
  const flat=q.flat()
  if(![0,1,2,4,8].includes(k)||!Number.isInteger(n)||n<=0||n%(k||1)||n>rotation(q,k||2).length)throw Error('Grid outside first pass')
  if(k)return rotation(q,k).slice(0,n)
  if(rule==='flat')return flat.slice(0,n)
  if(!['ones','pairs'].includes(rule))throw Error('Unknown placement policy')
  const slots=new Set(rotation(q,rule==='pairs'?2:1).slice(0,n))
  return flat.filter(x=>slots.has(x))
}
export const earlier=[1,8,74,148]
export function audit(q,records){
  const byKey=new Map(), rows={}, report={hits:0,grids:0,exact:0,blocks:0}
  for(const [k,n,j,actual]of records){
    const key=[k,n,j].join('/')
    if(byKey.has(key)||![0,1].includes(j)||actual.length!==n||actual.some(x=>!Number.isInteger(x)||x<0||x>=148)) throw Error('Invalid or duplicate reading')
    byKey.set(key,actual)
    const part=k?'width'+k:earlier.includes(n)?'old':'new'
    for(const name of k?['explicit']:['pairs','ones','flat']){
      const guess=predict(q,k,n,name)
      if(guess.length!==n||new Set(guess).size!==n)throw Error('Projection size')
      const hits=guess.reduce((t,x,i)=>t+(actual[i]===x),0)
      const row=rows[part+name]??={hits:0,blocks:0,grids:0,exact:0}
      for(const m of ['pairs','explicit'].includes(name)?[row,report]:[row]){
        m.hits+=hits;m.blocks+=n;m.grids++;m.exact+=(hits===n)
      }
    }
  }
  if(report.blocks!==61612||report.grids!==836)throw Error('Missing grids')
  return {byKey,rows,report}
}
