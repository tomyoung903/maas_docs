# How much can any arithmetic permission rule explain?

Before checking device errors we found 15 opcode families in the uninterrupted arithmetic prefixes of the simulated CTA barriers. There are at most seven of these families per archived program. We can test every possible subset. This checks an entire set of hardware hypotheses under the same issue model. It does not fit a classifier.

## Fixed inputs and choices

Start from the 2,153 archived calls in the pending-barrier experiment, with the same issue paths, memory requests, traffic, initial state, full-CTA arrivals, sticky pending status and cycle convention. Use both the external streaming service and the local-only control. Assign one bit per opcode in the post-barrier prefixes. Apply the same bit at every occurrence across all programs, shapes and warps. No individual instruction marks, device elapsed times, operation names or launch identities enter the choice. A single bit vector describes a candidate chip.

Outside the pending interval the rule has no effect. For each warp and path only the uninterrupted prefix of eligible arithmetic after a barrier is relevant. A stopped operation must wait for the last arrival, and the warp cannot become pending again before another barrier. Use the original permission on every instruction outside these prefixes. Check that an empty vector replays the hard wait and a full vector recovers the original alternative including the entire issue log.

## Coverage

For each distinct decorated wave, simulate every projection of the 15 bits onto the labels present. Record the decisions and completion time. Expand the frozen multiplicities and preserve correlations by applying a single common bit vector, even when the same wave occurs several times. Compare each launch as an integer number of ticks. Round up to nanoseconds only once. Keep the empty and full rules as the two forecasts. Search for no new forecast in the device data.

Before loading the historical samples, group all 32,768 candidate chips by their exact observations. Test which of the different issue schedules can be distinguished with exact elapsed ticks, rounded nanoseconds and complete grant records. Find a smallest panel of calls that makes all distinctions obtainable by the corresponding full archive, or report lower and upper bounds with a gap. Use neither measured times nor an assumption that model ticks are observable on the device. Recheck each certificate independently.

Compare the signed spread over policies and the resulting coverage envelope to the device medians and observed ranges. Give the model every advantage in a lower bound, including a separate favorable rule for each call. Do not reuse this optimistic bound for forecasting. A failure to span a device value limits the entire tested family with the stated other costs. A successful interval does not validate the hardware rule.
