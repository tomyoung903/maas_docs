// This part compares the client's output with the archived forecast only
// after simulation. All 26 fields, including entry counts, are checked.
export function agreement(r,mode,result){
  const {t,tags,cold,again,baseline,current}=result
  if(!r)return {label:'New row count',known:false}
  if(r.t!==t)throw Error('Wrong grid')
  let n=0
  const match=(v,stored)=>{
    const keys=Object.keys(stored)
    if(keys.length!==26||Object.keys(v).length!==26)throw Error('Missing counters')
    for(const k of keys){
      if(v[k]!==stored[k])throw Error('Native and browser clocks disagree at '+k)
      n++
    }
  }
  const z=r.detail[mode]
  match(cold,z.cold)
  match(again,z.again)
  match(baseline,z.arms['0'])
  if(z.arms[tags]){
    match(current,z.arms[tags])
    return {label:'All '+n+' counters match the C++ records',known:true}
  }
  if(tags+current.span<=current.cap){
    match(current,{...z.arms['0'],entry:tags+current.span,remaining:tags+current.span})
    return {label:'First three calls match C++ · no eviction on the fourth',known:true}
  }
  return {label:'First three calls match C++ · new sweep size',known:false}
}
