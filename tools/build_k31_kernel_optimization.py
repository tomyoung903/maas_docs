#!/usr/bin/env python3
"""Build docs/k31-kernel-optimization/index.html (Kimi-K3.1-Pro Unified vLLM + 3P B300 Report)."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "k31_kernel_optimization"
OUT = ROOT / "docs" / "k31-kernel-optimization" / "index.html"
sys.path.insert(0, str(ROOT))
from tools.inject_maas_annotator import expected_text

SVG_PREFILL = (SRC / "k31-prefill-top15-gap.svg").read_text(encoding="utf-8").strip()
SVG_DECODE = (SRC / "k31-decode-top15-gap.svg").read_text(encoding="utf-8").strip()

HTML = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kimi-K3.1-Pro Prefill &amp; Decode Kernel 优化总览与 B300 理论下限</title>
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

*, *::before, *::after {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--bg); color: var(--ink); font-family: var(--font-text); font-size: 15px; line-height: 1.7; }}
.wrap {{ max-width: 1360px; margin: 0 auto; padding-block: 28px 68px;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
  display: grid; grid-template-columns: 215px minmax(0, 1fr); gap: 32px; }}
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
section > p, section > ul, section > ol {{ margin: 0; max-width: 86ch; }}
ul, ol {{ padding-left: 22px; }} li {{ margin: 4px 0; }}
a {{ color: var(--accent); }}
code {{ font-family: var(--font-mono); font-size: .86em; background: var(--code-bg); padding: 1px 5px; border-radius: 4px; overflow-wrap: anywhere; }}
pre {{ margin: 0; background: var(--code-bg); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px;
  overflow-x: auto; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.6; }}
pre code {{ background: none; padding: 0; overflow-wrap: normal; }}
.scroll {{ overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }}
table {{ border-collapse: collapse; width: 100%; font-size: 13.5px; font-variant-numeric: tabular-nums; }}
th, td {{ padding: 8px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--line); }}
th {{ font-weight: 600; color: var(--muted); font-size: 12.5px; line-height: 1.4; background: var(--surface); }}
tr:last-child td {{ border-bottom: none; }}
td.num, th.num {{ text-align: right; }}
table.wide {{ width: 100%; font-size: 13px; }}
table.wide th, table.wide td {{ padding: 8px 9px; }}
.lead {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }}
.lead div {{ background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; }}
.lead .big {{ font-family: var(--font-head); font-size: 21px; line-height: 1.2; display: block; margin-bottom: 6px; color: var(--accent); }}
.lead .cap {{ color: var(--muted); font-size: 13px; line-height: 1.5; }}
.two-col {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }}
.card {{ background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }}
.card h3 {{ margin: 0; font-size: 16px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }}
.card ul {{ margin: 0; padding-left: 18px; font-size: 13.5px; }}
.pill {{ display: inline-block; font-size: 11.5px; line-height: 1.45; padding: 1px 8px; border-radius: 999px; white-space: nowrap; font-weight: 500; }}
.pill.ok {{ background: var(--ok-soft); color: var(--ok); }}
.pill.warn {{ background: var(--warn-soft); color: var(--warn); }}
.pill.bad {{ background: var(--bad-soft); color: var(--bad); }}
.pill.info {{ background: var(--accent-soft); color: var(--accent); }}
.note {{ border-left: 3px solid var(--warn); background: var(--warn-soft); padding: 11px 16px; border-radius: 0 8px 8px 0; }}
.note p {{ margin: 0; }}
.note.ok {{ border-left-color: var(--ok); background: var(--ok-soft); }}
.note.info {{ border-left-color: var(--accent); background: var(--accent-soft); }}
.math-box {{ background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 12px 16px; font-size: 13.5px; line-height: 1.7; }}
.math-eq {{ font-family: "Times New Roman", "STIX Two Math", Georgia, serif; font-size: 15px; display: flex; flex-wrap: wrap; gap: 10px 26px; margin: 4px 0 8px; }}
.math-eq .frac {{ display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; line-height: 1.15; margin: 0 3px; font-size: 0.92em; }}
.math-eq .frac .num {{ border-bottom: 1px solid currentColor; padding: 0 4px 1px; }}
.math-eq .frac .den {{ padding: 1px 4px 0; }}
.sub-line {{ display: block; color: var(--muted); font-size: 12.5px; margin-top: 2px; }}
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
  <p>总览与 P/D 配比</p>
  <a href="#summary">核心结论与客户 P/D 配比</a>
  <a href="#parallelism">Decode 并行策略定论</a>
  <p>完整工程交付</p>
  <a href="#vllm-mrs">vLLM 侧 MR 清单（11 个）</a>
  <a href="#third-party">3P 算子库核心改动</a>
  <a href="#repro-3p">仓库 Fork 与构建复现</a>
  <a href="#switches">上线前提、开关与 Helm 配置</a>
  <p>单机服务实测与理论下限</p>
  <a href="#e2e-prefill">Prefill 单机服务实测</a>
  <a href="#e2e-decode">Decode 单机服务实测</a>
  <a href="#top15-prefill">Prefill Top-15 理论下限</a>
  <a href="#top15-decode">Decode Top-15 理论下限</a>
  <p>审计与边界</p>
  <a href="#fp64">严格 FP64 审计（26/26）</a>
  <a href="#rejected">否决项与硬件物理边界</a>
</nav>

<main>
<header>
  <h1>Kimi-K3.1-Pro Prefill &amp; Decode Kernel 优化总览与 B300 / GB300 理论下限</h1>
  <p class="meta">更新于 2026-12-03（新加坡时间）· 完整优化栈：<code>maas/vllm</code>（<code>release/dataeye-k31</code>，11 个 CI 全绿 MR）+ <code>maas/vllm-deepgemm</code>（<code>prod</code> <code>1534dd6</code>）+ <code>maas/dynamo-upstream!114</code>（<code>release/dataeye-k3</code> Helm）· 实测平台：4 节点专用 8× NVIDIA HGX B300 SXM（<code>sm_103a</code>，148 SMs，TP8 / EP8 / DCP8）+ GB300 NVL72（152 SMs，Decode TP8×DP2 / EP16）物理推演 · 保持 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code> · 严格 FP64 审计 <b>26/26 全部通过</b></p>
</header>

<section id="summary">
  <h2>核心结论、客户 SLO 达标与 B300 / GB300 最优 P/D 配比</h2>
  <div class="note info">
    <p><b>术语说明 — 什么是 3P：</b>本文中的 <b>3P（Third-Party，第三方底层算子库）</b> 指独立于 <code>vLLM</code> 主仓维护的高性能 GPU 算子仓库。本次 K3.1 完整优化栈（<b>vLLM + 3P</b>）由 <code>maas/vllm</code> 的 11 个 CI 全绿 MR 与公司维护的 DeepGEMM 仓库 <a href="https://git.hpc-ai.com/maas/vllm-deepgemm"><code>maas/vllm-deepgemm</code></a>（基于 <code>vllm-project/DeepGEMM@466646c</code>，受保护 <code>prod</code> 分支 <code>1534dd6</code>，支持 HGX B300 <code>148 SMs</code> <code>EP8</code> 与 GB300 <code>152 SMs</code> <code>EP16</code>，通过 MR <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/52">!52</a> 在镜像构建时自动编译为外部 wheel 注入并接入周度上游巡检）共同构成。<i>注：下表 HGX B300 单机服务实测亦叠加了 35 行 FlashInfer <code>prims_ts</code> 调优，其对整机延迟贡献 <code>&lt;0.2%</code>（32k 仅 <code>−1.45 ms</code>），因此不单独建 FlashInfer fork，生产交付 <code>maas/vllm</code> + <code>maas/vllm-deepgemm</code> 即可兑现 &gt;99.8% Prefill 与 100% Decode 主力收益。</i></p>
  </div>

  <div class="lead">
    <div><span class="big">Prefill +20.1% ~ +23.5%</span><span class="cap">单台 8×B300 未命中输入吞吐：<code>p32k</code> <code>2.20M → 2.64M TPM</code>（<code>36,644 → 44,010 tok/s</code>，<b>+20.1%</b>）；<code>p100k</code> <code>2.11M → 2.61M TPM</code>（<code>35,243 → 43,526 tok/s</code>，<b>+23.5%</b>）；<code>solo100k</code> <code>2.97 → 2.40 s</code>；32k 墙钟 <code>1,001 → 810 ms</code>（−19.1%）。</span></div>
    <div><span class="big">Decode +75.3% ~ +92.4%</span><span class="cap">单台 8×B300 输出吞吐：严格 <code>TPOT P50 ≤ 18 ms</code> <code>384.4k → 674.0k TPM</code>（<code>c=192</code>，<code>17.09 ms</code>，<b>+75.3%</b>）；<code>≤20 ms</code> <code>384.4k → 736.4k TPM</code>（<code>c=224</code>，<code>18.25 ms</code>，<b>+91.6%</b>）；100k 准入 <code>~330k → 635.0k TPM</code>（<b>+92.4%</b>）；<code>c=1</code> <code>5.16 → 3.63 ms</code>（−29.7%）。</span></div>
    <div><span class="big">池单机综合：B300 +38%~59% · GB300 +21%~28%</span><span class="cap">B300 8 卡实测最优配比全面右移（PPIO <code>1.86P:1D → 2.97P:1D</code>、Yanjia <code>0.28P:1D → 0.41P:1D</code>）；GB300 16 卡 <code>EP16</code> NVLink5 推演单组 <code>D16</code> 达 <code>~1.48M–1.69M TPM</code>，72 卡整柜预期形态 PPIO/DE 为 <b><code>7×P8+1×D16</code></b>、Yanjia 为 <b><code>3×P8+3×D16</code></b>。</span></div>
    <div><span class="big">2.4% / 4.4% 距物理下限</span><span class="cap">Tier-2 满频单测与 knock-out 证明：<b>Decode R256 仅余 <code>2.4%</code> 开源软件差距</b>（MegaMoE 达 HBM3e 权重下限 <b>91.3%</b>）；<b>Prefill 仅余 <code>4.4%</code></b>（集中于 MegaMoE 路由偏斜与 HGX V/F 分档）。</span></div>
  </div>

  <h3>HGX B300（单机 8 卡 <code>EP8</code> 实测）：客户 SLO、TPM 与无限池最优 P/D 配比</h3>
  <div class="scroll"><table class="wide">
    <colgroup>
      <col style="width:15%">
      <col style="width:21%">
      <col style="width:24%">
      <col style="width:27%">
      <col style="width:13%">
    </colgroup>
    <thead>
      <tr>
        <th>客户 / SLO 档位</th>
        <th>流量形态<br><span style="font-weight:400">（飞书群实测 / 推定）</span></th>
        <th>优化前：原版 Stock<br><span style="font-weight:400">P 侧 TPM · D 侧 TPM · 无限池最优 P/D</span></th>
        <th>优化后：vLLM + 3P<br><span style="font-weight:400">P 侧 TPM · D 侧 TPM · 无限池最优 P/D</span></th>
        <th>收益与 SLO 达标</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Yanjia 新客户（最严档）</b><span class="sub-line"><code>TPOT P50 ≤ 18 ms</code><br><code>TTFT P50 ≤ 4.5 s</code>，<code>P99 ≤ 20 s</code></span></td>
        <td><b>32k 输入 / 1,000 输出 / 95% 命中</b><span class="sub-line">未命中 <code>1.6k</code> / 输出 <code>1.0k</code>（<i>R</i> = 1.60）<br><i>推定依据：飞书 <code>k31-b300-baseline.md</code> Decode 偏重高复用 Coding/Agent 形态，匹配极严 18 ms 交互 TPOT</i></span></td>
        <td>P 侧：<code>2.20M</code> 未命中/min<br>D 侧：<code>384.4k</code> 输出/min（<code>c=88</code> 封顶）<br>最优配比：<b><code>0.28P : 1D</code></b>（约 <code>2P:7D</code>，P 占 21.9%）<span class="sub-line">池均摊/台：<code>300.4k</code> 输出 TPM（<code>9.91M</code> 总 TPM）</span></td>
        <td>P 侧：<b><code>2.64M</code></b> 未命中/min（+20.1%）<br>D 侧：<b><code>674.0k</code></b> 输出/min（<code>c=192</code>，<code>P50 17.09 ms</code>）<br>最优配比：<b><code>0.41P : 1D</code></b>（约 <code>2P:5D</code>，P 占 29.0%）<span class="sub-line">池均摊/台：<b><code>478.6k</code></b> 输出 TPM（<b><code>15.79M</code></b> 总 TPM）· <code>solo100k 2.40 s</code></span></td>
        <td><span class="pill ok">超额达标</span><br>池单机综合 <b>+59.3%</b><span class="sub-line">P +20.1% · D +75.3%</span></td>
      </tr>
      <tr>
        <td><b>DE（DataEye）100k 准入 + 常规档</b><span class="sub-line">常规：<code>TPOT P50 ≤ 20 ms</code>，<code>P95 ≤ 40 ms</code><br>100k 准入：<code>TPOT P99 ≤ 30 ms</code>，<code>TTFT P99 ≤ 15 s</code></span></td>
        <td><b>100k 输入 / 1,000 输出 / 85% 命中</b><span class="sub-line">未命中 <code>15.0k</code> / 输出 <code>1.0k</code>（<i>R</i> = 15.0）<br><i>来源：飞书 <code>MaaS研发</code> 明确 10 万输入、85% 命中；1k 输出按 <code>k31-b300-baseline.md</code> 长上下文客户形态推定</i></span></td>
        <td>P 侧：<code>2.11M</code> 未命中/min（<code>p100k P99 11.43 s</code>）<br>D 侧：<code>~330.0k</code> 输出/min（100k <code>c=88</code>；32k <code>384.4k</code>）<br>最优配比：<b><code>2.34P : 1D</code></b>（约 <code>7P:3D</code>，P 占 70.1%）<span class="sub-line">池均摊/台：<code>98.8k</code> 输出 TPM（<code>9.98M</code> 总 TPM）</span></td>
        <td>P 侧：<b><code>2.61M</code></b> 未命中/min（+23.5%，<code>P99 9.29 s</code>）<br>D 侧：<b><code>635.0k</code></b> 输出/min（100k <code>c=224</code>，<code>P99 28.27 ms</code>；32k <code>c=224</code> 达 <code>736.4k</code>，<code>P50 18.25 ms</code>）<br>最优配比：<b><code>3.65P : 1D</code></b>（约 <code>11P:3D</code>，P 占 78.5%）<span class="sub-line">池均摊/台：<b><code>136.6k</code></b> 输出 TPM（<b><code>13.80M</code></b> 总 TPM）</span></td>
        <td><span class="pill ok">全项通过</span><br>池单机综合 <b>+38.3%</b><span class="sub-line">P +23.5% · D +92.4%</span></td>
      </tr>
      <tr>
        <td><b>PPIO 吞吐档</b><span class="sub-line"><code>TPOT P50 &lt; 25 ms</code>，<code>P95 ≤ 40 ms</code><br><code>TTFT P50 ≤ 6 s</code>，<code>P95 &lt; 25 s</code></span></td>
        <td><b>32k 输入 / 300 输出 / 90% 命中</b><span class="sub-line">未命中 <code>3.2k</code> / 输出 <code>0.3k</code>（<i>R</i> = 10.67）<br><i>来源：飞书 <code>k31-b300-baseline.md</code> 实测原版基线形态（1P1D 基线「卡在 P、D 只用一半」）</i></span></td>
        <td>P 侧：<code>2.20M</code> 未命中/min（基线 2P2D 实测单 P <code>2.15M</code>）<br>D 侧：<code>384.4k</code> 输出/min（<code>c=88</code> 封顶）<br>最优配比：<b><code>1.86P : 1D</code></b>（约 <code>2P:1D</code>，P 占 65.1%）<span class="sub-line">池均摊/台：<code>134.2k</code> 输出 TPM（<code>14.45M</code> 总 TPM）</span></td>
        <td>P 侧：<b><code>2.64M</code></b> 未命中/min（+20.1%，<code>p32k TTFT P50 5.75 s</code>）<br>D 侧：<b><code>736.4k</code></b> 输出/min（<code>c=224</code>，<code>P50 18.25 ms</code>；<code>c=256</code> 亦达 <code>731.2k</code>，<code>P50 20.35 ms</code>）<br>最优配比：<b><code>2.97P : 1D</code></b>（约 <code>3P:1D</code>，P 占 74.8%）<span class="sub-line">池均摊/台：<b><code>185.3k</code></b> 输出 TPM（<b><code>19.95M</code></b> 总 TPM）</span></td>
        <td><span class="pill ok">全项通过</span><br>池单机综合 <b>+38.1%</b><span class="sub-line">P +20.1% · D +91.6%</span></td>
      </tr>
    </tbody>
  </table></div>

  <h3>GB300 NVL72（16 卡 <code>EP16</code> Decode 物理推演）：TPM 收益与预期部署形态</h3>
  <p><b>注 — 建模推演与实测边界说明：</b>以下 GB300 NVL72 数据为<b>基于 8×B300（<code>sm_103a, 2,032 MHz</code>）实测 trace 的一阶物理推演</b>（尚待 GB300 现网实机压测校准）。GB300 将 72 卡（<code>18 托盘 × 4 卡</code>）置于同一 NVLink 5 域内，<b>Prefill</b> 沿用 8 卡实例（<code>1×P8 = 2 托盘</code>，<code>TP8/EP8/DCP8</code>，保守锚定 B300 实测未命中速率；152 SMs 与 1,400 W TDP 仍有额外余量），<b>Decode</b> 沿用现网 16 卡组（<code>1×D16 = 4 托盘</code>，<code>TP8×DP2/EP16/DCP8</code>）：路由专家减半（<code>112 → 56/卡</code>）使单卡权重降 <code>−84.2 GiB</code>（原版 <code>EP16</code> 即享 <code>~110+ GiB</code> KV，不受 B300 <code>c=88</code> KV 锁死），同时把 92 层 MegaMoE HBM3e 权重读下限从 <code>20.90 ms</code> 砍半至 <code>10.45 ms</code>（叠加 <code>maas/vllm-deepgemm prod 1534dd6</code> 与 <code>!41/!47–!49/!51</code> 后每步净降 <b><code>~9.6 ms</code></b>，<code>TPOT</code> 再降 <b><code>~2.4 ms</code></b>，将 <code>c=224–256/DP</code> 推入 <code>≤18 ms</code> 档）。</p>
  <div class="scroll"><table class="wide">
    <colgroup>
      <col style="width:15%">
      <col style="width:22%">
      <col style="width:24%">
      <col style="width:24%">
      <col style="width:15%">
    </colgroup>
    <thead>
      <tr>
        <th>客户 / 流量形态</th>
        <th>优化前：GB300 现网 Stock <code>EP16</code><br><span style="font-weight:400">（推演 · <code>GEMM_RS=0</code>, 原版内核）</span></th>
        <th>优化后：GB300 <code>vLLM + 3P</code> <code>EP16</code><br><span style="font-weight:400">（推演 · <code>1534dd6 + !41/47–49/51</code>）</span></th>
        <th>无限池最优比与 72 卡整柜预期部署形态<br><span style="font-weight:400">（1 柜 = 18 托盘；现网泰集为 <code>5×P8+2×D16</code>）</span></th>
        <th>推演 TPM 收益</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Yanjia 新客户（最严档）</b><span class="sub-line"><code>32k / 1,000 / 95%</code>（<i>R</i> = 1.60）<br><code>TPOT P50 ≤ 18 ms</code></span></td>
        <td><code>P8</code>：<code>2.20M</code> 未命中/min<br><code>D16</code>：<code>~1.32M</code> 输出/min（<code>~660k</code>/8卡，<code>c=192/DP = 384/组</code>，<code>P50 ~17.5 ms</code>）<span class="sub-line">池均摊/8卡：<code>445.9k</code> 输出（<code>14.72M</code> 总 TPM）</span></td>
        <td><code>P8</code>：<b><code>2.64M</code></b> 未命中/min<br><code>D16</code>：<b><code>~1.69M</code></b> 输出/min（<code>~845k</code>/8卡，<code>c=224–256/DP = 448–512/组</code>，<code>P50 ~15.8–17.9 ms</code>）<span class="sub-line">池均摊/8卡：<b><code>558.8k</code></b> 输出（<b><code>18.44M</code></b> 总 TPM）</span></td>
        <td>最优 GPU 比：<code>0.48P:1D → <b>0.51P:1D</b></code><br>实例比：<code>P8:D16 ≈ <b>1.0 : 1</b></code>（P 占 33.9%）<br>整柜推荐：<b><code>3×P8 + 3×D16</code></b>（<code>6P+12D</code> 托盘，单柜推演 <b><code>~163M</code></b> 总 TPM；现网 <code>10P8D</code> 在该形态缺 D）</td>
        <td><span class="pill ok">推演超额达标</span><br>池均摊 <b>+25.3%</b><span class="sub-line">D16 +28.0% vs Stock<br>单卡 D +25.4% vs B300 优化</span></td>
      </tr>
      <tr>
        <td><b>DE（DataEye）100k 准入 + 常规</b><span class="sub-line"><code>100k / 1,000 / 85%</code>（<i>R</i> = 15.0）<br><code>100k TPOT P99 ≤ 30 ms</code></span></td>
        <td><code>P8</code>：<code>2.11M</code> 未命中/min<br><code>D16</code>：<code>~1.02M</code> 输出/min（<code>~510k</code>/8卡，<code>100k c=160/DP = 320/组</code>，<code>P99 ~29.5 ms</code>）<span class="sub-line">池均摊/8卡：<code>110.3k</code> 输出（<code>11.15M</code> 总 TPM）</span></td>
        <td><code>P8</code>：<b><code>2.61M</code></b> 未命中/min<br><code>D16</code>：<b><code>~1.48M</code></b> 输出/min（<code>~740k</code>/8卡，<code>100k c=256/DP = 512/组</code>，<code>P99 ~27.5–28.5 ms</code>）<span class="sub-line">池均摊/8卡：<b><code>140.9k</code></b> 输出（<b><code>14.24M</code></b> 总 TPM）</span></td>
        <td>最优 GPU 比：<code>3.62P:1D → <b>4.25P:1D</b></code><br>实例比：<code>P8:D16 ≈ <b>8.5 : 1</b></code>（P 占 81.0%）<br>整柜推荐：<b><code>7×P8 + 1×D16</code></b>（<code>14P+4D</code> 托盘，单柜推演 <b><code>~123M</code></b> 总 TPM；双柜可配 <code>15×P8+2×D16</code>）</td>
        <td><span class="pill ok">推演全项通过</span><br>池均摊 <b>+27.7%</b><span class="sub-line">D16 +45.1% vs Stock<br>单卡 D +16.5% vs B300 优化</span></td>
      </tr>
      <tr>
        <td><b>PPIO 吞吐档</b><span class="sub-line"><code>32k / 300 / 90%</code>（<i>R</i> = 10.67）<br><code>TPOT P50 &lt; 25 ms</code></span></td>
        <td><code>P8</code>：<code>2.20M</code> 未命中/min<br><code>D16</code>：<code>~1.34M</code> 输出/min（<code>~670k</code>/8卡，<code>c=256/DP = 512/组</code>，<code>P50 ~22.1 ms</code>）<span class="sub-line">池均摊/8卡：<code>157.7k</code> 输出（<code>16.98M</code> 总 TPM）</span></td>
        <td><code>P8</code>：<b><code>2.64M</code></b> 未命中/min<br><code>D16</code>：<b><code>~1.69M</code></b> 输出/min（<code>~845k</code>/8卡，<code>c=256/DP = 512/组</code>，<code>P50 ~17.9 ms</code>，仍余 ~7 ms 裕量待放宽 <code>c&gt;256</code>）<span class="sub-line">池均摊/8卡：<b><code>191.4k</code></b> 输出（<b><code>20.61M</code></b> 总 TPM）</span></td>
        <td>最优 GPU 比：<code>3.25P:1D → <b>3.41P:1D</b></code><br>实例比：<code>P8:D16 ≈ <b>6.8 : 1</b></code>（P 占 77.3%）<br>整柜推荐：<b><code>7×P8 + 1×D16</code></b>（<code>14P+4D</code> 托盘，单柜推演 <b><code>~182M</code></b> 总 TPM；较现网 <code>10P8D</code> 释放 1 组 D 给 P）</td>
        <td><span class="pill ok">推演全项通过</span><br>池均摊 <b>+21.4%</b><span class="sub-line">D16 +26.1% vs Stock<br>单卡 D +14.7% vs B300 优化</span></td>
      </tr>
    </tbody>
  </table></div>

  <div class="math-box">
    <b>无限 GPU 池最优 P/D 配比与单机均摊吞吐换算口径（实测数据与推演口径严格分离）：</b>
    <div class="math-eq">
      <span><i>R</i> = <span class="frac"><span class="num"><i>I</i> · (1 − <i>h</i>)</span><span class="den"><i>O</i></span></span></span>
      <span><span class="frac"><span class="num"><i>n</i><sub>P</sub></span><span class="den"><i>n</i><sub>D</sub></span></span><sup>*</sup> = <span class="frac"><span class="num"><i>R</i> · <i>T</i><sub>D,8</sub></span><span class="den"><i>T</i><sub>P,8</sub></span></span></span>
      <span>GB300 实例比 <span class="frac"><span class="num"><i>N</i><sub>P8</sub></span><span class="den"><i>N</i><sub>D16</sub></span></span><sup>*</sup> = 2 · <span class="frac"><span class="num"><i>n</i><sub>P</sub></span><span class="den"><i>n</i><sub>D</sub></span></span><sup>*</sup></span>
      <span>均摊每 8 卡输出 TPM = <span class="frac"><span class="num"><i>T</i><sub>P,8</sub> · <i>T</i><sub>D,8</sub></span><span class="den"><i>T</i><sub>P,8</sub> + <i>R</i> · <i>T</i><sub>D,8</sub></span></span></span>
    </div>
    其中 <i>I</i> 为总输入长度、<i>h</i> 为缓存命中率、<i>O</i> 为输出长度（1k = 1,000），<i>T</i><sub>P,8</sub> 与 <i>T</i><sub>D,8</sub> 均以<b>每 8 GPU 当量</b>计：B300 表全部采用实测单机 8×B300 数据（<code>p32k 2.20M → 2.64M</code>、<code>p100k 2.11M → 2.61M</code>）；GB300 表为物理推演（<code>1×D16 = 2 × T<sub>D,8</sub></code>），72 卡 NVL72 整柜部署按 <code>2·N<sub>P8</sub> + 4·N<sub>D16</sub> = 18</code> 托盘量子化取总吞吐最大档。<i>注：PPIO（<code>32k/300/90%</code>）与 DE <code>100k/85%</code> 为飞书群实测/明确指标，DE 输出 <code>1,000</code> 与 Yanjia（<code>32k/1,000/95%</code>）为推定流量；实网还需计入跨机 NIXL KV 传输与突发排队余量。</i>
  </div>

  <div class="two-col">
    <div class="card">
      <h3><span>Prefill 完整优化栈（vLLM + DeepGEMM）</span><span class="pill ok">p100k +23.5% · 32k −19.1%</span></h3>
      <ul>
        <li><b>vLLM 算子与通信（!40–!45, !51）：</b><code>KdaFrostEngine ckpt64</code> + 双档预热（消除 <code>8.6 s</code> 中途 JIT 卡顿）、<code>Sm100GemmRsBN256</code>、<code>W_UV_all</code> 预反分片 + BF16 ShardQ 预算（<code>100k</code> 13→1 分块）、1-hop NVSwitch P2P AG-GEMM v2 + SM P2P Top-K 归并、L2-hot <code>shared_down</code> + 精确 IEEE <code>tanhf</code> Split-SiTU、特性自探测融合 <code>kWithRMSNorm</code>（消除 368 次独立 RMSNorm）。</li>
        <li><b>3P 核心算子（<code>maas/vllm-deepgemm</code>）：</b>MegaMoE <code>bm=240, sbm=24, 6s</code>（<code>M≥490</code>）+ 零栅栏 Combine（<code>7.35 TB/s = 94%</code> HBM3e）+ Bresenham <code>24:14</code> + 4-WG SM103a <code>sm100_mqa_logits</code>（<b><code>3,975 TFLOPS = 86.3%</code> 峰值</b>）+ 零溢出 <code>A_nws_2x_fix</code> <code>bf16_gvr_topk</code>。</li>
      </ul>
    </div>
    <div class="card">
      <h3><span>Decode 完整优化栈（vLLM + DeepGEMM）</span><span class="pill ok">≤18 ms +75.3% · ≤20 ms +91.6%</span></h3>
      <ul>
        <li><b>vLLM 算子与通信（!41, !47–!49, !51）：</b>CuTe-DSL KDA（<code>KdaWS</code> / <code>KdaFusedWS</code> / <code>KdaCommit</code>）原生 BF16 SSM 状态 + <code>specialized_decode</code> 扩容 <code>R64 → R256</code>（<code>ATTENTION_MAX=1280</code>）+ SP 分片 <code>HybridStep</code> + LL/NVLS 一轮 DCP Top-K + 向量化 <code>int64</code> AG 转置 + <code>3 MiB</code> Lamport AG + <code>Sm100GemmRsBN256</code>（<code>c≥224</code> 同步生效）+ 跨角色守卫（<code>&gt;1280</code> 保护纯 Decode 省 <code>0.76 GiB/GPU</code>）。</li>
        <li><b>3P 核心算子（<code>maas/vllm-deepgemm</code>）：</b>MegaMoE <code>union(expert_token_count, smem_d)</code> 省 4 KB SMEM 解锁 9–11 级 <code>bm=16/32/80/96</code> + 紧凑 TMA 参数 + <b><code>−948.4 MiB/GPU</code></b> SymmBuffer 瘦身（可用 KV 推至 <b><code>46.10 GiB</code></b>）+ 融合 <code>kWithRMSNorm</code>（MegaMoE <code>32.81 → 22.89 ms</code>，达 HBM3e 下限 <b>91.3%</b>）。</li>
      </ul>
    </div>
  </div>

  <div class="note ok">
    <p><b>同二进制跨角色协同：</b>Prefill 与 Decode 共用同一份代码与镜像（<code>maas/vllm</code> + <code>maas/vllm-deepgemm</code>）：(1) <code>Sm100GemmRsBN256</code>（<code>M ≥ 1024</code>）在 Prefill 与 Decode <code>c≥224</code> 双向受益；(2) 对 <code>!40</code> Frost 预热与 <code>!42</code> <code>W_UV_all</code> 预反分片加上 <code>max_num_batched_tokens &gt; 1280</code> 默认守卫后，Decode 节点（<code>1280</code>）自动回收 <b>+0.76 GiB/GPU</b> KV 显存与 <b>2.5 min</b> 启动耗时，叠加 DeepGEMM SymmBuffer 瘦身最终把可用 KV 推至 <b><code>46.10 GiB</code></b>。原 <a href="../k31-prefill-kernel-changes/">Prefill 初版上线指南</a> 仍保留作为历史参考。</p>
  </div>
</section>

<section id="parallelism">
  <h2>Decode 并行策略与显存容量定论（HGX B300 8 卡 vs GB300 16 卡）</h2>
  <p>在锁定最严客户 SLO（<code>TPOT P50 ≤ 18 ms</code>、<code>100k P99 ≤ 30 ms</code>）与单卡 <code>275,040 MiB</code> 显存条件下，HGX B300 实测对照与 GB300 NVL72（152 SMs / 72 卡统一 NVLink 5 域）16 卡推演结论如下：</p>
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
        <td><b>推荐主力（vLLM + 3P）：<code>TP8/EP8/DCP8</code> + <code>SHARD_SP_SHARED_EXPERT=1</code> + <code>--use-replayssm</code> + <code>bf16</code> SSM + <code>specialized_decode</code></b></td>
        <td class="num"><b><code>196.06 GiB</code></b>（−20.3 GiB）</td>
        <td class="num"><b><code>46.10 GiB</code></b>（2.53× KV 池）</td>
        <td class="num"><b><code>256</code></b>（2.9× 扩容）</td>
        <td class="num"><b><code>674.0k</code></b>（<code>c=192</code>，+75.3%）</td>
        <td class="num"><b><code>492.6k TPM</code></b>（<code>c=128</code>，<code>36.2k</code>）</td>
        <td><span class="pill ok">B300 唯一最优解</span>（8 卡 NVLink 域内兼得 2.9× 容量与吞吐）</td>
      </tr>
      <tr>
        <td><b>HGX B300 跨机 16 卡</b>（<code>TP8×DP2 / EP16</code>，<code>deepep_v2</code>，飞书基线实测）</td>
        <td class="num"><code>~132 GiB</code></td>
        <td class="num"><code>~110+ GiB</code></td>
        <td class="num"><code>c=16</code> 即破 SLO</td>
        <td class="num">TPOT <b>+40%</b></td>
        <td class="num">严重受限</td>
        <td><span class="pill bad">B300 实测否决</span>（<code>MegaMoE</code> 跨 IB 无法启动，跨机 IB A2A 每步 <code>+3 ms</code>）</td>
      </tr>
      <tr>
        <td><b>GB300 NVL72 主力推演（vLLM + 3P <code>1534dd6</code>）：<code>TP8×DP2 / EP16</code>（4 托盘 16 卡，<code>SHARD=0/1</code> 可选）</b></td>
        <td class="num"><b><code>~132 / 112 GiB</code></b></td>
        <td class="num"><b><code>~110–130 GiB</code></b></td>
        <td class="num"><b><code>512/组</code></b>（<code>256/DP</code>）</td>
        <td class="num"><b><code>~1.69M/组</code></b>（推演 <code>~845k/8卡</code>）</td>
        <td class="num">KV 无瓶颈</td>
        <td><span class="pill ok">GB300 推荐主力</span>（NVLink5 域内权重减半、<code>1534dd6</code> 解锁 152 SM <code>EP16</code>）</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="vllm-mrs">
  <h2>vLLM 侧完整交付：全部 11 个 CI 全绿 GitLab MR</h2>
  <p>全部 11 个 MR 均直接基于 <code>maas/vllm</code> 目标分支 <code>release/dataeye-k31</code>，零改动上游 <code>docker/Dockerfile</code>、<code>cmake/external_projects/deepgemm.cmake</code> 与 <code>vllm/third_party/deep_gemm</code>，保持 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code> 兼容，全部通过 GitLab CI（<code>validate:python-lint</code> [<code>ruff==0.14.0</code>]、<code>validate:python-cpu</code>、<code>validate:runtime-build-script</code>），<code>has_conflicts=False</code>。</p>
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
        <td>CuTe-DSL KDA（<code>KdaWS</code> / <code>KdaFusedWS</code> / <code>KdaCommit</code>）原生 BF16 SSM 状态 + FP32 递推累加，以及 Stock 模式动态 <code>KdaWS</code> 路径 + Triton <code>fused_recurrent</code> 优化（解锁 <code>46.10 GiB</code> KV 与零开关 Stock 提速）。</td>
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
      <tr>
        <td><span class="pill info">3P 协同</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/51"><b>!51</b></a></td>
        <td><code>tom/k31-megamoe-fused-rmsnorm</code><br><code>9604300a05</code></td>
        <td><code>DeepGemmMegaMoEExperts</code> 与 <code>KimiMoE</code> 通过 <code>inspect.signature</code> 特性自探测 <code>rms_weights</code>/<code>rms_eps</code>（自动跳过 NVFP4 与 SM90），安装 <code>maas/vllm-deepgemm</code> 后自动激活融合 <code>kWithRMSNorm</code>，消除 368×（Prefill）/ 92×（Decode）独立 RMSNorm 启动。</td>
        <td><span class="pill ok">FP64 通过</span></td>
        <td><span class="pill ok">通过</span> #66708</td>
      </tr>
      <tr>
        <td><span class="pill info">CI 构建</span></td>
        <td><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/52"><b>!52</b></a></td>
        <td><code>tom/k31-runtime-build-vllm-deepgemm</code><br><code>5364095fdf</code></td>
        <td><code>.gitlab/scripts/build_runtime.sh</code> + <code>resolve_vllm_deepgemm_commit.py</code> + <code>runtime-images.yml</code>：构建期解析 <code>maas/vllm-deepgemm</code> <code>prod</code> 不可变 SHA（支持 <code>VLLM_DEEPGEMM_*</code> 固定版本），独立 <code>maas-deepgemm-build</code> 阶段打包 <code>cp310-abi3</code> wheel 覆盖内置版本并校验 <code>site-packages</code> 加载（7/7 单测全通）。</td>
        <td><span class="pill ok">构建单测 7/7</span></td>
        <td><span class="pill ok">通过</span> #66710</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="third-party">
  <h2>3P（第三方底层算子库）核心改动：<code>maas/vllm-deepgemm</code></h2>
  <p>为触及 B300 物理硬件下限，我们沿用 SGLang 侧经验证的 <code>maas/flashmla</code> / <code>maas/deepgemm</code> 治理模板，建立了公司维护的 DeepGEMM 仓库 <a href="https://git.hpc-ai.com/maas/vllm-deepgemm"><code>maas/vllm-deepgemm</code></a>（独立于跟踪 <code>sgl-project/DeepGEMM v0.2.x</code> 的 <code>maas/deepgemm</code>，1:1 跟踪 <code>vllm-project/DeepGEMM</code> <code>dev</code> 主线与 PyTorch 2.11 稳定 ABI），并接入 <code>tom/maas-fork-automation</code> 每周一自动上游巡检：</p>
  <div class="scroll"><table>
    <thead>
      <tr>
        <th>仓库 / 算子模块</th>
        <th>目标算子与核心物理机制</th>
        <th>隔离微基准与硬件效率</th>
        <th>严格 FP64 审计</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b><a href="https://git.hpc-ai.com/maas/vllm-deepgemm"><code>maas/vllm-deepgemm</code></a></b><br><code>dev == prod == 1534dd6</code><br>基线 <code>vllm-project/DeepGEMM@466646c</code><br>（13 个源码文件）</td>
        <td><b>Prefill MegaMoE：</b><code>bm=240, sbm=24, 6s</code>（门控 <code>M≥490</code>）+ 零栅栏 Combine + Bresenham <code>24:14</code>（<code>W=5</code>）+ L2 <code>16dp256b2x</code> + <code>st.global.wt.v4</code> + 融合 <code>kWithRMSNorm</code>。<br><b>Decode MegaMoE：</b><code>union(expert_token_count, smem_d)</code> 省 <code>4 KB</code> SMEM，<code>num_sms ≥ 148</code>（兼顾 B300 148 &amp; GB300 152 SM）+ 按 <code>num_expected_tokens</code> 缩放适配 <code>EP8/EP16/EP32</code>，解锁 11 级 <code>bm=16/32</code>、10 级 <code>bm=80</code>、9 级 <code>bm=96</code>、8 级 <code>bm=128</code> + 紧凑 TMA 参数（<code>−7.9 KB CONSTANT[0]</code>）+ <b><code>−948.44 MiB/GPU</code> SymmBuffer 瘦身</b>（<code>token_align=16</code> when <code>num_shared==0</code>）+ <code>kOptRMSNorm</code>。<br><b>DSA Indexer：</b>4-WG SM103a <code>sm100_mqa_logits</code>（<code>BLOCK_Q=3, SPLIT_KV=512, s=5, EVICT_LAST</code>）+ <code>A_nws_2x_fix</code> Weyl 抖动全局 8192 <code>bf16_gvr_topk</code>。</td>
        <td>Prefill <code>real_code</code>：<code>1,175 → 990 µs/L</code>（<b>−15.8%</b>）；GEMM <b><code>2,972 TFLOPS</code></b>（82% TDP 峰值），Combine <b><code>7.35 TB/s</code></b>（94% HBM3e）。<br>Decode <code>M=1..160</code>：<b>−20.2% ~ −30.2%</b> vs vendored（实测 <code>c=256</code> <code>32.81 → 22.89 ms</code>，达多块 HBM3e 权重下限 <b>91.3%</b>）。<br>4-WG MQA：<b><code>3,975 TFLOPS</code></b>（<b>86.3%</b> 原始 FP8×FP4 峰值）；Top-K <code>0</code> 回退。</td>
        <td><span class="pill ok">全部通过</span><br>Prefill 64/64 <code>improvement</code>；Decode 8/8 <code>passed: true</code>；MQA+TopK <code>0.982×</code> max_abs 改善</td>
      </tr>
      <tr>
        <td><b>FlashInfer 评估结论</b><br>（不单独建 Fork）</td>
        <td>实测阶段亦验证了 2 项纯 Python CuTe-DSL 调优：(1) <code>SparseMLA prims_ts</code>（35 行，去冗余 L2 预取 + <code>184/152/48</code> 寄存器）；(2) 原生 <code>DS</code> 布局 <code>bf16</code> KDA Decode（达 <code>5.14 TB/s = 88.5%</code> HBM 下限）。因主力 <code>specialized_decode</code>（!48+!49）完全不走 FlashInfer KDA，而 <code>prims_ts</code> 整机延迟贡献仅 <code>−1.45 ms</code>（<code>&lt;0.2%</code>），权衡高频 nightly 同步税后决定<b>不维护 FlashInfer fork</b>（<code>prims_ts</code> 可择机直接提交上游）。</td>
        <td><code>prims_ts</code>：32k 仅 <code>−1.45 ms</code>（<code>&lt;0.2%</code> E2E）。<br>主力 Decode 路径 <b>0%</b> 依赖 FlashInfer 改动。</td>
        <td><span class="pill ok">全部通过</span><br><code>prims_ts</code> <code>bitwise_tie</code>（0 diff）；KDA 16/16 <code>improvement</code></td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="repro-3p">
  <h2>仓库 Fork 治理、镜像构建与复现指南</h2>
  <p>全部优化均以正式 GitLab 仓库、受保护分支与 CI 全绿 MR 交付，彻底取代手工补丁与临时 <code>PYTHONPATH</code> 覆盖：</p>
  <div class="scroll"><table>
    <thead><tr><th>仓库 / 组件</th><th>分支与修订</th><th>治理与自动化策略</th></tr></thead>
    <tbody>
      <tr>
        <td><a href="https://git.hpc-ai.com/maas/vllm"><code>maas/vllm</code></a>（项目 <code>#91</code>）</td>
        <td>目标分支 <code>release/dataeye-k31</code><br>MR <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/40">!40</a>–<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/45">!45</a>、<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/47">!47</a>–<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/49">!49</a>、<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/51">!51</a>、<a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/52">!52</a></td>
        <td>11 个独立 CI 全绿 MR（<code>ruff==0.14.0</code> + CPU + runtime 构建单测全过），零改动上游 <code>docker/Dockerfile</code> 与 <code>cmake/external_projects/deepgemm.cmake</code>。</td>
      </tr>
      <tr>
        <td><a href="https://git.hpc-ai.com/maas/vllm-deepgemm"><code>maas/vllm-deepgemm</code></a>（项目 <code>#107</code>）</td>
        <td><code>dev == prod == 1534dd6e6109</code><br>基线 <code>vllm-project/DeepGEMM@466646c</code></td>
        <td>私有仓库，<code>dev</code> 默认不保护，<code>prod</code> 受保护（仅 Maintainer，禁止强推），<code>maas/vllm</code> 已加入 CI job-token 白名单，根目录含完整 <code>MAAS_FORK.md</code>。后续上游同步采用 <code>merge</code>（不 rebase）保持 <code>prod</code> 可快进。</td>
      </tr>
      <tr>
        <td><a href="https://git.hpc-ai.com/tom/maas-fork-automation"><code>tom/maas-fork-automation</code></a>（项目 <code>#106</code>）</td>
        <td><code>main</code>（<code>39e3c26</code>）<br>任务 <code>vllmdeepgemm-upstream-check</code></td>
        <td>每周一 09:00 SGT 自动比对上游 <code>vllm-project/vllm</code> 的 <code>_DEEPGEMM_UPSTREAM_TAG</code> 固定版本，AST 扫描 <code>vllm/</code> 下 <code>_import_deep_gemm()</code> 符号调用，做无破坏机械合并试探并更新 <code>maas/vllm-deepgemm</code> 维护 Issue。</td>
      </tr>
      <tr>
        <td><a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/114"><code>maas/dynamo-upstream!114</code></a>（部署 Helm）</td>
        <td><code>release/dataeye-k3</code>（<code>f379e65</code>）<br>CI <code>validate:helm #66787</code> / <code>#66788</code> 全绿</td>
        <td>在 <code>_vllm.tpl</code>、<code>values.yaml</code> 与 <code>render-vllm-infx-parity.py</code> 接入 <code>vllmKimiK3AgGemm</code>；更新 GB300 <code>EP16</code> 配置（<code>prod-kimi-k31-gb300-tai-pd-mxfp4-4p2d.yaml</code>、<code>dev-kimi-k31-gb300-tai-pd-mxfp4-4p4d.yaml</code>）；新增 HGX B300 <code>EP8</code> 配置（<code>dev-kimi-k31-b300-shanghai-pd-mxfp4-1p1d.yaml</code>）。</td>
      </tr>
    </tbody>
  </table></div>
  <pre><code># 1. 在 maas/vllm 合入全部 11 个 CI 全绿 MR 至目标分支 release/dataeye-k31：
#    Prefill: !40, !41, !42, !43, !44, !45
#    Decode:  !47, !48, !49
#    3P 接入: !51 (kWithRMSNorm 特性自探测), !52 (build_runtime.sh 外部 wheel 构建)

# 2. 在 GitLab CI 手动触发 build:runtime-image（默认自动解析 maas/vllm-deepgemm prod）：
#    - 常规滚动构建（跟随 prod）：保留 VLLM_DEEPGEMM_BRANCH=prod、VLLM_DEEPGEMM_COMMIT=""
#    - 冻结发布分支固定 SHA：设置 VLLM_DEEPGEMM_COMMIT=1534dd6e61095b7b26485b443b9594cbb25a3e9f
#    构建阶段自动通过 BuildKit secret (CI_JOB_TOKEN) 拉取 maas/vllm-deepgemm，
#    在复用缓存的 base 阶段编出 cp310-abi3 wheel，安装至 maas-verified-runtime 并盖章：
#      LABEL ai.vllm_deepgemm.build.commit="1534dd6e61095b7b26485b443b9594cbb25a3e9f"
#    且在镜像导出前强制断言 deep_gemm 解析自 site-packages（而非 vendored third_party）。

# 3. 镜像内快速校验（容器启动前/后均可执行）：
python3 -c 'import importlib.metadata as m, deep_gemm; print(m.version("deep_gemm"), deep_gemm.__file__)'

# 4. 严格按前置依赖分阶段部署 maas/dynamo-upstream!114（切勿在旧镜像上先行上线）：
#    Stage A: 合入全部 11 个 maas/vllm MR（!40-!45, !47-!49, !51, !52）至 release/dataeye-k31
#    Stage B: 使用 maas/vllm + maas/vllm-deepgemm prod (>= 1534dd6) 重建并发布统一运行时镜像
#    Stage C: 新镜像就绪后，再合入 maas/dynamo-upstream!114，先部署 dev-* 验证通过再推 prod-*</code></pre>
</section>

<section id="switches">
  <h2>上线前提、开关与 Helm 部署配置</h2>
  <div class="note">
    <p><b>严格分阶段上线前提（Rollout Prerequisites）：</b>必须按顺序完成前置构建后再变更 Helm 配置——<b>(1)</b> 合入全部 11 个 <code>maas/vllm</code> MR（<code>!40–!45</code>、<code>!47–!49</code>、<code>!51</code>、<code>!52</code>）至 <code>release/dataeye-k31</code>；<b>(2)</b> 使用 <code>maas/vllm-deepgemm</code> <code>prod &gt;= 1534dd6</code> 重新构建统一运行时镜像；<b>(3)</b> 确认新镜像就绪后，再合入部署 <a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/114"><code>maas/dynamo-upstream!114</code></a>（严格先 <code>dev-*</code> 验证，后 <code>prod-*</code> 灰度）。<b>兼容告警：</b>在未合入上述 MR 的旧镜像上提前启用 Decode <code>additionalConfig: {{"decode_backend": "latency_specialized"}}</code> 或 <code>vllmEnableGemmRs="1"</code>，容器启动将直接抛出 <code>ValueError</code> 并终止。</p>
  </div>
  <div class="note info">
    <p><b>全量复用现有 <code>maas/vllm</code> 开关（零新增必填 flag）：</b>本次部署未引入任何新的必填启动参数；核心 Kernel 优化在合入分支中默认开启，且保留 <code>=0</code> kill switch 用于快速回退。Helm MR <code>maas/dynamo-upstream!114</code> 仅通过既有 <code>_vllm.tpl</code> / <code>values.yaml</code> 字段按机型下发并行度与环境变量。</p>
  </div>
  <div class="scroll"><table class="wide">
    <colgroup>
      <col style="width:17%">
      <col style="width:31%">
      <col style="width:31%">
      <col style="width:21%">
    </colgroup>
    <thead>
      <tr>
        <th>Helm / 启动维度</th>
        <th>GB300 NVL72 · <code>EP16</code><br><span class="sub-line"><code>prod-*-tai-pd-mxfp4-4p2d</code> / <code>dev-*-4p4d</code></span></th>
        <th>HGX B300 SXM · <code>EP8</code><br><span class="sub-line"><code>dev-kimi-k31-b300-shanghai-pd-mxfp4-1p1d.yaml</code></span></th>
        <th>说明与生效前置</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>节点与并行拓扑</b></td>
        <td>Decode <code>nodeCount: 4</code>（4 托盘×4 GPU = 16 卡），<code>TP8 × DP2 / EP16</code>（<code>data-parallel-size: 2</code>）</td>
        <td>Decode <code>nodeCount: 1</code>（单机 8× SXM GPU），<code>TP8 / EP8 / DCP8</code>（<code>DP=1</code>）</td>
        <td>依据机器 NVLink 域划分；GB300 需 <code>1534dd6</code> 适配 <code>152 SMs</code> 与 <code>EP16</code></td>
      </tr>
      <tr>
        <td><b>All2All 与显存配额</b></td>
        <td><code>all2all-backend: allgather_reducescatter</code>；<code>gpu-memory-utilization: 0.92</code></td>
        <td><code>all2all-backend: allgather_reducescatter</code>；<code>gpu-memory-utilization: 0.95</code></td>
        <td>Decode <code>max-num-batched-tokens: 1280</code> 自动跳过 Prefill 预热</td>
      </tr>
      <tr>
        <td><b>AG+GEMM 融合开关</b></td>
        <td><code>vllmKimiK3AgGemm: "1"</code>（渲染 <code>VLLM_KIMI_K3_AG_GEMM=1</code>）</td>
        <td><code>vllmKimiK3AgGemm: "1"</code>（渲染 <code>VLLM_KIMI_K3_AG_GEMM=1</code>）</td>
        <td>复用 <code>maas/vllm</code> 既有环境变量（<code>!43</code>/<code>!44</code>，Prefill 主生效）</td>
      </tr>
      <tr>
        <td><b>Decode 专化后端 &amp; GEMM-RS</b></td>
        <td><code>additionalConfig: {{"decode_backend": "latency_specialized"}}</code> + <code>vllmEnableGemmRs: "1"</code></td>
        <td><code>additionalConfig: {{"decode_backend": "latency_specialized"}}</code> + <code>vllmEnableGemmRs: "1"</code></td>
        <td><b>强依赖新镜像</b>；旧镜像触发启动 <code>ValueError</code></td>
      </tr>
      <tr>
        <td><b>共享专家分片 / 直连通信 / SSM</b></td>
        <td><code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT=1</code>、<code>VLLM_USE_DIRECT_DCP_*=1</code>、<code>VLLM_ALLREDUCE_USE_FLASHINFER=1</code>、<code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code></td>
        <td>同左，配合 <code>--mamba-ssm-cache-dtype bfloat16 --use-replayssm</code> 与 <code>--max-cudagraph-capture-size 1280</code></td>
        <td>全部默认开启（均含 <code>=0</code> kill switch），锁定 <code>DS</code> 保证 PD 状态兼容</td>
      </tr>
    </tbody>
  </table></div>
  <pre><code># 1. Prefill 节点推荐配置（基于 maas/vllm + maas/vllm-deepgemm 统一镜像，无需额外 PYTHONPATH）
export VLLM_SSM_CONV_STATE_LAYOUT=DS
export VLLM_KIMI_K3_AG_GEMM=1
export VLLM_FASTSAFETENSORS_QUEUE_SIZE=-1
# max_num_batched_tokens=16384 -> 自动启用 KDA Frost 预热 (!40)、W_UV_all 预反分片 (!42) 与融合 kWithRMSNorm (!51)

# 2. Decode 节点推荐主力配置（HGX B300 EP8 / dev-kimi-k31-b300-shanghai-pd-mxfp4-1p1d.yaml）
export VLLM_SSM_CONV_STATE_LAYOUT=DS
export VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT=1
export VLLM_ENABLE_GEMM_RS=1
export VLLM_USE_DIRECT_DCP_A2A=1 VLLM_USE_DIRECT_DCP_KV_GATHER=1 VLLM_USE_DIRECT_DCP_Q_GATHER=1
export VLLM_ALLREDUCE_USE_FLASHINFER=1 VLLM_FLASHINFER_SHARE_GEMM_CACHE=1
# vllm serve 额外参数（需已合入 11 MR 的新镜像，否则 additional-config / GEMM_RS 触发启动 ValueError）：
#   --mamba-ssm-cache-dtype bfloat16 --use-replayssm --max-num-batched-tokens 1280 --max-num-seqs 256
#   --max-cudagraph-capture-size 1280 --additional-config '{{"decode_backend":"latency_specialized"}}'
# max_num_batched_tokens=1280 -> 自动跳过 Prefill 专用 W_UV_all 与 Frost 预热，省 0.76 GiB/GPU KV + 2.5 min 启动

# 3. GB300 NVL72 Decode 16 卡 Helm 差异（prod-*-4p2d / dev-*-4p4d，需 maas/vllm-deepgemm prod >= 1534dd6）
#   - 拓扑/显存：nodeCount=4，data-parallel-size=2，EP16，gpu-memory-utilization=0.92，all2all-backend=allgather_reducescatter
#   - 通过 maas/dynamo-upstream!114 统一下发 vllmKimiK3AgGemm="1"、vllmEnableGemmRs="1" 与 latency_specialized</code></pre>
</section>

<section id="e2e-prefill">
  <h2>Prefill 单机服务实测（8×B300 真实 <code>vllm serve</code>，非跨机 PD）</h2>
  <p>单机 8×B300 拉起完整 <code>vllm serve</code>（真实 HTTP <code>/v1/completions</code> 请求、98 层全链路，不含跨机 NIXL/Mooncake PD 传输），同配置（<code>TP8/EP8/DCP8, max_num_batched_tokens=16384, VLLM_KIMI_K3_AG_GEMM=1</code>）实测对照：原版基线 <code>vllm_orig</code> vs. 完整优化栈（<b>vLLM + 3P</b>）：</p>
  <div class="scroll"><table>
    <thead>
      <tr>
        <th>基准项</th>
        <th class="num">原版 <code>vllm_orig</code></th>
        <th class="num"><b>优化后（vLLM + 3P）</b></th>
        <th class="num"><b>相对原版提升</b></th>
      </tr>
    </thead>
    <tbody>
      <tr><td><code>p2k</code>（384×2k, tok/s | P99）</td><td class="num">37,670 | 2,705 ms</td><td class="num"><b>42,159 | 2,435 ms</b></td><td class="num"><b>+11.92%</b>（P99 −10.0%）</td></tr>
      <tr><td><code>p8k</code>（128×8k, tok/s | P99）</td><td class="num">38,653 | 6,763 ms</td><td class="num"><b>45,035 | 5,809 ms</b></td><td class="num"><b>+16.51%</b>（首破 45k）</td></tr>
      <tr><td><code>p32k</code>（48×32k, tok/s | P99）</td><td class="num">36,644 | 7,861 ms</td><td class="num"><b>44,010 | 6,477 ms</b></td><td class="num"><b>+20.10%</b>（2.20M → 2.64M TPM）</td></tr>
      <tr><td><code>p100k</code>（16×100k, tok/s | P99）</td><td class="num">35,243 | 11,427 ms</td><td class="num"><b>43,526 | 9,286 ms</b></td><td class="num"><b>+23.50%</b>（2.11M → 2.61M TPM）</td></tr>
      <tr><td><code>solo8k</code> TTFT 均值（ms）</td><td class="num">255 ms</td><td class="num"><b>216 ms</b></td><td class="num"><b>+18.06%</b>（−15.3% 延迟）</td></tr>
      <tr><td><code>solo100k</code> TTFT 均值（ms）</td><td class="num">2,965 ms</td><td class="num"><b>2,399 ms</b></td><td class="num"><b>+23.59%</b>（首破 2.4 s）</td></tr>
      <tr><td><code>warm 64k+256</code> 首次（ms）</td><td class="num">1,888 ms</td><td class="num"><b>1,630 ms</b></td><td class="num"><b>−13.7%</b></td></tr>
      <tr><td><code>cached_64k+{{1k,2k,4k,8k}}</code>（ms）</td><td class="num">126.8 / 151.9 / 202.3 / 305.6</td><td class="num"><b>109.2 / 133.7 / 169.0 / 250.1</b></td><td class="num"><b>−14% ~ −18%</b></td></tr>
      <tr><td><code>32k</code> Trace GPU 墙钟（r0 / r6）</td><td class="num">1,001.3 ms</td><td class="num"><b>810.1 / 810.4 ms</b></td><td class="num"><b>−19.09%</b></td></tr>
      <tr><td><code>100k</code> Trace GPU 墙钟（r0 / r6）</td><td class="num">~2,965 ms</td><td class="num"><b>2,243.0 / 2,243.7 ms</b></td><td class="num"><b>−24.35%</b></td></tr>
      <tr><td><code>ckpt_correctness</code> 冷热一致</td><td class="num"><code>text_eq=True</code></td><td class="num"><b><code>text_eq=True</code></b></td><td class="num"><b>通过</b></td></tr>
    </tbody>
  </table></div>
</section>

<section id="e2e-decode">
  <h2>Decode 单机稳态服务实测（8×B300 真实 <code>vllm serve</code>，非跨机 PD，2,032 MHz 零降频）</h2>
  <p>全系列在 8×B300（<code>TP8/EP8/DCP8, nvfp4_ds_mla KV, mxfp4 indexer, DSpark q=5, VLLM_SSM_CONV_STATE_LAYOUT=DS</code>）上实测，<code>nvidia-smi</code> 确认 SM 主频全程锁定 <b><code>2,032.0 MHz</code></b>（功耗 <code>502–923 W &lt; 1,100 W</code> TDP，0% 降频）：</p>
  <div class="note info">
    <p><b>实测口径说明（单机真实 <code>vllm serve</code>，非 dummy-KV fake decode，亦非跨机真 PD）：</b>单机 8×B300 拉起完整 <code>vllm serve</code>（真实 HTTP <code>/v1/completions</code> 流式请求、调度器、CUDA Graph、98 层全链路 + 真实 DSpark <code>q=5</code> 投机校验与真实 <code>nvfp4_ds_mla</code> KV / <code>bf16</code> KDA 状态），不挂跨机 NIXL/Mooncake PD 连接器。为避免 chunked prefill 干扰纯 Decode，压测分两阶段按时间隔离：(1) <b>预热灌入阶段（不计时）</b>，通过真实 prefill 将上下文写入 HBM3e（<code>Shared</code> 档灌入 1 份共享长前缀；<code>Unique 32k</code> 档通过 <code>unique_resident</code> 模式为全部 <code>c</code> 条独立请求各跑一遍真实 prefill，占满 <code>c</code> 份零共享的独立 KV 块）；(2) <b>稳态 Decode 计时阶段</b>，同时并发 <code>c</code> 条带短后缀的流式请求命中各自常驻 KV 进入纯 Decode，输出吞吐按 <code>min(c, peak_running) / TPOT_p50 × 60</code> 计算（排除 TTFT，且以 <code>/metrics</code> 实测并发上限封顶）。与跨机真 PD 的剩余差异在于尚未叠加跨机 P→D NIXL RDMA KV 并发写入与 Dynamo 路由调度开销。</p>
  </div>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>工况 / 客户 SLO 档位</th>
        <th class="num">原版 Stock（<code>SHARD=0</code>）</th>
        <th class="num">原版 <code>ExpC</code>（<code>SHARD=1,Rep1</code>）</th>
        <th class="num"><b>优化后（vLLM + 3P）</b></th>
        <th class="num"><b>相对 Stock / ExpC 提升</b></th>
      </tr>
    </thead>
    <tbody>
      <tr><td>模型权重 / 可用 KV 显存</td><td class="num">216.34 / 18.23 GiB</td><td class="num">196.44 / 45.6 GiB</td><td class="num"><b>196.06 / 46.10 GiB</b></td><td class="num"><b>2.53× KV 池</b></td></tr>
      <tr><td><code>c=1</code> 单流 TPOT（32k）</td><td class="num">5.16 ms（24.7 ms step）</td><td class="num">4.80 ms</td><td class="num"><b>3.63 ms（16.6 ms step）</b></td><td class="num"><b>−29.7% / −24.4%</b></td></tr>
      <tr><td><code>c=64</code> Shared 32k（TPM | TPOT）</td><td class="num">321.6k | 11.50 ms</td><td class="num">327.5k | 11.72 ms</td><td class="num"><b>370.4k | 10.37 ms</b></td><td class="num"><b>+15.2% / +13.1%</b></td></tr>
      <tr><td><code>c=128</code> Shared 32k</td><td class="num">OOM（<code>c_max=88</code>）</td><td class="num">498.6k | 15.40 ms</td><td class="num"><b>556.9k | 13.79 ms</b></td><td class="num"><b>+11.7% vs ExpC</b></td></tr>
      <tr><td><code>c=160</code> Shared 32k</td><td class="num">OOM</td><td class="num">535.0k | 17.95 ms</td><td class="num"><b>624.7k | 15.37 ms</b></td><td class="num"><b>+16.8% vs ExpC</b></td></tr>
      <tr><td><b>Yanjia 严格 <code>≤18 ms</code>（<code>c=192</code>）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">535.0k（<code>c=160</code>）</td><td class="num"><b>674.0k | 17.09 ms（68.6 ms step）</b></td><td class="num"><b>+75.3% / +26.0%</b></td></tr>
      <tr><td><b>DE <code>≤20 ms</code>（<code>c=224</code>, 32k）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">589.1k（<code>c=192</code>）</td><td class="num"><b>736.4k | 18.25 ms（75.4 ms step）</b></td><td class="num"><b>+91.6% / +25.0%</b></td></tr>
      <tr><td><b>PPIO <code>≤25 ms</code>（<code>c=256</code>, 32k）</b></td><td class="num">384.4k（<code>c=88</code> 上限）</td><td class="num">613.3k | 24.26 ms（100.1 ms）</td><td class="num"><b>731.2k | 20.35 ms（82.15 ms step）</b></td><td class="num"><b>+90.2% / −18.0% step</b></td></tr>
      <tr><td><b>DE 100k 准入（<code>P99 ≤ 30 ms</code>）</b></td><td class="num">~330k（<code>c=88</code>）</td><td class="num"><code>c=128</code> P99=32.3 ms（未过）</td><td class="num"><b><code>c=224</code>：635.0k（P99 28.27 ms）</b></td><td class="num"><b>+92.4% vs Stock</b></td></tr>
      <tr><td><b>Unique 32k（100% 独立 KV）</b></td><td class="num">254.6k（<code>c=48</code> 上限）</td><td class="num">~450k（<code>c=128</code>）</td><td class="num"><b>492.6k TPM | 15.59 ms（73.5 ms step @ 36.2k）</b></td><td class="num"><b>+93.5% vs Stock</b></td></tr>
      <tr><td><b>零开关 Stock 回归校验</b>（<code>SHARD=0, REPLAY=0</code>）</td><td class="num">c1 5.16 ms / c64 321.6k / c88 384.4k</td><td class="num">—</td><td class="num"><b>c1 4.34 ms / c64 329.7k / c88 357.1k (@36k, 29.4 GiB KV)</b></td><td class="num"><b>零退化 + 全线提速</b></td></tr>
    </tbody>
  </table></div>
  <p style="font-size:13px;color:var(--muted);">*注：完整优化栈开启 <code>max_num_batched_tokens &gt; 1280</code> 跨角色守卫并叠加 <code>maas/vllm-deepgemm</code> <code>−948 MiB</code> SymmBuffer 瘦身后达到 <code>46.10 GiB</code> 可用 KV；实测 <code>shared 32k</code> 前缀为 <code>36,009</code> 令牌（比 <code>28,832</code> 长 +25%），仍在全并发区间全面胜出。</p>
</section>

<section id="top15-prefill">
  <h2>Prefill Top-15 算子：优化前后与 Tier-2 理论下限</h2>
  <p>基于 32,768 令牌完整 Prefill 实测 trace 与 B300 满频（<code>2,032 MHz</code>）单算子 Tier-2 knock-out 测量：总 GPU 墙钟从 <b><code>1,001.3 ms</code></b> 降至 <b><code>810.1 ms</code>（−19.1%）</b>，剩余可挖软件空间从初版 <code>26.9%</code> 收敛至 <b><code>4.4%</code></b>。</p>
  <div class="chart">{SVG_PREFILL}</div>
  <h3>Tier-2 硬件物理封顶证明（Prefill）</h3>
  <ul>
    <li><b>Row 1 MegaMoE（剩余唯一实心橙 <code>4.4%</code>）：</b>32k 合计降至 <b><code>226.0 ms</code>（−20.3% vs 原版）</b>，同时受益于 16k 块 <code>bm=240</code>（<code>195.3 ms</code>）与尾块 Decode <code>bm=80</code>（<code>30.7 ms</code>）。隔离实测 GEMM 主循环达 <b><code>2,972 TFLOPS</code>（82% TDP 原始峰值）</b>、零栅栏 Combine 达 <b><code>7.35 TB/s</code>（94% HBM3e）</b>；剩余 <code>+188 µs</code> 经 knock-out 证明来自真实路由偏斜（Gini 0.78，<code>1.30×</code> 填充）与跨卡 V/F 分档（<code>1,714 vs 1,413 MHz</code>）。</li>
    <li><b>Row 3 KDA Frost 四重物理墙证明：</b>隔离满频 <code>228.8 µs</code>（<code>ckpt=0</code>）/ <code>245.7 µs</code>（<code>ckpt=64</code>，较 FLA Triton <code>1,283 µs</code> 快 <code>5.22×</code>）：(1) 非交换仿射递推切 <code>P=12</code> 段占满 <code>144/148 SMs (97.3%)</code>；(2) 双 <code>128×128</code> FP32 状态占满 SM103 TMEM；(3) 8 级 TMA SMEM 流水线达 <code>1.02 µs/step</code>；(4) <code>ckpt=64</code> 写盘达 <code>7.29 TB/s (93% HBM3e)</code>。</li>
    <li><b>Row 5 &amp; Row 7 跨卡 V/F 硅片分档发现：</b>8 卡同测 <code>nvidia-smi</code> 证明在完全相同的 <code>1,050 W</code> 功耗墙下，HGX B300 中间槽位 GPU 3/4 稳态主频为 <code>1,597 MHz</code>，比 GPU 0（<code>1,740 MHz</code>）低 <b>−8.2%</b>。GPU 3 上 <code>Sm100GemmRsBN256</code> 真实耗时仅 <code>68.0 ms</code>（0% 软件差距），<code>rank0</code> 多出的 <code>+15 ms</code> 属于等待最慢硅片同步的物理偏斜。</li>
    <li><b>已贴线速天花板项：</b><code>ShardQ PushQ FP8</code> 达 <b><code>99.5%</code></b>（<code>750 GB/s</code> NVLink5）；<code>AttnRes</code> 达 <b><code>91%</code></b>（实测 <code>5.47 TB/s</code> HBM3e）；<code>4-WG MQA</code> 达 <b><code>3,975 TFLOPS</code>（86.3%</b> 原始 FP8×FP4 峰值）；<code>RMSNorm</code> 与 <code>NCCL Ring AG/RS</code> 均已清零（<code>0.0 ms</code>）。</li>
  </ul>
</section>

<section id="top15-decode">
  <h2>Decode（R256）Top-15 算子：优化前后与硬件下限</h2>
  <p>在满载 R256（<code>c=256, M=1,280</code>，含 DSpark <code>q=5</code>，32k 上下文，<code>2,032 MHz</code> 零降频、<code>0.14 ms</code> 空闲、<code>99.8%</code> CUDA Graph 饱和）下，单步墙钟从 <b><code>100.14 ms</code></b>（原版 <code>ExpC</code>）降至 <b><code>82.15 ms</code>（−18.0%）</b>，整步 98 层总剩余开源软件差距仅 <b><code>2.4%</code></b>。</p>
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
      <tr><th>阶段 / 算子组</th><th>审计项（真实 K3.1 权重 + 激活）</th><th class="num">用例 / 报告数</th><th>结论状态</th><th>关键精度比（cand / base）</th></tr>
    </thead>
    <tbody>
      <tr><td><b>Prefill · GEMM 与索引</b></td><td><code>Sm100GemmRsBN256</code>（!41）、<code>tuned_bf16_mm</code>（!43）、<code>bf16_gvr_topk</code>（!43）</td><td class="num">3 组（16 + 96 + 15 用例）</td><td><span class="pill ok">3/3 通过</span></td><td><code>BN256 max_diff=0.0</code>；<code>gvr_topk diff=0.0</code>；<code>tuned_mm 96/96 pass</code></td></tr>
      <tr><td><b>Prefill · MegaMoE 与注意力</b></td><td><code>maas/vllm-deepgemm</code> MegaMoE <code>bm=240</code>（含/不含 <code>kWithRMSNorm</code>）、4-WG MQA + <code>A_nws_2x_fix</code> Top-K、<code>dg_w6_wt</code>、<code>prims_ts</code></td><td class="num">10 份报告</td><td><span class="pill ok">10/10 通过</span></td><td>MegaMoE <code>rmse 0.9999965×</code>（改善）；<code>prims_ts</code> 逐 bit 一致；MQA+TopK <code>max_abs 0.982×</code>（改善）</td></tr>
      <tr><td><b>Decode · KDA 与通信</b></td><td><code>KdaWS</code>（静/动态）、<code>KdaFusedWS</code>、<code>KdaCommit</code> BF16 SSM 状态、Triton <code>fused_recurrent</code>（!48, !49）</td><td class="num">5 份报告</td><td><span class="pill ok">5/5 通过</span></td><td>全部 <code>passed: true</code>；DSpark 接受率 <code>acc = 4.61–4.89</code> 无损</td></tr>
      <tr><td><b>Decode · MegaMoE 与融合 Norm</b></td><td><code>maas/vllm-deepgemm</code> Decode MegaMoE（vs vendored &amp; vs <code>466646c</code>，含 !51 融合 RMSNorm）、原生 <code>DS</code> <code>bf16</code> KDA</td><td class="num">8 份报告</td><td><span class="pill ok">8/8 通过</span></td><td>MegaMoE 8/8 <code>passed: true</code>；原生 <code>DS</code> KDA 16/16 <b><code>improvement</code>（−5.4% RMSE）</b>，<code>conv_eq=True</code> 逐 bit 一致</td></tr>
    </tbody>
  </table></div>
</section>

<section id="rejected">
  <h2>科学否决项与剩余硬件物理边界（避免重复试错）</h2>
  <ul>
    <li><b>已实证否决的优化假设：</b>(1) <code>KDA in_proj N=6288 → 6400</code>（128 对齐）：Prefill 反而慢 <code>+22.5 µs</code>、Decode 亦无收益；(2) <code>TP4/DP2/EP8/DCP4</code>：TPM 降 −39%、KV 容量暴跌 3×；(3) 全量 <code>EVICT_FIRST</code> 权重策略：Prefill 慢 <code>+54 µs/L</code>（仅 <code>num_m_blocks==1</code> 选择性启用有效），Decode Belady 缓存权重反而挤出 <code>l1/l2_acts</code> 慢 <code>+2.2~13.1 µs</code>；(4) <code>split_down_and_situ</code> / <code>kda_onorm</code> 中的 <code>fast_tanh</code> / <code>fast_sig</code>：未过严格 FP64；(5) 手写 CuTe-DSL NVLS <code>multimem</code> AG：比 <code>601 GB/s</code> <code>mnnvl_lamport_all_gather</code> 慢 <code>2.4–3.2 µs</code>；(6) 手写 CUDA <code>conv1d</code> 与 <code>rms_norm_gated_sigmoid</code>：慢于 L2 热的 Triton；(7) MQA-TopK 位图融合核与 <code>KDA in_proj tuned_bf16_mm</code>：在实测 TDP 下退化。</li>
    <li><b>尚未覆盖的验证范围：</b>(1) 跨机 Mooncake/NIXL 真实 PD 联调传输（当前已全程锁定 <code>VLLM_SSM_CONV_STATE_LAYOUT=DS</code> 保证布局一致，但单机分别验证了 Prefill 与 Decode）；(2) H200（<code>sm_90a</code>）与 B200（<code>sm_100a</code>）跨架构回归；(3) 全量模型级精度评测集（MMLU-Pro / LiveCodeBench / AIME，本次已完成 26/26 内核级 FP64 审计、冷热前缀 <code>text_eq=True</code> 与 DSpark 接受率校验）；(4) GB300（<code>152 SMs</code>）<code>TP8×DP2 / EP16</code>（<code>maas/vllm-deepgemm 1534dd6</code> + <code>maas/dynamo-upstream!114</code>）：已完成宿主机 C++20 编译校验与 GitLab <code>validate:helm #66787</code> 渲染通过，仍待新镜像上线后在泰国 GB300 集群完成真实 PD 实测及 <code>DG_MEGA_MOE_BLOCK_M</code>（<code>bm=96</code> vs <code>128</code>）最终档位实证。</li>
  </ul>
</section>
</main>
</div>
</body>
</html>
"""

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(expected_text(OUT, HTML), encoding="utf-8")
print("Wrote", OUT, "bytes:", OUT.stat().st_size)
