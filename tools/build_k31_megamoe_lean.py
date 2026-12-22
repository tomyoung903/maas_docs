#!/usr/bin/env python3
"""Build one self-contained MegaMoE article with line-linked Lean proofs.

The editable page template is here. The two downloadable programs and the
toolchain pin live next to the output in docs/k31-megamoe-lean/.
"""
import argparse
import hashlib
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.inject_maas_annotator import expected_text

PACK = ROOT / 'docs' / 'k31-megamoe-lean'
OUTPUT = PACK / 'index.html'
PAGE = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Kimi K3.1 Pro 的 B300 MegaMoE 实例。用 Lean 证明按专家补齐行数达到下界，构造分块数与远端激活读取的反例。含交互图、完整证明与复算脚本。">
<title>用 Lean 检查 K3.1 MegaMoE 的最优性｜B300 分块与远端读取</title>
<style>
:root{--ink:#182837;--muted:#526574;--subtle:#657484;--line:#dbe3e8;--shade:#f4f7fa;--teal:#006d61;--teal-ink:#05594f;--tint:#e2f4ef;--blue:#4155ae;--blue-tint:#e9edff;--warm:#914d11;--mono:"SFMono-Regular",Consolas,"Liberation Mono",monospace;--sans:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif}
*{box-sizing:border-box}
html{scroll-padding-top:26px;overflow-x:clip}
body{margin:0;background:#fff;color:var(--ink);font:16px/1.84 var(--sans);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
a{color:var(--teal);text-underline-offset:4px;text-decoration-thickness:1px}
a:hover{color:#003e37}
:focus-visible{outline:3px solid #279e96;outline-offset:4px}
::selection{background:#bce6db;color:#132c29}
code,kbd,pre,.mono{font-family:var(--mono);font-variant-ligatures:none}
p,ul,ol{margin:0 0 16px}
p:last-child{margin-bottom:0}
b,strong{font-weight:670}
code{font-size:.9em;background:#f0f4f7;border-radius:4px;padding:.12em .32em;overflow-wrap:anywhere}
a code{color:inherit;background:#e6f3ef}
a.proof{font:600 13px/1.65 var(--mono);display:inline-block;text-decoration:none;border-bottom:1px dotted currentColor}
small,.small,figcaption{font-size:14px;line-height:1.75;color:var(--muted)}
button,input{font:inherit}
button{cursor:pointer}
button:disabled{cursor:default;opacity:.55}
button{border:1px solid #cdd8de;border-radius:6px;background:white;color:var(--ink);font-weight:570;font-size:14px;padding:6px 12px;line-height:1.4}
button:hover{border-color:var(--teal);color:var(--teal)}
button[aria-pressed=true]{border-color:var(--teal);color:var(--teal);box-shadow:inset 0 0 0 1px var(--teal);background:#f2faf8}
header{border-bottom:1px solid var(--line)}
.top{display:flex;gap:12px;align-items:center;max-width:1190px;margin:auto;padding:16px 25px;line-height:1.25;font-size:14px;color:var(--muted)}
.top a{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:700;text-decoration:none;color:var(--ink)}
.top .slash{color:#b4c1c8;margin:0 3px}
.top .right{margin-left:auto;display:flex;align-items:center;gap:7px;font:12px var(--mono)}
.grid{max-width:1190px;padding:46px 25px 115px;margin:auto;display:grid;grid-template-columns:206px minmax(0,870px);justify-content:space-between;gap:40px}
nav{position:sticky;top:38px;align-self:start;max-height:calc(100vh - 68px);overflow:auto;padding-bottom:20px;font-size:14px}
nav .over{font-size:12px;letter-spacing:.1em;font-weight:650;color:var(--subtle);margin:0 0 13px 13px}
nav a{display:flex;align-items:baseline;gap:13px;white-space:nowrap;padding:8px 8px 8px 13px;text-decoration:none;color:var(--muted);line-height:1.5;border-left:2px solid #dfe6eb}
nav a[aria-current=location]{color:var(--teal);font-weight:670;border-color:var(--teal);background:linear-gradient(90deg,#edf8f5,transparent)}
nav a span,.kicker,.figno,.num{font:600 12px/1.4 var(--mono);letter-spacing:.055em}
nav a span{color:#81929d}
nav a[aria-current] span{color:var(--teal)}
nav .navfoot{border-top:1px solid var(--line);margin-top:22px;padding:18px 0 0 13px}
nav .navfoot a{display:inline-flex;border:none;align-items:center;font-weight:600;gap:9px;padding:0;color:var(--teal)}
nav .navfoot small{display:block;font-size:12px;margin-top:7px}
main{min-width:0}
.kicker{display:flex;gap:11px;align-items:center;color:var(--teal);letter-spacing:.065em;font-size:13px}
.kicker:before{content:"";display:block;width:29px;height:3px;background:var(--teal)}
h1,h2,h3{font-weight:700;line-height:1.4;margin:0;text-wrap:balance;letter-spacing:-.018em}
h1{font-size:clamp(31px,3.15vw,42px);margin:11px 0 14px;letter-spacing:-.035em}
.lead{font-size:18px;line-height:1.8;color:#415765;margin:0 0 24px}
.lead strong{color:var(--ink)}
section+section{border-top:1px solid var(--line);padding-top:36px;margin-top:42px}
h2{display:flex;align-items:baseline;gap:13px;margin-bottom:15px;font-size:26px}
h3{font-size:19px;margin:24px 0 10px}
.num{flex:none;color:var(--teal);font-size:15px}
figure{margin:20px 0 24px;min-width:0}
.lab{border:1px solid #cfdce2;border-radius:12px;padding:20px 24px 18px;background:linear-gradient(#f6f9fb 0%,#fff 100%)}
.fighead,.between{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.fighead strong{font-size:16px}
.figno{font-weight:550;color:var(--muted);font-size:12px}
.fighead .figno{display:inline-block;margin-right:10px;color:var(--teal)}
.fighead small{font-size:13px}
.controls{display:flex;gap:20px;align-items:center;margin:18px 0 20px}
.range{flex:1;min-width:115px;accent-color:var(--teal);cursor:pointer;margin:0;height:22px}
.controls label{white-space:nowrap;color:var(--muted);font-size:14px}
.controls output{font:700 19px var(--mono);color:var(--ink);display:inline-block;text-align:center;min-width:3ch}
.presets{display:flex;gap:5px}
.presets button{font:600 13px var(--mono);padding:6px 9px}
.legend{display:flex;align-items:center;gap:15px;font-size:12px;color:var(--muted)}
.legend span{display:flex;align-items:center;gap:6px}
.legend i{display:inline-block;width:14px;height:12px;border:1px solid #c4d1da;border-radius:2px}
.legend i.valid{background:#657e92;border-color:#657e92}
.pad{background:repeating-linear-gradient(135deg,#eaf0f4 0px,#eaf0f4 4px,#a3b3be 4px,#a3b3be 6px)}
.track-row{display:grid;grid-template-columns:89px minmax(0,1fr) 95px;align-items:center;gap:16px;margin:14px 0;color:var(--blue)}
.track-row.green{color:var(--teal)}
.track-label{font:700 17px var(--mono)}
.track-label small{font:13px var(--sans);display:block;margin-top:4px;color:currentColor}
.blocks{display:flex;align-items:center;gap:5px;min-width:0}
.block{position:relative;display:flex;height:47px;overflow:hidden;border-radius:5px;isolation:isolate}
.real{background:currentColor}
.block span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:white;font:600 14px var(--mono);text-shadow:0 1px 2px #001a2b69}
.block:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0,transparent calc(100% / var(--cells) - 1px),rgba(255,255,255,.38) calc(100% / var(--cells) - 1px),rgba(255,255,255,.38) calc(100% / var(--cells)));pointer-events:none}
.track-sum{text-align:right;font-size:14px;font-weight:680}
.track-sum small{display:block;font-size:13px;line-height:1.4;font-weight:420}
.track-label,.track-sum{line-height:1.35}
.lab-note{border-top:1px solid var(--line);margin-top:18px;padding-top:12px;color:var(--ink);font-size:15px;line-height:1.75}
.lab-note strong{color:var(--teal)}
.note{border-left:3px solid var(--teal);padding:12px 18px;background:#f0f8f6;font-size:15px;line-height:1.8;margin:18px 0}
.note strong{color:var(--teal-ink)}
.warn{border-left-color:#bc792a;background:#fff8ed}
.warn strong{color:var(--warm)}
.formula{background:#f6f8fb;border-radius:8px;text-align:center;overflow:auto;padding:13px 16px;margin:17px 0;font-family:Cambria,"Times New Roman","Microsoft YaHei",serif;font-size:21px;line-height:1.75;font-variant-numeric:tabular-nums}
.formula small{display:block;font:13px/1.8 var(--sans);margin-top:6px}
.eq{white-space:nowrap}
.eq sub,.eq sup{font-size:.68em}
.eqs{display:flex;justify-content:center;gap:12px 26px;flex-wrap:wrap}
.scroll{overflow:auto;margin:16px 0 21px}
table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.65}
td,th{padding:11px 13px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{font-size:14px;color:#425565;background:#f3f6f9;font-weight:660}
td:first-child,th:first-child{white-space:nowrap}
.numeric th:not(:first-child),.numeric td:not(:first-child){text-align:right;white-space:nowrap}
th:first-child{border-radius:6px 0 0 0}
th:last-child{border-radius:0 6px 0 0}
.accent{font-weight:680;color:var(--teal)}
.compare{color:var(--blue);font-weight:660}
dl.steps{counter-reset:step;padding:0;margin:12px 0 18px}
dl.steps dt{font-weight:660;margin:18px 0 2px;position:relative;padding-left:34px}
dl.steps dt:before{counter-increment:step;content:counter(step);font:600 13px/24px var(--mono);text-align:center;position:absolute;left:0;top:2px;width:23px;border-radius:50%;background:var(--tint);color:var(--teal)}
dl.steps dd{margin:0 0 0 34px;color:#3c5260}
.flow{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin:12px 0 6px}
.owner{background:#fff;min-width:0;border:1px solid var(--line);border-radius:7px;text-align:center;padding:11px 2px 8px;font-size:12px;line-height:1.7}
.owner b{display:block;font:650 13px/1.5 var(--mono)}
.owner .ids{display:flex;justify-content:center;gap:4px;margin:10px 0}
.ids span{padding:2px 4px;border-radius:4px;background:var(--blue-tint);color:#364896;font:600 12px/1.7 var(--mono)}
.owner .count{font-size:14px;color:var(--teal);font-weight:700}
.owner.local{background:var(--tint);border-color:#8dc7b9;color:var(--teal-ink)}
.local .ids span{background:#fff;color:var(--teal-ink)}
.owner .detail{font-size:11px;color:var(--muted)}
details{border:1px solid var(--line);margin:16px 0;border-radius:8px}
summary{cursor:pointer;font-weight:640;padding:13px 16px;font-size:15px}
summary::marker{color:var(--teal)}
.inner{padding:0 16px 15px;font-size:15px}
.inner .scroll{margin:5px 0}
pre{margin:14px 0;overflow:auto;border-radius:8px;padding:15px 17px;font:13.5px/1.8 var(--mono);background:#15263a;color:#f2f6fc;tab-size:2}
pre code{color:inherit;background:none;padding:0;font:inherit;overflow-wrap:normal}
.actions{display:flex;gap:9px;flex-wrap:wrap;margin:16px 0 14px}
.actions a{display:inline-flex;align-items:center;gap:9px;font-size:14px;font-weight:680;line-height:1.5;padding:9px 14px;border-radius:7px;background:#fff;border:1px solid #a9c7c3;text-decoration:none}
.actions a.main{background:var(--teal);color:white;border-color:var(--teal)}
.actions a:hover{box-shadow:0 0 0 2px #c0e2d9}
.source{overflow:hidden}
.source pre{border-radius:0;margin:0;padding:12px 0 15px;max-height:62vh;scroll-padding-top:50px;line-height:1.65}
.source .line{display:block;min-width:max-content;padding:0 18px 0 0;border-left:3px solid transparent}
.line b{font-weight:400;font-size:12px;color:#93aabe;display:inline-block;width:4.9em;text-align:right;padding-right:1.4em;user-select:none}
.line.cm{color:#a8ddca}
.line.hl{background:#244b61;border-left-color:#70ecd3}
.line.kw{color:#bce2ff}
.tools{background:#edf3f7;padding:10px 13px;font-size:13px}
.tools button{padding:5px 10px;font-size:13px}
#copyState{margin-right:auto;color:var(--teal)}
.foot{border-top:1px solid var(--line);color:var(--muted);padding-top:16px;margin-top:30px;font-size:13px}
.refs li{margin-bottom:8px}
ol,ul{padding-left:1.45em}
.sources td{overflow-wrap:anywhere}
.sources td:first-child{white-space:normal;width:48%}
@media(max-width:1040px){.grid{grid-template-columns:164px minmax(0,1fr);gap:27px;padding:32px 21px 90px}.flow{grid-template-columns:repeat(4,minmax(0,1fr))}.lab{padding:17px}.controls{gap:12px}}
@media(max-width:850px){.grid{display:block;max-width:810px;padding:24px 18px 75px}nav{position:static;max-height:none;display:flex;flex-wrap:wrap;gap:6px 15px;padding-bottom:25px}nav a{padding:1px;border:0;font-size:13px;gap:6px}nav a[aria-current=location]{background:none}nav .navfoot,nav .over,.top .right{display:none}.top{padding:13px 18px}.lead{font-size:17px}.controls{flex-wrap:wrap}.controls .presets{flex:auto}.track-row{grid-template-columns:71px minmax(0,1fr) 77px;gap:10px}.track-label{font-size:15px}.track-label small{font-size:12px}h2{font-size:23px}}
@media(max-width:560px){body{font-size:15px}.track-row{grid-template-columns:1fr auto}.blocks{grid-column:1 / -1;grid-row:2}.track-label small,.track-sum small{display:inline;margin:0 0 0 6px}.block{height:38px}.block span{font-size:12px}.lab{padding:14px}.controls{gap:12px}.controls .range{min-width:80px}.flow{grid-template-columns:repeat(2,1fr)}h1{font-size:29px}h2{font-size:21px}td,th{padding:9px 8px}section+section{margin-top:32px;padding-top:28px}.formula{font-size:18px}}
@media print{nav,.top .right,.controls,.tools,.actions{display:none}.grid{display:block;padding:0}.source pre{max-height:none;white-space:pre-wrap}.lab,.formula,tr{break-inside:avoid}body{font-size:11pt}*{print-color-adjust:exact}}
</style>
</head>
<body>
<header><div class="top">
<a href="../"><svg width="24" height="23" viewBox="0 0 24 23" aria-hidden="true"><path fill="#006d61" d="M1 1h9v9H1zm12 0h10v9H13zM1 13h9v9H1z"/><path fill="#405caf" d="M13 13h10v9H13z"/></svg>MaaS Docs</a>
<span class="slash">/</span><span>推理内核</span>
<span class="right"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.5" fill="#d1eee6"/><path d="m4.5 8 2.2 2.2L11.5 5.5" stroke="#006d61" stroke-width="1.7" fill="none"/></svg>Lean 4.37.1 · Std</span>
</div></header>
<div class="grid">
<nav aria-label="本文目录">
<div class="over">本文目录</div>
<a href="#intro" aria-current="location"><span>01</span>从 92 行看问题</a>
<a href="#rows"><span>02</span>证明行数下界</a>
<a href="#tiles"><span>03</span>构造分块反例</a>
<a href="#dispatch"><span>04</span>检查远端读取</a>
<a href="#limits"><span>05</span>假设与性能边界</a>
<a href="#implementation"><span>06</span>实现与实测</a>
<a href="#source"><span>07</span>下载与复跑</a>
<a href="#references"><span>08</span>核对实现</a>
<div class="navfoot"><a href="MegaMoE.lean" download>↓ 下载 Lean 源码</a><small>34 条关键定理已检查</small></div>
</nav>
<main>
<section id="intro">
<div class="kicker">KIMI K3.1 PRO　/　B300　/　EP8</div>
<h1>MegaMoE 的行数最少，分块也最少吗？</h1>
<p class="lead">一个专家收到 92 行输入。两种方案都只计算 96 行，其中一种在计数模型里却要发出两倍的矩阵乘加指令。用 Lean 把<strong>行数、分块数和远端读取次数</strong>分别写成命题，就能看出内核还可以在哪些地方改进。</p>
<figure class="lab" aria-labelledby="lab1title">
<div class="fighead"><strong id="lab1title"><span class="figno">图 01</span>同一个专家，两种分块容量</strong><div class="legend"><span><i class="valid"></i>有效行</span><span><i class="pad"></i>补齐行</span></div></div>
<div class="controls">
<label for="tokens">有效行数 <output for="tokens" id="nOut">92</output></label>
<input class="range" id="tokens" type="range" min="1" max="160" step="1" value="92">
<div class="presets" aria-label="行数示例"><button data-n="80">80</button><button data-n="81">81</button><button data-n="92" aria-pressed="true">92</button><button data-n="97">97</button></div>
</div>
<div class="track-row"><div class="track-label">B = 80<small>默认容量</small></div>
<div class="blocks" id="b80">48 行 + 44 行</div><div class="track-sum" id="s80">2 块 · 96 行<small>补齐 4 行</small></div></div>
<div class="track-row green"><div class="track-label">B = 96<small>候选容量</small></div>
<div class="blocks" id="b96">92 行</div><div class="track-sum" id="s96">1 块 · 96 行<small>补齐 4 行</small></div></div>
<figcaption class="lab-note" id="rowNote" aria-live="polite">两种方案都处理 96 行。容量为 80 时分成两块，容量为 96 时一块就能装下。</figcaption>
<p class="small" style="margin-top:7px">拖动滑块只重算整数模型。每小格对应 16 行，留白分隔不同的块。这里固定每卡 80 个输入 token，只改变单个专家收到的路由行数。</p>
</figure>
<p><a href="#implementation">直接看实现和实测结果</a>　·　<a href="#source">下载 Lean 和 CUDA 源码</a></p>
<p>这项分析针对 DeepGEMM 的融合内核。它在一次内核调用中完成路由分发、两次专家矩阵乘法、SiTU 激活和结果合并。模型使用 8 张 GPU、896 个专家，每个 token 选 16 个不同的专家。<strong>一条 token 到专家的分配记作一行。</strong>同一个 token 可以贡献 16 行。</p>
<div class="scroll"><table><thead><tr><th>检查的目标</th><th>结论</th><th>证明范围</th></tr></thead><tbody>
<tr><td>每个专家的计算行数</td><td class="accent">已达下界</td><td>专家独立，矩阵指令按 16 行对齐。</td></tr>
<tr><td>分块和矩阵指令数</td><td class="compare">存在反例</td><td>构造的 640 个 token 让默认方案多发一倍指令。</td></tr>
<tr><td>远端激活读取次数</td><td class="compare">存在反例</td><td>同一张目标卡可以保留并复用一份输入。</td></tr>
<tr><td>整个内核的执行时间</td><td>尚无结论</td><td>还要计入流水线、并发、访存与同步开销。</td></tr>
</tbody></table></div>
</section>

<section id="rows">
<h2><span class="num">02</span>先证明行数已经最少</h2>
<p>固定一个专家，记它的有效行数为 <i>n</i>，每个分块最多容纳 <i>B</i> 行。内核用两个协作线程块（CTA）执行矩阵乘法，交换了操作数的布局，让 token 行数落在矩阵指令的 <i>N</i> 维。这里使用的指令形状要求该维度为 16 的倍数。<a href="#ref-nvidia">核对 NVIDIA 规格</a></p>
<div class="formula"><div class="eq"><i>A</i>(<i>n</i>) = 16 ⌈<i>n</i> / 16⌉</div><small>任何覆盖全部输入的方案都至少要处理这么多行。⌈·⌉ 表示向上取整。</small></div>
<p>关键在于调度器会按最后一块的有效行数修改矩阵指令。直接用“分块数 × 最大容量”估算计算量，会把并未参与乘法的空位也算进去。</p>
<dl class="steps">
<dt>先算需要几块</dt><dd>对 <i>n</i> &gt; 0，取 <i>k</i> = ⌈<i>n</i> / <i>B</i>⌉。92 行、容量 80，需要 2 块。</dd>
<dt>再把行均匀分配给各块</dt><dd>步长 <i>s</i> = <i>A</i>(⌈<i>n</i> / <i>k</i>⌉)。每块平均 46 行，向上对齐到 48 行。前面的 <i>k</i> − 1 块都填满这个步长，末块剩 44 行。</dd>
<dt>只有最后一块可能需要补齐</dt><dd>令 <i>p</i> = (<i>k</i> − 1)<i>s</i>。由于 <i>p</i> 已经是 16 的倍数，末块补齐后的总行数正好等于整批一次性补齐的结果。零行时无需调度。</dd>
</dl>
<div class="formula"><div class="eq"><i>p</i> + <i>A</i>(<i>n</i> − <i>p</i>) = <i>A</i>(<i>n</i>)</div><small>在本例中，48 + 16 × ⌈44 / 16⌉ = 96。</small></div>
<p><a class="proof" href="#proof-rowCost">rowCost</a> 证明当前算法达到下界。<a class="proof" href="#proof-rowOptimal">rowOptimal</a> 将它与任意覆盖 <i>n</i> 行、每块按 16 对齐的替代方案比较。这两条证明对任意正的 16 倍数容量都成立。换一种指令布局或允许跨专家打包，就需要重新推导下界。</p>
<div class="note"><strong>这一步怎样改变优化方向？</strong> 继续调整同一专家的行划分，无法再省掉末尾那 4 行。于是把问题改成“同样多的行，是否能用更少次发射来计算？”</div>
</section>

<section id="tiles">
<h2><span class="num">03</span>用一批合法路由推翻“分块总是最少”</h2>
<p>此处考察 SM103、至少 148 个 SM、MXFP8 激活与 MXFP4 权重的推理分支。没有手动覆盖分块大小时，调度器根据平均负载选择容量。每卡输入 80 个 token，8 卡共 640 个。每个专家平均收到约 11.43 行，因此该分支选 <i>B</i> = 80。实现也支持 <i>B</i> = 96。</p>
<div class="formula"><span class="eq">640 × 16 / 896 ≈ 11.43</span><small>这个均值包含没有收到任何行的专家。它无法告诉调度器有多少专家刚好超过 80 行。</small></div>
<h3>第一个分歧区间出现在 81 至 96 行</h3>
<p>若 1 ≤ <i>n</i> ≤ 80，两种容量都能一次装下。若 81 ≤ <i>n</i> ≤ 96，容量 80 需要两块，容量 96 只需一块。<a class="proof" href="#proof-threshold">threshold</a> 证明区间内两者都只计算 96 行。现在需要构造一批符合 top-16 规则、让所有活跃专家都落入这个区间的输入。</p>
<p>把 640 个 token 顺序分成 7 组，前 6 组各 92 个，最后一组 88 个。每组选一套独立的 16 个专家，每张 GPU 上各选 2 个。同组 token 使用相同专家，不同组互不重叠。</p>
<div class="scroll"><table class="numeric"><thead><tr><th>分组</th><th>token 数</th><th>活跃专家</th><th>每位专家的行数</th><th>分配行数</th></tr></thead><tbody>
<tr><td>前 6 组</td><td>6 × 92</td><td>96</td><td>92</td><td>8,832</td></tr>
<tr><td>最后一组</td><td>88</td><td>16</td><td>88</td><td>1,408</td></tr>
<tr><td><strong>合计</strong></td><td>640</td><td>112</td><td>88 或 92</td><td>10,240</td></tr>
</tbody></table></div>
<details><summary>展开路由公式，检查每个 token 的 16 个专家是否互异</summary><div class="inner">
<p>设全局 token 行号 <i>t</i> ∈ {0,…,639}，槽位 <i>j</i> ∈ {0,…,15}。每卡拥有连续编号的 112 个专家。源卡编号为 ⌊<i>t</i>/80⌋，目标卡编号为 ⌊<i>j</i>/2⌋。</p>
<div class="formula"><span class="eq"><i>e</i>(<i>t</i>, <i>j</i>) = 112 ⌊<i>j</i> / 2⌋ + 2 ⌊<i>t</i> / 92⌋ + (<i>j</i> mod 2)</span></div>
<p>第一项选目标卡，第二项选组内的一对专家，末项选这对中的一位。专家编号都在 0 到 895 之间。<a class="proof" href="#proof-different">different</a> 证明同一 token 的不同槽位不会重复。<a class="proof" href="#proof-exact_owner_group">exact_owner_group</a> 和 <a class="proof" href="#proof-summarize">summarize</a> 把分组与汇总公式对应起来。这个输入满足索引约束，实际模型产生这种分布的频率未知。</p>
</div></details>
<h3>固定同一批输入，只改变容量</h3>
<div class="scroll"><table class="numeric"><thead><tr><th>单层、8 卡合计</th><th class="compare">默认 B = 80</th><th class="accent">候选 B = 96</th><th>变化</th></tr></thead>
<tbody>
<tr><td>有效行数</td><td>10,240</td><td>10,240</td><td>相同</td></tr>
<tr><td>补齐后的行数</td><td>10,752</td><td>10,752</td><td>相同</td></tr>
<tr><td>专家 M 分块</td><td>224</td><td>112</td><td class="accent">−50%</td></tr>
<tr><td>CTA 对任务</td><td>8,512</td><td>4,256</td><td class="accent">−50%</td></tr>
<tr><td>矩阵指令发射次数（模型值）</td><td>903,168</td><td>451,584</td><td class="accent">−50%</td></tr>
</tbody></table></div>
<p>有 112 位活跃专家，每位至少占用一块。<a class="proof" href="#proof-minimal">minimal</a> 证明在这批输入上 96 达到分块数下界，其他容量也可能并列最优。<a class="proof" href="#proof-fewer">fewer</a> 用这个反例推翻默认容量总能最小化分块数的命题。</p>
<details><summary>为什么一个 M 分块对应 38 个 CTA 对任务、4,032 次矩阵指令发射？</summary><div class="inner">
<p>只计路由专家的两次投影。双 CTA 每次覆盖 256 个输出通道，每次矩阵乘加指令沿归约维度推进 32 个元素。每个分块的有效行数会影响指令宽度。下表给出模型里的发射次数。</p>
<div class="scroll"><table class="numeric"><thead><tr><th>投影</th><th>CTA 对任务</th><th>每任务发射</th><th>合计</th></tr></thead><tbody>
<tr><td>门控与上投影</td><td>6,144 / 256 = 24</td><td>3,584 / 32 = 112</td><td>2,688</td></tr>
<tr><td>下投影</td><td>3,584 / 256 = 14</td><td>3,072 / 32 = 96</td><td>1,344</td></tr>
</tbody></table></div>
<p>合计 38 个任务和 4,032 次发射。<a class="proof" href="#proof-issues">issues</a> 核对上述乘积。该值来自源码循环的计数模型，未使用 GPU 性能计数器。单次指令做的乘加量随宽度变化，不能把指令数的比例直接套到 FLOPs 或时间上。</p>
</div></details>
<div class="note warn"><strong>反例有多典型？</strong> 另取 92 层均匀合成路由，容量 80 和 96 都是 82,430 块，分块数没有减少。实际选型前，应先检查真实路由里有多少位专家会因为改变容量而少分一块。</div>
</section>

<section id="dispatch">
<h2><span class="num">04</span>16 个专家需要 16 份激活吗？</h2>
<p>再看同一批路由的分发阶段。内核按专家为每条路由生成一张任务票。追踪这张票访问的地址，会发现<strong>门控权重随槽位而变，激活向量与缩放因子只随源 token 而变</strong>。当同一张目标卡上的两位专家需要同一个 token，两个任务可以共用这份输入。</p>
<figure class="lab" aria-labelledby="lab2title">
<div class="fighead"><strong id="lab2title"><span class="figno">图 02</span>同一 token 的 16 条路由</strong><small id="src">源卡 GPU 0</small></div>
<div class="controls">
<label for="tokenId">全局行号 <output for="tokenId" id="tOut">0</output></label>
<input class="range" id="tokenId" type="range" min="0" max="639" value="0" step="1">
<div class="presets" aria-label="选择一个 token"><button data-t="0" aria-pressed="true">0</button><button data-t="80">80</button><button data-t="92">92</button><button data-t="639">639</button></div>
</div>
<div class="flow" id="owners">GPU 0 上的专家 0 和 1 直接读取本地输入。其余 7 张卡各有两位专家，每张卡只需取回一份远端激活。</div>
<figcaption class="lab-note" id="netNote" aria-live="polite">逐路由取回 14 份，按目标卡复用只需 7 份。每条路由仍使用自己的专家编号、槽位和门控权重。</figcaption>
<p class="small" style="margin-top:7px">框内的两个数字是专家编号，箭头表示复用前后的远端载荷请求数。行号从 0 变到 80 时，源卡改变。变到 92 时，整组专家也随之改变。</p>
</figure>
<h3>把“可以复用”写成两个可检查的命题</h3>
<p>在同一层、同一次分发内，用三元组 <code>（源卡，token 行号，目标卡）</code> 标识一份远端载荷。每个键代表一份完整、不可变的输入，目标卡可以把它保留到最后一个本地消费者读完。每个目标一开始都没有源卡的副本。模型逐个目标计数，不考虑预存副本、压缩编码或跨卡多播。</p>
<dl class="steps">
<dt>每条路由看到的数据能否保持一致？</dt>
<dd><a class="proof" href="#proof-preserve">preserve</a> 证明，只对载荷键去重，按原顺序保留完整路由记录，任意确定性的逐路由函数都会得到与直接访问源输入相同的结果。这一步没有模拟 GPU 的并发写入和浮点归约顺序。</dd>
<dt>还能再少取一份吗？</dt>
<dd><a class="proof" href="#proof-optimalPulls">optimalPulls</a> 证明，在一次请求只覆盖一个键的模型内，任何能给每条路由提供输入的计划都要包含全部不同的远端键。每个键只取一次就达到这个下界。</dd>
</dl>
<p>行号 0 的 16 位专家均不相同，其中 2 位在本卡，14 位分布在另外 7 张卡。<a class="proof" href="#proof-witness">witness</a> 直接检查了这条路由。<a class="proof" href="#proof-two_per_owner">two_per_owner</a> 证明反例中每个 token 在每张卡上都恰好选中两个专家。</p>
<div class="formula"><span class="eq">3,584 + 3,584 / 32 = 3,696 字节</span><small>每份输入有 3,584 个 FP8 元素，每 32 个元素共用 1 字节 UE8M0 缩放因子。此处不计门控权重、路由元数据和返回结果。</small></div>
<div class="scroll"><table class="numeric"><thead><tr><th>统计范围</th><th>逐路由读取</th><th>按目标卡复用</th></tr></thead><tbody>
<tr><td>行号 0 的远端请求数</td><td>14</td><td>7</td></tr>
<tr><td>行号 0 的逻辑载荷</td><td>51,744 字节</td><td>25,872 字节</td></tr>
<tr><td>640 个 token 的远端请求数</td><td>8,960</td><td>4,480</td></tr>
</tbody></table></div>
<h3>换一批路由，哪一项仍有优化空间？</h3>
<p>复算脚本另外生成了 92 层均匀合成路由，每层 640 个 token，每个 token 在 896 位专家中不放回地抽取 16 位。各层独立计数，共有 942,080 条路由。这个对照用来检查结论对输入分布的敏感程度。</p>
<div class="scroll"><table class="numeric"><thead><tr><th>同一份合成样本</th><th>原方案</th><th>候选方案</th><th>降幅</th></tr></thead><tbody>
<tr><td>M 分块数，80 与 96</td><td>82,430</td><td>82,430</td><td>0%</td></tr>
<tr><td>远端请求数，逐路由与按目标卡</td><td>824,423</td><td>364,545</td><td class="accent">55.78%</td></tr>
</tbody></table></div>
<p>逻辑载荷相差 459,878 × 3,696 = 1,699,709,088 字节。Python 生成样本并计数，<a class="proof" href="#proof-synthetic">synthetic</a> 仅核对给定计数的差值、字节数和比例区间。缓存、请求合并和本地暂存会改变实际开销，<strong>55.78% 是逻辑请求数的降幅，NVLink 流量与耗时仍需实测。</strong></p>
</section>

<section id="limits">
<h2><span class="num">05</span>这些证明能帮我们少做哪些实验？</h2>
<p>这里最有用的线索来自写命题时必须作出的选择。要证明“最优”，先要说清楚哪些方案可以互相比较，以及拿什么量比较。沿着源码分别写出三个目标，就能看见原先混在一起的开销。</p>
<div class="scroll"><table><thead><tr><th>证明的前提</th><th>从证明中得出的决策</th><th>需要重新检查的情形</th></tr></thead><tbody>
<tr><td>每位专家独立计算<br>指令按 16 行对齐</td><td>同一布局下，停止搜索能减少补齐行数的分法。</td><td>改用更细的指令粒度，或允许跨专家打包。</td></tr>
<tr><td>固定投影形状<br>两种容量都可选</td><td>先按真实的专家负载直方图计算分块数差值，再决定是否测试容量 96。</td><td>更改 CTA 形状、专家维度或调度分支。</td></tr>
<tr><td>输入不变且能安全保留<br>一次传递覆盖一个键</td><td>只去重激活和缩放因子。优先量化真实路由中同卡复用的机会。</td><td>目标卡存储不足、出现并发覆盖，或硬件已合并请求。</td></tr>
</tbody></table></div>
<h3>证明怎样帮助发现反例</h3>
<p>最初的猜测是“容量 80 需要两块，会浪费很多补齐行”。逐块写出 <a class="proof" href="#proof-executedRows">executedRows</a> 后，末块动态缩短的细节让这个猜测失效。换成分块数，向上取整的第一个跳变点正好是 81。选定 81 至 96 的区间，再反推满足 top-16 的路由，就能用一批确定的输入推翻普遍最优性。远端读取同理，写出保证语义不变所需的最小信息后，专家槽位可以从载荷键里移除。</p>
<p>研究者负责读源码、提出模型和选择反例。Lean 检查这些前提下的推导，能指出一个证明在哪一步还缺条件。源码、编译器、GPU 和计时数据之间的对应关系仍需单独验证。</p>
<h3>少了 4,256 个任务，什么时候才会更快？</h3>
<p>作一个有意简化的假设。两种方案共有相同的基础时间，每个 CTA 对任务在关键路径上都增加相同的成本 <i>c</i>，其余时间记为 <i>p</i><sub>80</sub> 和 <i>p</i><sub>96</sub>。在这个可加模型中，候选方案更快的充要条件为</p>
<div class="formula"><span class="eq"><i>p</i><sub>96</sub> &lt; <i>p</i><sub>80</sub> + 4,256 <i>c</i></span><small><a class="proof" href="#proof-crossing">crossing</a> 使用同一单位的非负整数证明这个等价关系。它没有为这些量指定 B300 实测值。</small></div>
<p>GPU 会并行执行任务，较宽的指令可能改变流水线占用和并发度。模型把这些差异都留在了未知项里。复用激活还需要缓冲区和同步。参考实现按全局行号直接寻址，每张目标卡为这批输入预留 640 × 3,696 = 2,365,440 字节，约 2.26 MiB，仅用于激活与缩放因子。</p>
<div class="note"><strong>最小验证方案</strong>　先固定真实路由、权重和输入，离线计算每层少了几块、重复了多少远端键。只对有差异的层分别测试改变容量和复用激活，核对输出误差、同步正确性、最慢一张卡的耗时及实测链路字节数。最后再用相同请求负载检查端到端吞吐。本文没有给出 B300 加速比。</div>
</section>

<section id="implementation">
<h2><span class="num">06</span>实现一个同时达到三个下界的方案</h2>
<p>我们把目标限定为三个可数的量。给定一批已确定的 top-16 路由，保持每条路由的输入、专家编号、门控权重和归约顺序。每位专家独立调度，每块最多容纳 96 行，计算宽度是 16 的倍数。每张卡为需要的远端 token 保留一份只读副本。路由表、缓冲区和源卡地址在本次分发期间保持有效。</p>
<div class="formula"><div class="eqs"><span class="eq">分块数 = ∑<sub>e</sub> ⌈<i>n</i><sub>e</sub> / 96⌉</span><span class="eq">计算行数 = ∑<sub>e</sub> 16 ⌈<i>n</i><sub>e</sub> / 16⌉</span></div>
<small>远端载荷数等于所有不同远端键的数量。<i>n</i><sub>e</sub> 为专家 <i>e</i> 收到的行数，求和覆盖所有专家。</small></div>
<p><a class="proof" href="#proof-jointOptimal">jointOptimal</a> 同时给出三项逐项下界。任何满足这些限制的替代方案都无法减少其中一项。这样就不需要为三项预设权重。若允许每块超过 96 行，通用的分块结论需要重算。对前面那批 88 和 92 行的反例，<a class="proof" href="#proof-smallOptimal">smallOptimal</a> 证明即使放宽容量，每位活跃专家也仍需一块。</p>
<h3>两版实现分别验证什么？</h3>
<div class="scroll"><table><thead><tr><th>步骤</th><th>可执行的 Lean 实现</th><th>CUDA 参考实现</th></tr></thead><tbody>
<tr><td>复用输入</td><td><code>cache</code> 和 <code>fetch</code> 物化键值表，<a class="proof" href="#proof-cacheOptimal">cacheOptimal</a> 证明取值正确且表长最小。</td><td><code>stage</code> 在每张目标卡检查 16 个槽位。需要时由 128 个线程分摊 231 个 16 字节片段。<a class="proof" href="#proof-stageExact">stageExact</a> 和 <a class="proof" href="#proof-stripe">stripe</a> 分别核对目标卡条件和复制索引。</td></tr>
<tr><td>生成分块</td><td><code>pack96</code> 先取满 96 行，末块按 16 行补齐。<a class="proof" href="#proof-packing">packing</a> 证明把分块拼回去恰好还原输入。</td><td><code>make_tiles</code> 每位专家用一个 warp 按原顺序收集路由索引。<a class="proof" href="#proof-tileSlice">tileSlice</a> 核对第 <i>i</i> 块从第 96<i>i</i> 行开始的切片公式。</td></tr>
<tr><td>计算与合并</td><td><a class="proof" href="#proof-executeCorrect">executeCorrect</a> 证明对相同的确定性专家函数和合并函数，分块、复用前后结果一致。</td><td><code>project</code>、<code>down</code> 和 <code>combine</code> 实现两次投影、SiTU 及按原槽位顺序的加权和。数值由独立的 NumPy FP64 程序比对。</td></tr>
</tbody></table></div>
<p>与默认调度器的均衡切法不同，参考实现把满块放在前面。举例来说，128 行可以分成 96 + 32，也可以分成 64 + 64。两者都达到行数和块数下界，负载均衡程度却可能不同。<a class="proof" href="#proof-optimal96">optimal96</a> 证明前一种切法的计数最优性。</p>
<div class="note warn"><strong>证明止于算法和索引公式。</strong> Lean 里的专家函数与归约函数是参数。CUDA 版使用 MXFP8 输入、MXFP4 权重、FP32 累加和中间值，采用独立的行主序存储，省略生产路径中的中间再量化。没有复刻双 CTA 的 Tensor Core 指令序列。上文的 451,584 次发射只对应原投影形状的模型。CUDA 版还需要调用方保证跨卡可见性与同步，不能直接替换生产内核。</div>
<h3>已经跑过的检查</h3>
<p>用 CUDA 13.0 编译了 B300 的 <code>sm_103a</code> 目标文件。下表的运行结果来自一张 RTX 4090 Laptop GPU，使用 CUDA 12.6 编译。8 组独立的显存地址模拟 8 张卡，未经过 NVLink。所有输入和权重均为合成数据。</p>
<div class="scroll"><table><thead><tr><th>用例</th><th>检查范围</th><th>实际结果</th></tr></thead><tbody>
<tr><td>640 个 token 的反例</td><td>10,240 条路由的顺序、每块的起点与宽度、目标缓冲区全部字节</td><td>112 块，10,752 行，4,480 份远端载荷，逐项一致。</td></tr>
<tr><td>极端倾斜</td><td>所有 token 都选 GPU 0 上相同的 16 位专家，每位收到 640 行</td><td>每位专家 6 个满块和 1 个尾块，共 112 块、560 份远端载荷。</td></tr>
<tr><td>全部路由的数值测试</td><td>两层维度缩至 32，含 SiTU 和 16 个槽位的加权归约，20,480 个输出</td><td>最大绝对误差 8.13 × 10<sup>−8</sup>。</td></tr>
<tr><td>原始尺寸的单条路由</td><td>3,584 → 3,072 → 3,584，使用结构化稀疏权重，检查合并前的 3,584 个输出</td><td>最大绝对误差 1.56 × 10<sup>−7</sup>。</td></tr>
</tbody></table></div>
<p>这组测试验证了特定输入上的行为。真实 8 卡执行、生产权重精度、跨卡同步与端到端延迟还没有在这份实现上验证。</p>
</section>

<section id="source">
<h2><span class="num">07</span>下载源码并复跑</h2>
<p>源码只依赖 Lean 标准库 <code>Std</code>。下载下面三个文件，放在同一目录。安装了 elan 的环境会按 <code>lean-toolchain</code> 选择 Lean 4.37.1。基础复算只需 Python 3，Lean 和 Python 复算都不需要 GPU 或模型权重。</p>
<div class="actions">
<a class="main" href="MegaMoE.lean" download>↓ MegaMoE.lean</a>
<a href="lean-toolchain" download>↓ lean-toolchain</a>
<a href="replay.py" download>↓ replay.py</a>
</div>
<pre aria-label="本地检查命令"><code>lean --version
lean --run MegaMoE.lean
python3 replay.py</code></pre>
<p>运行 Lean 会得到 <code>routes=10240 tiles=112 rows=10752 pulls=4480</code>。对两个 token 的确定性示例，直接计算和调度后计算的校验值均为 <code>6148560</code>。这里使用简单的整数函数验证调用过程。</p>
<p>Lean 检查了整个文件，并通过 <code>#print axioms</code> 列出 34 条关键定理的公理依赖。此次检查只出现标准的 <code>propext</code>、<code>Classical.choice</code>、<code>Quot.sound</code> 或其子集。没有使用 <code>sorry</code>、自定义公理或 <code>native_decide</code>。本文中的硬件假设体现在模型定义和定理前提里。</p>
<p>基础脚本检查 8 种容量与 0 至 1,280 行的全部 10,248 个组合，并枚举 640 个 token 的反例。在装有 NumPy 1.26.4 的环境中，可再运行以下命令复算合成样本。</p>
<pre aria-label="复算合成样本"><code>python3 replay.py --uniform</code></pre>
<details><summary>查看合成样本的生成方法及预期结果</summary><div class="inner">
<p>每层使用 <code>default_rng([314159, 80, layer])</code>，层号从 0 至 91。先随机排列 896 个专家编号，再为每个 token 生成 896 个独立的指数分布样本，取最小的 16 个位置。去重范围限制在同一层、同一 token、同一目标卡内。</p>
<pre><code>NumPy 1.26.4 合成样本分块数 82430 82430
远端请求 824,423 → 364,545，减少 55.7818%
逻辑载荷差 1,699,709,088 字节</code></pre>
</div></details>
<h3>逐行阅读 Lean 证明</h3>
<details class="source" id="leanViewer">
<summary>查看完整 Lean 源码（@@COUNT@@ 行）</summary>
<div class="tools between"><span id="copyState" role="status">MegaMoE.lean</span><button id="copyCode">复制全部代码</button><a href="MegaMoE.lean" download>下载</a></div>
<pre id="listing" tabindex="0" aria-label="Lean 证明全文"><code>@@CODE@@</code></pre>
</details>
<p class="small">点击正文中的定理名可直接定位到源码。Lean 文件的 SHA-256 为 <code>@@HASH@@</code>。</p>
<h3>编译和检查 CUDA 参考实现</h3>
<div class="actions"><a class="main" href="MegaMoE.cu" download>↓ MegaMoE.cu</a><a href="check_cuda.py" download>↓ check_cuda.py</a></div>
<p>在有 NVIDIA 驱动、匹配的 CUDA 工具链和 NumPy 的 Linux 环境中运行。下例针对 B300。若在 RTX 4090 上复跑，把目标改为 <code>sm_89</code>。脚本使用单卡和合成权重，逐项检查分块、缓存和投影结果。</p>
<pre aria-label="编译并运行 CUDA 程序"><code>nvcc -arch=sm_103a -std=c++17 -O2 --cubin MegaMoE.cu -o demo.cubin
python3 check_cuda.py demo.cubin</code></pre>
</section>

<section id="references">
<h2><span class="num">08</span>从实现核对模型</h2>
<p>本次核对的 vLLM 版本为 <code>489b58295f</code>，DeepGEMM 版本为 <code>1534dd6e6109</code>。下表给出对应版本的文件和行号，便于复查。源码到 Lean 模型之间采用人工核对，未做 CUDA 到机器指令的形式化验证。</p>
<div class="scroll"><table class="sources"><thead><tr><th>源码位置</th><th>需要核对的行为</th></tr></thead><tbody>
<tr><td><code>deep_gemm_mega_moe.py:153–160, 1084</code></td><td>vLLM 选择对应的融合专家实现。</td></tr>
<tr><td><code>heuristics/mega_moe_inference.hpp:113–134</code></td><td>按平均负载选择容量。检查设备、数据类型、专家数量和手动覆盖项。</td></tr>
<tr><td><code>scheduler/mega_moe/inference.cuh:135–136, 319–323, 365–368</code></td><td>计算分块数、16 行对齐的步长和末块有效行数。</td></tr>
<tr><td><code>sm100_fp8_fp4_mega_moe_inference.cuh:231–235, 1114–1116, 1147–1176</code></td><td>双 CTA 的矩阵形状、交换操作数的布局与运行时的指令宽度。</td></tr>
<tr><td><code>sm100_fp8_fp4_mega_moe_inference.cuh:507–512, 563–612, 833–849</code></td><td>按路由领取任务，按源 token 索引读取激活和缩放因子，按槽位读取权重。</td></tr>
</tbody></table></div>
<ul class="refs">
<li id="ref-nvidia"><a href="https://docs.nvidia.com/cutlass/latest/media/docs/pythonDSL/cute_dsl_api/cute_nvgpu_tcgen05.html">NVIDIA CUTLASS 的 tcgen05 文档</a>列出了 MXF8F6F4 指令在不同 CTA 组下支持的矩阵形状。</li>
<li><a href="https://docs.nvidia.com/cuda/parallel-thread-execution/index.html">NVIDIA PTX ISA 的第五代 Tensor Core 指令说明</a>可用于核对矩阵描述符、数据格式及块缩放规则。</li>
<li><a href="https://github.com/vllm-project/vllm/blob/main/vllm/model_executor/layers/fused_moe/experts/trtllm_nvfp4_moe.py">vLLM 的 SiTU 公式说明</a>用于交叉核对参考程序中的门控与上投影激活函数。</li>
<li><a href="../k31-kernel-optimization/">K3.1 内核优化相关分析</a>提供更多模型与内核背景。</li>
</ul>
<p class="foot">MaaS Docs　/　Kimi K3.1 Pro　·　B300　·　2026 年 12 月 22 日　<a href="#intro">回到开头 ↑</a></p>
</section>
</main></div>
<script>
(function(){
  const el = id => document.getElementById(id);
  const align = n => 16 * Math.ceil(n/16);
  function track(n,b) {
    const k = Math.ceil(n/b), stride = align(Math.ceil(n/k));
    const blocks = el('b'+b);
    blocks.replaceChildren();
    for(let i=0; i<k; ++i) {
      const used = Math.min(stride,n-i*stride), width = align(used);
      const empty = width-used, real = 100*used/width;
      const block = document.createElement('div');
      block.className = 'block';
      block.style.flex = width+' 1 0%';
      block.style.setProperty('--cells',width/16);
      block.title = '有效 '+used+' 行，补齐 '+empty+' 行';
      block.innerHTML = '<div class="real" style="width:'+real+'%"></div>'+
        '<div class="pad" style="width:'+(100-real)+'%"></div>'+
        '<span>'+used+(empty?' + '+empty:'')+'</span>';
      if(real<75) block.querySelector('span').style.textShadow = '0 0 3px #15263a,0 0 5px #15263a,0 1px 2px #15263a';
      blocks.append(block);
    }
    el('s'+b).innerHTML = k+' 块 · '+align(n)+' 行<small>补齐 '+(align(n)-n)+' 行</small>';
    return k;
  }
  function updateRows(n) {
    el('nOut').value = n;
    const a = track(n,80), b = track(n,96);
    const note = a!==b ? '容量 80 需要两块，容量 96 只需一块。每个专家少了 38 个 CTA 对任务。'
      : a===1 ? '两种容量都能一次装下。把有效行数调到 81，观察分块数怎样变化。'
      : '两种容量都需要两块。把有效行数调回 96，容量 96 就能少分一块。';
    el('rowNote').innerHTML = '两种方案都处理 <strong>'+align(n)+' 行</strong>。'+note;
  }
  function updateDest(t) {
    const src = Math.floor(t/80), g = Math.floor(t/92);
    el('tOut').value = t;
    el('src').textContent = '源卡 GPU '+src+'　/　第 '+(g+1)+' 组';
    el('owners').replaceChildren();
    for(let d=0;d<8;d++) {
      const first = 112*d+2*g, local = d===src;
      const item = document.createElement('div');
      item.className = 'owner'+(local?' local':'');
      item.innerHTML = '<b>GPU '+d+'</b><div class="ids"><span>'+first+'</span><span>'+(first+1)+'</span></div>'+
        '<div class="count">'+(local?'0 → 0':'2 → 1')+'</div><div class="detail">'+(local?'源卡本地':'远端读取')+'</div>';
      el('owners').append(item);
    }
    el('netNote').innerHTML = '行号 '+t+' 的输入来自 GPU '+src+'。另外 7 张卡各需一份激活，远端请求从 <strong>14 份降到 7 份</strong>。16 条路由全部保留。';
  }
  function bind(id,attr,render) {
    const input = el(id), buttons = document.querySelectorAll('[data-'+attr+']');
    function refresh() {
      render(Number(input.value));
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===input.value)));
    }
    buttons.forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset[attr]; refresh()}));
    input.addEventListener('input',refresh);
    refresh();
  }
  bind('tokens','n',updateRows);
  bind('tokenId','t',updateDest);
  const listing = el('listing'), viewer = el('leanViewer');
  el('copyCode').addEventListener('click',async()=>{
    const code = [...listing.querySelectorAll('.line')].map(l=>l.textContent.slice(l.querySelector('b').textContent.length)).join('\n')+'\n';
    try {
      await navigator.clipboard.writeText(code);
      el('copyState').textContent = '已复制完整 Lean 代码';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(listing);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      el('copyState').textContent='请按 Ctrl+C 或下载源文件';
    }
  });
  function locate() {
    const target = el(location.hash.slice(1));
    listing.querySelectorAll('.hl').forEach(t=>t.classList.remove('hl'));
    if(!target || !target.classList.contains('line')) return;
    viewer.open=true;
    target.classList.add('hl');
    requestAnimationFrame(()=>{
      viewer.scrollIntoView({block:'start'});
      listing.scrollLeft=0;
      listing.scrollTop+=target.getBoundingClientRect().top-listing.getBoundingClientRect().top-46;
      el('copyState').textContent='MegaMoE.lean · 第 '+target.querySelector('b').textContent+' 行';
    });
  }
  window.addEventListener('hashchange',locate);
  document.querySelectorAll('.proof').forEach(a=>a.addEventListener('click',()=>{
    if(location.hash===a.hash) locate();
  }));
  locate();
  const links=[...document.querySelectorAll('nav a[href^="#"]')];
  function mark() {
    const active=links.filter(a=>el(a.hash.slice(1)).getBoundingClientRect().top<=120).pop()||links[0];
    links.forEach(a=>a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  window.addEventListener('scroll',mark,{passive:true});
  mark();
})();
</script>
</body>
</html>
"""


def render():
    source = (PACK / 'MegaMoE.lean').read_bytes()
    lines = source.decode('utf-8').splitlines()
    markup = []
    ids = set()
    comment = False
    for i, line in enumerate(lines, 1):
        name = re.match(r'theorem (\w+)', line)
        ident = 'proof-' + name.group(1) if name else 'L' + str(i)
        if ident in ids:
            raise ValueError('duplicate line id ' + ident)
        ids.add(ident)
        comment = comment or line.startswith('/-')
        cls = 'line'
        if comment or line.lstrip().startswith('--'):
            cls += ' cm'
        elif name or line.startswith(('def ', 'namespace ', '#print ', 'structure ')):
            cls += ' kw'
        if '-/' in line:
            comment = False
        markup.append(f'<span class="{cls}" id="{ident}"><b aria-hidden="true">{i}</b>'
                      f'{html.escape(line)}</span>')
    missing = set(re.findall(r'href="#(proof-\w+)"', PAGE)) - ids
    if missing:
        raise ValueError(f'unknown proofs: {missing}')
    page = (PAGE.replace('@@CODE@@', ''.join(markup))
            .replace('@@HASH@@', hashlib.sha256(source).hexdigest())
            .replace('@@COUNT@@', str(len(lines))))
    return expected_text(OUTPUT, page)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    page = render()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding='utf-8') != page:
            raise SystemExit(f'out of date: {OUTPUT}')
    else:
        OUTPUT.write_text(page, encoding='utf-8')
    print(f'{OUTPUT.relative_to(ROOT)}  {len(page.encode())} bytes')


if __name__ == '__main__':
    main()
