# Nine B300 launch programs

Run on a CPU with Python 3.10 or newer and Lean 4.37.1, including leanc. The first command runs the proofs, Lean scheduler and independent per-tick Python check. The second also replays both anonymous address layouts for all nine shapes and checks traffic and address ownership. Allow several minutes for the address checks.

    python3 -BS nine_replay.py
    python3 -BS nine_replay.py --lanes

The input programs are extracted timing instructions, with synthetic address layouts and branch assumptions. Read regular.md and sigroute.md for the input conditions. The strength of the evidence differs by layer. The integer rank circuit is proved for all admissible keys. The translation is tested separately. The chip comparison is retrospective. It uses the median of isolated GPU activity durations in nanoseconds. Measured results are only used for scoring. No predicted duration is read into a transition.

The archive starts after instruction decoding and path extraction. It contains the two address projections, the separately compiled scheduling programs and their checks. It does not rebuild the applications or decode a binary. The address audit can reject discrepancies in the listed paths. It cannot prove those paths match every input to a physical GPU.
