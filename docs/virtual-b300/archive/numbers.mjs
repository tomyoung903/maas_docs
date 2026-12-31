export const names={v_mla:"MLA decode",v_cache:"KV cache write",at_softmax:"Softmax",fi_rope:"RoPE",fi_merge:"Merge attention states",v_block8:"Block FP8",fi_rms:"RMSNorm",v_fp8:"FP8 quantization",v_cutlass:"CUTLASS FP8 GEMM",v_route:"Softmax routing",v_rms:"RMSNorm",v_dynamic_int8:"Dynamic INT8",at_sdpa:"Causal attention",v_swiglu:"SwiGLU",v_rmsdyn8:"RMSNorm + dynamic FP8",at_add:"Add",at_layernorm:"Layer norm",fi_topk:"Top-8",at_embedding:"Embedding",at_sum:"Sum",v_rope:"RoPE",fi_softmax:"Softmax",v_block_int8:"Block INT8",at_gelu:"GELU",fi_mxmm:"MXFP8 GEMM",v_blockmm:"Block FP8 GEMM",v_swiglublock8:"SwiGLU + block FP8",v_combine:"MoE combine",at_silu:"SiLU",at_argmax:"Argmax",v_dynamic8:"Dynamic FP8",at_cat:"Concatenation",v_mla_cache:"MLA cache write",at_mul:"Multiply",at_tanhgelu:"GELU (tanh)",v_geglu:"GeGLU",fi_swiglu:"SwiGLU",v_tanhglu:"GeGLU (tanh)",v_swiglu8:"SwiGLU + FP8",v_rms8:"RMSNorm + FP8",v_rmsblock8:"RMSNorm + block FP8",v_int8:"INT8 quantization",at_logsoftmax:"LogSoftmax",v_sigroute:"Sigmoid routing"}
export const machines={wave:'Repeated paths',tile:'FP8 tiles',exchange:'Cluster exchange',routes:'Expanded paths',radix:'Top-k proxy',decode:'MLA decode',attention:'Causal attention'}
export const downloads={attention:'../attention/attention-replay.zip',decode:'../decode/capacity-replay.zip',radix:'../rank/rank-predictions.zip'}
export const methods={attention:'../attention/',decode:'../decode/',radix:'../rank/'}
export const lib=code=>({fi:'FlashInfer',at:'PyTorch',v:'vLLM'})[code.split('_')[0]]
export const title=code=>lib(code)+' '+names[code]
export const color={PyTorch:'#58a6ff',FlashInfer:'#39c5cf',vLLM:'#bc8cff'}
export const count=x=>x.toLocaleString('en-US')
export const dims=x=>count(x.t)+' × '+count(x.d)
export const pct=(v,d=2)=>(100*v).toFixed(d)+'%'
export const delta=(x,m)=>(x[m]-x.y)/x.y
export const ns=v=>count(v)+' ns'
export const label=x=>'#'+x.id+' · '+title(x.op)+' · '+dims(x)
export const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
export function checked(rows){
  if(rows.length!==6052||rows.reduce((a,x)=>a+x.samples.length,0)!==150552)throw Error('Archive size mismatch')
  for(const [i,x]of rows.entries()){
    const a=x.samples
    if(!(x.id===i&&names[x.op]&&machines[x.engine]&&x.local>0&&x.stream>0&&[21,31,41].includes(a.length)&&a.every((v,j)=>Number.isSafeInteger(v)&&v>0&&(!j||a[j-1]<=v))))throw Error('Bad input '+i)
    x.y=a[a.length>>1]
    x.lib=lib(x.op)
    x.search=(title(x.op)+' '+x.op+' '+x.t+' '+x.d).toLowerCase()
    x.browser=!(x.engine in downloads)
  }
  return rows
}
export const members=(rows,group)=>rows.filter(x=>group==='matched'?x.engine!=='radix':group==='browser'?x.browser:x.engine===group)
export function scores(xs,m='stream'){
  const es=xs.map(x=>Math.abs(delta(x,m))).sort((a,b)=>a-b)
  const n=es.length, median=(es[n>>1]+es[(n-1)>>1])/2
  return {count:n,mape:mean(es),median,local:mean(xs.map(x=>Math.abs(delta(x,'local')))),
    within:xs.filter(x=>10*Math.abs(x[m]-x.y)<=x.y).length,early:xs.filter(x=>x[m]<x.y).length,
    trials:xs.reduce((a,x)=>a+x.samples.length,0)}
}
export function grouped(rows){
  return Object.keys(names).map(op=>({op,name:title(op),...scores(rows.filter(x=>x.op===op))}))
}
