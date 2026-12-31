# Testing eight instruction timing rules on full programs

This supplemental experiment was specified before device observations for the second panel. It does not change the already registered six timing predictions. The earlier 35-symbol data are retrospective, and the new 81 symbols have no device timings here. Compare pipe to legacy first. The other six alternatives test sensitivity to specific timing assumptions.

Read `build/TransferRules.md` for the hypothesis, `build/Vector.md` for the original machine and `build/BlockDispatch.md` for dispatch. The `inputs/constants.json` entry order is FFMA, BF16 packed conversion, FP16 packed conversion, EX2, reciprocal and reciprocal square root. Each triple specifies resource, service interval and result delay. All times are in ticks.

The opcode tags and union of register sources come from the [projected programs](https://tomyoung903.github.io/maas_docs/virtual-b300/dependencies/). The code assumes a faithful projection of each binary. The 104 anonymous paths have 1,516 combinations of grid size, residency and instruction path. The mapping to 1,694 original case names is in `inputs/references.json`. Operation names do not reach the simulator.

## Reproduce

Use Python 3.12 on Linux. For the second command also put g++ 13.3 and Node 22 on PATH. They check 110 jobs with chronological replay. The optional third command can take hours, runs on CPU and uses a temporary directory. It deliberately starts with empty result directories.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --cpp --node
python3 -BSu verify.py --full --jobs 3
```

To keep complete output, run the following instead in the extracted folder. The simulation batches are restartable. The last two Node commands are optional and may also take hours.

```sh
mkdir -p results checks summary work
python3 -BSu build/pipe_predict.py 3 all
python3 -BSu build/pipe_predict.py 3 ordered
python3 -BSu build/pipe_score.py collect
node build/pipe_replay.mjs all
node build/pipe_replay.mjs ordered
```

`summary/times.json` will contain all 13,552 estimates. A query has eight labels but may have fewer distinct executions when a particular path lacks the opcode that distinguishes two timing rules. The full plan requires 7,342 distinct executions and 25,868,147,528 warp issues. The 132 ordered rechecks are separate.

After collecting predictions, run `python3 -BSu build/pipe_score.py forward sample.json` with the validated observations for a single board. For the earlier panel substitute `prior`. The input is a JSON map indexed by case name without the panel prefix. Every label must be present. Supply a list of 21 strictly positive integer nanosecond durations for each valid case or a nonempty failure reason string. Each row has equal weight in the main mean. A second mean weights paths equally. The diagnostic reports coverage for both valid and scheduled denominators, including failed rows. `fixture` uses synthetic times to check corner cases and supplies no evidence on actual model accuracy.

The committed plan digest is `891e3acbe2f1ab73c0b1e1bcb9ec35d9d132d4203ccc55a229048f041d9bfd4d`. This release includes the simulator source code, reporting method and the 110 small cases for testing. Full-scale predictions are separate. The numerical rules have no fitted kernel times.
