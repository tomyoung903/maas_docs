# One copy in a full launch

The earlier timing-free simulation showed that splitting every 512-byte transfer on a shared destination bus can delay or advance the final exit. This follow-up looks for one change in a full instruction run. It uses no B300 observations. The two inputs were chosen because the first partial scan had opposite signs at these two sizes. Results from this experiment must not select a hardware rule.

Use the bandwidth-only memory rule, a cold start and the common shared port. Keep batch 32 or 56, with 8192 live tokens in both cases. Enumerate all 512-byte asynchronous copies in the order of issue. A program C(k) splits the first k into four single-tick writes and uses a contiguous reservation for every subsequent copy. Copies with a single destination beat stay unchanged. The models C(0) and C(n) must agree with the sealed whole and split predictions, where n is the number of wide copies. The previous study compared all 197 inputs with other controls as well.

Find neighboring values of k with a change in end time of the original sign. Repeatedly bisect an interval, retaining the half with the larger signed difference divided by the number of steps. Choose the earlier half on an exact tie. This process needs no assumption that the curve is monotone. Keep the complete trace of decisions made in the search.

Compare the full binary prefix before the intervention, the identity of the issuing warp and instruction, all four arrival times, the placements, the local completion time and the difference in launch duration. Record when the subsequent instruction schedule first changes. Confirm with an independent native Lean replay. No individual address, PC, instruction index or observed time becomes a parameter of a performance predictor.
