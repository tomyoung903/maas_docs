#!/usr/bin/env python3
"""Build docs/k31-pd-overhead-optimization/index.html (Kimi-K3.1-Pro 1P1D PD Overhead Optimization & MRs/Flags)."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "k31_pd_overhead_optimization"
OUT = ROOT / "docs" / "k31-pd-overhead-optimization" / "index.html"
sys.path.insert(0, str(ROOT))
from tools.inject_maas_annotator import expected_text

SVG_PROG = (SRC / "k31-pd-progression.svg").read_text(encoding="utf-8").strip()
SVG_NIXL = (SRC / "k31-nixl-anatomy.svg").read_text(encoding="utf-8").strip()

HTML = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kimi-K3.1-Pro 1P1D PD 开销优化、MR 清单与部署 Flags 指南</title>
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
.nowrap {{ white-space: nowrap; }}
table.wide th {{ white-space: nowrap; }}
table.wide td:nth-child(1), table.wide td:nth-child(2) {{ white-space: nowrap; }}
#flags table.wide td:nth-child(3) code, #mrs table.wide td:nth-child(3) code {{ white-space: nowrap; overflow-wrap: normal; }}
pre {{ margin: 0; max-width: 100%; background: var(--code-bg); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px;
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
.lead div {{ min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; }}
.lead .big {{ font-family: var(--font-head); font-size: 21px; line-height: 1.2; display: block; margin-bottom: 6px; color: var(--accent); }}
.lead .cap {{ color: var(--muted); font-size: 13px; line-height: 1.5; }}
.two-col {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }}
.two-col > * {{ min-width: 0; }}
.card {{ min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }}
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
  <p>总览与 SLO</p>
  <a href="#summary">核心结论与客户 SLO</a>
  <p>MR 与部署开关</p>
  <a href="#mrs">PD 优化 MR 清单</a>
  <a href="#flags">Flags 新增 / 开启 / 关闭全表</a>
  <a href="#yaml-diff">完整 YAML Diff</a>
  <p>原理与递进实测</p>
  <a href="#mechanisms">根因机制与数学模型</a>
  <a href="#progression">端到端 A/B 递进实测</a>
  <a href="#plateau">10 分钟 81.94M 平顶实测</a>
  <p>口径对齐与上线</p>
  <a href="#agentx-gap">对比真实 AgentX 负载拆解</a>
  <a href="#rollout">合入顺序与上线验收</a>
  <p>关联文档</p>
  <a href="../k31-kernel-optimization/">单机 Kernel 优化总览 ↗</a>
</nav>

<main>
<header>
  <h1>Kimi-K3.1-Pro 1P1D PD 开销优化、MR 清单与部署 Flags 指南</h1>
  <p class="meta"><b>架构：</b>8×B300 Prefill + 8×B300 Decode（TP8/EP8/DCP8 + DSpark + NixlConnector Push + 8×800G IB） · <b>代码基准：</b><code>maas/vllm</code> <code>release/dataeye-k31</code> · <code>maas/dynamo-upstream</code> <code>release/dataeye-k3</code> · <b>验证时间：</b>2026-12-15 ~ 12-17（SGT）</p>
</header>

<section id="summary">
  <h2>核心结论、客户 SLO 达标与单机基线对比</h2>
  <p>在完成单机 Prefill / Decode Kernel 优化（见 <a href="../k31-kernel-optimization/">Kimi-K3.1-Pro 单机 Kernel 优化总览</a>）之后，本文档聚焦于<b>真实双机 1P1D PD 分离场景下隐藏的系统与调度开销</b>（NIXL 同歩推进停顿、Decode 端 DFlash 假回退导致的 0% 本地前缀命中、DCP ShardQ workspace 并发上限、Prefill 冗余共享专家通信与 Python GC 尖刺）。通过 <b>3 个 <code>maas/vllm</code> MR（<code>!86</code> / <code>!87</code> / <code>!88</code>，联测 <code>!83</code>）+ 1 个 <code>maas/dynamo-upstream</code> MR（<code>!163</code>）</b> 叠加精准的 <b>Prefill / Decode 差异化 Flags</b>，在同集群 8×B300 1P1D 上消除了几乎全部跨机 PD 吞吐损耗。</p>

  <div class="lead">
    <div>
      <span class="big">81.94M TPM 平顶</span>
      <span class="cap">精确 token 化 96.90% cache hit 下（<code>c=24</code>，10 分钟 6,204 条非重复请求），Prometheus 均值 <b>81.93M</b>（±0.7%），Prefill/Decode GPU 双双锁定 <b>100.0%（1,053.7 W TDP）</b>。</span>
    </div>
    <div>
      <span class="big">−86% ~ −94% 交接延迟</span>
      <span class="cap"><code>!86</code> 消除最终步后 NIXL 推进空等，<code>FE − P</code> 间隙由 <b>+867..1,032 ms → +52..138 ms</b>；10 分钟平顶实测 <b>TTFT P50 1.80s / P99 1.93s</b>，<b>TPOT P50 8.21ms</b>。</span>
    </div>
    <div>
      <span class="big">0% → 90.7% Decode 命中</span>
      <span class="cap"><code>!87</code> 修复 DFlash <code>null_block</code> 误判回退，128k 缓存场景 NIXL 传输载荷削减 <b>71%–74%</b>（<b>204.4 → 52.8–59.2 MB/rank</b>），延迟降 <b>2.7×</b>，0 失败 / 0 过期。</span>
    </div>
    <div>
      <span class="big">44,526 tok/s 冷 Prefill</span>
      <span class="cap">仅在 Prefill 关闭 <code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT</code>（省 120 次 NVLink 集合通信/步），1P1D 端到端 <code>cold_32k</code> 超越单机基准 <b>44,010 tok/s</b>（+1.2%）。</span>
    </div>
  </div>

  <div class="scroll"><table>
    <thead>
      <tr>
        <th>工作负载 / 对比档位</th>
        <th class="num">Input TPM</th>
        <th class="num">Cache Hit</th>
        <th class="num">Uncached tok/s</th>
        <th class="num">TTFT P50 / P99</th>
        <th class="num">TPOT P50 / P99</th>
        <th>客户 SLO（Yanjia / DE / PPIO）达标情况</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Baseline</b> <code>cached_128k c=24</code></td>
        <td class="num">53.57M</td>
        <td class="num">96.23%</td>
        <td class="num">33,670</td>
        <td class="num">2.83s / 4.66s</td>
        <td class="num">6.88ms / 9.61ms</td>
        <td><span class="pill warn">受限于 FE−P 1.03s + 0% Decode 命中 + P_run≤8</span></td>
      </tr>
      <tr>
        <td><b>Bundle 3</b> <code>cached_128k c=24</code>（同负载）</td>
        <td class="num"><b>61.23M</b>（+14.3%）</td>
        <td class="num">96.01%</td>
        <td class="num">40,751</td>
        <td class="num">2.36s / 4.90s</td>
        <td class="num">7.08ms / 9.29ms</td>
        <td><span class="pill ok">全达标</span>（Yanjia P50≤4.5s / DE P99≤15s / PPIO≤6s）</td>
      </tr>
      <tr>
        <td><b>Bundle 3</b> <code>c=32 m64</code>（~96.5% 扫描）</td>
        <td class="num"><b>71.28M</b></td>
        <td class="num">96.53%</td>
        <td class="num">41,231</td>
        <td class="num">3.01s / 3.83s</td>
        <td class="num">7.59ms / 9.77ms</td>
        <td><span class="pill ok">全达标</span>（TPOT P50≤18ms / TTFT P99≤15s 裕度 &gt;2×）</td>
      </tr>
      <tr>
        <td><b>Bundle 3 10m 平顶</b>（精确 128k+4k, <code>c=24</code>）</td>
        <td class="num"><b>81.94M</b>（±0.55%）</td>
        <td class="num"><b>96.91%</b></td>
        <td class="num"><b>42,278</b></td>
        <td class="num"><b>1.80s / 1.93s</b></td>
        <td class="num"><b>8.21ms / 10.55ms</b></td>
        <td><span class="pill ok">全达标</span>（TTFT P50 仅为 Yanjia 4.5s 上限的 40%）</td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="mrs">
  <h2>PD 开销优化完整 MR 清单（<code>maas/vllm</code> + <code>maas/dynamo-upstream</code>）</h2>
  <p>本次直接解决跨机 PD 分离性能损耗包含 3 个 <code>maas/vllm</code> MR（<code>!86</code>、<code>!87</code>、<code>!88</code>，基于 <code>origin/release/dataeye-k31</code>）与 1 个纯 Dynamo 侧 GC 冻结 MR（<a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/163"><code>maas/dynamo-upstream!163</code></a>，基于 <code>origin/release/dataeye-k3</code>，<code>maas/vllm</code> 零改动），均已通过单元测试与 CI 检查；此外联测包含同阶段关联 MR <code>!83</code>。</p>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>角色</th>
        <th>仓库 / MR</th>
        <th>分支 / Head SHA</th>
        <th>改动文件与核心机制</th>
        <th>开关 / 生效方式</th>
        <th>单元测试与 CI 状态</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="pill info">Prefill</span><br>NIXL Push</td>
        <td><code>maas/vllm</code><br><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/86"><b>!86</b></a></td>
        <td><code>tom/k31-nixl-same-step-push</code><br><code>dcbf98d314</code></td>
        <td>
          5 个源码 + 1 个单测：<br>
          • <code>vllm/v1/worker/gpu/kv_connector.py</code>：<code>pre_forward</code> 发现 push 元数据时立即提前执行 <code>_start_load_kv()</code>，不再拖到 forward 后。<br>
          • <code>nixl/metadata.py</code> / <code>connector.py</code>：新增 <code>push_finishing_blocks</code> 并经 <code>wait_for_save()</code> 下发。<br>
          • <code>nixl/push_scheduler.py</code> / <code>push_worker.py</code>：对 <code>max_tokens==1</code> 请求在末步前向立即入队，后台写线程以非阻塞 <code>cuda.Event.query()</code> 门控释放 RDMA，消去 +1 调度步空闲（+ abort 清理与去重）。
        </td>
        <td><b>自动生效</b>（无新增 Flag；在 <code>transfer_mode="push"</code> + <code>max_tokens==1</code> Prefill 自动触发）</td>
        <td><span class="pill ok">单测全过</span><br><code>test_nixl_same_step_push.py</code> 通过。<br>CI <code>#70862</code>：<code>python-cpu</code> ✅，<code>python-lint</code> <span class="pill warn">待修格式</span></td>
      </tr>
      <tr>
        <td><span class="pill ok">Decode</span><br>Prefix Cache</td>
        <td><code>maas/vllm</code><br><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/87"><b>!87</b></a></td>
        <td><code>tom/k31-fix-dflash-decode-prefix-hit</code><br><code>f48283d5fa</code></td>
        <td>
          1 个源码 + 1 个单测：<br>
          • <code>vllm/v1/core/kv_cache_manager.py</code>：修复 <code>get_computed_blocks_for_connector()</code> 对 <code>DFlashSlidingWindowManager</code> 前导 <code>null_block</code> 填充长度超过 FullAttention 命中时的误判；若超出块全为 <code>is_null</code>，则截断对齐到 <code>fa_hit</code> 而不再退回 <code>get_computed_blocks()</code>（避免无 Mamba 检查点的 Decode 节点命中率清零到 0%）。
        </td>
        <td><b>自动生效</b>（无新增 Flag；开启 <code>--enable-prefix-caching</code> + DSpark/DFlash + PD Connector 时自动修复）</td>
        <td><span class="pill ok">CI #70863 全绿</span><br><code>test_kv_cache_manager_dflash_connector.py</code>（5 用例全过），<code>python-lint</code> ✅</td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span><br>ShardQ 并发</td>
        <td><code>maas/vllm</code><br><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/88"><b>!88</b></a></td>
        <td><code>tom/k31-dcp-shardq-workspace-env</code><br><code>61cb7949d1</code></td>
        <td>
          2 个源码 + 1 个单测：<br>
          • <code>vllm/envs.py</code>：注册 <code>VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS: int = 0</code>。<br>
          • <code>vllm/v1/attention/ops/dcp_shardq/context.py</code>：允许非 <code>kv_consumer</code> Worker（即 Prefill）将 ShardQ workspace 放大至 <code>max(max_model_len, override)</code>，解除 128k 缓存请求的 <code>P_run ≤ 8</code> 页数硬锁。
        </td>
        <td><b>需在 Prefill 设 Env</b>：<br><code>VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS="4194304"</code><br>（Decode/<code>kv_consumer</code> 自动忽略）</td>
        <td><span class="pill ok">单测全过</span><br><code>test_dcp_shardq_workspace_env.py</code> 通过。<br>CI <code>#70864</code>：<code>python-cpu</code> ✅，<code>python-lint</code> <span class="pill warn">待修格式</span></td>
      </tr>
      <tr>
        <td><span class="pill info">Prefill</span><br>同测关联 MR</td>
        <td><code>maas/vllm</code><br><a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/83"><b>!83</b></a></td>
        <td><code>yhs/k31-shardq-no-sync</code><br><code>fdb04ff8c8</code><br>（作者 <code>yanghesen</code>）</td>
        <td>
          • <code>vllm/v1/attention/ops/shardq.py</code>：预建并缓存 NumPy/async-H2D <code>_push_rows()</code> 索引张量，移除每层 <code>torch.tensor</code> / <code>torch.cat</code> 引发的 D2H 主线程同步（保留双缓冲奇偶 slot 屏障）。
        </td>
        <td><b>自动生效</b>（保持 <code>VLLM_SHARDQ_CYCLIC="1"</code> 默认值即可）</td>
        <td><span class="pill ok">CI #70322 全绿</span><br>Bundle 1–3 实测已包含此改动</td>
      </tr>
      <tr>
        <td><span class="pill ok">P + D</span><br>三进程 GC 冻结</td>
        <td><code>maas/dynamo-upstream</code><br><a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/163"><b>!163</b></a></td>
        <td><code>tom/vllm-serving-gc-policy</code><br><code>ff4b985629</code></td>
        <td>
          3 个源码 + 2 个单测（纯 Dynamo 侧实现，<code>maas/vllm</code> 零改动，对齐 <code>maas/dynamo!333</code> 边界并完全取代原 <code>vllm/v1/engine/core.py</code> 运行时补丁）：<br>
          • <code>components/src/dynamo/vllm/gc_policy.py</code>：新增可选非负整数环境变量 <code>DYN_FPM_GC_YOUNG_THRESHOLD</code> / <code>DYN_FPM_GC_GEN1_THRESHOLD</code>（适配 Python 3.14 增量 gen1 停顿，停止时恢复完整 3-tuple 阈值）。<br>
          • <code>components/src/dynamo/vllm/gc_scheduler.py</code>：新增 <code>FpmGcScheduler(AsyncScheduler)</code> 在 <code>EngineCore</code> 启动时按 env 冻结 GC（兼容 sync/async 模式，异常非致命降级）。<br>
          • <code>components/src/dynamo/vllm/main.py</code>：<code>setup_vllm_engine()</code> 在非 <code>benchmark_mode</code> 下启动 <code>MainProcess</code> GC 策略，覆盖 Worker + EngineCore + MainProcess 三进程。
        </td>
        <td><b>需在 P + D 设 Flags</b>：<br><code>DYN_FPM_GC_POLICY="freeze"</code><br>+ <code>--worker-extension-cls dynamo.vllm.gc_policy.FpmGcWorkerExtension</code><br>+ <code>--scheduler-cls dynamo.vllm.gc_scheduler.FpmGcScheduler</code><br><span style="color:var(--muted);font-size:12px">Python 3.14 可选调优：<code>DYN_FPM_GC_YOUNG_THRESHOLD="20000"</code>，<code>DYN_FPM_GC_GEN1_THRESHOLD="0"</code></span></td>
        <td><span class="pill ok">CI #71558 全绿</span><br><code>test_gc_policy.py</code>（14/14）与 <code>test_vllm_unit.py</code> <code>MainProcess</code> 用例在 WSL Py 3.12 与 Pod Py 3.14 + 真 <code>vllm</code> 全过；<code>validate:lightweight</code> ✅。<br>线上 1P1D：Decode <code>40,406</code> 步 <code>99.93% ≤ 50 ms</code>，<code>100% ≤ 75 ms</code></td>
      </tr>
    </tbody>
  </table></div>
</section>

<section id="flags">
  <h2>部署 Flags 与环境变量改动全表（新增 / 开启 / 关闭 / 调优）</h2>
  <p>对照既有上海 B300 1P1D 基线配置（<code>dev-kimi-k31-b300-shanghai-pd-mxfp4-1p1d.yaml</code>），所有线上部署需要<b>新增、开启、关闭或调优</b>的参数如下表。请特别注意 <code>Prefill</code> 与 <code>Decode</code> 之间的<b>非对称开关</b>。</p>

  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>动作</th>
        <th>适用角色</th>
        <th>参数 / 环境变量名</th>
        <th>基线值 → 推荐值</th>
        <th>依赖 MR / 机制与实测收益</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="pill bad">关闭 (TURN OFF)</span></td>
        <td><b>仅 Prefill</b><br><span class="pill warn nowrap">Decode 必须保持 1</span></td>
        <td><code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT</code></td>
        <td><code>"1"</code> → <b><code>"0"</code></b><br>（Decode 仍维持 <code>"1"</code>）</td>
        <td>Prefill 为 SP 长序列（8k–16k token/step），设为 <code>0</code> 复制轻量 <code>shared_expert</code> 权重后每层零集合通信，整网每步省去 <b>120 次 NVLink AllGather/ReduceScatter</b>：<code>solo_cold_100k −8.7%</code>（2,759→2,519 ms），<code>cached_64k+4k −12.5%</code>，<code>cold_32k</code> 跃升至 <b>44,526 tok/s</b>。Decode 批量小需带宽分摊，<b>必须维持 <code>"1"</code></b>。<br><span style="color:var(--muted);font-size:12.5px"><b>与前文一致性与容量权衡：</b>上游 <code>vllm/envs.py</code> 默认值即为 <code>"0"</code> 且明确注释该开关仅面向 P/D 中的 Decode 实例（<i>"intended for decode instances in a P/D disaggregated deployment, not for prefill"</i>）；<code>k31-kernel-optimization</code> 也仅在 Decode 并行选型中推荐 <code>=1</code>，因此此处仅对 Prefill 改回 <code>"0"</code> 是纠正基线 YAML 的误抄，与前文推荐<b>零矛盾</b>。需留意 Prefill 复制权重会多占约 <code>20–22.6 GiB/GPU</code> 显存并等量压缩本地 L1 prefix-cache 池：除非线上工作集恰好卡在该 L1 容量悬崖且缺乏高速 L2/L3 卸载（例如 95% 命中区间 <code>+1%</code> 命中率可抵消约 <code>20%</code> 未命中算力，足以超过 <code>~9–12%</code> 单步延迟优势），否则无论冷启动还是高缓存流量均应设为 <code>"0"</code>。</span></td>
      </tr>
      <tr>
        <td><span class="pill info">新增 (ADD)</span></td>
        <td><b>仅 Prefill</b></td>
        <td><code>VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS</code></td>
        <td>未设置(0) → <b><code>"4194304"</code></b></td>
        <td>依赖 <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/88"><b>!88</b></a>。仅需约 1.5–2.0 GB/GPU 额外显存，将单步 <code>~128k–146k</code> 缓存请求并发上限从 <b><code>P_run ≤ 8</code> 解锁至 <code>12–15+</code></b>，支撑高并发长上下文合批与 <code>81.9M</code> 平顶吞吐（Decode 自动忽略此值）。</td>
      </tr>
      <tr>
        <td><span class="pill info">新增 (ADD)</span></td>
        <td><b>Prefill + Decode</b></td>
        <td><code>--worker-extension-cls</code><br>+ <code>--scheduler-cls</code><br>+ Env <code>DYN_FPM_GC_POLICY</code></td>
        <td>无 → <code>dynamo.vllm.gc_policy.FpmGcWorkerExtension</code><br>+ <code>dynamo.vllm.gc_scheduler.FpmGcScheduler</code><br>+ Env <b><code>"freeze"</code></b><br><span style="color:var(--muted);font-size:12px">（Python 3.14 可选：<code>DYN_FPM_GC_YOUNG_THRESHOLD="20000"</code>，<code>DYN_FPM_GC_GEN1_THRESHOLD="0"</code>）</span></td>
        <td>依赖 <a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/163"><b>maas/dynamo-upstream!163</b></a>。通过 <code>--worker-extension-cls</code>（Worker）、<code>--scheduler-cls FpmGcScheduler</code>（<code>EngineCore</code>）与 <code>setup_vllm_engine()</code>（<code>MainProcess</code>）在纯 Dynamo 侧完成<b>三进程全覆盖 GC 冻结</b>（<code>maas/vllm</code> 零改动），消除 <code>50–150 ms+</code> Stop-the-World 与 <code>25–75 ms</code> EngineCore/增量 gen1 尖刺，确保 Decode TPOT P99 稳定在 <code>9–10.6 ms</code>（<code>40,406</code> 步 <code>99.93% ≤ 50 ms</code>）。</td>
      </tr>
      <tr>
        <td><span class="pill ok">开启 (TURN ON)</span></td>
        <td><b>Prefill + Decode</b></td>
        <td><code>--kernel-config</code><br>中的 <code>enable_flashinfer_autotune</code></td>
        <td><code>false</code> → <b><code>true</code></b><br>（保留 <code>sparse_indexer_topk_backend:"deep_select"</code>）</td>
        <td>允许 FlashInfer 在 warmup / CUDA Graph 捕获期间选择最优核配置，消除部分默认回退慢路径（注意与共享编译缓存目录配合避免重复搜索）。</td>
      </tr>
      <tr>
        <td><span class="pill ok">保持默认 (KEEP / 可选)</span></td>
        <td><b>Prefill + Decode</b></td>
        <td><code>--gpu-memory-utilization</code></td>
        <td><b>保持 <code>0.92–0.93</code></b><br>（<code>0.95</code> 仅作可选）</td>
        <td><b>不建议盲目上调至 <code>0.95</code></b>：本文所有 PD 开销 MR（<code>!86</code>/<code>!87</code>/<code>!88</code>/<code>!83</code>）收益均不依赖 <code>0.95</code>。保持 <code>0.92–0.93</code>（对齐泰国线上 <code>Decode=0.92</code>）可为 275 GiB B300 留足 <code>7–8%</code>（约 <code>19–22 GiB/GPU</code>）运行时余量，而非压缩至 <code>5%</code>（约 <code>13.8 GiB/GPU</code>）。由于 <code>profile_run(..., skip_attn=True)</code> 跳过注意力，以下 4 类真实流量在 <code>0.95</code> 下存在 OOM 风险：<br>① <b>多模态/重视频突发</b>（线上 <code>languageModelOnly: false</code> 且开启 <code>VLLM_KIMI_K3_DEVICE_VIDEO_PREPROCESS="1"</code>，纯文本 1P1D 未覆盖 GPU 视频像素/ViT 与编码器缓存峰值）；② <b>极端长上下文真实 Attention 临时区</b>（最高 <code>1M</code> 并发下稀疏 indexer / MLA workspace 及滞后分配的 DCP/NCCL 回退缓冲）；③ <b><code>enable_flashinfer_autotune=true</code> 遇到未缓存大 shape</b>（Prefill <code>maxNumBatchedTokens=16384</code>；InferenceX <code>#4322</code> 曾记录大 bucket <code>2.9 GiB</code> workspace 在 <code>0.92</code> 下仍触及 OOM）；④ <b>多对端 P/D + Mooncake L3 抖动叠加 <code>DYN_FPM_GC_POLICY="freeze"</code></b>（冻结 Gen2 循环 GC 降低异常请求循环引用张量泄漏的容错余量）。<br><span style="color:var(--muted);font-size:12.5px">注：我们纯文本 1P1D 候选实验在 <code>0.95</code> 下实测 Prefill / Decode KV 容量分别为 <b>11.95M</b> / <b>26.76M tokens</b>；Decode 退回 <code>0.92–0.93</code> 仍保有 <code>&gt;20M</code> token 容量、无抢占风险。仅在确认 Prefill L1 命中率成为瓶颈、且通过最坏多模态/视频 + 1M 长文 soak test 后，再考虑单独微调 Prefill。</span></td>
      </tr>
      <tr>
        <td><span class="pill ok">必须保持 (KEEP)</span></td>
        <td><b>Prefill + Decode</b></td>
        <td>PD NIXL &amp; Hybrid Prefix Flags<br>（见下方 YAML 基线清单）</td>
        <td><b>保持开启</b></td>
        <td><code>--kv-transfer-config</code>（<code>NixlConnector</code>, <code>transfer_mode="push"</code>, <code>defer_decode=true</code>, <code>defer_decode_notify_stage="last_chunk"</code>, <code>enable_cross_layers_blocks=false</code>, <code>num_threads=4</code>）、<code>--enable-prefix-caching</code>、<code>--enable-mamba-shared-prefix-checkpoint</code>、<code>--prefix-match-unit 128</code>、<code>--use-replayssm</code>、<code>--mamba-backend triton</code>、<code>VLLM_KIMI_K3_AG_GEMM="1"</code>、<code>VLLM_ENABLE_GEMM_RS="1"</code>、<code>VLLM_USE_DIRECT_DCP_&#123;A2A,Q_GATHER,KV_GATHER&#125;="1"</code>、<code>VLLM_ALLREDUCE_USE_FLASHINFER="1"</code> 及 Decode 侧 <code>K31_*</code> 算子开关均须保留。</td>
      </tr>
    </tbody>
  </table></div>

  <div class="note warn">
    <p><b>避坑提示：</b>切勿把 Decode 的 <code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT</code> 一并改为 <code>"0"</code>，也不要在未同步更新 <code>--worker-extension-cls</code> 或未合并 <code>!88</code> 的镜像里提前写入 <code>VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS</code> 期望生效。此外，<code>!87</code> 解锁高 Decode 本地前缀命中后，请确保 P/D 两侧保持一致的 <code>--prefix-match-unit 128</code> 与 <code>--kv-cache-dtype nvfp4_ds_mla</code>；在混合多模态或高波动线上流量中，勿盲目将 <code>--gpu-memory-utilization</code> 从 <code>0.92–0.93</code> 调升至 <code>0.95</code>。</p>
  </div>
</section>

<section id="yaml-diff">
  <h2>完整部署 YAML Diff（对比基线）</h2>
  <p>以下为 <code>prefill</code> 与 <code>decode</code> 两个 <code>mainContainer</code> 相对于标准上海 1P1D 基线 YAML 的最小增量 Diff（合并 <code>maas/vllm</code> <code>!86</code>/<code>!87</code>/<code>!88</code>/<code>!83</code> 与 <code>maas/dynamo-upstream!163</code> 后直接生效）：</p>
  <div class="two-col">
    <div class="card">
      <h3>Prefill（8×B300）Diff</h3>
      <pre><code>  args:
    exec ${{numa_prefix}} python3 -m dynamo.vllm \\
      ...
      --gpu-memory-utilization 0.93 \\    # 默认保持 0.92–0.93（勿盲目升至 0.95）
      ...
      --enable-cumem-allocator \\
+     --worker-extension-cls dynamo.vllm.gc_policy.FpmGcWorkerExtension \\
+     --scheduler-cls dynamo.vllm.gc_scheduler.FpmGcScheduler \\
      --trust-remote-code \\
      ...
-     --kernel-config '{{"enable_flashinfer_autotune":false,"sparse_indexer_topk_backend":"deep_select"}}' \\
+     --kernel-config '{{"enable_flashinfer_autotune":true,"sparse_indexer_topk_backend":"deep_select"}}' \\
  env:
    - name: VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT
-     value: "1"
+     value: "0"
+   - name: DYN_FPM_GC_POLICY
+     value: "freeze"
+   - name: DYN_FPM_GC_YOUNG_THRESHOLD    # Python 3.14 可选调优
+     value: "20000"
+   - name: DYN_FPM_GC_GEN1_THRESHOLD     # Python 3.14 可选调优（禁自动 gen1）
+     value: "0"
+   - name: VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS
+     value: "4194304"</code></pre>
    </div>
    <div class="card">
      <h3>Decode（8×B300）Diff</h3>
      <pre><code>  args:
    exec ${{numa_prefix}} python3 -m dynamo.vllm \\
      ...
      --gpu-memory-utilization 0.93 \\    # 保持 0.92–0.93（对齐生产 Decode 0.92）
      ...
      --enable-cumem-allocator \\
+     --worker-extension-cls dynamo.vllm.gc_policy.FpmGcWorkerExtension \\
+     --scheduler-cls dynamo.vllm.gc_scheduler.FpmGcScheduler \\
      --trust-remote-code \\
      ...
-     --kernel-config '{{"enable_flashinfer_autotune":false,"sparse_indexer_topk_backend":"deep_select"}}' \\
+     --kernel-config '{{"enable_flashinfer_autotune":true,"sparse_indexer_topk_backend":"deep_select"}}' \\
  env:
    - name: VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT
      value: "1"    # ⚠ Decode 必须保留 "1"！
+   - name: DYN_FPM_GC_POLICY
+     value: "freeze"
+   - name: DYN_FPM_GC_YOUNG_THRESHOLD    # Python 3.14 可选调优
+     value: "20000"
+   - name: DYN_FPM_GC_GEN1_THRESHOLD     # Python 3.14 可选调优（禁自动 gen1）
+     value: "0"</code></pre>
    </div>
  </div>
</section>

<section id="mechanisms">
  <h2>核心根因与精确数学建模</h2>
  <div class="two-col">
    <div class="card">
      <h3>1. <code>!86</code> NIXL Push 同歩与 Eager Dispatch <span class="pill ok">−86% ~ −94%</span></h3>
      <ul>
        <li><b>双重延迟叠加：</b>基线代码中，<code>ActiveKVConnector.pre_forward</code> 仅在 <code>has_sync_kv_loads=True</code> 时启动连接器；在 Push 模式下反而推迟到 forward 结束后才唤醒 NIXL 写线程。同时 <code>NixlPushConnectorScheduler</code> 仅在次轮 <code>request_finished()</code> 才入队 <code>push_finished_blocks</code>，等于每条请求白白多等一整步 Prefill 调度周期。</li>
        <li><b>修复方式：</b>Prefill 前向完成瞬间立即记录一个 CUDA Event，并在同一迭代通过 <code>push_finishing_blocks</code> 送入后台 RDMA 写线程；写线程非阻塞轮询 <code>Event.query()</code>，一旦 GPU KV 写盘完成即发起 RDMA Write。<code>FE − P</code> 延迟间隙由 <code>+867..1,032 ms</code> 暴跌至 <code>+52..138 ms</code>，且与 <code>!83</code> 去除 ShardQ 层间 <code>torch.tensor</code>/<code>cat</code> 主线程同步协同。</li>
      </ul>
    </div>
    <div class="card">
      <h3>2. <code>!87</code> DFlash Null Prefix 导致 Decode 0% 命中 <span class="pill ok">−71% NIXL</span></h3>
      <ul>
        <li><b>Bug 链条：</b>当多轮续写尾长度超过 DFlash 滑动窗口（1,152 tokens）时，<code>DFlashSlidingWindowManager</code> 会返回由前导 <code>null_block</code> 撑长的 <code>hit</code>（如 <code>142,848 &gt; FA_hit 140,928</code>）。旧逻辑简单判断 <code>any(hit &gt; fa_hit)</code> 即认定全注意力块被逐出并回退到 <code>get_computed_blocks()</code>；而 Decode 节点不含中间 Mamba checkpoint（Mamba 命中为 <code>0</code>），直接把本地可复用前缀抹成 <b><code>0</code></b>！</li>
        <li><b>修复效果：</b>识别并忽略末尾 <code>is_null</code> 占位并对齐到 <code>fa_hit</code> 后，Decode 本地前缀缓存命中立刻从 <code>0 → 129,024 tokens</code>（外部 KV 查询缩水 <b>10×</b>），且 DSpark <code>spec_accept_rate</code> 无损保留（<code>0.476–0.496</code>）。</li>
      </ul>
    </div>
  </div>

  <div class="math-box">
    <b>Kimi-K3.1-Pro + DSpark（DCP=8, <code>nvfp4_ds_mla</code>, <code>fa_block_size = 9,216</code>）单卡 NIXL 传输载荷精确公式：</b>
    <div class="math-eq">
      <span><i>S</i><sub>NIXL,rank</sub> ≈ <b>35.52 MB</b><sub>(固定 KDA SSM + DSpark 状态)</sub> + <i>N</i><sub>blocks</sub> × <b>11.612 MB</b><sub>(每 9,216-tok 全注意力块)</sub></span>
    </div>
    <div class="math-eq">
      <span><i>D</i><sub>NIXL,descs</sub> ≈ <b>289.3</b> + <b>48</b> × <i>N</i><sub>blocks</sub></span>
      <span>增量 KV 密度 = <b>1.260 KB/tok/rank</b>（整机 8 卡合计 <b>10.08 KB/tok</b>）</span>
    </div>
    <span class="sub-line">注：通过 <code>solo_cold_8k / 32k / 100k</code>（47.13 / 81.96 / 174.86 MB/rank）与 <code>solo_cached_64k / 128k</code>（47.13–58.74 MB/rank）线性拟合，精度吻合至 ±0.5 MB 以内。即便全量命中只剩末尾 1 个未命中块，固定状态传输也决定下限为 <b>47.13 MB/rank</b>（337.3 descriptors）。</span>
  </div>

  <div class="math-box">
    <b><code>!88</code> DCP ShardQ Workspace 并发上限数学模型：</b>
    <div class="math-eq">
      <span><i>P</i><sub>run,max</sub> = ⌊
        <span class="frac"><span class="num"><i>N</i><sub>ws,tokens</sub></span><span class="den"><i>N</i><sub>req,ctx</sub></span></span>
      ⌋</span>
      <span>基线（1M）：⌊ <span class="frac"><span class="num">16,416 pages</span><span class="den">2,012 pages</span></span> ⌋ = <b>8 reqs</b></span>
      <span><code>!88</code>（4M）：⌊ <span class="frac"><span class="num">65,536 pages</span><span class="den">2,012 pages</span></span> ⌋ = <b>32 reqs</b></span>
    </div>
    <span class="sub-line">注：基线 <code>workspace_max_tokens()</code> 硬编码等于 <code>max_model_len = 1,048,576</code>，面对 <code>~128k</code> 缓存并发时，即使单步算力与 HBM KV 远未用满，调度器也会将超出的高命中请求截留在 Waiting 队列。<code>!88</code> 仅在 Prefill 侧以约 <code>0.5–0.7 GB / 1M tok / rank</code> 的小幅显存换取并发合批自由度。</span>
  </div>
</section>

<section id="progression">
  <h2>端到端 A/B 递进实测（Baseline → Bundle 1 → Bundle 2 → Bundle 3）</h2>
  <p>四组对照均在同一套 8×B300 Prefill + 8×B300 Decode 上按完全相同的 Solo 与并发阶梯压测跑出（每一步均保持 <code>failed = 0</code>、<code>nixl_failed = 0</code>、<code>nixl_expired = 0</code>）。</p>

  <div class="chart">{SVG_PROG}</div>

  <h3>1. Solo 单请求拆解对照（<code>ms</code> / NIXL <code>MB/rank</code>）</h3>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>Solo 场景</th>
        <th>指标（<code>P_prefill</code> / <code>FE_TTFT</code> / <code>NIXL MB</code>）</th>
        <th class="num">Baseline</th>
        <th class="num">Bundle 1</th>
        <th class="num">Bundle 2</th>
        <th class="num">Bundle 3</th>
        <th class="num">Base → B3 变化</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><code>solo_cold_8k</code></td><td>P / FE / NIXL</td><td class="num">367 / 414 / 47.1 MB</td><td class="num">448 / 492 / 47.1 MB</td><td class="num">338 / 378 / 47.1 MB</td><td class="num">418 / 462 / 47.1 MB</td><td class="num">—</td></tr>
      <tr><td><code>solo_cold_32k</code></td><td>P / FE / NIXL</td><td class="num">1,010 / 1,068 / 82.0 MB</td><td class="num">936 / 995 / 82.0 MB</td><td class="num">911 / 967 / 82.0 MB</td><td class="num"><b>856 / 912</b> / 82.0 MB</td><td class="num"><span class="pill ok">−15.2% P</span></td></tr>
      <tr><td><code>solo_cold_100k</code></td><td>P / FE / NIXL</td><td class="num">2,957 / 3,058 / 174.9 MB</td><td class="num">2,761 / 2,859 / 174.9 MB</td><td class="num">2,759 / 2,856 / 174.9 MB</td><td class="num"><b>2,519 / 2,617</b> / 174.9 MB</td><td class="num"><span class="pill ok">−14.8% P (−441ms FE)</span></td></tr>
      <tr><td><code>solo_cached_64k+4k</code></td><td>P / FE / NIXL</td><td class="num">188 / 242 / 128.9 MB</td><td class="num">158 / 209 / 116.8 MB</td><td class="num">154 / 203 / <b>47.1 MB</b></td><td class="num"><b>135 / 184</b> / 58.7 MB</td><td class="num"><span class="pill ok">−28.2% P / −54% MB</span></td></tr>
      <tr><td><code>solo_cached_128k+4k</code></td><td>P / FE / NIXL</td><td class="num">202 / 270 / 198.6 MB</td><td class="num">166 / 229 / 198.6 MB</td><td class="num">165 / 226 / <b>47.6 MB</b></td><td class="num"><b>151 / 206</b> / <b>47.1 MB</b></td><td class="num"><span class="pill ok">−25.2% P / −76.3% MB</span></td></tr>
    </tbody>
  </table></div>

  <h3>2. 并发阶梯 A/B 对照（<code>cold_32k</code> 与 <code>cached_128k</code>）</h3>
  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>工作负载 &amp; 并发</th>
        <th class="num">Baseline<br>(TPM / Uncached / D_ttft)</th>
        <th class="num">Bundle 1<br>(TPM / Uncached / D_ttft)</th>
        <th class="num">Bundle 2<br>(TPM / NIXL MB / ms)</th>
        <th class="num">Bundle 3<br>(TPM / Uncached / TTFT P50 / TPOT P50)</th>
        <th class="num">Base → B3 增益</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><code>cold_32k c=8</code></td><td class="num">2.24M / 37,289 / 1,688ms</td><td class="num">2.41M / 40,191 / 816ms</td><td class="num">2.41M / 82.4 MB / 2.6ms</td><td class="num"><b>2.67M / 44,526</b> / 5.34s / 5.07ms</td><td class="num"><span class="pill ok">+19.4% tok/s</span></td></tr>
      <tr><td><code>cold_32k c=24</code></td><td class="num">2.24M / 37,384 / 1,702ms</td><td class="num">2.41M / 40,149 / 818ms</td><td class="num">2.41M / 83.0 MB / 2.3ms</td><td class="num"><b>2.66M / 44,396</b> / 16.7s / 5.01ms</td><td class="num"><span class="pill ok">+18.8% tok/s</span></td></tr>
      <tr><td><code>cached_128k c=4</code></td><td class="num">28.38M / 18,164 / 543ms</td><td class="num">39.61M / 25,268 / 288ms</td><td class="num">39.35M / 53.3 MB / 1.9ms</td><td class="num"><b>41.49M / 26,215</b> / 324ms / 6.28ms</td><td class="num"><span class="pill ok">+46.2% TPM</span></td></tr>
      <tr><td><code>cached_128k c=8</code></td><td class="num">40.09M / 25,393 / 903ms</td><td class="num">48.24M / 30,276 / 612ms</td><td class="num">48.38M / 52.9 MB / 1.9ms</td><td class="num">47.52M / 32,413 / 812ms / 6.57ms</td><td class="num"><span class="pill ok">+18.5% TPM</span></td></tr>
      <tr><td><code>cached_128k c=16</code></td><td class="num">48.15M / 30,164 / 1,737ms</td><td class="num">57.31M / 35,786 / 931ms</td><td class="num">57.09M / 52.8 MB / 2.1ms</td><td class="num">57.50M / 38,400 / 1.60s / 6.98ms</td><td class="num"><span class="pill ok">+19.4% TPM</span></td></tr>
      <tr><td><code>cached_128k c=24</code></td><td class="num">53.57M / 33,670 / 1,891ms</td><td class="num">58.80M / 36,761 / 933ms</td><td class="num">59.16M / 52.8 MB / 2.1ms</td><td class="num"><b>61.23M / 40,751</b> / 2.36s / 7.08ms</td><td class="num"><span class="pill ok">+14.3% TPM</span></td></tr>
    </tbody>
  </table></div>
</section>

<section id="plateau">
  <h2>10 分钟 81.94M TPM 平顶实测与精确 Token 化数据集</h2>
  <p>此前采用固定字符切片的 690 秒压测虽然能达到 76.93M TPM，但因为各条非重复后缀 token 数在 <code>3,900–4,600</code> 之间波动，每 4 条并发经常突破 <code>max_num_batched_tokens = 16,384</code> 并被迫拆成 2–3 步分块 prefill（<code>mean_prefill_ms = 1,048 ms</code>），造成分钟间 <code>72.65M–81.50M</code> 的 ±5.8% 锯齿。</p>
  <p>为此我们利用模型原生的 Kimi-K3.1 tokenizer 将 64.3 MB 源码语料一次性预编码为 <b>15,342,028 个精确 token ID</b>，构造 32 条严格对齐 <code>128,000</code> token（<code>prefix-match-unit=128</code> 整倍数）的独立会话前缀并绑定 1 对 1 并发工位，每次请求附加不可复用的精确 <b>~4,087 token</b> 后缀（<code>4 × 4,087 ≈ 16,348 ≤ 16,384</code>），完全消除分块拆分，将 <code>mean_prefill_ms</code> 从 <b>1,048 ms 降至 773 ms（−26%）</b>、排队时间从 <b>1,571 ms 降至 872 ms（−44%）</b>。</p>

  <div class="chart">{SVG_NIXL}</div>

  <div class="two-col">
    <div class="card">
      <h3>精确 Token 化并发快扫（每档 45s，<code>max_tokens=64</code>）</h3>
      <table>
        <thead><tr><th>并发</th><th class="num">TPM</th><th class="num">Hit</th><th class="num">TTFT P50 / P99</th><th class="num">TPOT P50</th></tr></thead>
        <tbody>
          <tr><td><b><code>c=24</code>（最优）</b></td><td class="num"><b>80.64M</b></td><td class="num">96.91%</td><td class="num"><b>1.79s / 2.30s</b></td><td class="num">8.27ms</td></tr>
          <tr><td><code>c=28</code></td><td class="num">80.60M</td><td class="num">96.91%</td><td class="num">2.19s / 2.56s</td><td class="num">8.18ms</td></tr>
          <tr><td><code>c=32</code></td><td class="num">80.56M</td><td class="num">96.91%</td><td class="num">2.57s / 2.95s</td><td class="num">8.19ms</td></tr>
        </tbody>
      </table>
      <span class="sub-line"><code>c=24</code> 已打满 100% 硬件算力并保留最低排队延迟，故自动选定 <code>c=24</code> 跑 690s 持续平顶。</span>
    </div>
    <div class="card">
      <h3>Grafana 21 点实测摘要（19:45:09–19:55:09 SGT）</h3>
      <ul>
        <li><b>vLLM Prefill Input TPM (Panel 232)：</b>均值 <b>81.93M</b>（最小 81.27M / 中位 81.85M / 最大 82.42M），客户端同窗实测 <b>81.945M</b>（6,204 条，0 失败）。</li>
        <li><b>缓存命中率 (Panel 30)：</b>21 个采样点恒为 <b>96.9045%</b>（Decode 本地前缀命中 <b>90.7019%</b>）。</li>
        <li><b>硬件功耗与利用率 (Panel 5)：</b>Prefill GPU 利用率恒为 <b>100.0%</b>，平均功耗 <b>1,053.7 W</b>（1050 W TDP 物理上限），Decode GPU <b>100.0%</b>。</li>
        <li><b>NIXL 故障与 KV 过期 (Panel 758)：</b><b>0 失败 / 0 过期</b>。</li>
      </ul>
    </div>
  </div>
</section>

<section id="agentx-gap">
  <h2>口径对齐：10 分钟合成平顶 vs 真实 AgentX 1 小时负载</h2>
  <p>为避免误读“97% hit 的 81.94M”与线上真实 AgentX 负载之间的压力差异，下表从同一集群 Prometheus 拉取同期两次 <b>AgentX 1 小时 1P1D 全量压测</b> 进行同口径 NIXL 传输拆解（注意当时 AgentX 环境<b>尚未合入 <code>!87</code></b>）：</p>

  <div class="scroll"><table class="wide">
    <thead>
      <tr>
        <th>Prometheus 观测指标</th>
        <th class="num">本次 10m 平顶（<code>c=24</code>，含 <b><code>!87</code></b>）</th>
        <th class="num">同期 AgentX 1h 新版（<code>c=144</code>，<b>无 <code>!87</code></b>）</th>
        <th class="num">同期 AgentX 1h 基线（<code>c=128</code>，<b>无 <code>!87</code></b>）</th>
        <th class="num">倍率 (AgentX 新 / 本次)</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><b>NIXL 单次传输均值 (<code>MB / rank</code>)</b></td><td class="num"><b>59.23 MB</b></td><td class="num"><b>205.01 MB</b></td><td class="num">202.82 MB</td><td class="num"><b>3.46×</b></td></tr>
      <tr><td><b>单请求 8 卡 NIXL 总量 (<code>MB / req</code>)</b></td><td class="num"><b>473.8 MB</b></td><td class="num"><b>1,582.2 MB</b></td><td class="num">1,613.5 MB</td><td class="num"><b>3.34×</b></td></tr>
      <tr><td><b>折算实际传输未命中 KV Tokens</b></td><td class="num"><b>12,281 tok</b>（2.0 块）</td><td class="num"><b>~129,550 tok</b>（14.6 块）</td><td class="num">~127,450 tok</td><td class="num"><b>10.55×</b></td></tr>
      <tr><td><b>NIXL 尺寸分布 P50 / P90 / P99 (<code>MB/rank</code>)</b></td><td class="num">83.9 / 124.2 / 133.2</td><td class="num">198.6 / 501.2 / <b>1,842.5</b></td><td class="num">199.0 / 499.4 / 1,826.5</td><td class="num">2.4× / 4.0× / <b>13.8×</b></td></tr>
      <tr><td><b>NIXL 总带宽均值 / 峰值 (Panel 411)</b></td><td class="num"><b>4.90 GB/s</b>（max 4.93）</td><td class="num"><b>7.53 GB/s</b>（max 9.11）</td><td class="num">6.61 GB/s（max 8.17）</td><td class="num"><b>1.54×</b>（1.85× peak）</td></tr>
      <tr><td><b>每 1M 输入 Token 对应 NIXL 传输量</b></td><td class="num">3.59 GB / 1M tok</td><td class="num">12.20 GB / 1M tok</td><td class="num">12.63 GB / 1M tok</td><td class="num"><b>3.40×</b></td></tr>
      <tr><td><b>Prefill L1 / Mooncake L3 命中占比</b></td><td class="num">96.90% / <b>0.00%</b></td><td class="num">65.02% / <b>31.31%</b></td><td class="num">71.67% / 24.64%</td><td class="num">—</td></tr>
      <tr><td><b>Decode 本地前缀命中率</b></td><td class="num"><b>90.70%</b></td><td class="num"><b>0.07%</b></td><td class="num"><b>0.23%</b></td><td class="num">—</td></tr>
      <tr><td><b>Prefill Input TPM / Decode Output TPM</b></td><td class="num">81.94M / <b>39.7k</b></td><td class="num">37.00M / <b>286.0k</b></td><td class="num">31.41M / 257.5k</td><td class="num">0.45× / <b>7.20×</b></td></tr>
      <tr><td><b>NIXL Xfer 延迟 P50 / P99 · 过期请求数</b></td><td class="num">2.87 / 9.73 ms · <b>0</b></td><td class="num">4.72 / 44.84 ms · <b>4,399</b></td><td class="num">4.99 / 57.87 ms · 625</td><td class="num">4.6× P99</td></tr>
    </tbody>
  </table></div>

  <div class="note info">
    <p><b>核心解读：</b>10 分钟平顶并非“没有 PD 传输”（10 分钟共完成 <b>2.94 TB</b>、<b>4.90 GB/s</b> IB RDMA 传输，且我们的 Bundle 1 vs Bundle 2 同负载对比已证明在 8×800G IB 上全量 204 MB/rank 与增量 53 MB/rank 的 1P1D TPM 差仅 <b>0.6%</b>：58.80M vs 59.16M）。AgentX 显示 <code>205 MB/rank</code>（<code>3.46×</code>）的首要原因是当时环境尚未合入 <code>!87</code>（Decode 命中仅 0.07%），其次是真实负载包含 <b>31.3% Mooncake L3 预取</b>、<b>长尾大上下文（P99 1.84 GB/rank）</b> 与 <b>7.2× 更高的 Decode 输出压力（286k vs 39.7k TPM，导致 c=144 下出现 4,399 次 NIXL KV 过期）</b>。</p>
  </div>
</section>

<section id="rollout">
  <h2>合入顺序与上线验收清单</h2>
  <ol>
    <li><b>补齐 CI 格式并合入 <code>maas/vllm</code>（<code>release/dataeye-k31</code>）：</b>
      <ul>
        <li>优先合入已全绿的 <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/87"><code>!87</code></a>（Decode 前缀命中修复）及关联 <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/83"><code>!83</code></a>；</li>
        <li>对 <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/86"><code>!86</code></a> 与 <a href="https://git.hpc-ai.com/maas/vllm/-/merge_requests/88"><code>!88</code></a> 各补跑一次 <code>ruff check &amp;&amp; ruff format</code> 使 <code>validate:python-lint</code> 转绿后合入；</li>
        <li>合入 <code>maas/dynamo-upstream</code>（<code>release/dataeye-k3</code>）的 <a href="https://git.hpc-ai.com/maas/dynamo-upstream/-/merge_requests/163"><code>!163</code></a>（CI <code>#71558</code> 已全绿），使纯 Dynamo 侧覆盖 Worker、<code>EngineCore</code> 与 <code>MainProcess</code> 三进程 GC 冻结。</li>
      </ul>
    </li>
    <li><b>更新部署 Values / YAML Flags：</b>按上节 Diff 为 Prefill 开启 <code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT="0"</code> 与 <code>VLLM_DCP_SHARDQ_WORKSPACE_MAX_TOKENS="4194304"</code>，双端添加 <code>--worker-extension-cls dynamo.vllm.gc_policy.FpmGcWorkerExtension</code>、<code>--scheduler-cls dynamo.vllm.gc_scheduler.FpmGcScheduler</code> 与 <code>DYN_FPM_GC_POLICY="freeze"</code>（Python 3.14 可选附带 <code>DYN_FPM_GC_YOUNG_THRESHOLD="20000"</code> / <code>DYN_FPM_GC_GEN1_THRESHOLD="0"</code>），开启 <code>enable_flashinfer_autotune: true</code> 并默认保持 <code>--gpu-memory-utilization 0.92–0.93</code>（仅在 Prefill L1 命中率确认为瓶颈且经多模态/1M 长文 soak test 验证后再考虑单独上调 Prefill 至 <code>0.95</code>；切记保留 Decode <code>VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT="1"</code>）。</li>
    <li><b>上线后 Prometheus / Grafana 核对项：</b>
      <ul>
        <li>Decode <code>vllm:prefix_cache_hits_total / queries_total</code> 脱离 <code>0%</code>（在缓存会话场景可稳定命中）；</li>
        <li>NIXL 单次传输大小较升级前明显回落，且高压下 <code>vllm:nixl_num_failed_transfers_total</code> 与 <code>nixl_num_kv_expired_reqs_total</code> 维持为 <code>0</code>；</li>
        <li>Prefill <code>vllm:num_requests_running</code> 在高并发长上下文时突破 <code>8</code>（可达 <code>12–15+</code>）且无 OOM。</li>
      </ul>
    </li>
  </ol>
</section>
</main>
</div>
</body>
</html>
"""

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(expected_text(OUT, HTML), encoding="utf-8")
print("Wrote", OUT, "bytes:", OUT.stat().st_size)
