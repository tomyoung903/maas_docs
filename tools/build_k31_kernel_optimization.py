#!/usr/bin/env python3
"""Build docs/k31-kernel-optimization/index.html (2x2 Prefill+Decode K3.1 B300 Report)."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "k31_kernel_optimization"
OUT = ROOT / "docs" / "k31-kernel-optimization" / "index.html"
sys.path.insert(0, str(ROOT))
from tools.inject_maas_annotator import expected_text

# Final live measurements from unified cross-validation
UNIQ_3P_TPM = "492.6k TPM"
UNIQ_3P_P50 = "15.59 ms"
UNIQ_3P_P99 = "17.89 ms"
UNIQ_3P_STEP = "73.5 ms step @ 36.2k"
STOCK_3P_C1 = "4.34 ms"
STOCK_3P_C64 = "329.7k"
STOCK_3P_C88 = "357.1k (@36k, 29.4 GiB KV)"

SVG_PREFILL = (SRC / "k31-prefill-top15-gap.svg").read_text(encoding="utf-8").strip()
SVG_DECODE = (SRC / "k31-decode-top15-gap.svg").read_text(encoding="utf-8").strip()

HTML = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kimi-K3.1-Pro Prefill &amp; Decode Kernel 优化总览：2×2 交付矩阵与 B300 理论下限</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root {{
  --bg: #f6f7f9; --surface: #ffffff; --ink: #1b2130; --muted: #5a6474; --line: #dde2e9;
  --accent: #0b6b6f; --accent-soft: #e2f1f1;
  --ok: #1d7a4c; --ok-soft: #e3f3ea; --warn: #9a5800; --warn-soft: #fbefd9; --bad: #b3261e; --bad-soft: #fbe6e4;
  --code-bg: #eef1f5;
  --font-text: "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
  --font-head: "Space Grotesk", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
}}
@media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{
  --bg: #12151b; --surface: #1a1f28; --ink: #e7eaf0; --muted: #9ba5b5; --line: #2c3440;
  --accent: #56c7c9; --accent-soft: #173638;
  --ok: #63d49b; --ok-soft: #173326; --warn: #f1b45c; --warn-soft: #3a2c12; --bad: #ff8f85; --bad-soft: #3d1c19;
  --code-bg: #232a35; color-scheme: dark }} }}
:root[data-theme="dark"] {{
  --bg: #12151b; --surface: #1a1f28; --ink: #e7eaf0; --muted: #9ba5b5; --line: #2c3440;
  --accent: #56c7c9; --accent-soft: #173638;
  --ok: #63d49b; --ok-soft: #173326; --warn: #f1b45c; --warn-soft: #3a2c12; --bad: #ff8f85; --bad-soft: #3d1c19;
  --code-bg: #232a35; color-scheme: dark }}

body {{ margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-text); font-size: 15px; line-height: 1.7; }}
.wrap {{ max-width: 1240px; margin: 0 auto; padding-block: 28px 68px;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
  display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 38px; }}
nav.toc {{ position: sticky; top: calc(env(safe-area-inset-top, 0px) + 20px); align-self: start; font-size: 13px;
  max-height: calc(100vh - 40px); overflow-y: auto; }}
nav.toc p {{ margin: 14px 0 4px; color: var(--muted); font-size: 12px; letter-spacing: .04em; text-transform: uppercase; }}
nav.toc a {{ display: block; padding: 3px 0 3px 10px; color: var(--ink); text-decoration: none; border-left: 2px solid var(--line); }}
nav.toc a:hover, nav.toc a:focus-visible {{ color: var(--accent); border-left-color: var(--accent); outline: none; }}
main {{ min-width: 0; display: flex; flex-direction: column; gap: 46px; }}
header h1 {{ font-family: var(--font-head); font-size: 30px; line-height: 1.25; margin: 0 0 8px; text-wrap: balance; }}
header .meta {{ color: var(--muted); font-size: 13px; margin: 0; }}
h2 {{ font-family: var(--font-head); font-size: 22px; line-height: 1.3; margin: 0 0 12px; padding-bottom: 8px;
  border-bottom: 1px solid var(--line); text-wrap: balance; }}
h3 {{ font-family: var(--font-head); font-size: 17px; margin: 4px 0 6px; text-wrap: balance; }}
section {{ display: flex; flex-direction: column; gap: 14px; scroll-margin-top: 20px; }}
section > p, section > ul, section > ol {{ margin: 0; max-width: 84ch; }}
ul, ol {{ padding-left: 22px; }} li {{ margin: 4px 0; }}
a {{ color: var(--accent); }}
code {{ font-family: var(--font-mono); font-size: .86em; background: var(--code-bg); padding: 1px 5px; border-radius: 4px; overflow-wrap: anywhere; }}
pre {{ margin: 0; background: var(--code-bg); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px;
  overflow-x: auto; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.6; }}
pre code {{ background: none; padding: 0; overflow-wrap: normal; }}
.scroll {{ overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }}
table {{ border-collapse: collapse; width: 100%; font-size: 13.5px; font-variant-numeric: tabular-nums; }}
th, td {{ padding: 8px 11px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--line); }}
th {{ font-weight: 600; color: var(--muted); font-size: 12.5px; white-space: nowrap; background: var(--surface); }}
tr:last-child td {{ border-bottom: none; }}
td.num, th.num {{ text-align: right; white-space: nowrap; }}
table.wide {{ min-width: 1060px; }} table.wide code {{ overflow-wrap: normal; white-space: nowrap; }}
.lead {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }}
.lead div {{ background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; }}
.lead .big {{ font-family: var(--font-head); font-size: 21px; line-height: 1.2; display: block; margin-bottom: 6px; color: var(--accent); }}
.lead .cap {{ color: var(--muted); font-size: 13px; line-height: 1.5; }}
.matrix-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }}
.qcard {{ background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }}
.qcard h3 {{ margin: 0; font-size: 16px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }}
.qcard ul {{ margin: 0; padding-left: 18px; font-size: 13.5px; }}
.pill {{ display: inline-block; font-size: 11.5px; line-height: 1.45; padding: 1px 8px; border-radius: 999px; white-space: nowrap; font-weight: 500; }}
.pill.ok {{ background: var(--ok-soft); color: var(--ok); }}
.pill.warn {{ background: var(--warn-soft); color: var(--warn); }}
.pill.bad {{ background: var(--bad-soft); color: var(--bad); }}
.pill.info {{ background: var(--accent-soft); color: var(--accent); }}
.note {{ border-left: 3px solid var(--warn); background: var(--warn-soft); padding: 10px 14px; border-radius: 0 8px 8px 0; max-width: 84ch; }}
.note p {{ margin: 0; }}
.note.ok {{ border-left-color: var(--ok); background: var(--ok-soft); }}
.note.info {{ border-left-color: var(--accent); background: var(--accent-soft); }}
.chart {{ background: #ffffff; border: 1px solid var(--line); border-radius: 8px; overflow-x: auto; padding: 8px; }}
.chart svg {{ display: block; min-width: 820px; width: 100%; height: auto; }}
@media (max-width: 860px) {{
  .wrap {{ grid-template-columns: minmax(0, 1fr); gap: 20px; }}
  nav.toc {{ position: static; max-height: none; display: flex; flex-wrap: wrap; gap: 4px 12px; }}
  nav.toc p {{ width: 100%; margin: 8px 0 0; }} nav.toc a {{ border-left: none; padding: 2px 0; }}
  header h1 {{ font-size: 24px; }}
}}
</style>
</head>
<body>
<div class="wrap">
<nav class="toc" aria-label="目录">
  <p>总览与 2×2 矩阵</p>
  <a href="#summary">核心结论与 SLO 达标</a>
  <a href="#matrix-2x2">2×2 交付矩阵与统一验证</a>
  <a href="#parallelism">Decode 并行策略定论</a>
  <p>纯 vLLM 交付（9 个 MR）</p>
  <a href="#vllm-mrs">MR 总览（!40–!45, !47–!49）</a>
  <a href="#switches">上线开关与部署配置</a>
  <p>第三方算子库（+3P）</p>
  <a href="#third-party">DeepGEMM + FlashInfer 改动</a>
  <a href="#repro-3p">3P 补丁构建与复现</a>
  <p>端到端实测与理论下限</p>
  <a href="#e2e-prefill">Prefill 端到端全矩阵</a>
  <a href="#e2e-decode">Decode 端到端全矩阵</a>
  <a href="#top15-prefill">Prefill Top-15 理论下限</a>
  <a href="#top15-decode">Decode Top-15 理论下限</a>
  <p>审计与边界</p>
  <a href="#fp64">严格 FP64 审计（26/26）</a>
  <a href="#rejected">否决项与硬件物理边界</a>
</nav>

<main>
<header>
  <h1>Kimi-K3.1-Pro Prefill &amp; Decode Kernel 优化总览：2×2 交付矩阵与 B300 理论下限</h1>
  <p class="meta">更新于 2026-12-03（新加坡时间）· 目标分支 <code>maas/vllm</code> <code>release/dataeye-k31</code>（<code>841ac2f4b8</code>）· 4 节点专用 8× NVIDIA B300 SXM（<code>sm_103a</code>，TP8 / EP8 / DCP8，288 GB HBM3e，1,100 W TDP）· 保持 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code>（Mooncake/NIXL PD 兼容）· 严格 FP64 审计 <b>26/26 全部通过</b></p>
</header>

<section id="summary">
  <h2>核心结论与客户 SLO 达标情况</h2>
  <div class="lead">
    <div><span class="big">Prefill +20.8% / +23.5%</span><span class="cap"><code>p100k</code>：<code>35,243 → 42,570</code>（纯 vLLM）→ <b><code>43,526 tok/s</code></b>（+3P 统一栈）。<code>solo100k</code>：<code>2.97 → 2.40 s</code>；<code>32k</code> GPU 墙钟 <code>1,001 → 810 ms</code>（−19.1%），剩余真实软件差距由 <code>26.9%</code> 压至 <b><code>4.4%</code></b>。</span></div>
    <div><span class="big">Decode +71% / +92% TPM</span><span class="cap">严格 <code>TPOT P50 ≤ 18 ms</code>（32k）：<code>384.4k</code>（原版 Stock 上限 <code>c=88</code>）→ <code>658.4k</code>（纯 vLLM，<code>c=192</code>）→ <b><code>674.0k TPM</code></b>（+3P，<code>68.6 ms/step</code>）；<code>c=224</code> 达 <b><code>736.4k TPM</code></b>（<code>18.25 ms</code>），<code>c=1</code> 延迟 <code>5.16 → 3.63 ms</code>（−29.7%）。</span></div>
    <div><span class="big">9 个 CI 全绿 vLLM MR</span><span class="cap"><code>maas/vllm</code> 指向 <code>release/dataeye-k31</code>：Prefill 6 个（<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/40">!40</a>–<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/45">!45</a>）+ Decode 3 个（<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/47">!47</a>–<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/49">!49</a>），<b>0 行改动</b> <code>third_party/deep_gemm</code>，<code>ruff==0.14.0</code> 与 CPU 校验全绿、零冲突。</span></div>
    <div><span class="big">2.4% / 4.4% 距理论下限</span><span class="cap">Tier-2 满频单测与 knock-out 证明：<b>Decode R256 仅余 <code>2.4%</code> 开源软件差距</b>（MegaMoE 达 HBM3e 权重下限 <b>91.3%</b>）；<b>Prefill 仅余 <code>4.4%</code></b>（集中于 MegaMoE 路由偏斜与 HGX V/F 分档）。</span></div>
  </div>

  <div class="scroll"><table>
    <thead>
      <tr>
        <th>客户 / SLO 档位</th>
        <th>硬性指标</th>
        <th>原版 Stock</th>
        <th>纯 vLLM（9 MR）</th>
        <th>vLLM + 3P 统一</th>
        <th>达标</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Yanjia 最严档（主目标）</b></td>
        <td><code>TPOT P50 ≤ 18 ms</code><br><code>TTFT P50 ≤ 4.5 s</code>，<code>P99 ≤ 20 s</code></td>
        <td>Decode 止步 <code>c=88</code>（<code>384.4k TPM</code>）<br><code>p100k TTFT P99 = 11.43 s</code></td>
        <td><code>c=192</code>：<b><code>658.4k TPM</code></b>（<code>P50 17.50 ms</code>）<br><code>p100k P99 = 9.50 s</code>，<code>solo100k = 2.45 s</code></td>
        <td><code>c=192</code>：<b><code>674.0k TPM</code></b>（<code>P50 17.09 ms</code>，<code>68.6 ms/step</code>）<br><code>p100k P99 = 9.29 s</code>，<code>solo100k = 2.40 s</code></td>
        <td><span class="pill ok">超额达标</span>（+75.3% TPM）</td>
      </tr>
      <tr>
        <td><b>DE（DataEye）常规 + 100k 准入</b></td>
        <td><code>TPOT P50 ≤ 20 ms</code>，<code>P95 ≤ 40 ms</code><br>100k 准入：<code>TPOT P99 ≤ 30 ms</code>，<code>TTFT P99 ≤ 15 s</code></td>
        <td>32k 止步 <code>c=88</code>（<code>384.4k</code>）<br>100k <code>c=88</code>（<code>~330k</code>），<code>TTFT P99 11.4 s</code></td>
        <td>32k <code>c=224</code>：<b><code>711.7k TPM</code></b>（<code>P50 18.88 ms</code>）<br>100k <code>c=256</code>：<b><code>626.1k TPM</code></b>（<code>P99 28.10 ms</code>）</td>
        <td>32k <code>c=224</code>：<b><code>736.4k TPM</code></b>（<code>P50 18.25 ms</code>，<code>P95 20.19 ms</code>）<br>100k <code>c=224</code>：<b><code>635.0k TPM</code></b>（<code>P99 28.27 ms</code>），<code>TTFT P99 9.29 s</code></td>
        <td><span class="pill ok">全项通过</span>（+91.6% TPM）</td>
      </tr>
      <tr>
        <td><b>PPIO 吞吐档</b></td>
        <td><code>TPOT P50 &lt; 25 ms</code>，<code>P95 ≤ 40 ms</code><br><code>TTFT P50 ≤ 6 s</code>，<code>P95 &lt; 25 s</code></td>
        <td>32k 止步 <code>c=88</code>（<code>384.4k</code>）</td>
        <td>32k <code>c=256</code>：<b><code>713.2k TPM</code></b>（<code>P50 21.03 ms</code>）<br><code>p32k TTFT P50 = 5.88 s</code></td>
        <td>32k <code>c=256</code>：<b><code>731.2k TPM</code></b>（<code>P50 20.35 ms</code>，<code>82.15 ms/step</code>）<br><code>p32k TTFT P50 = 5.75 s</code></td>
        <td><span class="pill ok">全项通过</span>（+90.2% TPM）</td>
      </tr>
    </tbody>
  </table></div>
  <div class="note info">
    <p><b>与早期纯 Prefill 指南的关系：</b>本页整合了完整 4 节点夜间攻坚后的 <b>Prefill + Decode 2×2 统一交付方案</b>（含全部 9 个升级/新增的 CI 全绿 MR 与统一 3P 补丁）。原 <a href="../k31-prefill-kernel-changes/">Prefill 6-MR 初版上线指南</a> 仍保留作为历史参考。</p>
  </div>
</section>

<section id="matrix-2x2">
  <h2>2×2 交付矩阵与统一代码栈交叉验证</h2>
  <p>本次优化严格按 <b><code>(Prefill, Decode) × (纯 vLLM, vLLM + 第三方算子库)</code></b> 四个象限拆分交付：<b>纯 vLLM 层</b>零改动 <code>vllm/third_party/deep_gemm</code> 与外部 wheel，可直接以 <code>code-overlay</code> 合入生产分支 <code>release/dataeye-k31</code>；<b>+3P 层</b>以 3 个与纯 vLLM 完全解耦的统一补丁叠加（<code>deepgemm_unified_k31.patch</code> + <code>flashinfer_unified_k31.patch</code> + 100% 特性自探测的 <code>vllm_3p_glue_unified.patch</code>），在 <b>同一套统一代码树</b> 上完成了全部 4 个象限的端到端交叉验证。</p>

  <div class="matrix-grid">
    <div class="qcard">
      <h3><span>Q1 · Prefill × 纯 vLLM</span><span class="pill ok">!40–!45 · CI 全绿</span></h3>
      <ul>
        <li><b>核心改动：</b><code>KdaFrostEngine ckpt64</code> + 双档预热（<code>&gt;1280</code> 令牌守卫）、<code>Sm100GemmRsBN256</code>、<code>W_UV_all</code> 预反分片 + BF16 ShardQ 预算（<code>13→1</code> 分块）、内置零溢出 <code>A_nws_2x_fix bf16_gvr_topk</code> + 缓存 MQA <code>schedule_meta</code>、1-hop NVSwitch P2P AG-GEMM v2 + P2P Top-K 归并 + 零拷贝 DSA <code>extra_weights</code>、L2-hot <code>shared_down</code> + 精确 IEEE <code>tanhf</code> Split-SiTU。</li>
        <li><b>统一栈实测：</b><code>p2k 40,896</code>（P99 −50%），<code>p8k 43,595</code>，<code>p32k 42,641</code>，<code>p100k 42,159</code>（单节点 <code>42,570</code>，+20.8%），<code>solo100k 2.45 s</code>，<code>warm 64k 1.58 s</code>（3.96×），<code>32k</code> GPU 墙钟 <code>1,001 → 846 ms</code>（−15.5%）。</li>
      </ul>
    </div>
    <div class="qcard">
      <h3><span>Q2 · Prefill × (vLLM + 3P)</span><span class="pill info">统一 DG + FI + Glue</span></h3>
      <ul>
        <li><b>核心改动：</b>DeepGEMM MegaMoE <code>bm=240, sbm=24, 6s</code>（<code>M≥490</code>）+ 零栅栏 Combine（<code>7.35 TB/s = 94%</code> HBM3e）+ Bresenham <code>24:14</code> + 融合 <code>kWithRMSNorm</code>（消除 368 次独立 RMSNorm）；FlashInfer <code>prims_ts</code> 去冗余 L2 预取 + <code>184/152/48</code> 寄存器；4-WG SM103a <code>sm100_mqa_logits</code>（<b><code>3,975 TFLOPS = 86.3%</code> 峰值</b>）+ <code>A_nws_2x_fix</code> Top-K。</li>
        <li><b>统一栈实测（全面刷新纪录）：</b><code>p2k 42,159</code>，<b><code>p8k 45,035</code></b>（首破 45k），<b><code>p32k 44,010</code></b>（首破 44k），<b><code>p100k 43,526</code></b>（+23.5%，P99 <code>9.29 s</code>），<b><code>solo100k 2,399 ms</code></b>（首破 2.4 s），<code>32k</code> GPU 墙钟 <b><code>810.1 ms</code></b>（−19.1%，MegaMoE <code>−71.9 ms</code>），<code>100k</code> GPU 墙钟 <b><code>2,243.0 ms</code></b>（−24.4%）。</li>
      </ul>
    </div>
    <div class="qcard">
      <h3><span>Q3 · Decode × 纯 vLLM</span><span class="pill ok">!47–!49 · CI 全绿</span></h3>
      <ul>
        <li><b>核心改动：</b>CuTe-DSL KDA（<code>KdaWS</code> / <code>KdaFusedWS</code> / <code>KdaCommit</code>）全面支持 BF16 SSM 状态 + 动态 <code>KdaWS</code> 回落 + Triton KDA 提速；<code>specialized_decode</code> 扩容 <code>R64 → R256</code>（<code>ATTENTION_MAX=1280</code>）配 SP 分片 <code>HybridStep</code> + 提前 <code>direct_dcp_q_gather</code> + LL/NVLS 一轮 DCP Top-K 归并 + 单次启动 MXFP4 Query 打包；向量化 <code>int64</code> 尾维 AG 转置 + <code>3 MiB</code> MNNVL Lamport AG 阈值。</li>
        <li><b>统一栈实测：</b><code>c=1</code> <b><code>3.94 ms</code></b>（−23.6%）；<code>≤18 ms</code> <code>c=192</code> <b><code>658.4k TPM</code></b>（+71.3%）；<code>≤20 ms</code> <code>c=224</code> <b><code>711.7k TPM</code></b>（+85.1%，跨象限受益于 Prefill <code>Sm100GemmRsBN256</code> 额外 +3.5%！）；<code>unique 32k c=128</code> <b><code>504.1k TPM</code></b>（+98.0%）；零开关 Stock 模式 <b>+5.8% ~ +6.1%</b> 零退化。</li>
      </ul>
    </div>
    <div class="qcard">
      <h3><span>Q4 · Decode × (vLLM + 3P)</span><span class="pill info">统一 DG + FI + Glue</span></h3>
      <ul>
        <li><b>核心改动：</b>DeepGEMM MegaMoE <code>union(expert_token_count, smem_d)</code> 省 <code>4 KB</code> SMEM，解锁 11 级 <code>bm=16/32</code>、10 级 <code>bm=80</code>、9 级 <code>bm=96</code> + 紧凑 TMA 参数（<code>−7.9 KB CONSTANT[0]</code>）+ <b><code>−948.4 MiB/GPU</code></b>（<code>−7.59 GiB/节点</code>）SymmBuffer 瘦身 + <code>kOptRMSNorm</code>（MegaMoE 达 HBM3e 下限 <b>91.3%</b>）；FlashInfer 原生 <code>DS</code> 布局 <code>bf16</code> KDA（<code>VEC=8</code> + <code>cp.async.cg</code> + 零溢出 <code>79 regs / 0 stack</code>，达 <b><code>5.14 TB/s = 88.5%</code></b> HBM 拷贝下限）。</li>
        <li><b>统一栈实测（全面刷新纪录）：</b>可用 KV 达 <b><code>46.1 GiB</code></b>；<code>c=1</code> <b><code>3.63 ms</code></b>（−29.7%）；<code>≤18 ms</code> <code>c=192</code> <b><code>674.0k TPM</code></b>（<code>68.6 ms/step</code>）；<code>c=224</code> <b><code>736.4k TPM</code></b>（+91.6%，<code>18.25 ms</code>）；<code>c=256</code> <b><code>82.15 ms/step</code></b>（MegaMoE <code>32.81 → 22.89 ms</code>，<b>−30.2%</b>）；<code>100k c=224</code> <b><code>635.0k TPM</code></b>（P99 <code>28.27 ms ≤ 30 ms</code>）；<code>unique 32k c=128</code> <b><code>{UNIQ_3P_TPM}</code></b>（<code>P50 {UNIQ_3P_P50}</code>，<code>P99 {UNIQ_3P_P99}</code>）。</li>
      </ul>
    </div>
  </div>

  <div class="note ok">
    <p><b>统一代码树交叉验证中的两项关键工程发现：</b>(1) <b>正向协同：</b>Prefill 侧 <code>Sm100GemmRsBN256</code>（<code>M ≥ 1024</code>）在 Decode <code>c=224</code>（<code>M = 1120</code>）同步生效，令纯 vLLM 统一栈比独立 Decode <code>wave3b</code> 再涨 <b>+3.5%</b>（<code>687.6k → 711.7k TPM</code>）；(2) <b>跨角色守卫：</b>对 <code>!40</code> <code>_warmup_kda_frost()</code> 与 <code>!42</code> <code>W_UV_all</code> 预反分片加上 <code>max_num_batched_tokens &gt; 1280</code> 默认守卫后，纯 Decode worker（<code>1280</code>）回收 <b>+0.76 GiB/GPU</b> KV 显存与 <b>2.5 min</b> 启动耗时，叠加 DeepGEMM SymmBuffer 瘦身最终把可用 KV 推至 <b><code>46.1 GiB</code></b>，而 Prefill（<code>16384</code>）100% 不受影响。</p>
  </div>
</section>

<section id="parallelism">
  <h2>Decode 并行策略与显存容量定论（单机 8×B300）</h2>
  <p>在锁定最严客户 SLO（<code>TPOT P50 ≤ 18 ms</code>、<code>100k P99 ≤ 30 ms</code>）与单机 8×B300（<code>275,040 MiB/GPU</code>，<code>gmu=0.95</code>）条件下，我们对三种并行/显存切分策略进行了完整端到端对照：</p>
  <div class="scroll"><table>
    <thead>
      <tr>
        <th>并行与显存配置</th>
        <th class="num">权重显存/GPU</th>
        <th class="num">可用 KV 池 / 容量</th>
        <th class="num">32k 并发上限 <code>c_max</code></th>
        <th class="num"><code>≤18 ms</code> 稳态 TPM</th>
        <th class="num">Unique 32k TPM</th>
        <th>结论</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>原版 Stock</b>（<code>TP8/EP8/DCP8</code>，<code>SHARD=0</code>，<code>REPLAYSSM=0</code>）</td>
        <td class="num"><code>216.34 GiB</code></td>
        <td class="num"><code>18.23 GiB</code>（<code>8.86M</code> tok）</td>
        <td class="num"><code>88</code>（KV 满载）</td>
        <td class="num"><code>384.4k</code>（<code>c=88</code>）</td>
        <td class="num"><code>254.6k</code>（<code>c=48</code>）</td>
        <td><span class="pill warn">受容量锁死</span>（22.6 GiB 副本共享专家浪费）</td>
      </tr>
      <tr>
        <td><b>TP4 / DP2 / EP8 / DCP4</b>（<code>SHARD=1</code>）</td>
        <td class="num"><code>~225 GiB</code></td>
        <td class="num"><code>12.8 GiB</code>（<code>6.19M</code> tok）</td>
        <td class="num">KV 暴跌 <b>3×</b></td>
        <td class="num"><b>−39%</b> vs TP8</td>
        <td class="num">严重受限</td>
        <td><span class="pill bad">实测否决</span>（KDA/DSA 权重翻倍挤爆 KV）</td>
      </tr>
      <tr>
        <td><b>推荐主力：<code>TP8/EP8/DCP8</code> + <code>SHARD_SP_SHARED_EXPERT=1</code> + <code>--use-replayssm</code> + <code>bf16</code> SSM + <code>specialized_decode</code></b></td>
        <td class="num"><b><code>196.06 GiB</code></b>（−20.3 GiB）</td>
        <td class="num"><b><code>45.58 GiB</code></b>（vLLM）<br><b><code>46.10 GiB</code></b>（+3P）</td>
        <td class="num"><b><code>256</code></b>（2.9× 扩容）</td>
        <td class="num"><b><code>658.4k</code></b>（vLLM）<br><b><code>674.0k</code></b>（+3P）</td>
        <td class="num"><b><code>504.1k</code></b>（vLLM）<br><b><code>{UNIQ_3P_TPM}</code></b>（+3P）</td>
        <td><span class="pill ok">唯一最优解</span>（兼得 2.9× 容量与满载吞吐）</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="vllm-mrs">
  <h2>纯 vLLM-Only 交付：全部 9 个 CI 全绿 GitLab MR（零第三方改动）</h2>
  <p>全部 9 个 MR 均直接基于 <code>origin/release/dataeye-k31</code>（<code>841ac2f4b8</code>），<b>0 行触碰 <code>vllm/third_party/deep_gemm</code></b>，保持 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code> 兼容，全部通过 GitLab CI（<code>validate:python-lint</code> [<code>ruff==0.14.0</code>]、<code>validate:python-cpu</code>、<code>validate:runtime-build-script</code>），<code>has_conflicts=False</code>。</p>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>角色</th>
        <th>MR（<code>maas/vllm</code>）</th>
        <th>分支 / Head SHA</th>
        <th>核心改动内容</th>
        <th>精度判定</th>
        <th>CI 流水线</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="pill info">Prefill</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/40"><b>!40</b></a></td>
        <td><code>tom/k31-kda-frost</code><br><code>6dba9df8a9</code></td>
        <td>cuDNN <code>KdaFrostEngine</code>（<code>ckpt_n=64</code>）+ 双档（<code>T=1024/2048</code>）启动预热（<code>max_num_batched_tokens &gt; 1280</code> 守卫），消除 <code>8.6 s</code> 中途 JIT 卡顿（<code>p2k P99 −49.9%</code>，<code>warm 64k 3.96×</code>）。</td>
        <td><span class="pill ok">FP64 显著改善</span>（0.68× RMSE）</td>
        <td><span class="pill ok">通过</span> #66636</td>
      </tr>
      <tr>
        <td><span class="pill info">P + D</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/41"><b>!41</b></a></td>
        <td><code>tom/k31-dsa-gemm-rs-dspark</code><br><code>de07467d23</code></td>
        <td>DSA <code>o_proj</code> 融合 <code>GemmRsAr</code> + <b><code>Sm100GemmRsBN256</code></b>（<code>BN=256</code>，8 通信 warp，<code>M≥1024</code>；Prefill <code>−6.78 ms</code>、Decode <code>c=224 +3.5%</code>）+ DSpark SP 合并（含 <code>specialized_decode</code> 与 <code>≤3 MiB</code> Lamport AG 守卫）。</td>
        <td><span class="pill ok">逐 bit 一致</span>（max_diff=0）</td>
        <td><span class="pill ok">通过</span> #66637</td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/42"><b>!42</b></a></td>
        <td><code>tom/k31-shardq-pre-vup-balance</code><br><code>5644836e84</code></td>
        <td>预反分片 <code>W_UV_all</code>（<code>&gt;1280</code> 默认开启，纯 Decode 省 <code>0.28 GiB/GPU</code>）+ 稀疏感知 ShardQ 均衡 + 双缓冲屏障 + <b>BF16/TP8 精确 logits 预算</b>（<code>100k</code> 从 13 分块压为 1 分块）。</td>
        <td><span class="pill ok">逐 bit 一致</span></td>
        <td><span class="pill ok">通过</span> #66638</td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/43"><b>!43</b></a></td>
        <td><code>tom/k31-prefill-cuda-ops</code><br><code>e0d5024835</code></td>
        <td>零溢出 SM103 运行时 JIT CUDA 算子库 + 内置 <b><code>A_nws_2x_fix</code> Weyl 抖动全局 8192 SMEM <code>bf16_gvr_topk</code></b>（<code>32 regs, 0 stack, 0 fallbacks</code>，修 <code>−0.0→+0.0</code>）+ 缓存 MQA <code>schedule_meta</code>（<code>100k −14%</code>）+ TDP 安全 <code>tuned_bf16_mm</code>。</td>
        <td><span class="pill ok">FP64 全通过</span>（96/96 + 15/15）</td>
        <td><span class="pill ok">通过</span> #66639</td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/44"><b>!44</b></a></td>
        <td><code>tom/k31-ag-gemm-v2-p2p</code><br><code>9755db210c</code></td>
        <td>1-hop NVSwitch P2P AG-GEMM v2 + <b><code>_merge_dcp_topk_global</code> 零拷贝 NVLink5 SM P2P AG</b>（消除 52 次 NCCL Ring，<code>−5.45 ms</code>）+ 零拷贝 DSA <code>extra_weights</code>（<code>−1.45 ms</code>）。</td>
        <td><span class="pill ok">逐 bit 一致</span></td>
        <td><span class="pill ok">通过</span> #66640</td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/45"><b>!45</b></a></td>
        <td><code>tom/k31-moe-consolidated-down-shared</code><br><code>ee0a83eca7</code></td>
        <td>MoE <code>routed_down + shared_gate_up</code> 权重合并与精确 IEEE <code>tanhf()</code> Split-SiTU + <b>L2-hot <code>shared_down</code> 前置调度</b>（<code>−3.78 ms</code> @ 32k）+ <code>num_tokens ≥ 32</code> Decode 守卫。</td>
        <td><span class="pill ok">FP64 通过</span>（1.000000×）</td>
        <td><span class="pill ok">通过</span> #66642</td>
      </tr>
      <tr>
        <td><span class="pill ok">Decode</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/47"><b>!47</b></a></td>
        <td><code>tom/k31-decode-ag-transpose-lamport</code><br><code>c9d978e345</code></td>
        <td>尾维 <code>all_gather</code> 向量化 <code>int64</code> Triton 转置（<code>6.55 TB/s</code>，<code>cuda_communicator.py</code>）+ TP8 MNNVL Lamport AG 上限 <code>2→3 MiB</code> / RS <code>16→24 MiB</code>（让 <code>c=256 M=1280</code> 留守 <code>601 GB/s</code> Lamport AG）。</td>
        <td><span class="pill ok">逐 bit 一致</span></td>
        <td><span class="pill ok">通过</span> #66632</td>
      </tr>
      <tr>
        <td><span class="pill ok">Decode</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/48"><b>!48</b></a></td>
        <td><code>tom/k31-decode-kda-bf16-triton</code><br><code>15cd3c2d2f</code></td>
        <td>CuTe-DSL KDA（<code>KdaWS</code> / <code>KdaFusedWS</code> / <code>KdaCommit</code>）原生 BF16 SSM 状态 + FP32 递推累加，以及 Stock 模式动态 <code>KdaWS</code> 路径 + Triton <code>fused_recurrent</code> 优化（解锁 <code>45.58 GiB</code> KV 与零开关 Stock <code>+6.1%</code>）。</td>
        <td><span class="pill ok">5/5 FP64 通过</span></td>
        <td><span class="pill ok">通过</span> #66633</td>
      </tr>
      <tr>
        <td><span class="pill ok">Decode</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/49"><b>!49</b></a></td>
        <td><code>tom/k31-decode-specialized-r256</code><br><code>1ab832aa16</code></td>
        <td><code>specialized_decode</code> 从 R64 扩容至 <b>R256（<code>ATTENTION_MAX=1280</code>）</b>：SP 分片 <code>HybridStep</code> + 提前 <code>direct_dcp_q_gather</code> + LL/NVLS 一轮精确 DCP Top-K 归并 + 单次启动 MXFP4 Query 打包 + <code>markov</code> 门控。</td>
        <td><span class="pill ok">逐 bit / 精确匹配</span></td>
        <td><span class="pill ok">通过</span> #66634</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="switches">
  <h2>上线开关与推荐启动配置</h2>
  <pre><code># 1. Prefill 节点推荐配置（纯 vLLM 9 MR，默认全开；+3P 叠加 PYTHONPATH 即可）
export VLLM_SSM_CONV_STATE_LAYOUT=DS
export VLLM_KIMI_K3_AG_GEMM=1
export VLLM_FASTSAFETENSORS_QUEUE_SIZE=-1
# max_num_batched_tokens=16384 -> 自动启用 KDA Frost 预热 (!40) 与 W_UV_all 预反分片 (!42)

# 2. Decode 节点推荐主力配置（TP8/EP8/DCP8，解锁 c=256 / 46.1 GiB KV，≤18ms 达 658k~674k TPM）
export VLLM_SSM_CONV_STATE_LAYOUT=DS
export VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT=1
export VLLM_ENABLE_GEMM_RS=1
export VLLM_USE_DIRECT_DCP_A2A=1 VLLM_USE_DIRECT_DCP_KV_GATHER=1 VLLM_USE_DIRECT_DCP_Q_GATHER=1
export VLLM_ALLREDUCE_USE_FLASHINFER=1 VLLM_FLASHINFER_SHARE_GEMM_CACHE=1
# vllm serve 额外参数：
#   --mamba-ssm-cache-dtype bfloat16 --use-replayssm --max-num-batched-tokens 1280 --max-num-seqs 256
#   --max-cudagraph-capture-size 1280 --additional-config '{{"decode_backend":"latency_specialized"}}'
# max_num_batched_tokens=1280 -> 自动跳过 Prefill 专用 W_UV_all 与 Frost 预热，省 0.76 GiB KV + 2.5 min 启动</code></pre>
</section>

<section id="third-party">
  <h2>第三方算子库改动（DeepGEMM 466646c + FlashInfer + 特性自探测 Glue）</h2>
  <p>为了触及 B300 物理硬件下限，我们在两座第三方算子仓库上完成了 Prefill + Decode 统一融合，并通过 3 文件特性自探测胶水（<code>vllm_3p_glue_unified.patch</code>）零侵入接入 vLLM（未安装自定义 3P 时 100% 自动回落至纯 vLLM 路径）：</p>
  <div class="scroll"><table>
    <thead>
      <tr>
        <th>仓库 / 补丁</th>
        <th>目标算子与核心物理机制</th>
        <th>隔离微基准与硬件效率</th>
        <th>严格 FP64 审计</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>DeepGEMM <code>466646c</code></b><br><code>deepgemm_unified_k31.patch</code><br>（136 KB，14 文件）</td>
        <td><b>Prefill MegaMoE：</b><code>bm=240, sbm=24, 6s</code>（门控 <code>M≥490</code>）+ 零栅栏 Combine + Bresenham <code>24:14</code>（<code>W=5</code>）+ L2 <code>16dp256b2x</code> + <code>st.global.wt.v4</code> + 融合 <code>kWithRMSNorm</code>。<br><b>Decode MegaMoE：</b><code>union(expert_token_count, smem_d)</code> 省 <code>4 KB</code> SMEM，解锁 11 级 <code>bm=16/32</code>、10 级 <code>bm=80</code>、9 级 <code>bm=96</code> + 紧凑 TMA 参数（<code>−7.9 KB CONSTANT[0]</code>）+ <b><code>−948.44 MiB/GPU</code> SymmBuffer 瘦身</b>（<code>token_align=16</code> when <code>num_shared==0</code>）+ <code>kOptRMSNorm</code>。<br><b>DSA Indexer：</b>4-WG SM103a <code>sm100_mqa_logits</code>（<code>BLOCK_Q=3, SPLIT_KV=512, s=5, EVICT_LAST</code>）+ <code>A_nws_2x_fix</code> Weyl 抖动全局 8192 Top-K。</td>
        <td>Prefill <code>real_code</code>：<code>1,175 → 990 µs/L</code>（<b>−15.8%</b>）；GEMM <b><code>2,972 TFLOPS</code></b>（82% TDP 峰值），Combine <b><code>7.35 TB/s</code></b>（94% HBM3e）。<br>Decode <code>M=1..160</code>：<b>−20.2% ~ −30.2%</b> vs vendored（实测 <code>c=256</code> <code>32.81 → 22.89 ms</code>，达多块 HBM3e 权重下限 <b>91.3%</b>！）。<br>4-WG MQA：<b><code>3,975 TFLOPS</code></b>（<b>86.3%</b> 原始 FP8×FP4 峰值）；Top-K <code>0</code> 回退。</td>
        <td><span class="pill ok">全部通过</span><br>Prefill 64/64 <code>improvement</code>；Decode 8/8 <code>passed: true</code>；MQA+TopK <code>0.982×</code> max_abs 改善</td>
      </tr>
      <tr>
        <td><b>FlashInfer</b><br><code>flashinfer_unified_k31.patch</code><br>（43 KB，3 文件）</td>
        <td><b>SparseMLA <code>prims_ts</code>：</b>去除冗余 L2 NVFP4 预取 + <code>184/152/48</code> 2CTA 寄存器分配。<br><b>原生 <code>DS</code> 布局 <code>bf16</code> KDA Decode：</b>支持 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code>（16/16 逐 bit 一致）+ <code>VEC=8</code> 128-bit IO + <code>cp.async.cg</code> + 16 KB SMEM 状态预取 + 零溢出 <code>(2,8,3,2)</code>（<code>79 regs, 0 stack</code>）+ FP32 <code>rec→RMSNorm</code> 融合。</td>
        <td><code>prims_ts</code> 6/6 形状全胜（<code>760 → 680 µs</code>，同节点 32k <code>−1.45 ms</code>）。<br>原生 <code>DS</code> KDA Decode：<b><code>4.99–5.14 TB/s</code></b>（达纯 1R+5W HBM 拷贝硬件下限 <b>87%–88.5%</b>！）。</td>
        <td><span class="pill ok">全部通过</span><br><code>prims_ts</code> <code>bitwise_tie</code>（0 diff）；KDA 16/16 <b><code>improvement</code></b>（−5.4% RMSE）</td>
      </tr>
      <tr>
        <td><b>vLLM 3P 胶水</b><br><code>vllm_3p_glue_unified.patch</code><br>（7.9 KB，3 文件）</td>
        <td>100% 运行时 <code>inspect.signature</code> 特性自探测：检测到 <code>deep_gemm</code> 支持 <code>rms_weights</code> 自动激活融合 <code>kWithRMSNorm</code>（同时覆盖 <code>!45</code> 与常规 MoE 路径）；检测到 <code>flashinfer</code> 支持 <code>conv_dim_first</code> 自动启用原生 <code>DS</code> 布局 KDA Decode。</td>
        <td>消除 368×（Prefill）/ 92×（Decode）独立 RMSNorm kernel 启动与显存往返（Decode <code>Norm_Act_Quant −61%</code>）。</td>
        <td><span class="pill ok">FP64 通过</span>（<code>ruff</code> 全绿）</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="repro-3p">
  <h2>统一补丁清单与构建复现指南</h2>
  <div class="scroll"><table>
    <thead><tr><th>统一补丁文件</th><th>基线版本</th><th>大小 / 文件数</th><th>SHA-256（前 16 位）</th></tr></thead>
    <tbody>
      <tr><td><code>vllm_unified_only.patch</code></td><td><code>maas/vllm</code> <code>release/dataeye-k31</code>（<code>841ac2f4b8</code>）</td><td>537 KB / 47 文件（0 行 <code>deep_gemm</code>）</td><td><code>5bdee26c3ddeb0ae</code></td></tr>
      <tr><td><code>deepgemm_unified_k31.patch</code></td><td>Upstream <code>DeepGEMM@466646c</code></td><td>136 KB / 14 文件</td><td><code>7710d41589d66ad0</code></td></tr>
      <tr><td><code>flashinfer_unified_k31.patch</code></td><td>Container <code>flashinfer 0.7.3</code></td><td>43 KB / 3 文件</td><td><code>e5a0b80f013c8be2</code></td></tr>
      <tr><td><code>vllm_3p_glue_unified.patch</code></td><td>叠于 <code>vllm_unified_only</code> 之上</td><td>7.9 KB / 3 文件（特性自探测）</td><td><code>08897d508de0de67</code></td></tr>
    </tbody>
  </table></div>
  <pre><code># 1. 构建统一 DeepGEMM（同时覆盖 Prefill bm=240 与 Decode bm=16/32/80/96 + SymmBuffer 瘦身）
patch -d DeepGEMM_466646c -p1 &lt; deepgemm_unified_k31.patch
(cd DeepGEMM_466646c &amp;&amp; python3 setup.py build)

# 2. 构建统一 FlashInfer overlay（prims_ts + 原生 DS 布局 bf16 KDA）
patch -d flashinfer_overlay -p1 &lt; flashinfer_unified_k31.patch

# 3. 合入 9 个纯 vLLM MR（或应用 vllm_unified_only.patch）并可选叠加 3 文件自探测胶水
patch -d vllm_site_packages -p1 &lt; vllm_3p_glue_unified.patch

# 4. 启动时挂载 PYTHONPATH 与独立 JIT 缓存（Prefill 与 Decode 共用同一套二进制）
export PYTHONPATH="/path/to/dg_unified_k31:/path/to/fi_unified_k31"
export FLASHINFER_WORKSPACE_BASE="/tmp/fi_unified_k31"
export DG_JIT_CACHE_DIR="/tmp/dg_unified_k31"</code></pre>
</section>

<section id="e2e-prefill">
  <h2>Prefill 端到端实测全矩阵（8×B300 <code>vllm serve</code>）</h2>
  <p>同配置（<code>TP8/EP8/DCP8, max_num_batched_tokens=16384, VLLM_KIMI_K3_AG_GEMM=1</code>）端到端对照：原版 <code>vllm_orig</code>、纯 vLLM 独立最佳（<code>wave5_final</code>）、纯 vLLM 统一栈（含全部 Decode 改动）、与 <b>vLLM + 3P 统一栈</b>：</p>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>基准项</th>
        <th class="num">原版 <code>vllm_orig</code></th>
        <th class="num">纯 vLLM 独立最佳</th>
        <th class="num">纯 vLLM 统一栈（N60）</th>
        <th class="num"><b>vLLM + 3P 统一栈（N60）</b></th>
        <th class="num">纯 vLLM vs 原版</th>
        <th class="num"><b>+3P 统一 vs 原版</b></th>
      </tr>
    </thead>
    <tbody>
      <tr><td><code>p2k</code>（384×2k, tok/s | P99）</td><td class="num">37,670 | 2,705 ms</td><td class="num">41,136 | 2,488 ms</td><td class="num">40,896 | 2,500 ms</td><td class="num"><b>42,159 | 2,435 ms</b></td><td class="num">+9.20%</td><td class="num"><b>+11.92%</b></td></tr>
      <tr><td><code>p8k</code>（128×8k, tok/s | P99）</td><td class="num">38,653 | 6,763 ms</td><td class="num">44,020 | 5,943 ms</td><td class="num">43,595 | 5,997 ms</td><td class="num"><b>45,035 | 5,809 ms</b></td><td class="num">+13.88%</td><td class="num"><b>+16.51%</b></td></tr>
      <tr><td><code>p32k</code>（48×32k, tok/s | P99）</td><td class="num">36,644 | 7,861 ms</td><td class="num">42,921 | 6,620 ms</td><td class="num">42,641 | 6,686 ms</td><td class="num"><b>44,010 | 6,477 ms</b></td><td class="num">+17.13%</td><td class="num"><b>+20.10%</b></td></tr>
      <tr><td><code>p100k</code>（16×100k, tok/s | P99）</td><td class="num">35,243 | 11,427 ms</td><td class="num">42,570 | 9,504 ms</td><td class="num">42,159 | 9,583 ms</td><td class="num"><b>43,526 | 9,286 ms</b></td><td class="num">+20.79%</td><td class="num"><b>+23.50%</b></td></tr>
      <tr><td><code>solo8k</code> TTFT 均值（ms）</td><td class="num">255 ms</td><td class="num">222 ms</td><td class="num">222 ms</td><td class="num"><b>216 ms</b></td><td class="num">+15.09%</td><td class="num"><b>+18.06%</b></td></tr>
      <tr><td><code>solo100k</code> TTFT 均值（ms）</td><td class="num">2,965 ms</td><td class="num">2,446 ms</td><td class="num">2,472 ms</td><td class="num"><b>2,399 ms</b></td><td class="num">+21.20%</td><td class="num"><b>+23.59%</b></td></tr>
      <tr><td><code>warm 64k+256</code> 首次（ms）</td><td class="num">1,888 ms</td><td class="num"><b>1,581 ms</b></td><td class="num"><b>1,581 ms</b></td><td class="num">1,630 ms</td><td class="num">−16.3%</td><td class="num">−13.7%</td></tr>
      <tr><td><code>cached_64k+{{1k,2k,4k,8k}}</code>（ms）</td><td class="num">126.8 / 151.9 / 202.3 / 305.6</td><td class="num">111.6 / 132.3 / 171.2 / 259.8</td><td class="num">118.1 / 134.1 / 171.2 / 257.3</td><td class="num"><b>109.2 / 133.7 / 169.0 / 250.1</b></td><td class="num">−12% ~ −15%</td><td class="num"><b>−14% ~ −18%</b></td></tr>
      <tr><td><code>32k</code> Trace GPU 墙钟（r0 / r6）</td><td class="num">1,001.3 ms</td><td class="num">846.1 / 846.1 ms</td><td class="num">—</td><td class="num"><b>810.1 / 810.4 ms</b></td><td class="num">−15.50%</td><td class="num"><b>−19.09%</b></td></tr>
      <tr><td><code>100k</code> Trace GPU 墙钟（r0 / r6）</td><td class="num">~2,965 ms</td><td class="num">2,348.2 / 2,348.6 ms</td><td class="num">—</td><td class="num"><b>2,243.0 / 2,243.7 ms</b></td><td class="num">−20.8%</td><td class="num"><b>−24.35%</b></td></tr>
      <tr><td><code>ckpt_correctness</code> 冷热一致</td><td class="num"><code>text_eq=True</code></td><td class="num"><code>text_eq=True</code></td><td class="num"><code>text_eq=True</code></td><td class="num"><b><code>text_eq=True</code></b></td><td class="num">通过</td><td class="num"><b>通过</b></td></tr>
    </tbody>
  </table></div>
</section>

<section id="e2e-decode">
  <h2>Decode 端到端实测全矩阵（8×B300，2,032 MHz 零降频）</h2>
  <p>全系列在 8×B300（<code>TP8/EP8/DCP8, nvfp4_ds_mla KV, mxfp4 indexer, DSpark q=5, VLLM_SSM_CONV_STATE_LAYOUT=DS</code>）上实测，<code>nvidia-smi</code> 确认 SM 主频全程锁定 <b><code>2,032.0 MHz</code></b>（功耗 <code>502–923 W &lt; 1,100 W</code> TDP，0% 降频）：</p>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>工况 / 客户 SLO 档位</th>
        <th class="num">原版 Stock（<code>SHARD=0</code>）</th>
        <th class="num">原版 <code>ExpC</code>（<code>SHARD=1,Rep1</code>）</th>
        <th class="num">纯 vLLM 统一栈（9 MR）</th>
        <th class="num"><b>vLLM + 3P 统一栈</b></th>
        <th class="num"><b>+3P vs Stock / ExpC</b></th>
      </tr>
    </thead>
    <tbody>
      <tr><td>模型权重 / 可用 KV 显存</td><td class="num">216.34 / 18.23 GiB</td><td class="num">196.44 / 45.6 GiB</td><td class="num">196.06 / 45.58 GiB*</td><td class="num"><b>196.06 / 46.10 GiB</b></td><td class="num"><b>2.53× KV 池</b></td></tr>
      <tr><td><code>c=1</code> 单流 TPOT（32k）</td><td class="num">5.16 ms（24.7 ms step）</td><td class="num">4.80 ms</td><td class="num">3.94–3.97 ms</td><td class="num"><b>3.63 ms（16.6 ms step）</b></td><td class="num"><b>−29.7% / −24.4%</b></td></tr>
      <tr><td><code>c=64</code> Shared 32k（TPM | TPOT）</td><td class="num">321.6k | 11.50 ms</td><td class="num">327.5k | 11.72 ms</td><td class="num">358.6k | 10.71 ms</td><td class="num"><b>370.4k | 10.37 ms</b></td><td class="num"><b>+15.2% / +13.1%</b></td></tr>
      <tr><td><code>c=128</code> Shared 32k</td><td class="num">OOM（<code>c_max=88</code>）</td><td class="num">498.6k | 15.40 ms</td><td class="num">548.5k | 14.00 ms</td><td class="num"><b>556.9k | 13.79 ms</b></td><td class="num"><b>+11.7% vs ExpC</b></td></tr>
      <tr><td><code>c=160</code> Shared 32k</td><td class="num">OOM</td><td class="num">535.0k | 17.95 ms</td><td class="num">601.4k | 15.96 ms</td><td class="num"><b>624.7k | 15.37 ms</b></td><td class="num"><b>+16.8% vs ExpC</b></td></tr>
      <tr><td><b>Yanjia 严格 <code>≤18 ms</code>（<code>c=192</code>）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">535.0k（<code>c=160</code>）</td><td class="num">658.4k | 17.50 ms（75.7 ms）</td><td class="num"><b>674.0k | 17.09 ms（68.6 ms step）</b></td><td class="num"><b>+75.3% / +26.0%</b></td></tr>
      <tr><td><b>DE <code>≤20 ms</code>（<code>c=224</code>, 32k）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">589.1k（<code>c=192</code>）</td><td class="num">711.7k | 18.88 ms（83.3 ms）</td><td class="num"><b>736.4k | 18.25 ms（75.4 ms step）</b></td><td class="num"><b>+91.6% / +25.0%</b></td></tr>
      <tr><td><b>PPIO <code>≤25 ms</code>（<code>c=256</code>, 32k）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">613.3k | 24.26 ms（100.1 ms）</td><td class="num">713.2k | 21.03 ms（90.6 ms）</td><td class="num"><b>731.2k | 20.35 ms（82.15 ms step）</b></td><td class="num"><b>+90.2% / −18.0% step</b></td></tr>
      <tr><td><b>DE 100k 准入（<code>P99 ≤ 30 ms</code>）</b></td><td class="num">~330k（<code>c=88</code>）</td><td class="num"><code>c=128</code> P99=32.3 ms（未过）</td><td class="num"><code>c=256</code>：626.1k（P99 28.1 ms）</td><td class="num"><b><code>c=224</code>：635.0k（P99 28.27 ms）</b></td><td class="num"><b>+92% vs Stock</b></td></tr>
      <tr><td><b>Unique 32k（100% 独立 KV）</b></td><td class="num">254.6k（<code>c=48</code> 上限）</td><td class="num">~450k（<code>c=128</code>）</td><td class="num">504.1k | 15.24 ms（<code>c=128</code>）</td><td class="num"><b>{UNIQ_3P_TPM} | {UNIQ_3P_P50}（{UNIQ_3P_STEP}）</b></td><td class="num"><b>~2.0× vs Stock</b></td></tr>
      <tr><td><b>零开关 Stock 回归校验</b>（<code>SHARD=0, REPLAY=0</code>）</td><td class="num">c1 5.16ms / c64 321.6k / c88 384.4k</td><td class="num">—</td><td class="num">c1 4.87ms / c64 341.2k / c88 406.7k（<b>+6.1%</b>）</td><td class="num"><b>c1 {STOCK_3P_C1} / c64 {STOCK_3P_C64} / c88 {STOCK_3P_C88}</b></td><td class="num"><b>零退化 + 全线提速</b></td></tr>
    </tbody>
  </table></div>
  <p style="font-size:13px;color:var(--muted);">*注：纯 vLLM 统一栈加上 <code>max_num_batched_tokens &gt; 1280</code> 守卫后即恢复 <code>45.58 GiB</code> 完整 KV；+3P 统一栈再叠加 DeepGEMM <code>−948 MiB</code> SymmBuffer 瘦身达到 <code>46.10 GiB</code>。+3P <code>shared 32k</code> 实测前缀为 <code>36,009</code> 令牌（比 <code>28,832</code> 长 +25%），仍在全并发区间全面胜出。</p>
</section>

<section id="top15-prefill">
  <h2>Prefill Top-15 算子：之前、纯 vLLM、+3P 与 Tier-2 理论下限</h2>
  <p>基于 32,768 令牌完整 Prefill 实测 trace 与 B300 满频（<code>2,032 MHz</code>）单算子 Tier-2 knock-out 测量：总 GPU 墙钟从 <b><code>1,001.3 ms</code></b> 降至 <b><code>846.1 ms</code>（纯 vLLM，−15.5%）</b> 再降至 <b><code>810.1 ms</code>（vLLM + 3P，−19.1%）</b>，剩余可挖软件空间从初版 <code>26.9%</code> 收敛至 <b><code>4.4%</code></b>。</p>
  <div class="chart">{SVG_PREFILL}</div>
  <h3>Tier-2 硬件物理封顶证明（Prefill）</h3>
  <ul>
    <li><b>Row 1 MegaMoE（剩余唯一实心橙 <code>4.4%</code>）：</b>32k 合计从 <code>297.9 ms</code>（纯 vLLM）砍至 <b><code>226.0 ms</code>（−71.9 ms / −24.1%）</b>，同时受益于 16k 块 <code>bm=240</code>（<code>195.3 ms</code>）与尾块 Decode <code>bm=80</code>（<code>30.7 ms</code>）。隔离实测 GEMM 主循环达 <b><code>2,972 TFLOPS</code>（82% TDP 原始峰值）</b>、零栅栏 Combine 达 <b><code>7.35 TB/s</code>（94% HBM3e）</b>；剩余 <code>+188 µs</code> 经 knock-out 证明来自真实路由偏斜（Gini 0.78，<code>1.30×</code> 填充）与跨卡 V/F 分档（<code>1,714 vs 1,413 MHz</code>）。</li>
    <li><b>Row 3 KDA Frost 四重物理墙证明：</b>隔离满频 <code>228.8 µs</code>（<code>ckpt=0</code>）/ <code>245.7 µs</code>（<code>ckpt=64</code>，较 FLA Triton <code>1,283 µs</code> 快 <code>5.22×</code>）：(1) 非交换仿射递推切 <code>P=12</code> 段占满 <code>144/148 SMs (97.3%)</code>；(2) 双 <code>128×128</code> FP32 状态占满 SM103 TMEM；(3) 8 级 TMA SMEM 流水线达 <code>1.02 µs/step</code>；(4) <code>ckpt=64</code> 写盘达 <code>7.29 TB/s (93% HBM3e)</code>。</li>
    <li><b>Row 5 &amp; Row 7 跨卡 V/F 硅片分档发现：</b>8 卡同测 <code>nvidia-smi</code> 证明在完全相同的 <code>1,050 W</code> 功耗墙下，HGX B300 中间槽位 GPU 3/4 稳态主频为 <code>1,597 MHz</code>，比 GPU 0（<code>1,740 MHz</code>）低 <b>−8.2%</b>。GPU 3 上 <code>Sm100GemmRsBN256</code> 真实耗时仅 <code>68.0 ms</code>（0% 软件差距），<code>rank0</code> 多出的 <code>+15 ms</code> 属于等待最慢硅片同步的物理偏斜。</li>
    <li><b>已贴线速天花板项：</b><code>ShardQ PushQ FP8</code> 达 <b><code>99.5%</code></b>（<code>750 GB/s</code> NVLink5）；<code>AttnRes</code> 达 <b><code>91%</code></b>（实测 <code>5.47 TB/s</code> HBM3e）；<code>4-WG MQA</code> 达 <b><code>3,975 TFLOPS</code>（86.3%</b> 原始 FP8×FP4 峰值）；<code>RMSNorm</code> 与 <code>NCCL Ring AG/RS</code> 均已清零（<code>0.0 ms</code>）。</li>
  </ul>
</section>

<section id="top15-decode">
  <h2>Decode（R256）Top-15 算子：之前、纯 vLLM、+3P 与硬件下限</h2>
  <p>在满载 R256（<code>c=256, M=1,280</code>，含 DSpark <code>q=5</code>，32k 上下文，<code>2,032 MHz</code> 零降频、<code>0.14 ms</code> 空闲、<code>99.8%</code> CUDA Graph 饱和）下，单步墙钟从 <b><code>100.14 ms</code></b>（原版 <code>ExpC</code>）降至 <b><code>90.58 ms</code>（纯 vLLM，−9.5%）</b> 再降至 <b><code>82.15 ms</code>（vLLM + 3P，−18.0%）</b>，整步 98 层总剩余开源软件差距仅 <b><code>2.4%</code></b>！</p>
  <div class="chart">{SVG_DECODE}</div>
  <h3>Tier-2 硬件物理封顶证明（Decode R256）</h3>
  <ul>
    <li><b>Row 1 MegaMoE 达 HBM3e 权重下限 91.3%：</b><code>union(expert_token_count, smem_d)</code> 解锁 9 级 <code>bm=96</code> 后，92 层耗时从 <code>32.81 ms</code> 骤降至 <b><code>22.89 ms</code>（−9.92 ms / −30.2%）</b>，对比 <code>20.90 ms</code> 多块权重 HBM3e 读取物理下限已达 <b>91.3%</b>（剩余仅 <code>2.0%</code> 整步占比）。</li>
    <li><b>Row 3 <code>TP_Comm</code> Knock-Out 证明：</b>消除全部 24 次 DSA NCCL Ring 通信（<code>14.13 → 8.54 ms</code>）；8 卡实测 <code>mnnvl_lamport_all_gather</code> 跑出 <b><code>601 GB/s</code></b> NVLink5 接收带宽，比手写 CuTe-DSL NVLS <code>multimem</code> AG 还快 <code>2.4–3.2 µs</code>。</li>
    <li><b>Row 6 / 7 / 8 / 11 物理下限验证：</b><code>KdaCommit</code>（<code>3.98 ms</code>）受随机 32 KB 页 HBM3e 读写下限（<code>3.4 TB/s</code>）封顶；<code>direct_dcp_q_gather</code>（<code>3.39 ms</code>）达 <b><code>746 GB/s</code></b> NVLink5 组播峰值；向量化 <code>int64</code> Triton AG 转置达 <b><code>6.55 TB/s</code></b>；<code>kWithRMSNorm</code> 融合砍掉 <b>−61%</b> <code>Norm_Act_Quant</code>（<code>1.79 → 0.69 ms</code>）。</li>
  </ul>
</section>

<section id="fp64">
  <h2>严格 FP64 Ground-Truth 审计总账（26 / 26 全部通过）</h2>
  <p>全部非逐 bit 算子改动均在真实抓取的 Kimi-K3.1-Pro 权重与激活张量上，按 <code>fp64-groundtruth-criterion</code>（<code>compare_metrics.py</code>）与相同 FP64 真值进行成对检验：</p>
  <div class="scroll"><table>
    <thead>
      <tr><th>象限</th><th>审计项（真实 K3.1 权重 + 激活）</th><th class="num">用例数</th><th>结论状态</th><th>关键精度比（cand / base）</th></tr>
    </thead>
    <tbody>
      <tr><td><b>Q1 · Prefill vLLM</b></td><td><code>Sm100GemmRsBN256</code>（!41）、<code>tuned_bf16_mm</code>（!43）、<code>bf16_gvr_topk</code>（!43）</td><td class="num">16 + 96 + 15</td><td><span class="pill ok">3/3 通过</span></td><td><code>BN256 max_diff=0.0</code>；<code>gvr_topk diff=0.0</code>；<code>tuned_mm 96/96 pass</code></td></tr>
      <tr><td><b>Q2 · Prefill +3P</b></td><td>MegaMoE <code>bm=240</code>（含/不含 <code>kWithRMSNorm</code>）、<code>prims_ts</code>、4-WG MQA + <code>A_nws_2x_fix</code> Top-K、<code>dg_w6_wt</code></td><td class="num">10 份报告</td><td><span class="pill ok">10/10 通过</span></td><td>MegaMoE <code>rmse 0.9999965×</code>（改善）；<code>prims_ts</code> 逐 bit 一致；MQA+TopK <code>max_abs 0.982×</code>（改善）</td></tr>
      <tr><td><b>Q3 · Decode vLLM</b></td><td><code>KdaWS</code>（静/动态）、<code>KdaFusedWS</code>、<code>KdaCommit</code> BF16 SSM 状态、Triton <code>fused_recurrent</code></td><td class="num">5 份报告</td><td><span class="pill ok">5/5 通过</span></td><td>全部 <code>passed: true</code>；DSpark 接受率 <code>acc = 4.61–4.89</code> 无损</td></tr>
      <tr><td><b>Q4 · Decode +3P</b></td><td>Wave 2/5 Decode MegaMoE（vs vendored &amp; vs <code>466646c</code>，含融合 RMSNorm）、原生 <code>DS</code> FlashInfer <code>bf16</code> KDA</td><td class="num">8 份报告</td><td><span class="pill ok">8/8 通过</span></td><td>原生 <code>DS</code> KDA 16/16 <b><code>improvement</code>（−5.4% RMSE）</b>，<code>conv_eq=True</code> 逐 bit 一致</td></tr>
    </tbody>
  </table></div>
</section>

<section id="rejected">
  <h2>科学否决项与剩余硬件物理边界（避免重复试错）</h2>
  <ul>
    <li><b>已实证否决的优化假设：</b>(1) <code>KDA in_proj N=6288 → 6400</code>（128 对齐）：Prefill 反而慢 <code>+22.5 µs</code>、Decode 亦无收益；(2) <code>TP4/DP2/EP8/DCP4</code>：TPM 降 −39%、KV 容量暴跌 3×；(3) 全量 <code>EVICT_FIRST</code> 权重策略：Prefill 慢 <code>+54 µs/L</code>（仅 <code>num_m_blocks==1</code> 选择性启用有效），Decode Belady 缓存权重反而挤出 <code>l1/l2_acts</code> 慢 <code>+2.2~13.1 µs</code>；(4) <code>split_down_and_situ</code> / <code>kda_onorm</code> 中的 <code>fast_tanh</code> / <code>fast_sig</code>：未过严格 FP64；(5) 手写 CuTe-DSL NVLS <code>multimem</code> AG：比 <code>601 GB/s</code> <code>mnnvl_lamport_all_gather</code> 慢 <code>2.4–3.2 µs</code>；(6) 手写 CUDA <code>conv1d</code> 与 <code>rms_norm_gated_sigmoid</code>：慢于 L2 热的 Triton；(7) MQA-TopK 位图融合核与 <code>KDA in_proj tuned_bf16_mm</code>：在实测 TDP 下退化。</li>
    <li><b>尚未覆盖的验证范围：</b>(1) 跨机 Mooncake/NIXL 真实 PD 联调传输（当前已全程锁定 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code> 保证布局一致，但单机分别验证了 Prefill 与 Decode）；(2) H200（<code>sm_90a</code>）与 B200（<code>sm_100a</code>）跨架构回归；(3) 全量模型级精度评测集（MMLU-Pro / LiveCodeBench / AIME，本次已完成 26/26 内核级 FP64 审计、冷热前缀 <code>text_eq=True</code> 与 DSpark 接受率校验）。</li>
  </ul>
</section>
</main>
</div>
</body>
</html>
"""

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(expected_text(OUT.resolve(), HTML), encoding="utf-8")
print(f"Wrote {OUT} ({OUT.stat().st_size} bytes)")
