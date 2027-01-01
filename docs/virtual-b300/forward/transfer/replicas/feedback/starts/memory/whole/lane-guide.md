# Test the two-input threshold

The 65 original columns are taken from inputs/union.json. The other 32 combine eight arithmetic mapping rules with four initial address layouts. For each variant the first call on a 6,144-row GELU input and the third call on a 256-row SwiGLU input define two constraints. The complete measured triples and proofs for the original columns are in whole.zip on the same page.

Run these commands in the extracted directory. Python 3.11+ with its standard library is sufficient for the first. Lean 4.37.1 supplies leanchecker for the second. The last command uses Node.js 22+ and a C++17 compiler called g++.

    python3 -BSu verify.py
    python3 -BSu verify.py --lean
    python3 -BSu verify.py --run both --jobs 2

The third step is CPU intensive and runs without a GPU. Both schedules use the same issue rules, first aggregating private steps and then globally ordering each issue. A separate C++ program checks memory decisions and counters against emitted requests. Include --compile to rebuild the WebAssembly with Clang and LLD 23.1.3. Other toolchains may yield a different binary hash.

The timing projection retains opcode groups, control fields and static instruction indices. Raw third-party code is absent. Read build/Lanes.md for the assumptions. The proof starts at the supplied pairs. It does not establish the actual lane topology, the execution of the GPU or the correctness of every compiler step.

One conditional lower bound is sharp. Rule 5 is the only new rule that can bridge the two timings at ±32 ns. In any rational combination, it must have at least 17,991 of every 20,140 equal shares. It can achieve this bound together with rule 6. These shares measure how far the previous forecasts must move. They are never used to make a prediction.
