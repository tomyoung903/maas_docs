#!/usr/bin/env python3
"""Draw Kimi-K3.1-Pro Prefill Top-15 Before / vLLM-Only / vLLM+3P / Tier-2 Bound chart (HY4 style)."""
import sys

BAR_X, BAR_W = 408, 300
ROW_H, TOP = 31, 118
W = 1140
BASE_TOT = 1001.28

# Columns: (no, name, share_s, before, vllm, plus3p, bound, gap_s, style, bs, vs, p3s, bds)
ROWS = [
    (1,  "MegaMoE routed FC1+SiTU+FC2 (368×)",          "28.3%", 283.6, 297.9, 226.0, 182.0, "19%",  "open",  "283.6", "297.9*", "226.0", "≈182.0"),
    (2,  "Dense BF16 GEMMs: KDA/MoE/DSA (2,000+×)",     "25.4%", 254.6, 269.5, 277.8, 230.0, "17%",  "paper", "254.6", "269.5*", "277.8*","≈230.0"),
    (3,  "KDA recurrence + prepare (138× cuDNN Frost)", "11.2%", 112.0,  40.0,  42.7,  38.0, "11%",  "paper", "112.0", "40.0",   "42.7*", "≈38.0"),
    (4,  "AllGather/RS (NCCL Ring → DSA SM-AG + P2P)",  "10.0%",  99.8,  19.8,  20.1,  18.5, "≈8%",  "none",   "99.8", "19.8",   "20.1",  "≈18.5"),
    (5,  "KDA+DSA o_proj GemmRs (186× BN256)",           "7.8%",  77.8,  83.0,  85.4,  68.0, "20%†", "paper",  "77.8", "83.0*",  "85.4*", "68.0†"),
    (6,  "SparseMLA NVFP4 (96× FlashInfer prims_ts)",    "3.0%",  29.9,  38.0,  40.3,  33.5, "17%",  "paper",  "29.9", "38.0*",  "40.3*", "≈33.5"),
    (7,  "ShardQ PushQ_FP8 + Unshard + Barriers",        "2.6%",  26.5,  21.6,  21.1,  16.8, "20%†", "paper",  "26.5", "21.6",   "21.1",  "≈16.8"),
    (8,  "AttnRes online norm+mix (748×)",               "1.9%",  19.1,  19.7,  15.3,  14.0, "≈8%",  "none",   "19.1", "19.7",   "15.3",  "≈14.0"),
    (9,  "DSA Indexer Top-K + Merge (A_nws_2x_fix)",     "1.6%",  15.7,   7.1,   7.3,   6.2, "≈15%", "none",   "15.7",  "7.1",    "7.3",  "≈6.2"),
    (10, "MoE Router + Split-SiTU (exact IEEE tanhf)",   "1.3%",  12.5,  15.6,  16.5,  14.0, "15%",  "paper",  "12.5", "15.6*",  "16.5*", "≈14.0"),
    (11, "KDA causal_conv1d (276× L2-hot Triton)",       "1.1%",  10.8,  11.6,  12.3,  10.0, "19%",  "paper",  "10.8", "11.6*",  "12.3*", "≈10.0"),
    (12, "DCP TopK Merge AG (NCCL Ring → SM P2P)",       "0.9%",   9.0,   1.2,   1.2,   1.0, "≈17%", "none",    "9.0",  "1.2",    "1.2",  "≈1.0"),
    (13, "RMSNorm (368× → fused kWithRMSNorm)",          "0.6%",   6.5,   2.6,   0.0,   0.0, "0%",   "none",    "6.5",  "2.6",    "0.0",   "0.0"),
    (14, "DSA Indexer MQA (4-WG SM103a + sched meta)",   "0.5%",   5.0,   4.6,   4.9,   4.2, "≈14%", "none",    "5.0",  "4.6",    "4.9",  "≈4.2"),
    (15, "KDA o_norm gated RMSNorm (exact IEEE expf)",   "0.5%",   4.7,   5.1,   5.4,   4.5, "17%",  "paper",   "4.7",  "5.1*",   "5.4*", "≈4.5"),
]

FOOT = [
    "Times are rank0 GPU trace ms for a full 32,768-token prefill prompt (2×16k chunks + tails, TP8/EP8/DCP8, 8× B300 SM103a @ 1,100 W TDP). Wall span: 1,001.3 → 846.1 (−15.5%) → 810.1 ms (−19.1%).",
    "*Tighter 1,100 W TDP clock after removing ~170 ms of low-power NCCL/KDA idle (+ Node 60 ~3.3% V/F binning vs Node 67) raises raw ms on untouched compute rows; same-node 3P wins Row 6 (−1.45 ms) &amp; Row 14 (−12.4%).",
    "†HGX B300 silicon V/F binning: at identical 1,050 W TDP, middle GPUs 3/4 clock 1,597 vs 1,740 MHz (−8.2%); Row 5 GPU3 true compute+comm is 68.0 ms (0% gap) while rank0 absorbs +15 ms sync wait.",
    "Row 1 MegaMoE (+3P): unified bm=240 (16k) + bm=80 (tail) cuts 297.9 → 226.0 ms (−71.9 ms / −24.1% vs vLLM); GEMM hits 2,972 TFLOPS (82% TDP peak), combine 7.35 TB/s (94% HBM3e); rem. = skew + V/F binning.",
    "Tier-2 bounds: Row 3 KDA Frost 4-wall bound (228.8/245.7 µs, 97.3% SM, TMEM-full); Row 7 PushQ 99.5% of 750 GB/s NVLink5; Row 8 AttnRes 91% of 5.47 TB/s HBM3e; Row 14 4-WG MQA 3,975 TFLOPS (86.3% peak; 100k: 38.3 ms).",
    "Gap = (+3P − Bound) / +3P. Worth = (+3P − Bound) / 1,001.3 ms. Hatched = Tier-2 proven hardware/L2/TDP/binning bound (no faster FP64-passing kernel exists). Solid orange open gap dropped from 26.9% → 4.4%!",
]

def f(x):
    return ("%.1f" % x).rstrip("0").rstrip(".")

def main(out):
    n = len(ROWS)
    rule_y = TOP + n * ROW_H + 8
    height = rule_y + 22 + 16 * len(FOOT) + 20
    o = []
    a = o.append
    a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{height}" viewBox="0 0 {W} {height}">')
    a("""<style>
text{font-family:Segoe UI,Inter,Helvetica,Arial,sans-serif;fill:#1f2328}
.t{font-size:18px;font-weight:600}.k{font-size:12.5px}
.n{font-size:12px;text-anchor:end;font-variant-numeric:tabular-nums}.b{font-weight:600}.teal{fill:#0b6b6f;font-weight:600}
.h{font-size:10.5px;fill:#6b7280}.fn{font-size:10px;fill:#6b7280}.he{font-size:11px;fill:#6b7280;text-anchor:end}
.tr{fill:#eceef1}.fl{fill:#5f6b7a}.gh{fill:#e8590c}.gp{fill:url(#k31phatch)}
.bd{stroke:#111;stroke-width:2;fill:none}
.vt{stroke:#0b6b6f;stroke-width:2;stroke-dasharray:3,2;fill:none}
.bt{stroke:#6b7280;stroke-width:1.4;stroke-dasharray:2,2;fill:none}
</style>
<defs><pattern id="k31phatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<rect width="6" height="6" fill="#fde6d8"/><rect width="2" height="6" fill="#e8590c"/></pattern></defs>""")
    a(f'<rect width="{W}" height="{height}" fill="#fff"/>')
    a('<text class="t" x="16" y="30">Kimi-K3.1-Pro Prefill: Top 15 Kernels — Before, vLLM-Only, vLLM+3P &amp; Tier-2 Hardware Bound</text>')
    a('<text class="h" x="16" y="50">Full 32k prompt on 8× B300 SM103a (TP8/EP8/DCP8, 1,100 W TDP, 2026-12-03). GPU span: 1,001.3 ms → 846.1 ms (vLLM-Only, −15.5%) → 810.1 ms (vLLM+3P, −19.1%).</text>')
    # legend
    a('<rect class="tr" x="16" y="66" width="18" height="10"/><text class="h" x="39" y="75">Before / max bar</text>')
    a('<rect class="fl" x="145" y="66" width="18" height="10"/><text class="h" x="168" y="75">Tier-2 hardware bound</text>')
    a('<rect class="gh" x="305" y="66" width="18" height="10"/><text class="h" x="328" y="75">open gap (+3P − bound)</text>')
    a('<rect class="gp" x="470" y="66" width="18" height="10"/><text class="h" x="493" y="75">proven hardware / TDP / V-F binning bound</text>')
    a('<path class="bd" d="M735 64v14"/><text class="h" x="744" y="75">bound</text>')
    a('<path class="vt" d="M792 64v14"/><text class="h" x="801" y="75">vLLM-Only</text>')
    a('<path class="bt" d="M874 64v14"/><text class="h" x="883" y="75">Before (when Now &gt; Before)</text>')
    # headers
    a(f'<text class="h" x="42" y="104">Kernel (calls per 32k prompt)</text>'
      f'<text class="he" x="392" y="104">Share</text>'
      f'<text class="h" x="{BAR_X}" y="104">Before → vLLM-Only → vLLM+3P, with Tier-2 bound</text>'
      f'<text class="he" x="774" y="104">Before</text>'
      f'<text class="he" x="836" y="104">vLLM</text>'
      f'<text class="he" x="898" y="104">+3P</text>'
      f'<text class="he" x="964" y="104">Bound</text>'
      f'<text class="he" x="1028" y="104">Gap</text>'
      f'<text class="he" x="1116" y="104">Worth</text>')
    a('<path d="M16 110H1124" stroke="#d0d7de"/>')

    tot = {"open": 0.0, "paper": 0.0}
    for i, (no, name, share_s, bef, vllm, p3, bnd, gap_s, style, bs, vs, p3s, bds) in enumerate(ROWS):
        y = TOP + i * ROW_H
        scale = max(bef, vllm, p3, 0.1)
        wb = BAR_W * bnd / scale
        wp3 = BAR_W * p3 / scale
        wv = BAR_W * vllm / scale
        wbef = BAR_W * bef / scale
        a(f'<g transform="translate(0,{y})">')
        if i % 2 == 1:
            a(f'<rect x="16" y="0" width="1108" height="{ROW_H}" fill="#fafbfc"/>')
        a(f'<text class="h" x="30" y="20" text-anchor="end">{no}</text>')
        a(f'<text class="k" x="42" y="20">{name}</text>')
        a(f'<text class="n" x="392" y="20">{share_s}</text>')
        a(f'<rect class="tr" x="{BAR_X}" y="7" width="{BAR_W}" height="16"/>')
        if wb > 0:
            a(f'<rect class="fl" x="{BAR_X}" y="7" width="{f(wb)}" height="16"/>')
        if style in ("open", "paper") and wp3 > wb:
            cls = "gh" if style == "open" else "gp"
            a(f'<rect class="{cls}" x="{f(BAR_X + wb)}" y="7" width="{f(wp3 - wb)}" height="16"/>')
        elif style == "none" and wp3 > wb:
            a(f'<rect class="fl" x="{f(BAR_X + wb)}" y="7" width="{f(wp3 - wb)}" height="16" opacity="0.45"/>')
        a(f'<path class="bd" d="M{f(BAR_X + wb)} 3v24"/>')
        if abs(vllm - p3) > max(1.0, 0.04 * scale):
            a(f'<path class="vt" d="M{f(BAR_X + wv)} 4v22"/>')
        if p3 > bef * 1.02:
            a(f'<path class="bt" d="M{f(BAR_X + wbef)} 4v22"/>')
        if style in ("open", "paper"):
            worth = 100.0 * max(0.0, p3 - bnd) / BASE_TOT
            tot[style] += worth
            worth_s = "%.1f%%" % worth
        else:
            worth_s = "–"
        a(f'<text class="n" x="774" y="20">{bs}</text>'
          f'<text class="n teal" x="836" y="20">{vs}</text>'
          f'<text class="n b" x="898" y="20">{p3s}</text>'
          f'<text class="n" x="964" y="20">{bds}</text>'
          f'<text class="n" x="1028" y="20">{gap_s}</text>'
          f'<text class="n" x="1116" y="20">{worth_s}</text></g>')

    a(f'<path d="M16 {rule_y}H1124" stroke="#d0d7de"/>')
    for j, line in enumerate(FOOT):
        a(f'<text class="fn" x="16" y="{rule_y + 18 + 16 * j}">{line}</text>')
    a('</svg>')
    import xml.etree.ElementTree as ET
    svg_txt = "\n".join(o) + "\n"
    ET.fromstring(svg_txt)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(svg_txt)
    print("Wrote", out, "| open: %.1f%%; proven HW/TDP/binning: %.1f%%" % (tot["open"], tot["paper"]))

if __name__ == "__main__":
    main(sys.argv[1])
