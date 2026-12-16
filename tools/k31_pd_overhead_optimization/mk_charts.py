#!/usr/bin/env python3
"""Generate crisp, non-overlapping SVG charts for docs/k31-pd-overhead-optimization/index.html."""
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent


def write_progression_svg() -> None:
    # Canvas: 1040 x 430 (two distinct non-overlapping panels: Left x=24..495, Right x=535..1016)
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 430" role="img" aria-label="1P1D TPM progression and FE-P handoff gap collapse">',
        '<rect width="1040" height="430" fill="#ffffff" rx="6"/>',
        '<style>',
        '  text { font-family: "Inter", "PingFang SC", system-ui, sans-serif; }',
        '  .title { font-size: 13.5px; font-weight: 600; fill: #1b2130; }',
        '  .sub { font-size: 11px; fill: #5a6474; }',
        '  .ax { font-size: 10.5px; fill: #5a6474; font-variant-numeric: tabular-nums; }',
        '  .val { font-size: 9.5px; font-weight: 600; font-variant-numeric: tabular-nums; }',
        '  .grid { stroke: #e6eaef; stroke-width: 1; }',
        '  .axis { stroke: #94a3b8; stroke-width: 1.1; }',
        '</style>',
    ]

    # --- LEFT PANEL (x: 24..496) ---
    parts.append('<text x="24" y="25" class="title">1. cached_128k 1P1D TPM 递进与 10m 平顶 (M tok/min)</text>')
    parts.append('<text x="24" y="42" class="sub">同负载 cached_128k 渐进至 61.23M；精确 token 化 96.9% 平顶达 81.94M</text>')

    lx0, lx1, ly0, ly1 = 56, 494, 68, 326
    ymax = 92.0
    for tick in (0, 20, 40, 60, 80):
        yy = ly1 - (tick / ymax) * (ly1 - ly0)
        parts.append(f'<line x1="{lx0}" y1="{yy:.1f}" x2="{lx1}" y2="{yy:.1f}" class="grid"/>')
        parts.append(f'<text x="{lx0-6}" y="{yy+3.5:.1f}" text-anchor="end" class="ax">{tick}M</text>')
    parts.append(f'<line x1="{lx0}" y1="{ly1}" x2="{lx1}" y2="{ly1}" class="axis"/>')

    groups = [
        ("c=4",   [("Base", 28.38, "#94a3b8", "#475569"), ("B1", 39.61, "#d97706", "#b45309"), ("B2", 39.35, "#0b6b6f", "#0b6b6f"), ("B3", 41.49, "#1d7a4c", "#1d7a4c")]),
        ("c=8",   [("Base", 40.09, "#94a3b8", "#475569"), ("B1", 48.24, "#d97706", "#b45309"), ("B2", 48.38, "#0b6b6f", "#0b6b6f"), ("B3", 47.52, "#1d7a4c", "#1d7a4c")]),
        ("c=16",  [("Base", 48.15, "#94a3b8", "#475569"), ("B1", 57.31, "#d97706", "#b45309"), ("B2", 57.09, "#0b6b6f", "#0b6b6f"), ("B3", 57.50, "#1d7a4c", "#1d7a4c")]),
        ("c=24",  [("Base", 53.57, "#94a3b8", "#475569"), ("B1", 58.80, "#d97706", "#b45309"), ("B2", 59.16, "#0b6b6f", "#0b6b6f"), ("B3", 61.23, "#1d7a4c", "#1d7a4c")]),
    ]
    gw = 76
    gap = 14
    start_x = lx0 + 10
    bw = 16
    for gi, (gname, bars) in enumerate(groups):
        gx = start_x + gi * (gw + gap)
        for bi, (bname, val, col, tcol) in enumerate(bars):
            bx = gx + bi * (bw + 3)
            bh = (val / ymax) * (ly1 - ly0)
            by = ly1 - bh
            parts.append(f'<rect x="{bx}" y="{by:.1f}" width="{bw}" height="{bh:.1f}" rx="2" fill="{col}"/>')
            if bi == 0:
                parts.append(f'<text x="{bx + bw/2 - 1:.1f}" y="{by - 4:.1f}" text-anchor="middle" class="val" style="fill:{tcol}">{val:.1f}</text>')
            elif bi == 3:
                parts.append(f'<text x="{bx + bw/2 + 2:.1f}" y="{by - 4:.1f}" text-anchor="middle" class="val" style="fill:{tcol}">{val:.1f}</text>')
        parts.append(f'<text x="{gx + (4*bw+9)/2:.1f}" y="{ly1 + 15}" text-anchor="middle" class="ax">{gname}</text>')

    # 5th group: 10-min flat plateau bar strictly inside lx1
    px = start_x + 4 * (gw + gap) + 6
    ph = (81.94 / ymax) * (ly1 - ly0)
    py = ly1 - ph
    parts.append(f'<rect x="{px}" y="{py:.1f}" width="34" height="{ph:.1f}" rx="3" fill="#0f766e" stroke="#115e59" stroke-width="1.2"/>')
    parts.append(f'<text x="{px+17}" y="{py-17:.1f}" text-anchor="middle" class="val" style="fill:#0f766e">81.94M</text>')
    parts.append(f'<text x="{px+17}" y="{py-5:.1f}" text-anchor="middle" class="ax" style="fill:#0f766e">(96.9%)</text>')
    parts.append(f'<text x="{px+17}" y="{ly1+15}" text-anchor="middle" class="ax" style="fill:#0f766e">10m平顶</text>')

    # Left-panel-only 2x2 legend (x=56..490, y=354..384) -> completely clear of right panel!
    leg_items = [
        (56,  354, "#94a3b8", "Baseline (Stock 1P1D)"),
        (256, 354, "#d97706", "Bundle 1 (!86 + !83 + Autotune/GC)"),
        (56,  373, "#0b6b6f", "Bundle 2 (+ !87 + !88)"),
        (256, 373, "#1d7a4c", "Bundle 3 (+ Prefill SHARD_SP=0 + mem0.95)"),
    ]
    for lx, ly, col, lbl in leg_items:
        parts.append(f'<rect x="{lx}" y="{ly}" width="10" height="10" rx="2" fill="{col}"/>')
        parts.append(f'<text x="{lx+15}" y="{ly+9}" class="ax">{lbl}</text>')

    # --- RIGHT TOP PANEL (x: 540..1016): FE - P Handoff Gap ---
    rx0, rx1, rty0, rty1 = 576, 1016, 68, 190
    parts.append('<text x="536" y="25" class="title">2. FE − P 交接延迟间隙 (ms) 与冷 Prefill 吞吐</text>')
    parts.append('<text x="536" y="42" class="sub">!86 同歩推进与 eager dispatch 压减间隙 86%~94%</text>')

    gmax = 1150.0
    for tick in (0, 300, 600, 900):
        yy = rty1 - (tick / gmax) * (rty1 - rty0)
        parts.append(f'<line x1="{rx0}" y1="{yy:.1f}" x2="{rx1}" y2="{yy:.1f}" class="grid"/>')
        parts.append(f'<text x="{rx0-6}" y="{yy+3.5:.1f}" text-anchor="end" class="ax">{tick}</text>')
    parts.append(f'<line x1="{rx0}" y1="{rty1}" x2="{rx1}" y2="{rty1}" class="axis"/>')

    gap_groups = [
        ("128k c=4",     271, 114, 111),
        ("128k c=8",     475, 112, 111),
        ("128k c=16",    939, 129, 135),
        ("128k c=24",   1032, 138, 135),
        ("cold 32k c=24",920, 102, 100),
    ]
    for i, (lbl, v_base, v_b1, v_b3) in enumerate(gap_groups):
        gx = rx0 + 18 + i * 84
        for j, (vv, col) in enumerate(((v_base, "#b3261e"), (v_b1, "#d97706"), (v_b3, "#1d7a4c"))):
            bx = gx + j * 18
            bh = (vv / gmax) * (rty1 - rty0)
            by = rty1 - bh
            parts.append(f'<rect x="{bx}" y="{by:.1f}" width="15" height="{bh:.1f}" rx="2" fill="{col}"/>')
            if j == 0:
                parts.append(f'<text x="{bx+7.5:.1f}" y="{by-3:.1f}" text-anchor="middle" class="val" style="fill:{col}">{vv}</text>')
            elif j == 2:
                parts.append(f'<text x="{bx+7.5:.1f}" y="{by-3:.1f}" text-anchor="middle" class="val" style="fill:{col}">{vv}</text>')
        parts.append(f'<text x="{gx+25:.1f}" y="{rty1+14}" text-anchor="middle" class="ax">{lbl}</text>')

    # Right-top mini legend at top-left of right chart
    parts.append('<rect x="582" y="54" width="9" height="9" rx="2" fill="#b3261e"/><text x="595" y="62" class="ax">Baseline</text>')
    parts.append('<rect x="652" y="54" width="9" height="9" rx="2" fill="#d97706"/><text x="665" y="62" class="ax">Bundle 1</text>')
    parts.append('<rect x="722" y="54" width="9" height="9" rx="2" fill="#1d7a4c"/><text x="735" y="62" class="ax">Bundle 3</text>')

    # --- RIGHT BOTTOM PANEL: cold_32k Uncached Throughput (30k..48k zoomed cleanly!) ---
    rby0, rby1 = 238, 360
    tmin_k, tmax_k = 28.0, 48.0
    for tick in (30, 35, 40, 44, 48):
        yy = rby1 - ((tick - tmin_k) / (tmax_k - tmin_k)) * (rby1 - rby0)
        if tick == 44:
            parts.append(f'<line x1="{rx0}" y1="{yy:.1f}" x2="{rx1}" y2="{yy:.1f}" stroke="#0b6b6f" stroke-width="1.2" stroke-dasharray="5,3"/>')
            # Place single-pod reference label on the LEFT above the dashed line, far away from Bar 4 on the right
            parts.append(f'<text x="{rx0+6}" y="{yy-4:.1f}" class="val" style="fill:#0b6b6f">单机基准 44.0k tok/s</text>')
        else:
            parts.append(f'<line x1="{rx0}" y1="{yy:.1f}" x2="{rx1}" y2="{yy:.1f}" class="grid"/>')
        parts.append(f'<text x="{rx0-6}" y="{yy+3.5:.1f}" text-anchor="end" class="ax">{tick}k</text>')
    parts.append(f'<line x1="{rx0}" y1="{rby1}" x2="{rx1}" y2="{rby1}" class="axis"/>')

    cold_bars = [
        ("Base c=8..24",   37.33, "#94a3b8", "#475569"),
        ("Bundle 1",       40.15, "#d97706", "#b45309"),
        ("Bundle 2",       40.13, "#0b6b6f", "#0b6b6f"),
        ("Bundle 3 (SP=0)",44.53, "#1d7a4c", "#1d7a4c"),
    ]
    for i, (lbl, vv, col, tcol) in enumerate(cold_bars):
        bx = rx0 + 36 + i * 100
        bh = ((vv - tmin_k) / (tmax_k - tmin_k)) * (rby1 - rby0)
        by = rby1 - bh
        parts.append(f'<rect x="{bx}" y="{by:.1f}" width="48" height="{bh:.1f}" rx="3" fill="{col}"/>')
        parts.append(f'<text x="{bx+24}" y="{by-5:.1f}" text-anchor="middle" class="val" style="fill:{tcol}">{vv:.2f}k</text>')
        parts.append(f'<text x="{bx+24}" y="{rby1+15}" text-anchor="middle" class="ax">{lbl}</text>')

    parts.append('<text x="24" y="410" class="sub">注：Bundle 3 仅在 Prefill 关闭 VLLM_KIMI_K3_SHARD_SP_SHARED_EXPERT 后，cold_32k E2E 达 44.53k tok/s（超越单机 44.01k 基准）。</text>')
    parts.append('</svg>')
    (OUT_DIR / 'k31-pd-progression.svg').write_text('\n'.join(parts), encoding='utf-8')


def write_nixl_anatomy_svg() -> None:
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 420" role="img" aria-label="NIXL payload anatomy and 10-minute 81.94M plateau">',
        '<rect width="1040" height="420" fill="#ffffff" rx="6"/>',
        '<style>',
        '  text { font-family: "Inter", "PingFang SC", system-ui, sans-serif; }',
        '  .title { font-size: 13.5px; font-weight: 600; fill: #1b2130; }',
        '  .sub { font-size: 11px; fill: #5a6474; }',
        '  .ax { font-size: 10.5px; fill: #5a6474; font-variant-numeric: tabular-nums; }',
        '  .val { font-size: 10px; font-weight: 600; font-variant-numeric: tabular-nums; }',
        '  .grid { stroke: #e6eaef; stroke-width: 1; }',
        '  .axis { stroke: #94a3b8; stroke-width: 1.1; }',
        '</style>',
    ]

    # --- LEFT PANEL (x: 24..520): Stacked Horizontal Bar NIXL Payload Anatomy ---
    parts.append('<text x="24" y="25" class="title">1. NIXL 单卡传输量拆解：固定状态 + 9,216-tok KV 块</text>')
    parts.append('<text x="24" y="42" class="sub">MB/rank ≈ 35.52 MB (KDA SSM+DSpark) + 11.612 MB × N_blocks</text>')

    lx0, lx1 = 172, 512
    ymax_mb = 230.0
    for tick in (0, 50, 100, 150, 200):
        xx = lx0 + (tick / ymax_mb) * (lx1 - lx0)
        parts.append(f'<line x1="{xx:.1f}" y1="66" x2="{xx:.1f}" y2="316" class="grid"/>')
        parts.append(f'<text x="{xx:.1f}" y="332" text-anchor="middle" class="ax">{tick} MB</text>')
    parts.append(f'<line x1="{lx0}" y1="66" x2="{lx0}" y2="316" class="axis"/>')

    rows = [
        ("solo_cold_8k (1 blk)",     35.52, 11.61, "#1d7a4c", "#1d7a4c", "47.1 MB", False),
        ("10m平顶 w/ !87 (2 blk)",    35.52, 23.71, "#0b6b6f", "#0b6b6f", "59.2 MB (12.3k tok)", False),
        ("solo_cold_32k (4 blk)",    35.52, 46.44, "#475569", "#475569", "82.0 MB", False),
        ("solo_cold_100k (12 blk)",  35.52, 139.34,"#64748b", "#475569", "174.9 MB", False),
        ("B1 c=24 无 !87 (14.5 blk)",35.52, 168.83,"#d97706", "#b45309", "204.4 MB", True),
        ("AgentX 1h 无 !87 (14.6 blk)",35.52,169.49,"#b3261e", "#b3261e", "205.0 MB (129.6k tok)", True),
    ]
    for i, (lbl, fixed_mb, kv_mb, kv_col, t_col, tag, inside) in enumerate(rows):
        yy = 76 + i * 40
        w_fix = (fixed_mb / ymax_mb) * (lx1 - lx0)
        w_kv = (kv_mb / ymax_mb) * (lx1 - lx0)
        parts.append(f'<text x="{lx0-8}" y="{yy+14}" text-anchor="end" class="ax">{lbl}</text>')
        parts.append(f'<rect x="{lx0}" y="{yy}" width="{w_fix:.1f}" height="22" rx="2" fill="#cbd5e1"/>')
        parts.append(f'<rect x="{lx0+w_fix:.1f}" y="{yy}" width="{w_kv:.1f}" height="22" rx="2" fill="{kv_col}"/>')
        if inside:
            parts.append(f'<text x="{lx0+w_fix+w_kv-6:.1f}" y="{yy+15}" text-anchor="end" class="val" style="fill:#ffffff">{tag}</text>')
        else:
            parts.append(f'<text x="{lx0+w_fix+w_kv+6:.1f}" y="{yy+15}" class="val" style="fill:{t_col}">{tag}</text>')

    parts.append('<rect x="172" y="352" width="12" height="10" rx="2" fill="#cbd5e1"/><text x="188" y="361" class="ax">固定每请求状态 (35.52 MB/rank)</text>')
    parts.append('<rect x="366" y="352" width="12" height="10" rx="2" fill="#0b6b6f"/><text x="382" y="361" class="ax">增量未命中 KV 块</text>')

    # --- RIGHT PANEL (x: 545..1016): 10-Min Flat Plateau Trace ---
    parts.append('<text x="545" y="25" class="title">2. 精确 Token 化 10 分钟平顶实测 (19:45–19:55 SGT, c=24)</text>')
    parts.append('<text x="545" y="42" class="sub">均值 81.94M TPM (±0.55%) · TTFT P50 1.80s / P99 1.93s · NIXL err=0</text>')

    px0, px1, py0, py1 = 584, 1014, 66, 316
    tmin, tmax_m = 65.0, 90.0
    for tick in (65, 70, 75, 80, 81.94, 85, 90):
        yy = py1 - ((tick - tmin) / (tmax_m - tmin)) * (py1 - py0)
        if tick == 81.94:
            parts.append(f'<line x1="{px0}" y1="{yy:.1f}" x2="{px1}" y2="{yy:.1f}" stroke="#0b6b6f" stroke-width="1.3" stroke-dasharray="5,3"/>')
            # Place mean line label cleanly BELOW the dashed line on the far left
            parts.append(f'<text x="{px0+6}" y="{yy+15:.1f}" class="val" style="fill:#0b6b6f">10m 均值 81.94M TPM (±0.55%)</text>')
        else:
            parts.append(f'<line x1="{px0}" y1="{yy:.1f}" x2="{px1}" y2="{yy:.1f}" class="grid"/>')
            parts.append(f'<text x="{px0-6}" y="{yy+3.5:.1f}" text-anchor="end" class="ax">{int(tick)}M</text>')
    parts.append(f'<line x1="{px0}" y1="{py1}" x2="{px1}" y2="{py1}" class="axis"/>')

    mins = [82.16, 82.03, 82.03, 81.88, 81.90, 81.37, 81.89, 82.27, 82.03, 81.90]
    pts = []
    for idx, val in enumerate(mins):
        xx = px0 + 20 + idx * ((px1 - px0 - 40) / 9.0)
        yy = py1 - ((val - tmin) / (tmax_m - tmin)) * (py1 - py0)
        pts.append((xx, yy, val, idx + 1))

    poly_pts = f"{pts[0][0]:.1f},{py1} " + " ".join(f"{x:.1f},{y:.1f}" for x, y, _, _ in pts) + f" {pts[-1][0]:.1f},{py1}"
    parts.append(f'<polygon points="{poly_pts}" fill="#e2f1f1" opacity="0.55"/>')
    line_d = " ".join(("M" if i == 0 else "L") + f"{x:.1f},{y:.1f}" for i, (x, y, _, _) in enumerate(pts))
    parts.append(f'<path d="{line_d}" fill="none" stroke="#0b6b6f" stroke-width="2.4"/>')
    for x, y, val, m in pts:
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6" fill="#0b6b6f" stroke="#ffffff" stroke-width="1.2"/>')
        # Put all data labels cleanly ABOVE the curve (y-10 for odd, y-22 staggered or alternating cleanly above 81.94M!)
        dy = -9 if m % 2 == 1 else -21
        parts.append(f'<text x="{x:.1f}" y="{y+dy:.1f}" text-anchor="middle" class="val" style="fill:#0b6b6f">{val:.2f}</text>')
        parts.append(f'<text x="{x:.1f}" y="{py1+16}" text-anchor="middle" class="ax">M{m}</text>')

    # Callout box cleanly inside bottom region [65M..77M] (y=232..300)
    parts.append('<rect x="596" y="232" width="404" height="68" rx="6" fill="#f8fafc" stroke="#dde2e9"/>')
    parts.append('<text x="610" y="252" class="val" style="fill:#1d7a4c">100.0% P/D GPU · 1,053.7 W TDP 满载 · 42,278 uncached tok/s</text>')
    parts.append('<text x="610" y="270" class="ax">• 客户端命中 96.906% / Prefill 96.904% / Decode 90.70% (0 L3/Mooncake)</text>')
    parts.append('<text x="610" y="288" class="ax">• TTFT P50 1.80s / P99 1.93s · TPOT P50 8.21ms / P99 10.55ms · 0 失败</text>')

    parts.append('<text x="24" y="402" class="sub">注：左图按 8 卡实测线性拟合 NIXL 载荷；右图为 60s 滑窗预热后 600s 连续平顶（共 6,204 条非重复 4k-suffix 请求，zero NIXL failed/expired）。</text>')
    parts.append('</svg>')
    (OUT_DIR / 'k31-nixl-anatomy.svg').write_text('\n'.join(parts), encoding='utf-8')


if __name__ == '__main__':
    write_progression_svg()
    write_nixl_anatomy_svg()
    print('REGENERATED_SVGS_OK')
