#!/usr/bin/env python3
"""复算 MegaMoE 分块与分发示例。无需 GPU、模型权重或在线服务。

python3 replay.py             只需 Python 标准库
python3 replay.py --uniform   额外复算 92 层合成路由，参考环境为 NumPy 1.26.4
"""
import argparse
from collections import Counter


def ceildiv(n, d):
    return (n + d - 1) // d


def layout(n, b):
    k = ceildiv(n, b)
    s = max(16, 16 * ceildiv(ceildiv(n, max(1, k)), 16))
    parts = [min(n - i * s, s) for i in range(k)]
    issued = sum(16 * ceildiv(x, 16) for x in parts)
    assert all(0 < x <= b for x in parts)
    assert sum(parts) == n and issued == 16 * ceildiv(n, 16)
    return k, issued


def tiles(counts, b):
    return sum(ceildiv(n, b) for n in counts)


def check():
    for b in (16, 32, 64, 80, 96, 128, 192, 240):
        for n in range(1281):
            layout(n, b)
    print("10248 个分块输入通过覆盖、容量和补齐行数检查")
    hist = Counter()
    remote = distinct = 0
    for t in range(640):
        experts = [112 * (j // 2) + 2 * (t // 92) + j % 2 for j in range(16)]
        assert len(set(experts)) == 16 and all(0 <= e < 896 for e in experts)
        hist.update(experts)
        destinations = [e // 112 for e in experts if e // 112 != t // 80]
        remote += len(destinations)
        distinct += len(set(destinations))
    assert Counter(hist.values()) == Counter({92: 96, 88: 16})
    assert (remote, distinct) == (8960, 4480)
    print("640 行反例，远端载荷请求", remote, distinct)
    for b, expected in [(80, 224), (96, 112)]:
        blocks = tiles(hist.values(), b)
        rows = sum(layout(n, b)[1] for n in hist.values())
        assert (blocks, rows) == (expected, 10752)
        clusters = 6144 // 256 + 3584 // 256
        issues = (6144 // 256) * (3584 // 32) + (3584 // 256) * (3072 // 32)
        print(f"B={b} 行={rows} 分块={blocks} CTA对任务={blocks*clusters} MMA发射={blocks*issues}")


def uniform():
    import numpy as np

    # 每层重新排列专家编号，随后对每个 token 取指数分布样本中最小的 16 个。
    # 不同层使用独立的种子序列。每层、每个 token、每个目标 rank 独立去重。
    raw = unique = t80 = t96 = 0
    sources = (np.arange(640) // 80)[None, :].T
    for layer in range(92):
        rng = np.random.default_rng([314159, 80, layer])
        order = rng.permutation(896)
        scores = rng.exponential(size=(640, 896))
        experts = order[np.argpartition(scores, 15, axis=1)[:, :16]]
        dest = experts // 112
        raw += int((dest != sources).sum())
        unique += sum(int(((dest == d).any(axis=1) & (sources[:, 0] != d)).sum())
                      for d in range(8))
        counts = np.bincount(experts.ravel(), minlength=896)
        t80 += int(((counts + 79) // 80).sum())
        t96 += int(((counts + 95) // 96).sum())
    print("NumPy", np.__version__, "合成样本分块数", t80, t96)
    print(f"远端请求 {raw:,} → {unique:,}，减少 {1 - unique/raw:.4%}")
    print(f"逻辑载荷差 {(raw-unique)*(3584+112):,} 字节")
    if (raw, unique, t80, t96) != (824423, 364545, 82430, 82430):
        raise ValueError("合成样本与参考值不一致，请核对 NumPy 版本和种子")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--uniform", action="store_true", help="复算 92 层均匀合成路由")
    args = parser.parse_args()
    check()
    if args.uniform:
        uniform()
