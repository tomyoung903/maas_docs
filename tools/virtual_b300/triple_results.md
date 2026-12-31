# Tensor Memory with twelve warps

Run `python3 -BSu results.py --synthetic --lean` with Python 3.11+ and Lean 4.37.1. Omit `--lean` for a quick replay. Add `--forecast ../triple-predictions.zip --design ../triple-designs.zip` to compare with the two earlier archives. Run these commands in the extracted results directory. No GPU is needed. Read TRIPLE.md for the original plan and README.md for the two minimality proofs.

## What was fixed in advance

For the primary score, each active warp reads 16,384 logical bytes per round across 32 lanes. The point prediction uses the busiest path among four groups at 256 bytes per tick per path. The alternative simulates one shared path at 1,024 bytes per tick. Neither prediction uses measured durations. Both ignore startup and drain. We tested 4,095 nonempty masks for three passes at width 32, 256 rounds. Width counts 32-bit words per lane in one instruction. All 255 masks confined to the first eight positions still use a block with twelve warps. The other 3,840 include at least one of the new warps. The predicted grouping was motivated by an earlier experiment with eight positions.

For each launch take the last end minus the first start plus one. Score each mask against the median of three inclusive intervals. The independent audit also computes bounds valid for every target between each minimum and maximum. An individual prediction has its smallest possible error at the target nearest that prediction, and largest at one of the endpoints. TwelveError.lean and TripleErrorA or TripleErrorB verify a sharp uniform bound in parts per million, including all rational targets in those intervals. The bound only describes this finite data set.

TRIPLE.md also specifies the width comparison and the two small designs. The keys 4 and 12 in the original certificate file refer to a bound on service labels, respectively four or up to one per position, and refer to six and nine masks. TripleTrafficA or TripleTrafficB checks the two designs using all three repetitions and the minimum integer rates needed by all 18,573 recorded windows. The conclusions assume stable physical resources and the stated volume accounting. The measurements check the last output of every lane. Intermediate deliveries are assumed.

## Extra analysis after the first measurements

Suppose each trip count n has a window from the shortest to the longest measured duration. The integer test asks whether one line through every window can have both integer slope and intercept. An interval such as [192,191] in scores.json is empty. A failure can be caused by just one tick. We additionally computed the minimum amount by which to widen every window on both sides, for integral and for rational coefficients.

For a rational line, any earlier and later windows constrain the slope, using the low edge at one end and the high edge at the other. Two pairs of windows can then force a minimum widening. Each certificate supplies both a pair of such inequalities and a matching line. If no widening is necessary the line suffices. Lean proves sharpness for all rational slopes and offsets. For the integer case, the two furthest counts exclude every other slope even at the minimum widening. Another pair bounds the required change to the intercept. The chosen lines diagnose the model. They never change a runtime forecast.

The independent Python code rebuilds the summaries from the active-warp readings. Lean checks the numeric summaries and associated theorems. The device, compiler, capture and conversion to numbers remain outside the Lean proof. The observed rank ordering and accuracy on these probes do not entail a general timing guarantee for application kernels.
