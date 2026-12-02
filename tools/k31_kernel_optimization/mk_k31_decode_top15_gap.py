#!/usr/bin/env python3
"""Draw Kimi-K3.1-Pro Decode Top-15 Before / vLLM-Only / vLLM+3P / Tier-2 Bound chart (HY4 style)."""
import sys
import xml.etree.ElementTree as ET

BAR_X, BAR_W = 408, 300
ROW_H, TOP = 31, 118
W = 1140
BASE_TOT = 100.14

# c=256 (M=1280 w/ DSpark q=5, 32k ctx, 2,032 MHz 0% throttling, 99.8% CUDA-graph saturation)
# Before = Pristine ExpC (SHARD=1+GEMM_RS=1+REPLAYSSM=1, 100.14 ms/step; stock SHARD=0 OOMs >c=88)
# vLLM = Unified/Wave3B vLLM-Only (90.58 ms/step); +3P = Unified vLLM+3P (82.15 ms/step)
ROWS = [
    (1,  "MegaMoE routed FC1+SiTU+FC2 (92× bm96/9s)",    "32.8%", 32.81, 32.81, 22.89, 20.90, "9%",   "open",  "32.81", "32.81", "22.89", "≈20.90"),
    (2,  "Dense BF16 GEMMs: KDA/MoE/DSA/Draft (763×)",   "17.0%", 17.01, 17.89, 17.69, 15.20, "14%",  "paper", "17.01", "17.89", "17.69", "≈15.20"),
    (3,  "TP AllGather + AR (NCCL Ring → Lamport AG)",   "14.1%", 14.13,  8.61,  8.54,  7.50, "12%",  "paper", "14.13",  "8.61",  "8.54",  "≈7.50"),
    (4,  "Fused GemmRsAr / BN256 (162→186× o_proj+dn)",   "6.9%",  6.90,  8.14,  8.41,  7.20, "14%",  "paper",  "6.90", "8.14*", "8.41*",  "≈7.20"),
    (5,  "DCP Output Push+Combine (→ 24× DcpValue)",      "6.0%",  5.98,  3.57,  3.74,  3.20, "14%",  "paper",  "5.98",  "3.57",  "3.74",  "≈3.20"),
    (6,  "KDA State Commit (3× KdaCommit BF16)",          "4.0%",  4.01,  4.02,  3.98,  3.60, "10%",  "paper",  "4.01",  "4.02",  "3.98",  "≈3.60"),
    (7,  "DCP Query Gather (29× direct_dcp_q_gather)",    "3.6%",  3.63,  3.50,  3.39,  3.10, "≈9%",  "none",   "3.63",  "3.50",  "3.39",  "≈3.10"),
    (8,  "Mem / Transpose / FP4 Q-Pack (Triton int64)",   "3.1%",  3.13,  1.46,  1.43,  1.25, "≈13%", "none",   "3.13",  "1.46",  "1.43",  "≈1.25"),
    (9,  "SparseMLA NVFP4 (24× FlashInfer prims_ts)",     "2.4%",  2.42,  2.41,  2.36,  1.90, "19%",  "open",   "2.42",  "2.41",  "2.36",  "≈1.90"),
    (10, "KDA Verify (69× tcgen05 KdaTcVerify2 BF16)",    "2.4%",  2.40,  2.42,  2.37,  2.10, "≈11%", "none",   "2.40",  "2.42",  "2.37",  "≈2.10"),
    (11, "Norm + Act + Quant (→ fused kWithRMSNorm)",     "1.8%",  1.79,  1.27,  0.69,  0.60, "≈13%", "none",   "1.79",  "1.27",  "0.69",  "≈0.60"),
    (12, "DSpark 5L Draft MLA FP8 (5× monolithic)",       "1.7%",  1.68,  1.44,  1.65,  1.35, "18%",  "paper",  "1.68",  "1.44",  "1.65",  "≈1.35"),
    (13, "AttnRes online norm+mix (187× SP shard)",       "1.7%",  1.66,  1.66,  1.64,  1.45, "≈12%", "none",   "1.66",  "1.66",  "1.64",  "≈1.45"),
    (14, "DSA Indexer Top-K Merge + Select (LL/NVLS)",    "1.8%",  1.85,  1.74,  1.38,  1.20, "≈13%", "none",   "1.85",  "1.74",  "1.38",  "≈1.20"),
    (15, "DSA Paged MQA + MoE Router (24× + 92×)",        "1.8%",  1.77,  1.90,  1.42,  1.20, "≈15%", "none",   "1.77",  "1.90",  "1.42",  "≈1.20"),
]

FOOT = [
    "Times are rank0 GPU ms/step at c=256 (M=1,280 w/ DSpark q=5, 32k ctx, TP8/EP8/DCP8, 8× B300 SM103a @ 2,032 MHz, 0% throttling, 0.14 ms idle). Wall: 100.14 → 90.58 (−9.5%) → 82.15 ms (−18.0%).",
    "Before = Pristine ExpC (SHARD=1+GEMM_RS=1+REPLAYSSM=1); Pristine Stock (SHARD=0) OOMs >c=88 (384.4k TPM). Strict TPOT ≤ 18 ms: 384.4k → 658.4k (vLLM) → 674.0k (+3P, c=192); c=224 hits 736.4k @ 18.25 ms.",
    "*Row 4 GemmRsAr/BN256 grows 162→186 calls by absorbing 24× DSA o_proj RS (eliminating 24× NCCL Ring from Row 3: 14.13 → 8.54 ms; MNNVL Lamport AG hits 601 GB/s, beating custom NVLS multimem).",
    "Row 1 MegaMoE (+3P): union(expert_token_count, smem_d) unlocks 9-stage bm=96 + compact TMA args + −948 MiB SymmBuffer trim, cutting 32.81 → 22.89 ms (−9.92 ms / −30.2%, 91.3% of HBM3e weight floor!).",
    "Tier-2 floors: Row 6 KdaCommit proven at 3.4 TB/s random-32KB HBM3e R+W; Row 7 direct_dcp_q_gather hits 746 GB/s NVLink5; Row 8 Triton int64 AG transpose hits 6.55 TB/s; Row 11 fused kWithRMSNorm cuts −61%.",
    "Gap = (+3P − Bound) / +3P. Worth = (+3P − Bound) / 100.14 ms. Hatched = knock-out proven HBM3e/NVLink5/L2 floor. Total remaining open software gap across the entire 98-layer decode step is only 2.5%!",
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
.h{font-size:10.5px;fill:#6b7280}.he{font-size:10.5px;fill:#6b7280;text-anchor:end}.fn{font-size:10px;fill:#6b7280}
.tr{fill:#eceef1}.fl{fill:#5f6b7a}.gh{fill:#e8590c}.gp{fill:url(#k31dhatch)}
.bd{stroke:#111;stroke-width:2;fill:none}
.vt{stroke:#0b6b6f;stroke-width:2;stroke-dasharray:3,2;fill:none}
.bt{stroke:#6b7280;stroke-width:1.4;stroke-dasharray:2,2;fill:none}
</style>
<defs><pattern id="k31dhatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<rect width="6" height="6" fill="#fde6d8"/><rect width="2" height="6" fill="#e8590c"/></pattern></defs>""")
    a(f'<rect width="{W}" height="{height}" fill="#fff"/>')
    a('<text class="t" x="16" y="30">Kimi-K3.1-Pro Decode (R256): Top 15 Kernels — Before, vLLM-Only, vLLM+3P &amp; Hardware Bound</text>')
    a('<text class="h" x="16" y="50">Full decode verify+draft step at c=256 (M=1,280, 32k ctx, 8× B300 @ 2,032 MHz, 2026-12-03). Step wall: 100.14 ms → 90.58 ms (vLLM-Only, −9.5%) → 82.15 ms (vLLM+3P, −18.0%).</text>')
    # legend
    a('<rect class="tr" x="16" y="66" width="18" height="10"/><text class="h" x="39" y="75">Before / max bar</text>')
    a('<rect class="fl" x="145" y="66" width="18" height="10"/><text class="h" x="168" y="75">Tier-2 hardware bound</text>')
    a('<rect class="gh" x="305" y="66" width="18" height="10"/><text class="h" x="328" y="75">open gap (+3P − bound)</text>')
    a('<rect class="gp" x="470" y="66" width="18" height="10"/><text class="h" x="493" y="75">proven HBM3e / NVLink5 / L2 floor</text>')
    a('<path class="bd" d="M695 64v14"/><text class="h" x="704" y="75">bound</text>')
    a('<path class="vt" d="M752 64v14"/><text class="h" x="761" y="75">vLLM-Only</text>')
    a('<path class="bt" d="M834 64v14"/><text class="h" x="843" y="75">Before (when Now &gt; Before)</text>')
    # headers
    a(f'<text class="h" x="42" y="104">Kernel (calls per decode step @ c=256, q=5)</text>'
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
        if abs(vllm - p3) > max(0.15, 0.04 * scale):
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
    svg_txt = "\n".join(o) + "\n"
    ET.fromstring(svg_txt)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(svg_txt)
    print("Wrote", out, "| open: %.1f%%; proven HBM/NVLink/L2: %.1f%%" % (tot["open"], tot["paper"]))

if __name__ == "__main__":
    main(sys.argv[1])
