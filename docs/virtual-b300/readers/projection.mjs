// Independent finite audit. The optimum below uses contiguous partitions,
// not the greedy packing used for the Lean certificates.
const requireOK=x=>{if(!x)throw Error('Inconsistent launch data')}
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
export const tableDigest='7f4be5291342c96aebf4569f89235891721e5a60ec527a5ec7d94533179182a4'
export const rawDigest='189081b8d1d62f5cb3e508acdae8021b3be732d4585d4410d8d76c8a35414961'
export const sourceDigest='91db70085d5d90f62a2cc36a25a351f9344807874d9bddee3ba74c36d49318de'
export function optimum(t,k){
  if(t.length<=k)return 0
  if(k===1)return Math.ceil((t.at(-1)-t[0])/2)
  let best=Infinity
  for(let i=1;i<t.length;i++){
    const r=Math.ceil((t[i-1]-t[0])/2)
    if(r>=best)break
    best=Math.min(best,Math.max(r,optimum(t.slice(i),k-1)))
  }
  return best
}
export function key(s,view){
  return [s.width,s.mask,s.rounds,s.sm,view&1?s.board:'',view&2?s.warp:[],view&4?s.entry:[]].join('|')
}
const nint=v=>Number.isSafeInteger(v)&&v>=0
function validate(s){
  const {board,sm,mask,width,rounds,rep,idx,warp,entry,end,ticks}=s
  requireOK(['A','B'].includes(board)&&[sm,mask,width,rounds,rep,idx,ticks].every(nint))
  requireOK([8,16,32,64,128].includes(width)&&[256,1024,4096,16384,65536].includes(rounds))
  requireOK(mask>=1&&mask<4096&&rep<3&&idx<18573&&sm<148)
  const n=mask.toString(2).replaceAll('0','').length
  requireOK([warp,entry,end].every(list=>list.length===n&&list.every(nint)))
  requireOK(new Set(warp).size===n&&Math.max(...warp)<64&&Math.min(...entry)===0)
  requireOK(Math.max(...entry)<=Math.min(...end)&&ticks===Math.max(...end)+1)
  return s
}
export function summary(book){
  requireOK(book.archive===sourceDigest&&book.n===37146&&Object.keys(book.features).length===8)
  for(let i=0;i<8;i++){
    const v=book.features[i]
    requireOK([v.groups,v.collisions,v.variation,v.cases].every(nint))
    requireOK(v.groups>=v.collisions&&v.collisions>=v.variation&&v.groups<=book.n&&v.cases<=v.groups)
    requireOK(v.solutions.length===(i&1?3:6))
    v.solutions.forEach(({q,k,hist,anchors,excluded,selected},j)=>{
      const xs=selected.map(s=>validate(s).ticks)
      requireOK(k===j+1&&nint(q)&&q===optimum(xs,k)&&xs.every((x,g)=>!g||x>=xs[g-1]))
      requireOK(hist.at(-1)[0]===q&&hist.reduce((n,[a,b])=>n+b,0)===v.groups)
      requireOK(selected.every(s=>key(s,i)===key(selected[0],i)))
      requireOK(anchors.length<=k&&anchors.every(t=>xs.includes(t))&&xs.every(t=>anchors.some(a=>a<=t&&t<=a+2*q)))
      if(q)requireOK(excluded.length>k&&excluded.every((t,n)=>xs.includes(t)&&(!n||t-excluded[n-1]>2*(q-1))))
      else requireOK(!excluded.length)
    })
  }
  return book
}
export function reconstruct(raw){
  requireOK(raw.length===37146)
  const ids=new Set()
  const arr=raw.map(([width,mask,rounds,rep,sm,warp,entry,end],i)=>{
    const idx=i%18573,board=i<18573?'A':'B'
    if(i>=18573)requireOK(same(raw[idx].slice(0,4),[width,mask,rounds,rep]))
    const s=validate({width,mask,rounds,rep,idx,sm,warp,entry,end,board,ticks:Math.max(...end)+1})
    ids.add(key(s,1)+'|'+rep)
    return s
  })
  requireOK(ids.size===raw.length)
  return arr
}
export function audit(rows,i,ref){
  const groups=new Map()
  for(const s of rows){
    const k=key(s,i)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(s.ticks)
  }
  const hist=ref.solutions.map(()=>new Map()),cases=new Set()
  let hits=0,changed=0
  for(const a of groups.values()){
    a.sort((x,y)=>x-y)
    cases.add([...new Set(a)].join(','))
    hits+=Number(a.length>1);changed+=Number(a[0]!==a.at(-1))
    for(const [j,h]of hist.entries()){
      const x=optimum(a,j+1)
      h.set(x,(h.get(x)||0)+1)
    }
  }
  requireOK(groups.size===ref.groups&&hits===ref.collisions&&changed===ref.variation&&cases.size===ref.cases)
  ref.solutions.forEach(({hist:expected,selected},j)=>{
    const d=[...hist[j]].sort((a,b)=>a[0]-b[0])
    requireOK(same(d,expected))
    const key0=key(selected[0],i)
    requireOK(same(groups.get(key0),selected.map(x=>x.ticks)))
    for(const s of selected){
      const q=rows[(s.board==='B'?18573:0)+s.idx]
      for(const k of Object.keys(q))requireOK(same(q[k],s[k]))
    }
  })
  return hist.length
}
export async function fetchVerified(file,want){
  const r=await fetch(new URL(file,import.meta.url))
  requireOK(r.ok)
  let b=new Uint8Array(await r.arrayBuffer())
  if(b[0]===31&&b[1]===139){
    const stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))
    b=new Uint8Array(await new Response(stream).arrayBuffer())
  }
  const hash=await crypto.subtle.digest('SHA-256',b)
  requireOK(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===want)
  return JSON.parse(new TextDecoder().decode(b))
}
