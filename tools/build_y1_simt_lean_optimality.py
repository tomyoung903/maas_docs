#!/usr/bin/env python3
"""Generate the standalone MaaS Docs page for the verified Lean 4.37.1
Y1-SIMT 16×8×12 global kernel optimality proof at:
  docs/y1-simt-lean-optimality/index.html

Never touches any other page or pack in the repository.
"""
from __future__ import annotations

import html
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT))
from tools.inject_maas_annotator import expected_text

LEAN_ROOT = Path("/mnt/c/Users/ytj19/.gemini/antigravity/scratch/y1-simt-lean-proof")
OUT_DIR = REPO_ROOT / "docs" / "y1-simt-lean-optimality"
OUT_HTML = OUT_DIR / "index.html"

LEAN_FILES = [
    ("ISA.lean", "Y1SIMT/ISA.lean", "Small-step semantics, counters, register bounds & GEMM layout"),
    ("LowerBound.lean", "Y1SIMT/LowerBound.lean", "Universal write, load, fdot4 & 248-cycle lower bounds"),
    ("Programs.lean", "Y1SIMT/Programs.lean", "Verified B-stationary (248), Split-K (344), Naive (672) & optimality"),
    ("Main.lean", "Main.lean", "Axiom audit & executable matrix cross-check"),
]

THEOREMS = [
    ("Y1SIMT.write_lower_bound", "LowerBound.lean", "<i>M</i> · <i>N</i><sub>b</sub> ≤ countWrite(<i>P</i>) for all correct <i>P</i> (unwritten-slot invariance + all-ones adversary)", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.load_lower_bound", "LowerBound.lean", "<i>M</i>·<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + <i>M</i>·<i>N</i><sub>b</sub> ≤ countLoad(<i>P</i>) (unread-slot independence + δ-adversaries on <b>A</b>, <b>B</b>, <b>C</b>)", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.fdot_lower_bound", "LowerBound.lean", "<i>M</i> · <i>K</i><sub>b</sub> · <i>N</i><sub>b</sub> ≤ countFdot(<i>P</i>) (bivariate <code>Tracked</code> polynomial + 16-triple pigeonhole)", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.gemm_cycle_lower_bound", "LowerBound.lean", "<i>M</i>·<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + 2<i>M</i>·<i>N</i><sub>b</sub> + <i>M</i>·<i>K</i><sub>b</sub>·<i>N</i><sub>b</sub> ≤ cycles(<i>P</i>) ∀ <i>M, K</i><sub>b</sub>, <i>N</i><sub>b</sub> ≥ 1", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.theoric_16x8x12_cycle_lb", "LowerBound.lean", "∀ <i>P</i>, CorrectGEMM 16 2 3 <i>P</i> ⇒ 248 ≤ cycles(<i>P</i>)", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.bStationary_general_optimal", "Programs.lean", "<code>bStationaryProg</code> is correct &amp; achieves the exact cycle floor for all <i>M, K</i><sub>b</sub>, <i>N</i><sub>b</sub> ≥ 1", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.bStationary_16x8x12_globally_optimal", "Programs.lean", "Correct, 248 cycles, 29/64 regs, unbeatable across all valid Y1-SIMT programs", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.correct_splitK16x8x12", "Programs.lean", "Split-K (344 cycles, 16/64 regs) satisfies <code>CorrectGEMM 16 2 3</code>", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.correct_naive16x8x12", "Programs.lean", "Naive reload schedule (672 cycles, 6/64 regs) satisfies <code>CorrectGEMM 16 2 3</code>", "[propext, Classical.choice, Quot.sound]"),
    ("Y1SIMT.theoric_hierarchy_theorem", "Programs.lean", "All 3 compute the identical function, fit in 64 regs, with 248 &lt; 344 &lt; 672 and 248 minimal", "[propext, Classical.choice, Quot.sound]"),
]


def load_lean_sources() -> list[dict]:
    sources = []
    for label, rel, desc in LEAN_FILES:
        p = LEAN_ROOT / rel
        if not p.exists():
            raise FileNotFoundError(f"Missing Lean source file: {p}")
        text = p.read_text(encoding="utf-8")
        # Sanity check: ensure no local private paths leak into embedded source
        for bad in ("ytj19", "/home/tom", "wsl.localhost"):
            if bad in text:
                raise ValueError(f"Private path token {bad!r} found in {rel}")
        sources.append({
            "id": label.replace(".", "_").lower(),
            "label": label,
            "rel": rel,
            "desc": desc,
            "lines": len(text.splitlines()),
            "code": text,
        })
    return sources


def build_html(sources: list[dict]) -> str:
    theorem_rows = "\n".join(
        f"<tr>"
        f"<td><code>{html.escape(name)}</code></td>"
        f"<td><code>{html.escape(mod)}</code></td>"
        f'<td class="wrap">{stmt}</td>'
        f'<td class="wrap"><code>{html.escape(ax)}</code></td>'
        f"</tr>"
        for name, mod, stmt, ax in THEOREMS
    )

    tab_buttons = "\n".join(
        f'<button type="button" class="tab-btn{" active" if i == 0 else ""}" '
        f'data-tab="{s["id"]}" aria-selected="{"true" if i == 0 else "false"}">'
        f'{html.escape(s["label"])} <span class="muted">({s["lines"]}L)</span></button>'
        for i, s in enumerate(sources)
    )

    code_panels = "\n".join(
        f'<div class="code-panel{" active" if i == 0 else ""}" id="panel-{s["id"]}">'
        f'<div class="code-head"><code>{html.escape(s["rel"])}</code>'
        f'<span class="muted">{html.escape(s["desc"])} &middot; {s["lines"]} lines</span></div>'
        f'<pre class="lean-code"><code>{html.escape(s["code"])}</code></pre>'
        f"</div>"
        for i, s in enumerate(sources)
    )

    sched_data = {
        "bstat": {
            "name": "B-stationary",
            "cycles": 248,
            "regs": 29,
            "summary": "Loads all 24 chunks of B once into r0–r23, streams each row of A (r24–r25) and C (r26–r28), runs 6 fdot4s, and writes C once. Hits the exact global lower bound.",
            "parts": [
                {"label": "load4 B", "n": 24, "color": "#58a6ff"},
                {"label": "load4 A", "n": 32, "color": "#39c5cf"},
                {"label": "load4 C", "n": 48, "color": "#bc8cff"},
                {"label": "fdot4", "n": 96, "color": "#3fb950"},
                {"label": "write4 C", "n": 48, "color": "#d29922"},
            ],
        },
        "splitk": {
            "name": "Split-K",
            "cycles": 344,
            "regs": 16,
            "summary": "Processes K in 2 halves (kb = 0, 1). Halves B register pressure (12 regs vs 24), but reloads and rewrites every chunk of C twice (+48 load4 C, +48 write4 C = +96 cycles).",
            "parts": [
                {"label": "load4 B", "n": 24, "color": "#58a6ff"},
                {"label": "load4 A", "n": 32, "color": "#39c5cf"},
                {"label": "load4 C", "n": 96, "color": "#bc8cff"},
                {"label": "fdot4", "n": 96, "color": "#3fb950"},
                {"label": "write4 C", "n": 96, "color": "#d29922"},
            ],
        },
        "naive": {
            "name": "Naive",
            "cycles": 672,
            "regs": 6,
            "summary": "Uses only 6 registers, but recomputes each of 48 output chunks independently—reloading A 3× (+64 load4 A) and B 16× (+360 load4 B) = +424 wasted load cycles.",
            "parts": [
                {"label": "load4 B", "n": 384, "color": "#58a6ff"},
                {"label": "load4 A", "n": 96, "color": "#39c5cf"},
                {"label": "load4 C", "n": 48, "color": "#bc8cff"},
                {"label": "fdot4", "n": 96, "color": "#3fb950"},
                {"label": "write4 C", "n": 48, "color": "#d29922"},
            ],
        },
    }
    sched_json = json.dumps(sched_data, separators=(",", ":"))

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Y1-SIMT 16&times;8&times;12 Kernel Optimality Proof (Lean 4.37.1)</title>
<style>
  :root {{
    --bg: #0d1117;
    --surface: #161b22;
    --surface2: #1c222b;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #8b949e;
    --accent: #58a6ff;
    --good: #3fb950;
    --warn: #d29922;
    --bad: #f85149;
    --purple: #bc8cff;
    --teal: #39c5cf;
  }}
  * {{ box-sizing: border-box; }}
  html, body {{ margin: 0; padding: 0; overflow-x: clip; }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
    font-size: 15px;
  }}
  a {{ color: var(--accent); text-decoration: none; }}
  a:hover {{ text-decoration: underline; }}
  code, pre {{ font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.88em; }}
  code {{ background: rgba(110, 118, 129, 0.22); padding: 1px 5px; border-radius: 4px; }}
  .muted {{ color: var(--muted); }}
  .layout {{
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr);
    gap: 28px;
    max-width: 1360px;
    margin: 0 auto;
    padding: 24px 22px 64px;
  }}
  .toc {{
    position: sticky;
    top: 20px;
    align-self: start;
    font-size: 13px;
    border-right: 1px solid var(--border);
    padding-right: 16px;
  }}
  .toc-title {{
    font-weight: 700;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-size: 11px;
    margin-bottom: 10px;
  }}
  .toc a {{
    display: block;
    padding: 5px 8px;
    border-radius: 6px;
    color: var(--muted);
  }}
  .toc a:hover {{ background: var(--surface); color: var(--text); text-decoration: none; }}
  .toc .toc-back {{ margin-top: 14px; border-top: 1px solid var(--border); padding-top: 10px; }}
  main {{ min-width: 0; }}
  header.hero {{
    background: linear-gradient(135deg, #161b22 0%, #10192b 100%);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 26px 28px;
    margin-bottom: 24px;
  }}
  header.hero h1 {{ margin: 0 0 8px; font-size: 27px; letter-spacing: -0.02em; line-height: 1.25; }}
  header.hero p {{ margin: 0; color: var(--muted); max-width: 820px; }}
  .badges {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }}
  .badge {{
    font-size: 12px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface2);
  }}
  .badge.good {{ border-color: rgba(63, 185, 80, 0.5); color: var(--good); }}
  .badge.accent {{ border-color: rgba(88, 166, 255, 0.5); color: var(--accent); }}
  .badge.purple {{ border-color: rgba(188, 140, 255, 0.5); color: var(--purple); }}
  .badge.teal {{ border-color: rgba(57, 197, 207, 0.5); color: var(--teal); }}
  section {{ margin-bottom: 34px; scroll-margin-top: 16px; }}
  h2 {{
    font-size: 20px;
    border-bottom: 1px solid var(--border);
    padding-bottom: 8px;
    margin: 0 0 14px;
  }}
  h3 {{ font-size: 16px; margin: 18px 0 8px; }}
  .kpi-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
    margin: 14px 0;
  }}
  .kpi {{
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px 16px;
  }}
  .kpi-label {{ font-size: 12px; color: var(--muted); }}
  .kpi-val {{ font-size: 22px; font-weight: 700; margin: 3px 0; letter-spacing: -0.02em; }}
  .kpi-sub {{ font-size: 12px; color: var(--muted); }}
  .card {{
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 20px;
    margin: 14px 0;
  }}
  .eq {{
    background: var(--surface2);
    border-left: 3px solid var(--accent);
    padding: 12px 16px;
    border-radius: 0 8px 8px 0;
    margin: 10px 0;
    font-size: 15px;
    overflow-x: auto;
  }}
  .eq .row {{ margin: 4px 0; }}
  .eq .tag {{
    display: inline-block;
    min-width: 118px;
    color: var(--muted);
    font-size: 12.5px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    margin-right: 10px;
  }}
  .note {{
    background: rgba(88, 166, 255, 0.08);
    border: 1px solid rgba(88, 166, 255, 0.3);
    border-radius: 8px;
    padding: 11px 14px;
    font-size: 13.5px;
    margin: 12px 0;
  }}
  .warn {{
    background: rgba(210, 153, 34, 0.09);
    border: 1px solid rgba(210, 153, 34, 0.35);
    border-radius: 8px;
    padding: 11px 14px;
    font-size: 13.5px;
    margin: 12px 0;
  }}
  .table-wrap {{
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: 10px;
    margin: 12px 0;
  }}
  table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
  th, td {{
    padding: 8px 11px;
    border-bottom: 1px solid var(--border);
    text-align: left;
    vertical-align: top;
    white-space: nowrap;
  }}
  th {{ background: var(--surface2); color: var(--muted); font-weight: 600; }}
  tr:last-child td {{ border-bottom: none; }}
  tr:hover td {{ background: rgba(255, 255, 255, 0.025); }}
  td.wrap {{ white-space: normal; word-break: break-word; min-width: 180px; }}
  td.num, th.num {{ text-align: right; font-variant-numeric: tabular-nums; }}
  .controls {{
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-bottom: 12px;
    font-size: 13px;
  }}
  .controls button, .tab-btn {{
    background: var(--surface2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 13px;
    cursor: pointer;
  }}
  .controls button:hover, .tab-btn:hover {{ border-color: var(--accent); }}
  .controls button.active, .tab-btn.active {{
    background: var(--accent);
    color: #0d1117;
    border-color: var(--accent);
    font-weight: 600;
  }}
  .tab-btn.active .muted {{ color: #0d1117; opacity: 0.78; }}
  .control-meta {{ font-size: 12px; color: var(--muted); margin-bottom: 10px; }}
  .slider-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 14px;
    margin: 12px 0;
  }}
  .slider-box label {{
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    margin-bottom: 4px;
  }}
  .slider-box input[type="range"] {{ width: 100%; accent-color: var(--accent); }}
  .exp-out {{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
    gap: 10px;
    margin-top: 10px;
  }}
  .exp-card {{
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px 12px;
  }}
  .exp-card .k {{ font-size: 11.5px; color: var(--muted); }}
  .exp-card .v {{ font-size: 18px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }}
  .regime-ok {{ color: var(--good); }}
  .regime-warn {{ color: var(--warn); }}
  .legend {{ display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; font-size: 12.5px; color: var(--muted); }}
  .legend span {{ display: inline-flex; align-items: center; gap: 6px; }}
  .dot {{ width: 10px; height: 10px; border-radius: 3px; display: inline-block; }}
  pre.out-log {{
    background: #090d13;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px 14px;
    overflow-x: auto;
    font-size: 12.5px;
    line-height: 1.5;
    margin: 10px 0 0;
  }}
  .code-panel {{ display: none; }}
  .code-panel.active {{ display: block; }}
  .code-head {{
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    align-items: center;
    background: var(--surface2);
    border: 1px solid var(--border);
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    padding: 8px 12px;
    font-size: 12.5px;
  }}
  pre.lean-code {{
    background: #090d13;
    border: 1px solid var(--border);
    border-radius: 0 0 8px 8px;
    padding: 14px 16px;
    margin: 0;
    max-height: 540px;
    overflow: auto;
    font-size: 12px;
    line-height: 1.48;
  }}
  svg.diagram {{ width: 100%; height: auto; display: block; }}
  .math-b {{ font-weight: 700; }}
  .math-i {{ font-style: italic; }}
  .c-a {{ color: var(--teal); }}
  .c-b {{ color: var(--accent); }}
  .c-c {{ color: var(--warn); }}
  .c-f {{ color: var(--good); }}
  @media (max-width: 900px) {{
    .layout {{ grid-template-columns: 1fr; }}
    .toc {{ display: none; }}
  }}
</style>
</head>
<body>
<div class="layout">
  <nav class="toc" aria-label="Contents">
    <div class="toc-title">Y1-SIMT Proof</div>
    <a href="#overview">Overview</a>
    <a href="#isa">1. Machine Model &amp; Spec</a>
    <a href="#lower-bounds">2. Global Lower Bounds</a>
    <a href="#explorer">3. Schedules &amp; Explorer</a>
    <a href="#audit">4. Axiom Audit &amp; Runs</a>
    <a href="#source">5. Lean 4 Source Code</a>
    <a href="#scaling">6. Scaling to Real GPUs</a>
    <div class="toc-back">
      <a href="../">← All MaaS Docs</a>
      <a href="../neon-virtual-b300/">Neon-VB300 →</a>
    </div>
  </nav>

  <main>
    <header class="hero" id="overview">
      <h1>Y1-SIMT 16&times;8&times;12 Global Kernel Optimality Proof</h1>
      <p>
        End-to-end machine-checked proof in pure core Lean 4.37.1 that Theoric&rsquo;s
        <strong>B-stationary</strong> schedule (<strong>248 cycles</strong>, <strong>29/64 registers</strong>)
        achieves the exact global minimum cycle count among <em>all</em> functionally correct
        Y1-SIMT programs for <b>C</b> &larr; <b>C</b> + <b>A</b>&middot;<b>B</b> &mdash;
        derived directly from small-step operational semantics with zero cost-struct assumptions.
      </p>
      <div class="badges">
        <span class="badge accent">Lean 4.37.1</span>
        <span class="badge teal">Zero Mathlib</span>
        <span class="badge good">0 sorry / 0 custom axioms</span>
        <span class="badge purple">248 &le; cycles(P) &forall; P</span>
      </div>
    </header>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Proven Global Floor</div>
        <div class="kpi-val c-f">248 cycles</div>
        <div class="kpi-sub">104 load4 + 96 fdot4 + 48 write4</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">B-Stationary (Optimal)</div>
        <div class="kpi-val c-f">248 cycles</div>
        <div class="kpi-sub">29 / 64 registers &middot; 1.00&times; floor</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Split-K (2 K-slices)</div>
        <div class="kpi-val" style="color: var(--purple);">344 cycles</div>
        <div class="kpi-sub">16 / 64 registers &middot; 1.39&times; floor</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Naive (Reload A &amp; B)</div>
        <div class="kpi-val" style="color: var(--warn);">672 cycles</div>
        <div class="kpi-sub">6 / 64 registers &middot; 2.71&times; floor</div>
      </div>
    </div>

    <section id="isa">
      <h2>1. Machine Model &amp; GEMM Specification (<code>Y1SIMT.ISA</code>)</h2>
      <p>
        The toy GPU operates on 4-lane vectors (<code>Vec4 := Fin 4 &rarr; &Nopf;</code>) across a
        register file and VRAM with three primitive instructions, each taking exactly 1 cycle.
        For general dimensions <i>M</i> &times; (4<i>K</i><sub>b</sub>) &times; (4<i>N</i><sub>b</sub>),
        we instantiate <i>M</i> = 16, <i>K</i><sub>b</sub> = 2, <i>N</i><sub>b</sub> = 3
        for the 16&times;8&times;12 problem.
      </p>

      <div class="card">
        <svg class="diagram" viewBox="0 0 820 220" role="img" aria-label="Schematic of C 16x12 += A 16x8 times B 8x12 with one fdot4 tile highlighted">
          <rect x="0" y="0" width="820" height="220" rx="10" fill="#11161f"/>
          <!-- C matrix 16x12 (cell=10px) -->
          <text x="115" y="24" text-anchor="middle" fill="#e6edf3" font-size="14" font-weight="700">C (16 &times; 12 = 48 chunks)</text>
          <rect x="55" y="34" width="120" height="160" fill="#1b222e" stroke="#d29922" stroke-width="1.5"/>
          <rect x="95" y="74" width="40" height="10" fill="#d29922" fill-opacity="0.85"/>
          <text x="115" y="209" text-anchor="middle" fill="#8b949e" font-size="11.5">slotC: 48 Vec4s</text>

          <text x="208" y="120" text-anchor="middle" fill="#e6edf3" font-size="22" font-weight="700">+=</text>

          <!-- A matrix 16x8 -->
          <text x="282" y="24" text-anchor="middle" fill="#e6edf3" font-size="14" font-weight="700">A (16 &times; 8 = 32 chunks)</text>
          <rect x="242" y="34" width="80" height="160" fill="#1b222e" stroke="#39c5cf" stroke-width="1.5"/>
          <rect x="242" y="74" width="40" height="10" fill="#39c5cf" fill-opacity="0.85"/>
          <text x="282" y="209" text-anchor="middle" fill="#8b949e" font-size="11.5">slotA: 32 Vec4s</text>

          <text x="355" y="120" text-anchor="middle" fill="#e6edf3" font-size="22" font-weight="700">&times;</text>

          <!-- B matrix 8x12 -->
          <text x="448" y="24" text-anchor="middle" fill="#e6edf3" font-size="14" font-weight="700">B (8 &times; 12 = 24 chunks)</text>
          <rect x="388" y="34" width="120" height="80" fill="#1b222e" stroke="#58a6ff" stroke-width="1.5"/>
          <rect x="428" y="34" width="40" height="40" fill="#58a6ff" fill-opacity="0.85"/>
          <text x="448" y="132" text-anchor="middle" fill="#8b949e" font-size="11.5">slotB: 24 Vec4s</text>
          <text x="448" y="150" text-anchor="middle" fill="#58a6ff" font-size="11.5">All 24 fit in r0&ndash;r23</text>

          <!-- Legend box -->
          <rect x="546" y="36" width="250" height="156" rx="8" fill="#161b22" stroke="#30363d"/>
          <text x="562" y="60" fill="#e6edf3" font-size="13" font-weight="700">One fdot4 dst a b0 b1 b2 b3</text>
          <rect x="562" y="75" width="14" height="12" rx="2" fill="#d29922"/>
          <text x="584" y="85" fill="#e6edf3" font-size="12">Updates 4 outputs (1 chunk of C)</text>
          <rect x="562" y="99" width="14" height="12" rx="2" fill="#39c5cf"/>
          <text x="584" y="109" fill="#e6edf3" font-size="12">Reads 1 chunk of A (4 elements)</text>
          <rect x="562" y="123" width="14" height="12" rx="2" fill="#58a6ff"/>
          <text x="584" y="133" fill="#e6edf3" font-size="12">Reads 4 chunks of B (4 &times; 4 tile)</text>
          <text x="562" y="160" fill="#3fb950" font-size="12" font-weight="600">= 16 bilinear products / fdot4</text>
          <text x="562" y="178" fill="#8b949e" font-size="11.5">1,536 total &rArr; &lceil;1536 / 16&rceil; = 96 fdot4s</text>
        </svg>
        <div class="muted" style="font-size: 12px; margin-top: 8px;">
          Schematic illustration of the <code>Y1SIMT.ISA</code> memory layout and single-instruction <code>fdot4</code> footprint.
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Instruction</th><th>Cost</th><th>Small-step semantics (<code>Y1SIMT.step</code>)</th><th>Tracked side-effects</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><code>load4 dst addr</code></td>
              <td>1 cycle</td>
              <td class="wrap"><code>regs[dst] &larr; vram[addr]</code></td>
              <td class="wrap">Appends <code>addr</code> to <code>loadAddrs</code></td>
            </tr>
            <tr>
              <td><code>write4 src addr</code></td>
              <td>1 cycle</td>
              <td class="wrap"><code>vram[addr] &larr; regs[src]</code></td>
              <td class="wrap">Appends <code>addr</code> to <code>writeAddrs</code></td>
            </tr>
            <tr>
              <td><code>fdot4 dst a b0 b1 b2 b3</code></td>
              <td>1 cycle</td>
              <td class="wrap">For each lane <i>l</i> &isin; Fin 4: <code>regs[dst][l] += &sum;<sub>t=0..3</sub> regs[a][t] &middot; regs[b<sub>t</sub>][l]</code></td>
              <td class="wrap">Emits &le; 16 <code>(i, j, k)</code> product triples</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="eq">
        <div class="row"><span class="tag">slotA(i, k<sub>b</sub>)</span> <i>i</i> &middot; <i>K</i><sub>b</sub> + <i>k</i><sub>b</sub> &isin; [0, <i>M</i>&middot;<i>K</i><sub>b</sub>) &nbsp; <span class="muted">(32 slots for 16&times;8)</span></div>
        <div class="row"><span class="tag">slotB(k, n<sub>b</sub>)</span> <i>M</i>&middot;<i>K</i><sub>b</sub> + <i>k</i> &middot; <i>N</i><sub>b</sub> + <i>n</i><sub>b</sub> &isin; [<i>M</i>&middot;<i>K</i><sub>b</sub>, <i>M</i>&middot;<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub>) &nbsp; <span class="muted">(24 slots for 8&times;12)</span></div>
        <div class="row"><span class="tag">slotC(i, n<sub>b</sub>)</span> <i>M</i>&middot;<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + <i>i</i> &middot; <i>N</i><sub>b</sub> + <i>n</i><sub>b</sub> &nbsp; <span class="muted">(48 slots for 16&times;12; total = 104 disjoint slots)</span></div>
        <div class="row"><span class="tag">CorrectGEMM</span> &forall; <b>A</b>, <b>B</b>, <b>C</b>, <i>r</i><sub>0</sub>, &forall; <i>i</i> &lt; <i>M</i>, <i>n</i><sub>b</sub> &lt; <i>N</i><sub>b</sub>, <i>l</i> &isin; Fin 4: &nbsp; <i>vram&prime;</i>(slotC(<i>i</i>, <i>n</i><sub>b</sub>))[<i>l</i>] = <b>C</b><sub><i>i</i>, 4<i>n</i><sub>b</sub>+<i>l</i></sub> + &sum;<sub><i>k</i>=0..4<i>K</i><sub>b</sub>&minus;1</sub> <b>A</b><sub><i>i</i>, <i>k</i></sub> &middot; <b>B</b><sub><i>k</i>, 4<i>n</i><sub>b</sub>+<i>l</i></sub></div>
      </div>

      <div class="note">
        <strong>Assumptions &amp; scope boundaries:</strong>
        Functional correctness is formalized over exact <code>&Nopf;</code> arithmetic (avoiding IEEE-754 floating-point non-associativity between Split-K and B-stationary).
        The specification quantifies over <em>arbitrary</em> initial <b>C</b> (computing <b>C</b> += <b>A</b>&middot;<b>B</b>, which forces loading all 48 chunks of <b>C</b> in addition to <b>A</b> and <b>B</b>: 32 + 24 + 48 = 104 loads) and arbitrary initial registers <i>r</i><sub>0</sub>.
        Execution is sequential straight-line instruction issue at 1 cycle/instruction; register capacity (64) is verified separately via <code>regsWithin 64</code>.
      </div>
    </section>

    <section id="lower-bounds">
      <h2>2. Universal Lower Bounds From Small-Step Semantics (<code>Y1SIMT.LowerBound</code>)</h2>
      <p>
        Rather than assuming a cost structure (e.g., assuming <code>loadsA &ge; 2K</code>), every bound below is
        derived directly from <code>CorrectGEMM M Kb Nb P</code> via semantic invariants and a core list pigeonhole lemma
        (<code>nodup_length_le_of_subset</code>).
      </p>

      <div class="eq">
        <div class="row"><span class="tag">write_lower_bound</span> If slotC(<i>i</i>, <i>n</i><sub>b</sub>) &notin; <code>writeAddrs</code>(<i>P</i>), VRAM at that slot never changes; testing <b>A</b> = <b>1</b>, <b>B</b> = <b>1</b>, <b>C</b> = <b>0</b> yields 0 = 4<i>K</i><sub>b</sub> &ge; 4, contradiction. &rArr; <strong>countWrite(<i>P</i>) &ge; <i>M</i>&middot;<i>N</i><sub>b</sub> = 48</strong>.</div>
        <div class="row"><span class="tag">load_lower_bound</span> If <i>addr</i> &notin; <code>loadAddrs</code>(<i>P</i>), changing only <code>vram[addr]</code> cannot affect registers, any other slot, or (if written) <i>addr</i> itself. Perturbing one entry via Kronecker-&delta; on each of the <i>M</i>&middot;<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + <i>M</i>&middot;<i>N</i><sub>b</sub> disjoint slots changes a required output (0 &ne; 1). &rArr; <strong>countLoad(<i>P</i>) &ge; 104</strong>.</div>
        <div class="row"><span class="tag">fdot_lower_bound</span> Fix any triple (<i>i</i><sub>0</sub>, <i>j</i><sub>0</sub>, <i>k</i><sub>0</sub>) and evaluate at <b>A</b> = <i>x</i>&middot;&delta;<sub><i>i</i><sub>0</sub>,<i>k</i><sub>0</sub></sub>, <b>B</b> = <i>y</i>&middot;&delta;<sub><i>k</i><sub>0</sub>,<i>j</i><sub>0</sub></sub>, <b>C</b> = 0, <i>r</i><sub>0</sub> = 0. Track every register and VRAM lane as a bivariate monotone polynomial <i>t</i>(<i>x</i>, <i>y</i>) = <i>c</i><sub>x</sub><i>x</i> + <i>c</i><sub>y</sub><i>y</i> + <i>c</i><sub>xy</sub><i>xy</i> + <i>x</i><sup>2</sup><i>p</i><sub>xx</sub>(<i>x</i>,<i>y</i>) + <i>y</i><sup>2</sup><i>p</i><sub>yy</sub>(<i>x</i>,<i>y</i>).</div>
        <div class="row"><span class="tag">uniqueness</span> Requiring <i>t</i>(<i>x</i>, <i>y</i>) = <i>xy</i> for all <i>x</i>, <i>y</i> &isin; &Nopf; forces <i>c</i><sub>x</sub> = 0 at (1,0), <i>c</i><sub>y</sub> = 0 at (0,1), <i>p</i><sub>xx</sub>(2,1) = 0 at (2,1), <i>p</i><sub>yy</sub>(1,2) = 0 at (1,2), then <i>p</i><sub>xx</sub>(1,1) = <i>p</i><sub>yy</sub>(1,1) = 0 by monotonicity, hence <strong><i>c</i><sub>xy</sub> = 1</strong> at (1,1).</div>
        <div class="row"><span class="tag">pigeonhole</span> Symbolic <code>SymState</code> tags show <code>fdot4</code> never creates new degree-1 variables, so <i>c</i><sub>xy</sub> &gt; 0 implies (<i>i</i><sub>0</sub>, <i>j</i><sub>0</sub>, <i>k</i><sub>0</sub>) &isin; <code>producedTriples</code>(<i>P</i>). Each <code>fdot4</code> emits &le; 16 triples. Thus 16&middot;<i>M</i>&middot;<i>K</i><sub>b</sub>&middot;<i>N</i><sub>b</sub> &le; 16&middot;countFdot(<i>P</i>) &rArr; <strong>countFdot(<i>P</i>) &ge; <i>M</i>&middot;<i>K</i><sub>b</sub>&middot;<i>N</i><sub>b</sub> = 96</strong>.</div>
        <div class="row"><span class="tag">combined</span> cycles(<i>P</i>) = countLoad(<i>P</i>) + countFdot(<i>P</i>) + countWrite(<i>P</i>) &ge; <i>M</i>&middot;<i>K</i><sub>b</sub> + 4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + 2<i>M</i>&middot;<i>N</i><sub>b</sub> + <i>M</i>&middot;<i>K</i><sub>b</sub>&middot;<i>N</i><sub>b</sub> = <strong>248</strong>.</div>
      </div>

      <div class="note">
        <strong>Why Strassen-style speedups cannot beat 96 <code>fdot4</code>s here:</strong>
        Because Y1-SIMT only exposes <code>load4</code>, <code>write4</code>, and <code>fdot4</code> (with no standalone add/subtract instruction),
        degree-1 linear combinations of distinct inputs cannot be synthesized. The <code>SymState</code> invariant proves this
        directly from the instruction semantics—no external assumption needed.
      </div>
    </section>

    <section id="explorer">
      <h2>3. Verified Schedules &amp; Parameterized Optimality Explorer (<code>Y1SIMT.Programs</code>)</h2>

      <div class="card">
        <h3>3a. Cycle Breakdown of Verified 16&times;8&times;12 Schedules</h3>
        <div class="control-meta">Inspects fixed, Lean-verified instruction counts from <code>Y1SIMT/Programs.lean</code> (all three compute the exact same function and stay &le; 64 registers).</div>
        <div class="controls" id="sched-btns">
          <button type="button" class="active" data-sched="bstat">B-stationary (248 cyc, 29 regs)</button>
          <button type="button" data-sched="splitk">Split-K (344 cyc, 16 regs)</button>
          <button type="button" data-sched="naive">Naive (672 cyc, 6 regs)</button>
        </div>
        <svg id="sched-svg" class="diagram" viewBox="0 0 820 185" role="img" aria-label="Stacked cycle breakdown chart for Y1-SIMT schedules"></svg>
        <p id="sched-summary" style="margin: 10px 0 6px; font-size: 13.5px;"></p>
        <div class="legend">
          <span><i class="dot" style="background:#58a6ff"></i>load4 B</span>
          <span><i class="dot" style="background:#39c5cf"></i>load4 A</span>
          <span><i class="dot" style="background:#bc8cff"></i>load4 C</span>
          <span><i class="dot" style="background:#3fb950"></i>fdot4</span>
          <span><i class="dot" style="background:#d29922"></i>write4 C</span>
        </div>
      </div>

      <div class="card">
        <h3>3b. General Theorem Explorer: <code>bStationary_general_optimal</code></h3>
        <div class="control-meta">Live formula evaluator for the proved theorem <code>cycles = M&middot;K<sub>b</sub> + 4K<sub>b</sub>N<sub>b</sub> + 2M&middot;N<sub>b</sub> + M&middot;K<sub>b</sub>N<sub>b</sub></code> and peak registers <code>4K<sub>b</sub>N<sub>b</sub> + K<sub>b</sub> + N<sub>b</sub></code> (vs 64-register file).</div>
        <div class="slider-grid">
          <div class="slider-box">
            <label for="sl-m"><span><i>M</i> (rows of A, C)</span><strong id="val-m">16</strong></label>
            <input id="sl-m" type="range" min="4" max="64" step="4" value="16">
          </div>
          <div class="slider-box">
            <label for="sl-kb"><span><i>K</i><sub>b</sub> (<i>K</i> = 4&middot;<i>K</i><sub>b</sub>)</span><strong id="val-kb">2 (K=8)</strong></label>
            <input id="sl-kb" type="range" min="1" max="8" step="1" value="2">
          </div>
          <div class="slider-box">
            <label for="sl-nb"><span><i>N</i><sub>b</sub> (<i>N</i> = 4&middot;<i>N</i><sub>b</sub>)</span><strong id="val-nb">3 (N=12)</strong></label>
            <input id="sl-nb" type="range" min="1" max="8" step="1" value="3">
          </div>
        </div>
        <div class="exp-out">
          <div class="exp-card"><div class="k">Problem Shape</div><div class="v" id="out-shape">16&times;8&times;12</div></div>
          <div class="exp-card"><div class="k">Exact Minimum Cycles</div><div class="v c-f" id="out-cyc">248</div></div>
          <div class="exp-card"><div class="k">Load / Compute / Write</div><div class="v" style="font-size:15px;" id="out-lcw">104 / 96 / 48</div></div>
          <div class="exp-card"><div class="k">Peak Registers (vs 64)</div><div class="v" id="out-regs">29 / 64</div></div>
        </div>
        <p id="out-regime" style="margin: 10px 0 0; font-size: 13px;"></p>
      </div>
    </section>

    <section id="audit">
      <h2>4. Audited Theorem Catalog &amp; Verification Output</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Theorem</th><th>Module</th><th>Statement</th><th>Axioms (<code>#print axioms</code>)</th></tr>
          </thead>
          <tbody>
            {theorem_rows}
          </tbody>
        </table>
      </div>

      <h3>Build, Axiom Audit &amp; Executable Cross-Check</h3>
      <p class="muted" style="font-size: 13px; margin-bottom: 6px;">
        Captured verbatim from <code>lake build y1_audit</code> (19 jobs, 0 warnings, 0 errors) and <code>lake exe y1_audit</code> on Lean 4.37.1.
        Forbidden-token scan confirmed 0 uses of <code>sorry</code>, <code>admit</code>, <code>native_decide</code>, or custom <code>axiom</code> declarations.
      </p>
      <pre class="out-log"><code>Build completed successfully (19 jobs).
info: Main.lean:10:0: 'Y1SIMT.write_lower_bound' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:11:0: 'Y1SIMT.load_lower_bound' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:12:0: 'Y1SIMT.fdot_lower_bound' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:13:0: 'Y1SIMT.gemm_cycle_lower_bound' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:14:0: 'Y1SIMT.theoric_16x8x12_cycle_lb' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:15:0: 'Y1SIMT.bStationary_general_optimal' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:16:0: 'Y1SIMT.bStationary_16x8x12_globally_optimal' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:17:0: 'Y1SIMT.correct_splitK16x8x12' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:18:0: 'Y1SIMT.correct_naive16x8x12' depends on axioms: [propext, Classical.choice, Quot.sound]
info: Main.lean:19:0: 'Y1SIMT.theoric_hierarchy_theorem' depends on axioms: [propext, Classical.choice, Quot.sound]
=== Y1-SIMT 16x8x12 Kernel Optimality Executable Cross-Check ===
OK  B-stationary: cycles=248, maxRegs=29/64, mismatches=0
OK  Split-K     : cycles=344, maxRegs=16/64, mismatches=0
OK  Naive       : cycles=672, maxRegs=6/64, mismatches=0
ALL CHECKS PASSED!</code></pre>
    </section>

    <section id="source">
      <h2>5. Verified Lean 4.37.1 Source Code</h2>
      <p class="muted" style="font-size: 13px; margin-bottom: 10px;">
        Inspect the complete, self-contained Lean 4 source files embedded verbatim from the verified build.
      </p>
      <div class="controls" role="tablist" aria-label="Lean source files">
        {tab_buttons}
      </div>
      {code_panels}
    </section>

    <section id="scaling">
      <h2>6. Scaling Beyond the Toy GPU (Tiers 1&ndash;3)</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Tier</th><th>Regime</th><th>Proof Technique</th><th>Scope &amp; Difficulty</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Tier 1</strong></td>
              <td class="wrap">Zero-reload fits in fast memory (this page: 16&times;8&times;12 in 29/64 regs)</td>
              <td class="wrap">Direct counting + adversary perturbation + polynomial/symbolic tracker from ISA semantics</td>
              <td class="wrap">Exact cycle-tight global optimality (<code>248 = 248</code>).</td>
            </tr>
            <tr>
              <td><strong>Tier 2</strong></td>
              <td class="wrap">Matrices exceed registers/SMEM (4<i>K</i><sub>b</sub><i>N</i><sub>b</sub> + <i>K</i><sub>b</sub> + <i>N</i><sub>b</sub> &gt; 64)</td>
              <td class="wrap">Hong&ndash;Kung red-blue pebble game / Loomis&ndash;Whitney 3D projection I/O bound &Omega;(<i>MNK</i>/&radic;<i>S</i>) + LP/SAT UNSAT certificates</td>
              <td class="wrap">Reloads are unavoidable; asymptotic bounds are provable, 1-cycle discrete tightness needs solver certificates.</td>
            </tr>
            <tr>
              <td><strong>Tier 3</strong></td>
              <td class="wrap">Real Blackwell B300 silicon (<code>sm_103a</code>, async TMA + <code>tcgen05</code> + L2/HBM)</td>
              <td class="wrap">Makespan lower bounds + simulator fidelity transfer (see <a href="../neon-virtual-b300/">Neon-VB300</a>)</td>
              <td class="wrap">Lean proves optimality on the <em>virtual</em> GPU; linking to real silicon requires microbenchmark calibration &amp; error bounds.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
</div>

<script>
(function () {{
  const SCHED = {sched_json};
  const svg = document.getElementById("sched-svg");
  const summary = document.getElementById("sched-summary");
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, text) {{
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {{}})) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  }}

  function renderChart(selectedKey) {{
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.appendChild(el("rect", {{ x: 0, y: 0, width: 820, height: 185, rx: 10, fill: "#11161f" }}));
    const maxCyc = 672;
    const x0 = 132, wMax = 610, barH = 30;
    const keys = ["bstat", "splitk", "naive"];
    keys.forEach((k, idx) => {{
      const d = SCHED[k];
      const y = 26 + idx * 48;
      const isSel = k === selectedKey;
      if (isSel) {{
        svg.appendChild(el("rect", {{
          x: 8, y: y - 7, width: 804, height: barH + 14, rx: 7,
          fill: "rgba(88,166,255,0.09)", stroke: "rgba(88,166,255,0.45)"
        }}));
      }}
      svg.appendChild(el("text", {{
        x: x0 - 12, y: y + 19, "text-anchor": "end",
        fill: isSel ? "#e6edf3" : "#8b949e", "font-size": 13, "font-weight": isSel ? 700 : 500
      }}, d.name));
      let curX = x0;
      d.parts.forEach((p) => {{
        const w = (p.n / maxCyc) * wMax;
        const r = el("rect", {{
          x: curX, y, width: Math.max(1.5, w - 1), height: barH, rx: 3,
          fill: p.color, opacity: isSel ? 0.95 : 0.45
        }});
        r.appendChild(el("title", {{}}, d.name + " · " + p.label + ": " + p.n + " cycles"));
        svg.appendChild(r);
        if (w >= 26) {{
          svg.appendChild(el("text", {{
            x: curX + w / 2, y: y + 19, "text-anchor": "middle",
            fill: "#0d1117", "font-size": 11, "font-weight": 700
          }}, String(p.n)));
        }}
        curX += w;
      }});
      svg.appendChild(el("text", {{
        x: curX + 8, y: y + 19, fill: isSel ? "#e6edf3" : "#8b949e",
        "font-size": 12.5, "font-weight": isSel ? 700 : 500
      }}, d.cycles + " cyc"));
    }});
    // Global floor dashed line at 248
    const fx = x0 + (248 / maxCyc) * wMax;
    svg.appendChild(el("line", {{
      x1: fx, y1: 14, x2: fx, y2: 162,
      stroke: "#3fb950", "stroke-width": 1.5, "stroke-dasharray": "4,3"
    }}));
    svg.appendChild(el("text", {{
      x: fx, y: 176, "text-anchor": "middle", fill: "#3fb950", "font-size": 11, "font-weight": 600
    }}, "Proven floor: 248 cycles"));
    summary.textContent = SCHED[selectedKey].name + " (" + SCHED[selectedKey].cycles + " cycles, " +
      SCHED[selectedKey].regs + "/64 regs): " + SCHED[selectedKey].summary;
  }}

  document.querySelectorAll("#sched-btns button").forEach((btn) => {{
    btn.addEventListener("click", () => {{
      document.querySelectorAll("#sched-btns button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderChart(btn.dataset.sched);
    }});
  }});
  renderChart("bstat");

  // Parameterized optimality explorer
  const slM = document.getElementById("sl-m");
  const slKb = document.getElementById("sl-kb");
  const slNb = document.getElementById("sl-nb");
  function updateExplorer() {{
    const M = Number(slM.value);
    const Kb = Number(slKb.value);
    const Nb = Number(slNb.value);
    const K = 4 * Kb;
    const N = 4 * Nb;
    const loads = M * Kb + 4 * Kb * Nb + M * Nb;
    const fdots = M * Kb * Nb;
    const writes = M * Nb;
    const total = loads + fdots + writes;
    const regs = 4 * Kb * Nb + Kb + Nb;
    document.getElementById("val-m").textContent = String(M);
    document.getElementById("val-kb").textContent = Kb + " (K=" + K + ")";
    document.getElementById("val-nb").textContent = Nb + " (N=" + N + ")";
    document.getElementById("out-shape").textContent = M + "×" + K + "×" + N;
    document.getElementById("out-cyc").textContent = total.toLocaleString();
    document.getElementById("out-lcw").textContent = loads + " / " + fdots + " / " + writes;
    const regEl = document.getElementById("out-regs");
    regEl.textContent = regs + " / 64";
    regEl.className = "v " + (regs <= 64 ? "regime-ok" : "regime-warn");
    const regime = document.getElementById("out-regime");
    if (regs <= 64) {{
      regime.className = "regime-ok";
      regime.textContent = "Tier 1 (fits in 64 regs): bStationary_general_optimal guarantees exact zero-reload optimality at " + total.toLocaleString() + " cycles.";
    }} else {{
      regime.className = "regime-warn";
      regime.textContent = "Tier 2 (exceeds 64 regs by " + (regs - 64) + "): " + total.toLocaleString() + " cycles remains a valid lower bound, but B no longer fits in registers—reloads become unavoidable (Hong–Kung / Loomis–Whitney regime).";
    }}
  }}
  [slM, slKb, slNb].forEach((s) => s.addEventListener("input", updateExplorer));
  updateExplorer();

  // Lean source tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {{
    btn.addEventListener("click", () => {{
      const id = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {{
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      }});
      document.querySelectorAll(".code-panel").forEach((p) => {{
        p.classList.toggle("active", p.id === "panel-" + id);
      }});
    }});
  }});
}})();
</script>
</body>
</html>
"""


def main() -> int:
    sources = load_lean_sources()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    raw_html = build_html(sources)
    injected = expected_text(OUT_HTML.resolve(), raw_html)
    OUT_HTML.write_text(injected, encoding="utf-8")
    # Final privacy scan on generated HTML
    for bad in ("ytj19", "/home/tom", "localhost", "wsl.localhost"):
        if bad in injected:
            raise ValueError(f"Forbidden private token {bad!r} leaked into {OUT_HTML}")
    print(f"Wrote {OUT_HTML} ({len(injected):,} bytes, {len(sources)} embedded Lean files)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
