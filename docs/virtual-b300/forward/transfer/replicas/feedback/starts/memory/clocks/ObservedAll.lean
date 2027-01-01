import Certificate
open Std
namespace Timing.ObservedAll
set_option maxRecDepth 24000
set_option maxHeartbeats 6000000
-- One fixed cycle count and [minimum − 32, maximum + 32] in ns.
def rows : List Box := [
  -- 013ea766f0f6e9a3 | at_add | 4320 rows | call 1
  ⟨28187,19488,20256⟩,
  -- 013ea766f0f6e9a3 | at_add | 4320 rows | call 2
  ⟨28187,17184,17920⟩,
  -- 013ea766f0f6e9a3 | at_add | 4320 rows | call 3
  ⟨28187,15872,16384⟩,
  -- 09c3e58d1a89ccd4 | v_combine | 4096 rows | call 1
  ⟨45386,27744,29248⟩,
  -- 09c3e58d1a89ccd4 | v_combine | 4096 rows | call 2
  ⟨45386,26560,28224⟩,
  -- 09c3e58d1a89ccd4 | v_combine | 4096 rows | call 3
  ⟨45386,24928,26305⟩,
  -- 0dacf755c4297657 | at_tanhgelu | 256 rows | call 1
  ⟨2052,2816,3200⟩,
  -- 0dacf755c4297657 | at_tanhgelu | 256 rows | call 2
  ⟨1943,2080,2176⟩,
  -- 0dacf755c4297657 | at_tanhgelu | 256 rows | call 3
  ⟨1943,2079,2145⟩,
  -- 0e03ca3799327157 | fi_swiglu | 6144 rows | call 1
  ⟨40469,24928,25664⟩,
  -- 0e03ca3799327157 | fi_swiglu | 6144 rows | call 2
  ⟨40469,23584,25120⟩,
  -- 0e03ca3799327157 | fi_swiglu | 6144 rows | call 3
  ⟨40469,22752,24064⟩,
  -- 0ec8c66faa7286cf | at_gelu | 4320 rows | call 1
  ⟨27737,21440,21824⟩,
  -- 0ec8c66faa7286cf | at_gelu | 4320 rows | call 2
  ⟨27625,18496,18784⟩,
  -- 0ec8c66faa7286cf | at_gelu | 4320 rows | call 3
  ⟨27625,18336,18656⟩,
  -- 12cdc5dd69fe460d | v_combine | 2688 rows | call 1
  ⟨30201,19264,20768⟩,
  -- 12cdc5dd69fe460d | v_combine | 2688 rows | call 2
  ⟨30201,18464,19904⟩,
  -- 12cdc5dd69fe460d | v_combine | 2688 rows | call 3
  ⟨30201,16064,17216⟩,
  -- 13feeef5495a9ba1 | at_add | 6048 rows | call 1
  ⟨39435,26016,26752⟩,
  -- 13feeef5495a9ba1 | at_add | 6048 rows | call 2
  ⟨39435,23584,24512⟩,
  -- 13feeef5495a9ba1 | at_add | 6048 rows | call 3
  ⟨39435,23232,24128⟩,
  -- 182a0c3ab494250f | at_gelu | 4096 rows | call 1
  ⟨26472,20416,20960⟩,
  -- 182a0c3ab494250f | at_gelu | 4096 rows | call 2
  ⟨26373,17600,17888⟩,
  -- 182a0c3ab494250f | at_gelu | 4096 rows | call 3
  ⟨26373,17473,17729⟩,
  -- 19b864407dd0f41c | at_mul | 256 rows | call 1
  ⟨1736,3008,3552⟩,
  -- 19b864407dd0f41c | at_mul | 256 rows | call 2
  ⟨1276,1727,1825⟩,
  -- 19b864407dd0f41c | at_mul | 256 rows | call 3
  ⟨1276,1728,1825⟩,
  -- 1d870f66fd9ef17f | at_tanhgelu | 2048 rows | call 1
  ⟨12258,10176,10656⟩,
  -- 1d870f66fd9ef17f | at_tanhgelu | 2048 rows | call 2
  ⟨12166,8608,8800⟩,
  -- 1d870f66fd9ef17f | at_tanhgelu | 2048 rows | call 3
  ⟨12166,8480,8768⟩,
  -- 1e187d0565b1d593 | fi_swiglu | 560 rows | call 1
  ⟨3844,4864,5312⟩,
  -- 1e187d0565b1d593 | fi_swiglu | 560 rows | call 2
  ⟨2769,2655,2784⟩,
  -- 1e187d0565b1d593 | fi_swiglu | 560 rows | call 3
  ⟨2769,2656,2848⟩,
  -- 206c80342a0989e4 | at_mul | 4320 rows | call 1
  ⟨28188,19488,20192⟩,
  -- 206c80342a0989e4 | at_mul | 4320 rows | call 2
  ⟨28188,17216,18144⟩,
  -- 206c80342a0989e4 | at_mul | 4320 rows | call 3
  ⟨28188,15968,16960⟩,
  -- 20beb1f3cfedfe55 | at_add | 2048 rows | call 1
  ⟨13399,10464,10976⟩,
  -- 20beb1f3cfedfe55 | at_add | 2048 rows | call 2
  ⟨7699,5760,5921⟩,
  -- 20beb1f3cfedfe55 | at_add | 2048 rows | call 3
  ⟨7699,5728,5919⟩,
  -- 23920fa665f8ce7c | at_tanhgelu | 6048 rows | call 1
  ⟨35358,26176,26688⟩,
  -- 23920fa665f8ce7c | at_tanhgelu | 6048 rows | call 2
  ⟨35132,24385,24768⟩,
  -- 23920fa665f8ce7c | at_tanhgelu | 6048 rows | call 3
  ⟨35132,23809,24544⟩,
  -- 248808e33337a1cf | v_combine | 2256 rows | call 1
  ⟨25361,16768,18016⟩,
  -- 248808e33337a1cf | v_combine | 2256 rows | call 2
  ⟨15848,14880,16000⟩,
  -- 248808e33337a1cf | v_combine | 2256 rows | call 3
  ⟨15848,9856,10432⟩,
  -- 25dcdcc68d1003d4 | at_gelu | 5776 rows | call 1
  ⟨36974,27872,28352⟩,
  -- 25dcdcc68d1003d4 | at_gelu | 5776 rows | call 2
  ⟨36868,25664,26048⟩,
  -- 25dcdcc68d1003d4 | at_gelu | 5776 rows | call 3
  ⟨36868,25217,25664⟩,
  -- 275e76281d2d0d70 | at_gelu | 3072 rows | call 1
  ⟨19941,15872,16192⟩,
  -- 275e76281d2d0d70 | at_gelu | 3072 rows | call 2
  ⟨19825,13568,13888⟩,
  -- 275e76281d2d0d70 | at_gelu | 3072 rows | call 3
  ⟨19825,13536,13792⟩,
  -- 28875b6bff475b39 | at_add | 560 rows | call 1
  ⟨3714,4480,4768⟩,
  -- 28875b6bff475b39 | at_add | 560 rows | call 2
  ⟨2175,2496,2592⟩,
  -- 28875b6bff475b39 | at_add | 560 rows | call 3
  ⟨2175,2496,2592⟩,
  -- 28a2706f264f1c3d | fi_swiglu | 4320 rows | call 1
  ⟨28527,18560,19263⟩,
  -- 28a2706f264f1c3d | fi_swiglu | 4320 rows | call 2
  ⟨28527,17056,18112⟩,
  -- 28a2706f264f1c3d | fi_swiglu | 4320 rows | call 3
  ⟨28527,14944,15424⟩,
  -- 2b2c34965f22d5ec | fi_swiglu | 1024 rows | call 1
  ⟨6869,6465,7232⟩,
  -- 2b2c34965f22d5ec | fi_swiglu | 1024 rows | call 2
  ⟨4585,3487,3584⟩,
  -- 2b2c34965f22d5ec | fi_swiglu | 1024 rows | call 3
  ⟨4585,3487,3616⟩,
  -- 2eb80e972ab60015 | at_add | 3888 rows | call 1
  ⟨25376,17600,18817⟩,
  -- 2eb80e972ab60015 | at_add | 3888 rows | call 2
  ⟨15050,14816,15424⟩,
  -- 2eb80e972ab60015 | at_add | 3888 rows | call 3
  ⟨15050,12096,12672⟩,
  -- 2f04f3dfea2f63a1 | fi_swiglu | 4096 rows | call 1
  ⟨26873,17888,19680⟩,
  -- 2f04f3dfea2f63a1 | fi_swiglu | 4096 rows | call 2
  ⟨26873,15616,16736⟩,
  -- 2f04f3dfea2f63a1 | fi_swiglu | 4096 rows | call 3
  ⟨26873,12800,13440⟩,
  -- 2f5ff26df2c0ddd5 | at_mul | 832 rows | call 1
  ⟨5485,5503,5888⟩,
  -- 2f5ff26df2c0ddd5 | at_mul | 832 rows | call 2
  ⟨3088,3167,3265⟩,
  -- 2f5ff26df2c0ddd5 | at_mul | 832 rows | call 3
  ⟨3088,3104,3232⟩,
  -- 303cc4c586e522ca | at_mul | 3072 rows | call 1
  ⟨20065,14593,15104⟩,
  -- 303cc4c586e522ca | at_mul | 3072 rows | call 2
  ⟨11775,8576,9344⟩,
  -- 303cc4c586e522ca | at_mul | 3072 rows | call 3
  ⟨11775,8032,8352⟩,
  -- 34737f10accde71e | at_silu | 1024 rows | call 1
  ⟨5934,5888,6112⟩,
  -- 34737f10accde71e | at_silu | 1024 rows | call 2
  ⟨5831,4768,4928⟩,
  -- 34737f10accde71e | at_silu | 1024 rows | call 3
  ⟨5831,4735,4896⟩,
  -- 358f24ef98cbeb69 | at_silu | 2256 rows | call 1
  ⟨12496,10207,10944⟩,
  -- 358f24ef98cbeb69 | at_silu | 2256 rows | call 2
  ⟨12383,8704,8896⟩,
  -- 358f24ef98cbeb69 | at_silu | 2256 rows | call 3
  ⟨12383,8704,8865⟩,
  -- 35d33aaecfd93693 | at_mul | 1216 rows | call 1
  ⟨7985,7040,7552⟩,
  -- 35d33aaecfd93693 | at_mul | 1216 rows | call 2
  ⟨4396,4032,4192⟩,
  -- 35d33aaecfd93693 | at_mul | 1216 rows | call 3
  ⟨4396,3968,4128⟩,
  -- 3a247d5ffa811da0 | at_add | 2688 rows | call 1
  ⟨17565,13056,13664⟩,
  -- 3a247d5ffa811da0 | at_add | 2688 rows | call 2
  ⟨10258,7295,7744⟩,
  -- 3a247d5ffa811da0 | at_add | 2688 rows | call 3
  ⟨10258,7135,7297⟩,
  -- 3a3aea4788523be7 | fi_swiglu | 3888 rows | call 1
  ⟨25971,17056,18560⟩,
  -- 3a3aea4788523be7 | fi_swiglu | 3888 rows | call 2
  ⟨15128,14784,16096⟩,
  -- 3a3aea4788523be7 | fi_swiglu | 3888 rows | call 3
  ⟨15128,11392,12224⟩,
  -- 3a8f7a722824c284 | at_mul | 1712 rows | call 1
  ⟨11213,9088,9952⟩,
  -- 3a8f7a722824c284 | at_mul | 1712 rows | call 2
  ⟨6353,5120,5281⟩,
  -- 3a8f7a722824c284 | at_mul | 1712 rows | call 3
  ⟨6353,5024,5216⟩,
  -- 3ae2bf9f21a9ba75 | at_add | 1712 rows | call 1
  ⟨11212,9056,9728⟩,
  -- 3ae2bf9f21a9ba75 | at_add | 1712 rows | call 2
  ⟨6408,5057,5248⟩,
  -- 3ae2bf9f21a9ba75 | at_add | 1712 rows | call 3
  ⟨6408,5024,5216⟩,
  -- 3ec6405018b1bbbc | at_mul | 3888 rows | call 1
  ⟨25377,17760,18048⟩,
  -- 3ec6405018b1bbbc | at_mul | 3888 rows | call 2
  ⟨14976,14368,15136⟩,
  -- 3ec6405018b1bbbc | at_mul | 3888 rows | call 3
  ⟨14976,12159,12928⟩,
  -- 3f9283245391c0ea | at_gelu | 560 rows | call 1
  ⟨4311,4224,4545⟩,
  -- 3f9283245391c0ea | at_gelu | 560 rows | call 2
  ⟨4283,3584,3744⟩,
  -- 3f9283245391c0ea | at_gelu | 560 rows | call 3
  ⟨4283,3584,3713⟩,
  -- 4389543c6653a184 | at_gelu | 2048 rows | call 1
  ⟨13433,11200,11648⟩,
  -- 4389543c6653a184 | at_gelu | 2048 rows | call 2
  ⟨13320,9568,9824⟩,
  -- 4389543c6653a184 | at_gelu | 2048 rows | call 3
  ⟨13320,9536,9729⟩,
  -- 44f22eebfc8820b0 | at_tanhgelu | 832 rows | call 1
  ⟨5264,5280,5568⟩,
  -- 44f22eebfc8820b0 | at_tanhgelu | 832 rows | call 2
  ⟨5171,4288,4512⟩,
  -- 44f22eebfc8820b0 | at_tanhgelu | 832 rows | call 3
  ⟨5171,4256,4512⟩,
  -- 44f40c61c4324451 | at_mul | 560 rows | call 1
  ⟨3715,4448,4736⟩,
  -- 44f40c61c4324451 | at_mul | 560 rows | call 2
  ⟨2189,2464,2592⟩,
  -- 44f40c61c4324451 | at_mul | 560 rows | call 3
  ⟨2189,2464,2592⟩,
  -- 487af97ec3031c6d | at_gelu | 256 rows | call 1
  ⟨2186,3008,3616⟩,
  -- 487af97ec3031c6d | at_gelu | 256 rows | call 2
  ⟨2094,2271,2368⟩,
  -- 487af97ec3031c6d | at_gelu | 256 rows | call 3
  ⟨2094,2240,2368⟩,
  -- 49217703a107dfdf | v_combine | 1216 rows | call 1
  ⟨14079,10304,11648⟩,
  -- 49217703a107dfdf | v_combine | 1216 rows | call 2
  ⟨9566,5344,5601⟩,
  -- 49217703a107dfdf | v_combine | 1216 rows | call 3
  ⟨9566,5184,5441⟩,
  -- 4a7f706de6c59f60 | v_combine | 6048 rows | call 1
  ⟨66498,39488,41248⟩,
  -- 4a7f706de6c59f60 | v_combine | 6048 rows | call 2
  ⟨66498,37632,38913⟩,
  -- 4a7f706de6c59f60 | v_combine | 6048 rows | call 3
  ⟨66498,36064,37664⟩,
  -- 4a97f472fdb8e1b4 | at_add | 2256 rows | call 1
  ⟨14753,11264,11840⟩,
  -- 4a97f472fdb8e1b4 | at_add | 2256 rows | call 2
  ⟨8553,6272,6624⟩,
  -- 4a97f472fdb8e1b4 | at_add | 2256 rows | call 3
  ⟨8553,6177,6368⟩,
  -- 4cf18c5efa87b280 | at_silu | 256 rows | call 1
  ⟨2056,2976,3423⟩,
  -- 4cf18c5efa87b280 | at_silu | 256 rows | call 2
  ⟨1953,2240,2336⟩,
  -- 4cf18c5efa87b280 | at_silu | 256 rows | call 3
  ⟨1953,2240,2368⟩,
  -- 4d8eb325c0ba117f | at_add | 1216 rows | call 1
  ⟨7984,7008,7745⟩,
  -- 4d8eb325c0ba117f | at_add | 1216 rows | call 2
  ⟨4506,4000,4160⟩,
  -- 4d8eb325c0ba117f | at_add | 1216 rows | call 3
  ⟨4506,3968,4097⟩,
  -- 5067d06db0444830 | v_combine | 256 rows | call 1
  ⟨3747,4224,4512⟩,
  -- 5067d06db0444830 | v_combine | 256 rows | call 2
  ⟨2910,2111,2240⟩,
  -- 5067d06db0444830 | v_combine | 256 rows | call 3
  ⟨2910,2079,2208⟩,
  -- 511f1262ef45b0c4 | fi_swiglu | 832 rows | call 1
  ⟨5615,5792,6720⟩,
  -- 511f1262ef45b0c4 | fi_swiglu | 832 rows | call 2
  ⟨3860,3264,3360⟩,
  -- 511f1262ef45b0c4 | fi_swiglu | 832 rows | call 3
  ⟨3860,3264,3361⟩,
  -- 516a2cdf75c8b73b | at_add | 832 rows | call 1
  ⟨5484,5568,6144⟩,
  -- 516a2cdf75c8b73b | at_add | 832 rows | call 2
  ⟨3093,3137,3296⟩,
  -- 516a2cdf75c8b73b | at_add | 832 rows | call 3
  ⟨3093,3071,3265⟩,
  -- 5389b19891cc51e2 | v_combine | 1712 rows | call 1
  ⟨19621,13472,13792⟩,
  -- 5389b19891cc51e2 | v_combine | 1712 rows | call 2
  ⟨12526,8416,9024⟩,
  -- 5389b19891cc51e2 | v_combine | 1712 rows | call 3
  ⟨12526,6816,7040⟩,
  -- 53f3fcddf6a11c12 | fi_swiglu | 1712 rows | call 1
  ⟨11356,9311,9728⟩,
  -- 53f3fcddf6a11c12 | fi_swiglu | 1712 rows | call 2
  ⟨7049,5024,5280⟩,
  -- 53f3fcddf6a11c12 | fi_swiglu | 1712 rows | call 3
  ⟨7049,4895,5120⟩,
  -- 54947e3d47c10195 | at_add | 3296 rows | call 1
  ⟨21522,15264,15681⟩,
  -- 54947e3d47c10195 | at_add | 3296 rows | call 2
  ⟨12697,10080,10880⟩,
  -- 54947e3d47c10195 | at_add | 3296 rows | call 3
  ⟨12697,8576,8929⟩,
  -- 564ad1078605c1b7 | at_silu | 5136 rows | call 1
  ⟨27608,20352,21088⟩,
  -- 564ad1078605c1b7 | at_silu | 5136 rows | call 2
  ⟨27512,17983,18528⟩,
  -- 564ad1078605c1b7 | at_silu | 5136 rows | call 3
  ⟨27512,17824,18272⟩,
  -- 569698a48fdf36b6 | at_tanhgelu | 1216 rows | call 1
  ⟨7541,7103,7520⟩,
  -- 569698a48fdf36b6 | at_tanhgelu | 1216 rows | call 2
  ⟨7451,5728,5952⟩,
  -- 569698a48fdf36b6 | at_tanhgelu | 1216 rows | call 3
  ⟨7451,5632,5920⟩,
  -- 57aba388cff759c4 | at_silu | 6048 rows | call 1
  ⟨32450,23329,23680⟩,
  -- 57aba388cff759c4 | at_silu | 6048 rows | call 2
  ⟨32219,22241,22784⟩,
  -- 57aba388cff759c4 | at_silu | 6048 rows | call 3
  ⟨32219,21728,22208⟩,
  -- 5afc044ca699a5eb | at_silu | 560 rows | call 1
  ⟨3741,4064,4448⟩,
  -- 5afc044ca699a5eb | at_silu | 560 rows | call 2
  ⟨3710,3232,3360⟩,
  -- 5afc044ca699a5eb | at_silu | 560 rows | call 3
  ⟨3710,3232,3360⟩,
  -- 5e3e14f213417978 | at_gelu | 2256 rows | call 1
  ⟨14819,12064,12576⟩,
  -- 5e3e14f213417978 | at_gelu | 2256 rows | call 2
  ⟨14720,10401,10624⟩,
  -- 5e3e14f213417978 | at_gelu | 2256 rows | call 3
  ⟨14720,10368,10624⟩,
  -- 60f962ecf8c40e45 | at_tanhgelu | 5136 rows | call 1
  ⟨30047,22529,22912⟩,
  -- 60f962ecf8c40e45 | at_tanhgelu | 5136 rows | call 2
  ⟨29833,19776,20416⟩,
  -- 60f962ecf8c40e45 | at_tanhgelu | 5136 rows | call 3
  ⟨29833,19519,19904⟩,
  -- 6514ac4de266798e | fi_swiglu | 256 rows | call 1
  ⟨2430,3616,4192⟩,
  -- 6514ac4de266798e | fi_swiglu | 256 rows | call 2
  ⟨2156,1856,1984⟩,
  -- 6514ac4de266798e | fi_swiglu | 256 rows | call 3
  ⟨2156,1856,1952⟩,
  -- 67497da0e27a6d72 | at_add | 6144 rows | call 1
  ⟨40060,26369,27488⟩,
  -- 67497da0e27a6d72 | at_add | 6144 rows | call 2
  ⟨40060,23840,24897⟩,
  -- 67497da0e27a6d72 | at_add | 6144 rows | call 3
  ⟨40060,23552,24416⟩,
  -- 69325ce32faf5323 | at_tanhgelu | 4320 rows | call 1
  ⟨25338,19329,19840⟩,
  -- 69325ce32faf5323 | at_tanhgelu | 4320 rows | call 2
  ⟨25261,16448,16928⟩,
  -- 69325ce32faf5323 | at_tanhgelu | 4320 rows | call 3
  ⟨25261,16352,16544⟩,
  -- 6a50621630c2e340 | at_add | 1024 rows | call 1
  ⟨6734,6624,6944⟩,
  -- 6a50621630c2e340 | at_add | 1024 rows | call 2
  ⟨3666,3584,3712⟩,
  -- 6a50621630c2e340 | at_add | 1024 rows | call 3
  ⟨3666,3520,3680⟩,
  -- 6a57c1481310f03c | at_tanhgelu | 560 rows | call 1
  ⟨3965,3872,4128⟩,
  -- 6a57c1481310f03c | at_tanhgelu | 560 rows | call 2
  ⟨3934,3295,3424⟩,
  -- 6a57c1481310f03c | at_tanhgelu | 560 rows | call 3
  ⟨3934,3295,3392⟩,
  -- 6f1cbe0a7ea3da41 | at_mul | 1024 rows | call 1
  ⟨6735,6591,6880⟩,
  -- 6f1cbe0a7ea3da41 | at_mul | 1024 rows | call 2
  ⟨3664,3584,3743⟩,
  -- 6f1cbe0a7ea3da41 | at_mul | 1024 rows | call 3
  ⟨3664,3488,3680⟩,
  -- 7558f095c65d5c3e | at_gelu | 6048 rows | call 1
  ⟨38647,29120,29632⟩,
  -- 7558f095c65d5c3e | at_gelu | 6048 rows | call 2
  ⟨38537,27264,27744⟩,
  -- 7558f095c65d5c3e | at_gelu | 6048 rows | call 3
  ⟨38537,26848,27328⟩,
  -- 75d201a5894468df | at_mul | 4096 rows | call 1
  ⟨26730,18496,19392⟩,
  -- 75d201a5894468df | at_mul | 4096 rows | call 2
  ⟨26730,16097,16672⟩,
  -- 75d201a5894468df | at_mul | 4096 rows | call 3
  ⟨26730,14016,14625⟩,
  -- 76e74c11e540face | at_gelu | 1216 rows | call 1
  ⟨8233,7712,8352⟩,
  -- 76e74c11e540face | at_gelu | 1216 rows | call 2
  ⟨8150,6368,6592⟩,
  -- 76e74c11e540face | at_gelu | 1216 rows | call 3
  ⟨8150,6272,6528⟩,
  -- 7887705dca1cfe11 | at_silu | 1712 rows | call 1
  ⟨9603,8256,8832⟩,
  -- 7887705dca1cfe11 | at_silu | 1712 rows | call 2
  ⟨9482,7008,7200⟩,
  -- 7887705dca1cfe11 | at_silu | 1712 rows | call 3
  ⟨9482,6912,7168⟩,
  -- 7a6c01b1d98b2a75 | at_silu | 6144 rows | call 1
  ⟨32859,23584,24224⟩,
  -- 7a6c01b1d98b2a75 | at_silu | 6144 rows | call 2
  ⟨32887,22784,23456⟩,
  -- 7a6c01b1d98b2a75 | at_silu | 6144 rows | call 3
  ⟨32887,22592,23200⟩,
  -- 7ce33b6c0563e5ac | at_silu | 3888 rows | call 1
  ⟨21049,16032,16768⟩,
  -- 7ce33b6c0563e5ac | at_silu | 3888 rows | call 2
  ⟨20935,13792,14080⟩,
  -- 7ce33b6c0563e5ac | at_silu | 3888 rows | call 3
  ⟨20935,13760,13952⟩,
  -- 84decdb9de45e1c7 | at_tanhgelu | 1712 rows | call 1
  ⟨10359,8736,9088⟩,
  -- 84decdb9de45e1c7 | at_tanhgelu | 1712 rows | call 2
  ⟨10249,7456,7745⟩,
  -- 84decdb9de45e1c7 | at_tanhgelu | 1712 rows | call 3
  ⟨10249,7393,7617⟩,
  -- 85696f11c05129c4 | v_combine | 4320 rows | call 1
  ⟨47770,29088,30560⟩,
  -- 85696f11c05129c4 | v_combine | 4320 rows | call 2
  ⟨47770,28064,29472⟩,
  -- 85696f11c05129c4 | v_combine | 4320 rows | call 3
  ⟨47770,26240,27648⟩,
  -- 85a4d0ba1eaadf45 | fi_swiglu | 3296 rows | call 1
  ⟨21773,14944,15776⟩,
  -- 85a4d0ba1eaadf45 | fi_swiglu | 3296 rows | call 2
  ⟨12911,10336,11296⟩,
  -- 85a4d0ba1eaadf45 | fi_swiglu | 3296 rows | call 3
  ⟨12911,8319,8704⟩,
  -- 85db39dac4b5b1e1 | at_gelu | 6144 rows | call 1
  ⟨39289,29472,29952⟩,
  -- 85db39dac4b5b1e1 | at_gelu | 6144 rows | call 2
  ⟨39185,27872,28224⟩,
  -- 85db39dac4b5b1e1 | at_gelu | 6144 rows | call 3
  ⟨39185,27552,28032⟩,
  -- 86842a9b4847c3e3 | at_gelu | 1024 rows | call 1
  ⟨6972,6368,6720⟩,
  -- 86842a9b4847c3e3 | at_gelu | 1024 rows | call 2
  ⟨6860,5568,5760⟩,
  -- 86842a9b4847c3e3 | at_gelu | 1024 rows | call 3
  ⟨6860,5504,5728⟩,
  -- 8b1d51e034253886 | fi_swiglu | 6048 rows | call 1
  ⟨39798,24705,26336⟩,
  -- 8b1d51e034253886 | fi_swiglu | 6048 rows | call 2
  ⟨39798,23265,24448⟩,
  -- 8b1d51e034253886 | fi_swiglu | 6048 rows | call 3
  ⟨39798,22592,23936⟩,
  -- 91ae08dce8386435 | at_gelu | 3888 rows | call 1
  ⟨25086,19552,19904⟩,
  -- 91ae08dce8386435 | at_gelu | 3888 rows | call 2
  ⟨24975,16768,17152⟩,
  -- 91ae08dce8386435 | at_gelu | 3888 rows | call 3
  ⟨24975,16672,16992⟩,
  -- 95fb946193cb053b | at_silu | 2048 rows | call 1
  ⟨11367,9568,10048⟩,
  -- 95fb946193cb053b | at_silu | 2048 rows | call 2
  ⟨11267,8032,8256⟩,
  -- 95fb946193cb053b | at_silu | 2048 rows | call 3
  ⟨11267,8000,8224⟩,
  -- 972e7883428b323b | at_tanhgelu | 6144 rows | call 1
  ⟨35788,26496,26880⟩,
  -- 972e7883428b323b | at_tanhgelu | 6144 rows | call 2
  ⟨35704,24832,25152⟩,
  -- 972e7883428b323b | at_tanhgelu | 6144 rows | call 3
  ⟨35704,24320,25056⟩,
  -- 9940284b4dd78588 | v_combine | 560 rows | call 1
  ⟨6941,6304,6687⟩,
  -- 9940284b4dd78588 | v_combine | 560 rows | call 2
  ⟨5243,3136,3264⟩,
  -- 9940284b4dd78588 | v_combine | 560 rows | call 3
  ⟨5243,3136,3264⟩,
  -- 9a2d1253d8424d33 | v_combine | 3296 rows | call 1
  ⟨36644,23040,23360⟩,
  -- 9a2d1253d8424d33 | v_combine | 3296 rows | call 2
  ⟨36644,22273,23584⟩,
  -- 9a2d1253d8424d33 | v_combine | 3296 rows | call 3
  ⟨36644,20224,21472⟩,
  -- 9cbeaccfa6d0361c | at_tanhgelu | 3888 rows | call 1
  ⟨22843,17600,18112⟩,
  -- 9cbeaccfa6d0361c | at_tanhgelu | 3888 rows | call 2
  ⟨22735,14943,15232⟩,
  -- 9cbeaccfa6d0361c | at_tanhgelu | 3888 rows | call 3
  ⟨22735,14816,15040⟩,
  -- a1356e65b0fc176a | at_mul | 2048 rows | call 1
  ⟨13400,10528,11744⟩,
  -- a1356e65b0fc176a | at_mul | 2048 rows | call 2
  ⟨7688,5792,5984⟩,
  -- a1356e65b0fc176a | at_mul | 2048 rows | call 3
  ⟨7688,5728,5889⟩,
  -- a1782f116f68da18 | fi_swiglu | 2688 rows | call 1
  ⟨18099,12864,14080⟩,
  -- a1782f116f68da18 | fi_swiglu | 2688 rows | call 2
  ⟨10932,7296,7808⟩,
  -- a1782f116f68da18 | fi_swiglu | 2688 rows | call 3
  ⟨10932,6848,7168⟩,
  -- a29033756a84201d | at_gelu | 2688 rows | call 1
  ⟨17415,14144,14560⟩,
  -- a29033756a84201d | at_gelu | 2688 rows | call 2
  ⟨17340,12096,12384⟩,
  -- a29033756a84201d | at_gelu | 2688 rows | call 3
  ⟨17340,12032,12288⟩,
  -- a2be611d99c58eae | at_mul | 5136 rows | call 1
  ⟨33500,22496,23073⟩,
  -- a2be611d99c58eae | at_mul | 5136 rows | call 2
  ⟨33500,20544,21024⟩,
  -- a2be611d99c58eae | at_mul | 5136 rows | call 3
  ⟨33500,19935,20704⟩,
  -- a80b6c14cbd2065a | at_tanhgelu | 3072 rows | call 1
  ⟨18177,14464,14753⟩,
  -- a80b6c14cbd2065a | at_tanhgelu | 3072 rows | call 2
  ⟨18098,12128,12288⟩,
  -- a80b6c14cbd2065a | at_tanhgelu | 3072 rows | call 3
  ⟨18098,12064,12224⟩,
  -- a8f9534b6a30efcd | at_silu | 4096 rows | call 1
  ⟨22059,16576,17120⟩,
  -- a8f9534b6a30efcd | at_silu | 4096 rows | call 2
  ⟨22072,14464,14848⟩,
  -- a8f9534b6a30efcd | at_silu | 4096 rows | call 3
  ⟨22072,14367,14560⟩,
  -- aa7fc8277bce2f36 | at_add | 3072 rows | call 1
  ⟨20064,14560,15392⟩,
  -- aa7fc8277bce2f36 | at_add | 3072 rows | call 2
  ⟨11812,8832,9280⟩,
  -- aa7fc8277bce2f36 | at_add | 3072 rows | call 3
  ⟨11812,8064,8512⟩,
  -- ad1e03685f020319 | v_combine | 2048 rows | call 1
  ⟨23105,15360,16704⟩,
  -- ad1e03685f020319 | v_combine | 2048 rows | call 2
  ⟨14458,12320,13504⟩,
  -- ad1e03685f020319 | v_combine | 2048 rows | call 3
  ⟨14458,8736,9376⟩,
  -- af00a94495dd606a | fi_swiglu | 2048 rows | call 1
  ⟨13543,10304,11713⟩,
  -- af00a94495dd606a | fi_swiglu | 2048 rows | call 2
  ⟨8201,5696,5984⟩,
  -- af00a94495dd606a | fi_swiglu | 2048 rows | call 3
  ⟨8201,5632,5761⟩,
  -- b1eeaa29f701639b | fi_swiglu | 3072 rows | call 1
  ⟨20208,14176,15808⟩,
  -- b1eeaa29f701639b | fi_swiglu | 3072 rows | call 2
  ⟨11883,8992,9376⟩,
  -- b1eeaa29f701639b | fi_swiglu | 3072 rows | call 3
  ⟨11883,7712,8224⟩,
  -- b1f19f2b771654bd | at_mul | 5776 rows | call 1
  ⟨37665,25153,25921⟩,
  -- b1f19f2b771654bd | at_mul | 5776 rows | call 2
  ⟨37665,22720,23520⟩,
  -- b1f19f2b771654bd | at_mul | 5776 rows | call 3
  ⟨37665,22208,22912⟩,
  -- b3201589533d8890 | at_mul | 6048 rows | call 1
  ⟨39436,26016,26848⟩,
  -- b3201589533d8890 | at_mul | 6048 rows | call 2
  ⟨39436,23488,24224⟩,
  -- b3201589533d8890 | at_mul | 6048 rows | call 3
  ⟨39436,23167,24096⟩,
  -- b399b0cff570e48a | at_add | 4096 rows | call 1
  ⟨26729,18465,19296⟩,
  -- b399b0cff570e48a | at_add | 4096 rows | call 2
  ⟨26729,15968,16672⟩,
  -- b399b0cff570e48a | at_add | 4096 rows | call 3
  ⟨26729,14048,15392⟩,
  -- b3dab298d2307eca | v_combine | 5136 rows | call 1
  ⟨56650,33889,35552⟩,
  -- b3dab298d2307eca | v_combine | 5136 rows | call 2
  ⟨56650,32736,34272⟩,
  -- b3dab298d2307eca | v_combine | 5136 rows | call 3
  ⟨56650,30881,32512⟩,
  -- b44316c1a244ff75 | at_silu | 832 rows | call 1
  ⟨5003,5280,5600⟩,
  -- b44316c1a244ff75 | at_silu | 832 rows | call 2
  ⟨4882,4128,4256⟩,
  -- b44316c1a244ff75 | at_silu | 832 rows | call 3
  ⟨4882,4096,4321⟩,
  -- b6f408b34f1fc3b5 | at_add | 256 rows | call 1
  ⟨1735,3008,3361⟩,
  -- b6f408b34f1fc3b5 | at_add | 256 rows | call 2
  ⟨1268,1727,1825⟩,
  -- b6f408b34f1fc3b5 | at_add | 256 rows | call 3
  ⟨1268,1728,1825⟩,
  -- b9537dbf616d711e | v_combine | 5776 rows | call 1
  ⟨63808,37792,39392⟩,
  -- b9537dbf616d711e | v_combine | 5776 rows | call 2
  ⟨63808,36192,37792⟩,
  -- b9537dbf616d711e | v_combine | 5776 rows | call 3
  ⟨63808,34464,36128⟩,
  -- bac0e05f35c3c16a | fi_swiglu | 5136 rows | call 1
  ⟨33690,21568,22847⟩,
  -- bac0e05f35c3c16a | fi_swiglu | 5136 rows | call 2
  ⟨33690,20576,21408⟩,
  -- bac0e05f35c3c16a | fi_swiglu | 5136 rows | call 3
  ⟨33690,18816,20032⟩,
  -- baf83a18c1559085 | at_gelu | 1712 rows | call 1
  ⟨11336,9696,10208⟩,
  -- baf83a18c1559085 | at_gelu | 1712 rows | call 2
  ⟨11229,8320,8545⟩,
  -- baf83a18c1559085 | at_gelu | 1712 rows | call 3
  ⟨11229,8224,8448⟩,
  -- bb0684f743c24cca | at_tanhgelu | 4096 rows | call 1
  ⟨24128,18336,18880⟩,
  -- bb0684f743c24cca | at_tanhgelu | 4096 rows | call 2
  ⟨24023,15712,16224⟩,
  -- bb0684f743c24cca | at_tanhgelu | 4096 rows | call 3
  ⟨24023,15520,15744⟩,
  -- bcf2b596ab0e91a3 | at_tanhgelu | 3296 rows | call 1
  ⟨19451,15200,15648⟩,
  -- bcf2b596ab0e91a3 | at_tanhgelu | 3296 rows | call 2
  ⟨19345,12896,13185⟩,
  -- bcf2b596ab0e91a3 | at_tanhgelu | 3296 rows | call 3
  ⟨19345,12832,13088⟩,
  -- c06edbbc824195c5 | at_tanhgelu | 2688 rows | call 1
  ⟨16042,12736,13409⟩,
  -- c06edbbc824195c5 | at_tanhgelu | 2688 rows | call 2
  ⟨15933,10784,11137⟩,
  -- c06edbbc824195c5 | at_tanhgelu | 2688 rows | call 3
  ⟨15933,10784,10944⟩,
  -- c1bb9985deea68b6 | at_gelu | 832 rows | call 1
  ⟨5757,5728,6016⟩,
  -- c1bb9985deea68b6 | at_gelu | 832 rows | call 2
  ⟨5651,4736,4896⟩,
  -- c1bb9985deea68b6 | at_gelu | 832 rows | call 3
  ⟨5651,4672,4928⟩,
  -- c6c0be6e849b4669 | at_silu | 4320 rows | call 1
  ⟨23319,17376,18080⟩,
  -- c6c0be6e849b4669 | at_silu | 4320 rows | call 2
  ⟨23214,15264,15776⟩,
  -- c6c0be6e849b4669 | at_silu | 4320 rows | call 3
  ⟨23214,15168,15584⟩,
  -- c84af11a152d7c0a | v_combine | 832 rows | call 1
  ⟨10189,8032,8768⟩,
  -- c84af11a152d7c0a | v_combine | 832 rows | call 2
  ⟨6780,4001,4192⟩,
  -- c84af11a152d7c0a | v_combine | 832 rows | call 3
  ⟨6780,3967,4161⟩,
  -- cbab792a91f80b97 | at_silu | 3072 rows | call 1
  ⟨16742,13056,13441⟩,
  -- cbab792a91f80b97 | at_silu | 3072 rows | call 2
  ⟨16633,11264,11488⟩,
  -- cbab792a91f80b97 | at_silu | 3072 rows | call 3
  ⟨16633,11199,11328⟩,
  -- d03eba463cb8c1b1 | v_combine | 6144 rows | call 1
  ⟨67806,40096,41472⟩,
  -- d03eba463cb8c1b1 | v_combine | 6144 rows | call 2
  ⟨67806,38176,39648⟩,
  -- d03eba463cb8c1b1 | v_combine | 6144 rows | call 3
  ⟨67806,36448,38208⟩,
  -- d0de83f1b72d4193 | at_mul | 6144 rows | call 1
  ⟨40061,26304,26945⟩,
  -- d0de83f1b72d4193 | at_mul | 6144 rows | call 2
  ⟨40061,23968,24608⟩,
  -- d0de83f1b72d4193 | at_mul | 6144 rows | call 3
  ⟨40061,23616,24512⟩,
  -- d11a8eb648bfdac4 | at_silu | 3296 rows | call 1
  ⟨17951,13920,14816⟩,
  -- d11a8eb648bfdac4 | at_silu | 3296 rows | call 2
  ⟨17851,11935,12161⟩,
  -- d11a8eb648bfdac4 | at_silu | 3296 rows | call 3
  ⟨17851,11936,12097⟩,
  -- d245ea89fd220190 | at_tanhgelu | 5776 rows | call 1
  ⟨33660,24992,25568⟩,
  -- d245ea89fd220190 | at_tanhgelu | 5776 rows | call 2
  ⟨33566,22816,23297⟩,
  -- d245ea89fd220190 | at_tanhgelu | 5776 rows | call 3
  ⟨33566,22592,22945⟩,
  -- d2df470ac5647f5a | at_add | 5136 rows | call 1
  ⟨33499,22496,23136⟩,
  -- d2df470ac5647f5a | at_add | 5136 rows | call 2
  ⟨33499,20384,21248⟩,
  -- d2df470ac5647f5a | at_add | 5136 rows | call 3
  ⟨33499,19840,20863⟩,
  -- d66d20239df7f71e | v_combine | 1024 rows | call 1
  ⟨11996,9216,9824⟩,
  -- d66d20239df7f71e | v_combine | 1024 rows | call 2
  ⟨7956,4672,4864⟩,
  -- d66d20239df7f71e | v_combine | 1024 rows | call 3
  ⟨7956,4608,4800⟩,
  -- dbf59f19e20b958e | at_silu | 5776 rows | call 1
  ⟨30933,22400,22976⟩,
  -- dbf59f19e20b958e | at_silu | 5776 rows | call 2
  ⟨30827,21184,21696⟩,
  -- dbf59f19e20b958e | at_silu | 5776 rows | call 3
  ⟨30827,20512,21120⟩,
  -- dd3c79e55dea8037 | at_mul | 2256 rows | call 1
  ⟨14754,11296,12192⟩,
  -- dd3c79e55dea8037 | at_mul | 2256 rows | call 2
  ⟨8431,6240,6464⟩,
  -- dd3c79e55dea8037 | at_mul | 2256 rows | call 3
  ⟨8431,6176,6369⟩,
  -- e4371bcc0efcdb7e | v_combine | 3072 rows | call 1
  ⟨34214,21632,23008⟩,
  -- e4371bcc0efcdb7e | v_combine | 3072 rows | call 2
  ⟨34214,20832,22304⟩,
  -- e4371bcc0efcdb7e | v_combine | 3072 rows | call 3
  ⟨34214,18752,19936⟩,
  -- e493b94c02d61ea2 | at_mul | 3296 rows | call 1
  ⟨21523,15392,15840⟩,
  -- e493b94c02d61ea2 | at_mul | 3296 rows | call 2
  ⟨12581,10272,11168⟩,
  -- e493b94c02d61ea2 | at_mul | 3296 rows | call 3
  ⟨12581,8672,9152⟩,
  -- e690caf8089cd87a | at_add | 5776 rows | call 1
  ⟨37664,24833,25695⟩,
  -- e690caf8089cd87a | at_add | 5776 rows | call 2
  ⟨37664,22656,23360⟩,
  -- e690caf8089cd87a | at_add | 5776 rows | call 3
  ⟨37664,22240,23135⟩,
  -- e751c8e806525fe4 | fi_swiglu | 2256 rows | call 1
  ⟨14916,11040,11553⟩,
  -- e751c8e806525fe4 | fi_swiglu | 2256 rows | call 2
  ⟨9272,6016,6559⟩,
  -- e751c8e806525fe4 | fi_swiglu | 2256 rows | call 3
  ⟨9272,5952,6112⟩,
  -- ea1fc1b6a0ec1b1d | v_combine | 3888 rows | call 1
  ⟨43066,26496,27168⟩,
  -- ea1fc1b6a0ec1b1d | v_combine | 3888 rows | call 2
  ⟨43066,25504,27008⟩,
  -- ea1fc1b6a0ec1b1d | v_combine | 3888 rows | call 3
  ⟨43066,23744,25217⟩,
  -- eea9be4bde632fdd | at_gelu | 5136 rows | call 1
  ⟨32998,25056,25504⟩,
  -- eea9be4bde632fdd | at_gelu | 5136 rows | call 2
  ⟨32754,22176,22785⟩,
  -- eea9be4bde632fdd | at_gelu | 5136 rows | call 3
  ⟨32754,21920,22784⟩,
  -- eef3399a0186fa58 | at_tanhgelu | 1024 rows | call 1
  ⟨6388,5952,6112⟩,
  -- eef3399a0186fa58 | at_tanhgelu | 1024 rows | call 2
  ⟨6287,5087,5312⟩,
  -- eef3399a0186fa58 | at_tanhgelu | 1024 rows | call 3
  ⟨6287,4960,5216⟩,
  -- f5344c7bccc6d89e | at_mul | 2688 rows | call 1
  ⟨17566,13056,13952⟩,
  -- f5344c7bccc6d89e | at_mul | 2688 rows | call 2
  ⟨10159,7392,7743⟩,
  -- f5344c7bccc6d89e | at_mul | 2688 rows | call 3
  ⟨10159,7168,7360⟩,
  -- f621dccea98044c7 | fi_swiglu | 1216 rows | call 1
  ⟨8698,7712,8800⟩,
  -- f621dccea98044c7 | fi_swiglu | 1216 rows | call 2
  ⟨5857,4032,4224⟩,
  -- f621dccea98044c7 | fi_swiglu | 1216 rows | call 3
  ⟨5857,3840,4000⟩,
  -- f70f5d9dcfbe5f31 | at_tanhgelu | 2256 rows | call 1
  ⟨13527,11008,11585⟩,
  -- f70f5d9dcfbe5f31 | at_tanhgelu | 2256 rows | call 2
  ⟨13417,9281,9568⟩,
  -- f70f5d9dcfbe5f31 | at_tanhgelu | 2256 rows | call 3
  ⟨13417,9248,9472⟩,
  -- f7cf3118f42cc36e | fi_swiglu | 5776 rows | call 1
  ⟨38131,23776,24480⟩,
  -- f7cf3118f42cc36e | fi_swiglu | 5776 rows | call 2
  ⟨38131,22400,23584⟩,
  -- f7cf3118f42cc36e | fi_swiglu | 5776 rows | call 3
  ⟨38131,21344,22624⟩,
  -- f8a026ca9b9e6855 | at_silu | 2688 rows | call 1
  ⟨14809,11744,12256⟩,
  -- f8a026ca9b9e6855 | at_silu | 2688 rows | call 2
  ⟨14596,10016,10240⟩,
  -- f8a026ca9b9e6855 | at_silu | 2688 rows | call 3
  ⟨14596,10016,10209⟩,
  -- fd5dfe6b6c29953c | at_gelu | 3296 rows | call 1
  ⟨21355,16672,17120⟩,
  -- fd5dfe6b6c29953c | at_gelu | 3296 rows | call 2
  ⟨21248,14496,14720⟩,
  -- fd5dfe6b6c29953c | at_gelu | 3296 rows | call 3
  ⟨21248,14432,14656⟩,
  -- fdc03a3dc75520d3 | at_silu | 1216 rows | call 1
  ⟨7016,6464,6912⟩,
  -- fdc03a3dc75520d3 | at_silu | 1216 rows | call 2
  ⟨6926,5407,5664⟩,
  -- fdc03a3dc75520d3 | at_silu | 1216 rows | call 3
  ⟨6926,5344,5536⟩]
def x : Box := ⟨2910,2079,2208⟩
def y : Box := ⟨5243,3136,3264⟩
def z : Box := ⟨1735,3008,3361⟩
def earned : Scale := ⟨366432,987872,809551,721171488⟩
def optimum := (30871 / 11451 : Rat)
def core := [x,y,z]
theorem count : rows.length = 378 := by decide +kernel
theorem enough : ∀ v ∈ rows, check earned v := by decide +kernel
theorem hits : ∀ v ∈ core, check earned v := by decide +kernel
theorem exactAll : exactRatio (sample rows) optimum := by
  exact sharp (i:=z) (j:=x) (a:=z) (b:=y)
    (by decide +kernel) enough (by decide +kernel) (by decide +kernel) (by decide +kernel)
#print axioms exactAll
theorem exactCore : exactRatio (sample core) optimum := by
  exact sharp (i:=z) (j:=x) (a:=z) (b:=y)
    (by decide +kernel) hits (by decide +kernel) (by decide +kernel) (by decide +kernel)
#print axioms exactCore
def omit_x : Scale := ⟨1776640,4771584,4047755,3896948800⟩
theorem need_x : essential rows x optimum := by
  exact remove (s:=omit_x) (by decide +kernel) (by decide +kernel) (by decide +kernel)
#print axioms need_x
def omit_y : Scale := ⟨3897504,10371104,8315161,7018138848⟩
theorem need_y : essential rows y optimum := by
  exact remove (s:=omit_y) (by decide +kernel) (by decide +kernel) (by decide +kernel)
#print axioms need_y
def omit_z : Scale := ⟨229152,617420,506261,450991968⟩
theorem need_z : essential rows z optimum := by
  exact remove (s:=omit_z) (by decide +kernel) (by decide +kernel) (by decide +kernel)
#print axioms need_z
theorem forced {ys : List Box} (sub : ∀ i ∈ ys, i ∈ rows)
    (same : exactRatio (sample ys) optimum) : x ∈ ys ∧ y ∈ ys ∧ z ∈ ys := by
  exact ⟨mandatory need_x sub same, mandatory need_y sub same, mandatory need_z sub same⟩
theorem noPair {a b : Box} (ha : a ∈ rows) (hb : b ∈ rows) :
    ¬ exactRatio (sample [a,b]) optimum := by
  intro h
  have e := forced (ys:=[a,b]) (by simp [ha,hb]) h
  have d : x ≠ y ∧ x ≠ z ∧ y ≠ z := by decide +kernel
  simp only [List.mem_cons,List.not_mem_nil,or_false] at e
  grind
theorem anyCore : ∀ i ∈ core, i ∈ rows := by decide +kernel
#print axioms forced
#print axioms noPair
end Timing.ObservedAll
