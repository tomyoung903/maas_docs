// Structural predictor. Its only input is four SM-ID vectors.
// The validation loader is in the UI, and is started after prediction.
function check(b,why){if(!b)throw new Error(why)}

export function infer(records){
  const links=Array.from({length:148},(_,i)=>i)
  const root=x=>{while(links[x]!==x)x=links[x];return x}
  check(records.length===4,'Expected four SM vectors')
  for(const [idx,r] of records.entries()){
    const w=r.width
    check(Object.keys(r).sort().join(',')==='sm,variant,width' && r.variant===(idx>>1) &&
      w===(idx%2?8:2) && r.sm.length===640,'Unexpected observation')
    for(let i=0;i<640;i+=w){
      const g=r.sm.slice(i,i+w)
      check(g.every(x=>Number.isInteger(x)&&x>=0&&x<148)&&new Set(g).size===w,'Invalid cluster')
      const rep=root(g[0])
      for(const x of g)links[root(x)]=rep
    }
  }
  const roster=Array.from(new Set(records[0].sm))
  check(roster.length===148,'Incomplete first roster')
  const colors=Array.from(new Set(roster.map(root)))
  const groups=colors.map(c=>roster.filter(x=>root(x)===c))
  return {roster,groups}
}

export function combine(input,pairs){
  const groupOf=[]
  for(const [i,g]of input.groups.entries())for(const x of g)groupOf[x]=i
  const target=new Map(pairs)
  const colors=input.roster.map(x=>target.get(groupOf[x])??groupOf[x])
  return Array.from(new Set(colors),c=>input.roster.filter((x,i)=>colors[i]===c))
}
export function arrangement(input,model){
  if(model==='minimum')return input.groups
  if(model==='merged')return combine(input,[[8,0],[9,1],[10,2]])
  if(model==='test')return combine(input,[[8,0],[9,4]])
  if(model==='pooled')return [input.roster]
  throw new Error('Unknown partition')
}

export function firstPass(groups,w,rotate=true){
  check(w>=1&&w<=8&&Number.isInteger(w),'Invalid width')
  const todo=groups.map((g,i)=>({i,g:g.slice()})),offers=[]
  while(todo.length){
    const {i,g}=todo.shift()
    if(g.length<w)continue
    offers.push({index:offers.length,group:i,sm:g.slice(0,w)})
    const rest={g:g.slice(w),i}
    if(rotate)todo.push(rest)
    else todo.unshift(rest)
  }
  const assigned=offers.flatMap(o=>o.sm)
  check(new Set(assigned).size===assigned.length,'Duplicate assignment')
  return offers
}

export function capacity(g,k){return g.reduce((n,q)=>n+Math.floor(q.length/k),0)}
export function candidates(input){
  // The proof in GroupTest.lean shows why matchings exhaust the possibilities.
  const big=[],small=[],out=[]
  input.groups.forEach((r,i)=>(r.length===20?big:small).push(i))
  check(big.length===3 && small.length===8,'Unexpected profile')
  function step(i,pairs,free){
    if(i===big.length){
      const g=combine(input,pairs)
      const size=g.map(r=>r.length).sort((x,y)=>x-y)
      out.push({pairs,size,cap:Array.from({length:8},(_,j)=>capacity(g,j+1))})
      return
    }
    step(i+1,pairs,free)
    for(const k of free)step(i+1,[...pairs,[big[i],k]],free.filter(z=>z!==k))
  }
  step(0,[],small)
  return out
}

export function possible(list,gs,ks){
  const remaining=list.filter(r=>ks.every(k=>r.cap[k-1]===capacity(gs,k)))
  const profiles=new Set(remaining.map(r=>r.size.join(',')))
  return {n:remaining.length,profiles:profiles.size}
}

export function verifyPass(offers,k,plain,records){
  const rows=plain?records.plain:records.explicit.filter(r=>r.width===k && r.sm.length).map(r=>r.sm)
  let initial=0,tail=0,correct=0,repeats=0,outside=0
  const set=new Set(offers.map(o=>o.sm.join(',')))
  for(const row of rows){
    check(row.length%k===0,'Incomplete group')
    for(let j=0;j<row.length/k;j++){
      const v=row.slice(j*k,j*k+k)
      const same=offers[j%offers.length].sm.every((x,i)=>x===v[i])
      if(j<offers.length){initial++;correct+=Number(same)}
      else{tail++;repeats+=Number(same);outside+=Number(!set.has(v.join(',')))}
    }
  }
  const responses=plain?[]:records.explicit.filter(r=>r.width===k).flatMap(r=>r.calls)
  return {initial,tail,correct,repeats,outside,n:rows.length,reported:responses[0]??null}
}
