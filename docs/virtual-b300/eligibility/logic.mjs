export const policyHash = '2bad430a495fcae33328ede757eb9e3f4d14c39335f6b131859ddbed792966bf'
export const deviceHash = 'b2e34ed7e4e181275f4feb2d58c89d8a5feed7cae1331d3fc8a56bb5044dea98'
export const ok = (v,msg) => { if (!v) throw new Error(msg) }
export async function asset(url, digest) {
  const response = await fetch(new URL(url, import.meta.url))
  ok(response.ok, url + ' returned HTTP ' + response.status)
  const b = await response.arrayBuffer()
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b))
  ok(Array.from(h, x => x.toString(16).padStart(2,'0')).join('') === digest, 'Hash mismatch for ' + url)
  const json = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(json).json()
}

export function median(values) {
  const a = [...values].sort((a,b) => a-b)
  return (a[Math.floor((a.length-1)/2)] + a[Math.floor(a.length/2)]) / 2
}
export function modelRows(policies) {
  const columns = new Map()
  return policies.rows.map(([id,op,t,d,mask,issues,bars,prefix,s,l]) => {
    if (!columns.has(mask)) {
      const xs = new Uint8Array(32768)
      let n = 0
      for (let i=0; i<32768; i++) if ((i & mask) === i) xs[i] = n++
      for (let i=0; i<32768; i++) xs[i] = xs[i & mask]
      ok(n===s[0].length && s[0].length===l[0].length, 'Projection length mismatch')
      columns.set(mask,xs)
    }
    const index = columns.get(mask)
    return {id,op,t,d,mask,issues,bars,prefix,index,stream:s,local:l}
  })
}
export function snapshot(row,mode,x) {
  const j = row.index[x], r=row[mode]
  return {ticks:r[0][j],ns:r[1][j],early:r[2][j]}
}
export function validateLive(row,mode,x,out) {
  const forecast=snapshot(row,mode,x)
  for (const k of ['ticks','early','ns']) ok(forecast[k]===out[k], 'Replay disagreed on '+k)
  ok(row.issues===out.issues && row.bars===out.bars,'Issue counts changed')
}
// For each of the 16 local masks, maximize separation over the calls with
// that mask. The same chip must satisfy every mask simultaneously.
export function sensitivity(rows,mode,x,y,radius) {
  const groups=new Map(), isRelative=radius<0
  const split=(a,b)=>isRelative ? 100*Math.abs(a-b) > -radius*(a+b) : Math.abs(a-b)>2*radius
  let worst=-1,first=0,count=0,different=0
  for (const r of rows) {
    const v=r[mode][1], ix=r.index
    const ref=v[ix[x]], gap=Math.abs(ref-v[ix[y]])
    if (gap>worst) { worst=gap; first=r.id }
    if (split(ref,v[ix[y]])) count++
    if (gap>0) different++
    if (!r.mask) continue
    if (!groups.has(r.mask)) groups.set(r.mask,{ix,bound:new Uint32Array(v.length),different:new Uint8Array(v.length)})
    const b=groups.get(r.mask)
    for(let t=0;t<v.length;t++) {
      b.bound[t]=Math.max(b.bound[t],Math.abs(v[t]-ref))
      if(split(ref,v[t])) b.different[t]=1
    }
  }
  const order=Array.from(groups.values())
  const distances=new Uint32Array(32768), blocked=new Uint8Array(32768)
  for(const {ix,bound,different} of order) {
    for(let i=0;i<32768;i++) {
      distances[i]=Math.max(distances[i],bound[ix[i]])
      blocked[i]|=different[ix[i]]
    }
  }
  ok(distances[y]===worst && distances[x]===0, 'Archive separation error')
  let near=-1,minimum=Infinity,alternatives=0,exact=0
  for(let i=0;i<distances.length;i++) {
    if (i===x) continue
    if (distances[i]<minimum) {minimum=distances[i];near=i}
    if (distances[i]===0) exact++
    if (!blocked[i]) alternatives++
  }
  return {worst,first,count,different,near,minimum,alternatives,exact}
}
export const names={
  at_argmax:'PyTorch argmax',at_cat:'PyTorch concat',at_embedding:'PyTorch embedding',
  at_layernorm:'PyTorch LayerNorm',at_softmax:'PyTorch softmax',at_sum:'PyTorch sum',
  fi_merge:'FlashInfer merge',fi_rms:'FlashInfer RMSNorm',fi_softmax:'FlashInfer softmax',fi_swiglu:'FlashInfer SwiGLU',
  v_cache:'vLLM KV cache',v_combine:'vLLM combine',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',
  v_fp8:'vLLM FP8',v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE',
  v_swiglu:'vLLM SwiGLU',v_swiglublock8:'vLLM SwiGLU + block FP8'
}
export function shape(r) {
  return (names[r.op]??r.op)+' · '+r.t+' × '+r.d+' · #'+r.id
}
export function nearestInterval(a,b,r) {
  const ra=r<0?-r*a/100:r, rb=r<0?-r*b/100:r
  const low=Math.max(a-ra,b-rb), high=Math.min(a+ra,b+rb)
  const overlap=r<0 ? 100*Math.abs(a-b)<=-r*(a+b) : low<=high
  return {overlap,gap:Math.abs(a-b),low,high,mid:(low+high)/2,ra,rb}
}
// The journal stores the remaining path length just after an issue.
export function explain(machine,id,first) {
  if(!first)return null
  const wave=machine.waves[machine.launch[id][first.wave]]
  const read=grant=>{
    const [tick,key,left,done,,next,copies,flags]=grant
    const group=Math.floor(key/64),warp=key%64,core=wave.cores[group]
    const path=core.paths[warp],step=path.length-left-1,op=path[step]
    const named=op.label>0&&op.label<=15
    const kind=['arithmetic','load','store','copy','shared access','exit','copy wait','barrier'][op.kind]
    ok(copies===core.copies&&Boolean(flags&2)===(op.kind===7),'Invalid grant description')
    return {step,warp,group,block:Math.floor(warp/wave.per),copies,kind,opcode:named?machine.ops[op.label-1]:null,
      pending:Boolean(flags&1),issue:first.elapsed+tick,finish:first.elapsed+done,next:first.elapsed+next}
  }
  return {left:read(first.a),right:read(first.b)}
}
