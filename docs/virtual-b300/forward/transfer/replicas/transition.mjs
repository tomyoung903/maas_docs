// One packet touches each home tag once per pass. A local replica is
// an extra distinct key on that side. Positions are one-based. Two
// adjacent 128-byte tags are treated as one 256-byte pair throughout.
export const pairCapacity=259072
function requireOK(value,detail){if(!value)throw Error('LRU: '+detail)}
export function packet(x,a){
  return (4*(x>>>12)+((x>>>8)&3))*(a+1)+((x>>>10)&3)
}
function view(a,n,events,layout){
  const count=4*n*(a+1)
  requireOK(events.length===count,'trace length')
  const seen=new Uint8Array(count)
  const smFor=new Uint8Array(n)
  const ids=new Uint32Array(count)
  const sources=new Uint8Array(count)
  let first=0
  for(let i=0;i<count;i++){
    const x=events[i],k=packet(x,a),sm=x&255,j=x>>>12,op=(x>>>10)&3
    requireOK(sm<148&&j<n&&op<=a&&seen[k]===0,'request identity')
    requireOK(!smFor[j]||smFor[j]===sm+1,'changing SM')
    smFor[j]=sm+1
    seen[k]=1;ids[i]=k
    sources[i]=op===a?2:layout==='alternating'?sm&1:+(sm>=74)
    if(sources[i]===0)first++
  }
  requireOK(first%(4*a)===0,'read count')
  return {ids,sources,split:[first/(4*a),n-first/(4*a)]}
}
// Cold is a permutation of the keys installed on its first pass.
// An earlier hot reference either removes a position of cold or
// introduces a new key. Both cases add one to the recent hot prefix.
// At cold position p the one-based rank is K-p+1 plus earlier hot
// references absent from cold or at positions strictly below p.
function sideState(side,cold,hot,a,n,cap){
  const m=cold.ids.length
  const position=new Int32Array(m*2)
  let K=0
  for(let i=0;i<m;i++){
    const p=cold.ids[i]*2
    if(cold.sources[i]===side){
      position[p]=++K
      position[p+1]=++K
    }else position[p+side]=++K
  }
  const alive=new Int32Array(K+1)
  let shifted=0,total=0,bound=0,first=null,witness=null,failed=0,reads=0
  for(let i=0;i<m;i++){
    const load=hot.sources[i]!==2,all=hot.sources[i]===side
    const start=all?0:side,stop=all?1:side,q=hot.ids[i]*2
    for(let g=start;g<=stop;g++){
      const p=position[q+g]
      if(g===side&&load){
        requireOK(p>0,'home tag absent')
        reads++
        let at=K-p+1+shifted
        for(let j=p-1;j>0;j-=j&-j)at+=alive[j]
        if(at>bound){
          bound=at
          witness={event:i,packet:q>>1,half:g,home:p,rank:at}
        }
        if(at>cap){
          if(first===null)first={event:i,packet:q>>1,half:g,home:p,rank:at}
          failed++
        }
      }
      if(p===0)shifted++
      else for(let j=p;j<=K;j+=j&-j)alive[j]++
      total++
    }
  }
  const union=K+shifted
  const steady=total
  const threshold=Math.max(bound,steady)
  requireOK(bound>0&&bound<=union&&steady<=union&&reads===4*a*n,'rank')
  requireOK(K===4*((a+1)*n+a*cold.split[side])&&total===4*((a+1)*n+a*hot.split[side]),'size')
  requireOK((bound<=cap)===(failed===0),'cutoff')
  return {cold:K,steady,union,transition:bound,threshold,witness,first,failed}
}
export function analyze(a,n,coldPackets,hotPackets,layout='alternating',cap=pairCapacity){
  requireOK((layout==='alternating'||layout==='contiguous')&&Number.isSafeInteger(cap)&&cap>=0,'policy')
  requireOK(Number.isInteger(n)&&n>0&&n<=32768&&Number.isInteger(a)&&a>=1&&a<=3,'geometry')
  const cold=view(a,n,coldPackets,layout),hot=view(a,n,hotPackets,layout)
  const side=[0,1].map(s=>sideState(s,cold,hot,a,n,cap))
  const largest=k=>Math.max(...side.map(r=>r[k]))
  const coldBelow=Math.min(...side.map(r=>r.cold))
  const transition=largest('transition'),steady=largest('steady')
  const union=largest('union'),arbitrary=4*n*(2*a+1),threshold=largest('threshold')
  requireOK(transition<=threshold&&threshold<=union&&union<=arbitrary,'set inclusion')
  requireOK(coldBelow<=steady&&threshold>=coldBelow,'two clock regimes')
  const route=cap<coldBelow?'miss':threshold<=cap?'fit':'unknown'
  const original=cap<coldBelow?'miss':arbitrary<=cap?'fit':'unknown'
  requireOK(original==='unknown'||route===original,'compatibility')
  return {layout,cap,original,route,coldBelow,threshold,transition,steady,union,arbitrary,
    cold:cold.split,hot:hot.split,side}
}
