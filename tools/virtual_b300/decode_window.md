# What changing the cache can and cannot fix

All commands run from the unpacked directory. The short check uses Python 3.11 or later with its standard library. The numerical replay adds a C++17 compiler. The proof and trace builds use Lean 4.37.1 with leanc. Use a little-endian Linux host, an installed Lean toolchain, and a writable temporary directory. A GPU, timing service and external data are unnecessary.

```sh
python3 -BSu verify.py
python3 -BSu verify.py --atlas
python3 -BSu verify.py --proofs
python3 -BSu verify.py --run 40 2928 --run 56 1856
python3 -BSu verify.py --derive
python3 -BSu verify.py --all
```

Keep assertions enabled. The first command reconstructs 404 inputs, checks 1,212 original records, checks the interval cover and prints scores. The second recompiles the three numerical checks for 16 × 8,192. The third reruns Lean on the theorems and the literal tables with the kernel. The fourth regenerates two instruction schedules and directly tests one byte inside and outside each shared boundary. The final two commands use more CPU time. They regenerate all 22 seeds for the single-input analysis and all 202 first-pair logs for the full-window analysis, respectively. No files in the archive are overwritten. Only the atlas check takes a --jobs parameter.

## Two claims

The virtual cache uses fully associative packet LRU. A write can allocate without fetching an old line. Evicting or reading any partly written packet is an error. The 16 × 8,192 input uses packet sizes 64, 256 and 512 bytes. It cannot accept the first packet below 512 bytes. Above 155,779,136 bytes every distinct packet fits. Between these bounds, 2,040 small intervals end in a refused write and 556 complete intervals have one of three runtimes. The reported time ends at kernel completion. Any dirty packets still retained are left there.

For a refusal seed, MlaRefusal uses the stated capacity until the first output store and a larger space thereafter. This supplies an instruction listing with dependency bounds. Its duration is never scored. The prefix checker replays at the original small capacity, verifies all preceding memory deadlines and stops at the first attempted eviction of a partial write. Different ranges need different seeds. A single reference trace fails a deadline on 456 of the small intervals.

The shared result concerns the issue log for each first pair in 202 simulated inputs. A log entry is a warp, program counter and issue tick. The same choice can have a different retirement tick. The maximal consecutive interval containing 132,644,864 preserves every log. Other disconnected intervals have not been excluded. No general claim about kernel speed follows from equal issue logs alone.

## Trust boundary

Atlas.Data.result proves the exhaustive partition and the gap to each of 21 archived samples under the per-piece outcomes, small-capacity failure and whole-footprint premises. DecodeWindow.Data.exactWindow proves the intersection and its maximality given the per-piece logs and the two observed differences. The other Lean modules prove local LRU, write, fill and dependency inequalities. The compiled event interpreter, the Python extraction of deadlines, the C++ interval traversal, the conversion of the original kernel into instructions, and the adequacy of these abstractions for a device remain separate verification obligations. The certificate generator does not re-prove those programs in Lean.

The model assumes synchronized pairs, equal sequence lengths, aligned contiguous pages, a single split, a fixed virtual clock and a common link. First and last pairs agree at the default setting under the two simulated layouts. Their agreement is a test of the symmetry assumption. The archive uses previous measurements, so all of these scores are retrospective. No clock observation changes the virtual machine. See validation/retrospective/samples.json for the subset in nanoseconds, and frozen/mla202/seal.json for hashes of the original untimed work.
