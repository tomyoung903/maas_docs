// Untimed conjunctive waits. All scalar instructions remain separate.
// No clock samples or performance predictions enter this calculation.
function valid(ok,detail='Malformed exchange profile'){if(!ok)throw Error(detail)}
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
export function graph(p,hold=-1){
  const {k,templates,cluster}=p
  valid((k===2||k===4)&&cluster.length===k&&Number.isInteger(hold)&&hold>=-1&&hold<k)
  const input=[],output=[],type=[],rank=[],word=[]
  const add=(role,r=-1,i=0)=>{
    type.push(role);rank.push(r);word.push(i)
    input.push([]);output.push([])
    return input.length-1
  }
  function need(x,y){
    valid(input[x]&&output[y]&&x!==y)
    input[x].push(y);output[y].push(x)
  }
  const release=list(k,r=>add('local release',r)),gate=add('cluster join')
  const packet=list(k,s=>list(k,d=>add('packet',d,s)))
  const publish=list(k,d=>add('publication',d))
  const paths=cluster.map(row=>row.map(i=>templates[i]))
  const id=paths.map((row,r)=>{
    valid(row.length===8)
    return row.map((w,l)=>list(w.len,i=>add('instruction',r,[l,i])))
  })
  for(let r=0;r<k;r++){
    for(let u=0;u<8;u++){
      const a=id[r][u],w=paths[r][u]
      for(let i=1;i<a.length;i++)need(a[i],a[i-1])
      need(release[r],a[w.bar])
      need(gate,a[w.enroll])
      need(a[w.joined],gate)
      need(a[w.joined],release[r])
      need(a[w.resume],publish[r])
    }
    const a=id[r][0],v=paths[r][0]
    need(publish[r],a[v.arrive])
    for(let d=0;d<k;d++){
      const send=a[d<2?v.send0:v.send1]
      need(send,id[d][0][paths[d][0].expect])
      need(packet[r][d],send)
      for(let j=r%2;j<r;j+=2)need(packet[r][d],packet[j][d])
      need(publish[d],packet[r][d])
    }
  }
  if(hold>=0)need(packet[k-1][hold],id[hold][0][paths[hold][0].resume])
  valid(input.length===p.events)
  return {input,output,type,rank,word,paths,hold,k}
}

export function execute(g,order='fifo',seed=9){
  valid(['fifo','lifo','random'].includes(order),'Unknown schedule')
  const {input,output,type,rank,word,paths,hold,k}=g
  const wait=input.map(r=>r.length),ready=[]
  const finished=new Uint8Array(input.length),issued=list(k,()=>0),total=list(k,()=>0)
  let moves=0,front=0,hash=2166136261
  for(let i=0;i<input.length;i++){
    if(!wait[i])ready.push(i)
    if(type[i]==='instruction')total[rank[i]]++
  }
  while(ready.length>front){
    if(order==='random'){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const i=Math.floor(ready.length*seed/4294967296),last=ready.length-1
      ;[ready[last],ready[i]]=[ready[i],ready[last]]
    }
    const a=order==='fifo'?ready[front++]:ready.pop()
    valid(!finished[a]&&wait[a]===0)
    hash=Math.imul((a+1)^hash,16777619)>>>0
    finished[a]=1;moves++
    if(type[a]==='instruction')issued[rank[a]]++
    for(const t of output[a])if(!--wait[t])ready.push(t)
  }
  let missing=0,expected=0,packets=0,signals=0
  const stuck=[]
  // Check membership for every event against the analytic residual.
  // This loop runs only after the schedule has stopped.
  for(let j=0;j<input.length;j++){
    const role=type[j],r=rank[j]
    const owe=hold>=0&&r===hold&&(
      (role==='packet'&&word[j]===k-1)||role==='publication'||
      (role==='instruction'&&word[j][1]>=paths[r][word[j][0]].resume))
    if(owe)expected++
    valid(owe===!finished[j],'Residual mismatch at event '+j)
    if(!finished[j]){
      missing++
      stuck.push(j)
      valid(input[j].some(i=>!finished[i]),'Missing blocker')
      if(role==='packet')packets++
      if(role==='publication')signals++
    }
  }
  valid(missing===expected&&moves+missing===input.length)
  return {moves,missing,packets,signals,issued,total,stuck,hash}
}

// Greedy counterexamples reach every unsafe capacity. A complete group
// can release before the next admission in the schedules illustrated here.
export function admit(m,k,c,split){
  valid([m,k,c].every(Number.isSafeInteger)&&m>=1&&m<=100&&k>=1&&k<=8&&c>=0&&c<=m*k)
  const pool=list(m,()=>0)
  let finish=0,empty=c,snapshot=null,actions=0
  while(finish<m&&actions<=(k+1)*m){
    const done=pool.indexOf(k)
    if(done>=0){
      snapshot??=pool.slice()
      pool[done]=-1
      empty+=k;finish++
    }else{
      if(!empty)break
      let x=pool.findIndex(t=>t>=0)
      if(split)for(let i=x+1;i<m;i++)if(pool[i]>=0&&pool[i]<pool[x])x=i
      pool[x]++;empty--
    }
    actions++
  }
  const required=split?m*(k-1)+1:k
  valid((finish===m)===(c>=required))
  return {snapshot:snapshot||pool.slice(),finish,actions,required}
}
