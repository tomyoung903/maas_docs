export const names={at_argmax:'PyTorch argmax',at_cat:'PyTorch concat',at_embedding:'PyTorch embedding',at_layernorm:'PyTorch LayerNorm',at_softmax:'PyTorch softmax',at_sum:'PyTorch sum',fi_merge:'FlashInfer merge states',fi_rms:'FlashInfer RMSNorm',fi_softmax:'FlashInfer softmax',fi_swiglu:'FlashInfer SwiGLU',v_cache:'vLLM cache write',v_combine:'vLLM MoE sum',v_dynamic8:'vLLM dynamic FP8',v_dynamic_int8:'vLLM dynamic INT8',v_fp8:'vLLM static FP8',v_rms:'vLLM RMSNorm',v_rmsdyn8:'vLLM RMSNorm + dynamic FP8',v_rope:'vLLM RoPE',v_swiglu:'vLLM SwiGLU',v_swiglublock8:'vLLM SwiGLU + block FP8'}
Object.assign(names,{
  at_add:'PyTorch add',at_mul:'PyTorch multiply',at_silu:'PyTorch SiLU',at_gelu:'PyTorch GELU',
  at_tanhgelu:'PyTorch GELU · tanh',at_sdpa:'PyTorch causal SDPA',at_logsoftmax:'PyTorch log softmax',
  fi_mxmm:'FlashInfer MXFP8 GEMM',fi_rope:'FlashInfer RoPE',fi_topk:'FlashInfer top 8',
  v_block8:'vLLM block FP8',v_block_int8:'vLLM block INT8',v_blockmm:'vLLM block FP8 GEMM',
  v_cutlass:'vLLM scaled FP8 GEMM',v_geglu:'vLLM GeGLU',v_int8:'vLLM static INT8',
  v_mla:'vLLM MLA decode',v_mla_cache:'vLLM MLA cache write',v_rms8:'vLLM RMSNorm + FP8',
  v_rmsblock8:'vLLM RMSNorm + block FP8',v_route:'vLLM softmax routing',
  v_sigroute:'vLLM sigmoid routing',v_swiglu8:'vLLM SwiGLU + FP8',v_tanhglu:'vLLM tanh GeGLU'
})
